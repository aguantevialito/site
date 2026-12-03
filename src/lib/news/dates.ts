/**
 * Validacion de fechas de publicacion. El orden de las noticias depende de esto.
 *
 * Reglas:
 *  1. Solo fechas reales: no futuras (se descartan) y no anteriores a 2000.
 *  2. Jerarquia de fuentes cuando hay varias: feed RSS del medio > mapa de noticias > metadatos de la pagina.
 *     Motivo: hay medios que rotulan su hora local como UTC ("08:30+00:00") en el mapa y en la pagina, mientras
 *     su RSS convierte bien; y otros cuyo metadato og trae +1 h. Las senales que vienen del mismo campo del
 *     sistema del medio no son independientes, por eso manda la jerarquia y no el "voto" de mayoria.
 *  3. Una fecha queda VERIFICADA solo si otra senal independiente coincide (+/- 5 min) o, si el medio solo
 *     informa su feed y nada la contradice. Si hay contradiccion, se usa la de mayor jerarquia y NO se verifica.
 *  4. Si la URL trae la fecha (/2026/12/03/) debe coincidir con la fecha resuelta (+/- 1 dia, hora de Chile).
 *  5. Notas que solo llegan por Google News: fecha de Google, siempre NO verificada (Google usa a veces la hora
 *     en que reviso la pagina, no la de publicacion).
 */

export type DateSource = "feed" | "sitemap" | "pagina" | "feed+pagina" | "sitemap+pagina" | "feed+sitemap" | "sitemap+feed" | "google";

export type ResolvedDate = {
  date: Date;
  source: DateSource;
  verified: boolean;
  note?: string;
};

const FUTURE_TOLERANCE_MS = 15 * 60_000;
const MATCH_TOLERANCE_MS = 5 * 60_000;
const MAX_DISAGREEMENT_MS = 48 * 3600_000;

/** Interpreta fechas ISO o RFC 822. Devuelve null si no es una fecha valida. */
export function parseDate(v: unknown): Date | null {
  if (v == null) return null;
  const raw = typeof v === "string" ? v.trim() : typeof v === "object" && v && "#text" in v ? String((v as Record<string, unknown>)["#text"]).trim() : String(v);
  if (!raw) return null;
  const d = new Date(raw);
  if (isNaN(d.getTime()) || d.getUTCFullYear() < 2000) return null;
  return d;
}

/** Convierte una hora local de Chile (sin zona) a instante UTC, considerando horario de verano (UTC-3) o invierno (UTC-4). */
export function chileLocalToDate(y: number, mo: number, d: number, h: number, mi: number, s = 0): Date | null {
  for (const offsetHours of [3, 4]) {
    const cand = new Date(Date.UTC(y, mo - 1, d, h + offsetHours, mi, s));
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(cand);
    const g = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    if (g("year") === y && g("month") === mo && g("day") === d && g("hour") === h && g("minute") === mi) return cand;
  }
  return null;
}

/** Hay medios que escriben su hora LOCAL con rotulo UTC ("08:30+00:00"). Se toma la hora del reloj como hora de Chile. */
export function reinterpretLocalAsUtc(d: Date): Date {
  return chileLocalToDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()) ?? d;
}

/** Como parseDate, pero entiende "2026-11-28T18:47" (sin zona) como hora local de Chile. */
export function parseDateFlexible(raw: string): Date | null {
  const naive = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (naive) return chileLocalToDate(+naive[1], +naive[2], +naive[3], +naive[4], +naive[5], naive[6] ? +naive[6] : 0);
  return parseDate(raw);
}

/** Una fecha sin hora ("2026-12-03") no sirve para ordenar con precision. */
export const isDateOnly = (raw: unknown) => typeof raw === "string" && /^\s*\d{4}-\d{2}-\d{2}\s*$/.test(raw);

/** Fecha embebida en la URL (/2026/12/03/ o /2026-12-03-). */
export function dateFromUrl(url: string): { y: number; m: number; d: number } | null {
  const m = url.match(/[/_-](20\d{2})[/-](0[1-9]|1[0-2])[/-](0[1-9]|[12]\d|3[01])(?=[/_-]|$)/);
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
}

const chileDay = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

export type PublisherSignal = { kind: "feed" | "sitemap"; date: Date | null };

const DEFAULT_RANK: Record<"feed" | "sitemap", number> = { feed: 0, sitemap: 1 };
const SITEMAP_FIRST_RANK: Record<"feed" | "sitemap", number> = { sitemap: 0, feed: 1 };

export function resolveDate(input: {
  /** Fechas que el medio informa en su feed RSS y/o su mapa de noticias para esta nota. */
  signals?: PublisherSignal[];
  /** Fechas que declara la pagina de la nota (pueden discrepar entre si). */
  pageDates?: Date[];
  /** Solo si la nota llego unicamente por Google News. */
  googleDate?: Date | null;
  url?: string;
  now?: Date;
  /** Medios cuyo RSS usa la hora de edicion en vez de la de publicacion: se prefiere el mapa de noticias. */
  preferSitemap?: boolean;
}): ResolvedDate | null {
  const KIND_RANK = input.preferSitemap ? SITEMAP_FIRST_RANK : DEFAULT_RANK;
  const now = input.now ?? new Date();
  const ok = (d?: Date | null): d is Date => !!d && d.getTime() <= now.getTime() + FUTURE_TOLERANCE_MS;
  // Un desfase pequeno hacia el futuro (reloj del medio) se corrige al instante actual
  const clamp = (d: Date) => (d.getTime() > now.getTime() ? now : d);
  const near = (a: Date, b: Date) => Math.abs(a.getTime() - b.getTime()) <= MATCH_TOLERANCE_MS;

  const pubs = (input.signals ?? [])
    .filter((s): s is { kind: "feed" | "sitemap"; date: Date } => ok(s.date))
    .sort((a, b) => KIND_RANK[a.kind] - KIND_RANK[b.kind] || a.date.getTime() - b.date.getTime())
    // dos feeds del mismo medio salen del mismo sistema: cuentan como una sola senal
    .filter((s, i, arr) => arr.findIndex((x) => x.kind === s.kind) === i);
  const pages = (input.pageDates ?? []).filter(ok);

  let result: ResolvedDate | null = null;

  if (pubs.length) {
    const chosen = pubs[0];
    const others = [...pubs.slice(1).map((s) => s.date), ...pages];
    const corroborated = others.some((d) => near(d, chosen.date));
    const contradicted = others.length > 0 && !corroborated;
    const sourceName: DateSource = corroborated
      ? ((pubs.slice(1).some((s) => near(s.date, chosen.date)) ? `${chosen.kind}+${pubs.find((s) => s !== chosen && near(s.date, chosen.date))!.kind}` : `${chosen.kind}+pagina`) as DateSource)
      : chosen.kind;
    if (contradicted) {
      const d = others.map((x) => Math.round((x.getTime() - chosen.date.getTime()) / 60000));
      result = {
        date: clamp(chosen.date),
        source: sourceName,
        verified: false,
        note: `Las demas senales difieren del ${chosen.kind} del medio (${d.slice(0, 3).join(", ")} min); se uso el ${chosen.kind}`,
      };
    } else {
      // corroborada, o el medio informa solo su feed y nada la contradice
      result = { date: clamp(chosen.date), source: sourceName, verified: true };
    }
  } else if (pages.length) {
    // Solo la pagina: verificada si al menos dos senales coinciden
    const sorted = [...pages].sort((a, b) => a.getTime() - b.getTime());
    const agree = sorted.some((a, i) => sorted.some((b, j) => i !== j && near(a, b)));
    result = { date: clamp(sorted[0]), source: "pagina", verified: agree, note: agree ? undefined : "Una sola senal de fecha en la pagina" };
  } else if (ok(input.googleDate)) {
    return { date: clamp(input.googleDate), source: "google", verified: false };
  } else {
    return null;
  }

  // Contraste con la fecha de la URL
  if (input.url && result.verified) {
    const u = dateFromUrl(input.url);
    if (u) {
      const resolved = new Date(chileDay(result.date) + "T00:00:00Z").getTime();
      const urlDay = Date.UTC(u.y, u.m - 1, u.d);
      if (Math.abs(resolved - urlDay) > 86_400_000) {
        result = { ...result, verified: false, note: `La URL indica ${u.y}-${u.m}-${u.d} pero la fecha resuelta es ${chileDay(result.date)}` };
      }
    }
  }
  return result;
}