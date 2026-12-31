import type { Article } from "@prisma/client";
import { db } from "@/lib/db";
import { discoverVideos } from "@/lib/videos/discover";
import { reinterpretLocalAsUtc, resolveDate, type PublisherSignal } from "./dates";
import { fetchArticleText } from "./article-text";
import { repairArticleEntities } from "./fix-entities";
import { fetchDirectFeed, fetchSitemap, fetchSource, type RawItem } from "./fetch";
import { baseDomain, fetchPageMeta, sameSite } from "./page-meta";
import { rewriteArticle } from "./rewrite";
import { DUPLICATE_THRESHOLD, similarity, tokens } from "./similarity";
import { DATE_QUIRKS, getDirectFeeds, getSitemaps, getSources, OUTLET_PRIORITY } from "./sources";
import { clubMentions, hashTitle, isRelevant, slugify } from "./text";

export type IngestResult = {
  found: number;
  created: number;
  upgraded: number;
  duplicates: number;
  published: number;
  failed: number;
  errors: string[];
};

function quirksFor(url: string) {
  try {
    return DATE_QUIRKS[baseDomain(new URL(url).hostname)] ?? {};
  } catch {
    return {};
  }
}

/** Clave estable de una URL: sin parametros, sin # y sin barra final. */
function normalizeUrl(u: string): string {
  try {
    const x = new URL(u);
    return `${x.hostname.replace(/^www\./, "")}${x.pathname.replace(/\/+$/, "")}`.toLowerCase();
  } catch {
    return u;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const DAY = 86_400_000;
const PENDING_PER_RUN = 40;

/** Un solo proceso a la vez dentro de esta instancia. */
let running = false;

/** Ejecuta tareas con concurrencia limitada y pausa entre ellas; reintenta una vez si la fuente responde 429. */
async function settledLimited<T>(tasks: (() => Promise<T>)[], limit: number, gap = 600): Promise<PromiseSettledResult<T>[]> {
  const out: PromiseSettledResult<T>[] = new Array(tasks.length);
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const i = next++;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          out[i] = { status: "fulfilled", value: await tasks[i]() };
          break;
        } catch (e) {
          if (attempt === 1 && /429/.test((e as Error).message)) {
            await sleep(4000);
            continue;
          }
          out[i] = { status: "rejected", reason: e };
          break;
        }
      }
      await sleep(gap);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return out;
}

// ------------------------------------------------------------------ prioridad y relevancia

const PRIORITY_BY_NAME = new Map<string, number>([
  ...Object.entries(OUTLET_PRIORITY),
  ...getDirectFeeds().map((f): [string, number] => [f.name.toLowerCase(), f.priority]),
  ...getSitemaps().map((s): [string, number] => [s.name.toLowerCase(), s.priority]),
]);
const priorityOf = (sourceName: string) => PRIORITY_BY_NAME.get(sourceName.toLowerCase()) ?? 0;

/** Nota del club: titular o extracto lo nombran; en feeds completos basta con que el texto lo mencione 2 veces. */
function isAboutClub(it: RawItem): boolean {
  if (isRelevant(it.title, it.snippet)) return true;
  if (it.sourceKind === "feed" && it.content) return clubMentions(it.content) >= 2;
  return false;
}

// ------------------------------------------------------------------ duplicados (>= 70 % de parecido)

type Rankable = Pick<
  Article,
  "id" | "sourceName" | "originalTitle" | "originalSnippet" | "imageUrl" | "dateVerified" | "publishedAt" | "title" | "status" | "duplicateOfId"
>;

const textOf = (a: Rankable) => `${a.originalTitle} ${a.originalSnippet && a.originalSnippet !== a.originalTitle ? a.originalSnippet : ""}`;

/**
 * Puntaje de relevancia para decidir cual nota de un grupo se muestra:
 *  1. fecha verificada por el medio (lo mas importante: garantiza el orden correcto),
 *  2. prioridad del medio (regionales y primarios) + imagen + riqueza del resumen,
 *  3. a igualdad, la mas antigua (suele ser la fuente original).
 */
function rank(a: Rankable): number {
  const snippet = Math.min((a.originalSnippet ?? "").length, 400) / 20; // 0..20
  return (a.dateVerified ? 1000 : 0) + priorityOf(a.sourceName) + (a.imageUrl ? 15 : 0) + snippet;
}

/**
 * Agrupa las notas que cuentan lo mismo (parecido >= 70 %, publicadas con menos de 72 h de diferencia)
 * y deja visible solo la mas relevante de cada grupo; el resto queda como DUPLICATE.
 * Es idempotente: se puede ejecutar en cada carga, y si llega una nota mejor ocupa el lugar de la anterior.
 */
export async function dedupeAll(): Promise<number> {
  const all = (await db.article.findMany({
    select: {
      id: true,
      sourceName: true,
      originalTitle: true,
      originalSnippet: true,
      imageUrl: true,
      dateVerified: true,
      publishedAt: true,
      title: true,
      status: true,
      duplicateOfId: true,
    },
  })) as Rankable[];

  const sorted = [...all].sort((a, b) => {
    const d = rank(b) - rank(a);
    if (d !== 0) return d;
    return (a.publishedAt?.getTime() ?? 0) - (b.publishedAt?.getTime() ?? 0); // la mas antigua primero
  });

  const winners: Rankable[] = [];
  const assigned = new Map<string, { winner: Rankable; sim: number }>();
  for (const a of sorted) {
    let best: { w: Rankable; sim: number } | null = null;
    for (const w of winners) {
      if (Math.abs((a.publishedAt?.getTime() ?? 0) - (w.publishedAt?.getTime() ?? 0)) > 3 * DAY) continue;
      const sim = similarity(textOf(a), textOf(w));
      if (sim >= DUPLICATE_THRESHOLD && (!best || sim > best.sim)) best = { w, sim };
    }
    if (best) assigned.set(a.id, { winner: best.w, sim: best.sim });
    else winners.push(a);
  }

  let changes = 0;
  for (const a of all) {
    const dup = assigned.get(a.id);
    if (dup) {
      if (a.status !== "DUPLICATE" || a.duplicateOfId !== dup.winner.id) {
        await db.article.update({
          where: { id: a.id },
          data: { status: "DUPLICATE", duplicateOfId: dup.winner.id, similarity: Math.round(dup.sim * 100) / 100 },
        });
        changes++;
      }
    } else if (a.status === "DUPLICATE" || a.duplicateOfId) {
      // vuelve a ser la nota visible de su grupo
      await db.article.update({
        where: { id: a.id },
        data: { status: a.title ? "PUBLISHED" : "PENDING", duplicateOfId: null, similarity: null },
      });
      changes++;
    }
  }
  void changes;
  return assigned.size;
}

// ------------------------------------------------------------------ ingesta

export async function runIngest(): Promise<IngestResult> {
  const result: IngestResult = { found: 0, created: 0, upgraded: 0, duplicates: 0, published: 0, failed: 0, errors: [] };
  if (running) {
    result.errors.push("Ya hay una ingesta en curso");
    return result;
  }
  running = true;
  try {
    const now = new Date();

    // 0. Reparar textos guardados con entidades HTML sin decodificar ("&#8211;"). Si no hay, no hace nada.
    await repairArticleEntities().catch((e) => result.errors.push(`Reparar entidades: ${(e as Error).message.slice(0, 80)}`));

    // 1. Buscar: Google News (nacional) + feeds y mapas de noticias de medios regionales
    const google = getSources();
    const feeds = getDirectFeeds();
    const sitemaps = getSitemaps();
    const labels = [...google.map((s) => s.name), ...feeds.map((f) => f.name), ...sitemaps.map((s) => s.name)];
    const settled = await settledLimited(
      [
        ...google.map((s) => () => fetchSource(s)),
        ...feeds.map((f) => () => fetchDirectFeed(f)),
        ...sitemaps.map((s) => () => fetchSitemap(s)),
      ],
      3,
    );
    const items = settled
      .flatMap((s, i) => {
        if (s.status === "fulfilled") return s.value;
        result.errors.push(`${labels[i]}: ${(s.reason as Error).message}`);
        return [];
      })
      // los medios con fecha propia se procesan antes que Google
      .sort((a, b) => Number(b.sourceKind !== "google") - Number(a.sourceKind !== "google"));
    result.found = items.length;

    // 2. Filtrar (del club, recientes) y juntar por URL lo que cada medio informa (feed + mapa de noticias)
    const KIND_RANK = { feed: 0, sitemap: 1, google: 2 } as const;
    const groups = new Map<string, { primary: RawItem; signals: PublisherSignal[] }>();
    for (const it of items) {
      if (!isAboutClub(it)) continue;
      // titulos de 3 palabras o menos suelen ser paginas de tema ("Club Arturo Fernandez Vial"), no notas
      if (it.title.split(/\s+/).length < 4 || tokens(it.title).size < 2) continue;
      if (it.publishedAt && now.getTime() - it.publishedAt.getTime() > 60 * DAY) continue;
      const key = normalizeUrl(it.url);
      const g = groups.get(key);
      const quirks = quirksFor(it.url);
      // mapa con hora local rotulada UTC: se corrige antes de compararla con nada
      const date = it.sourceKind === "sitemap" && quirks.localAsUtc && it.publishedAt ? reinterpretLocalAsUtc(it.publishedAt) : it.publishedAt;
      const signal: PublisherSignal[] = it.sourceKind === "google" ? [] : [{ kind: it.sourceKind, date }];
      if (!g) {
        groups.set(key, { primary: it, signals: signal });
      } else {
        g.signals.push(...signal);
        if (KIND_RANK[it.sourceKind] < KIND_RANK[g.primary.sourceKind]) {
          // el feed tiene mejor resumen e imagen que el mapa de noticias
          g.primary = { ...it, snippet: it.snippet || g.primary.snippet, imageUrl: it.imageUrl ?? g.primary.imageUrl };
        }
      }
    }

    // sin repetir por titular normalizado ni contra lo ya guardado
    const seenTitles = new Set<string>();
    const fresh: { primary: RawItem; signals: PublisherSignal[]; upgradeId?: string }[] = [];
    for (const g of groups.values()) {
      const titleHash = hashTitle(g.primary.title);
      if (seenTitles.has(titleHash)) continue;
      seenTitles.add(titleHash);
      const exists = await db.article.findFirst({
        where: { OR: [{ sourceUrl: g.primary.url }, { titleHash }] },
        select: { id: true, sourceKind: true },
      });
      if (!exists) fresh.push(g);
      // Ya estaba guardada via Google News (fecha sin verificar): se actualiza con los datos del medio original
      else if (exists.sourceKind === "google" && g.primary.sourceKind !== "google") fresh.push({ ...g, upgradeId: exists.id });
    }

    // 3. Para notas de medios con fecha propia: leer su pagina (imagen, descripcion y fechas para contrastar)
    const direct = fresh
      .map((g) => g.primary)
      .filter((i) => i.sourceKind !== "google" && i.origin && sameSite(i.url, i.origin))
      .slice(0, 100);
    const metas = new Map<string, Awaited<ReturnType<typeof fetchPageMeta>>>();
    await settledLimited(
      direct.map((it) => async () => {
        metas.set(it.url, await fetchPageMeta(it.url));
      }),
      4,
      150,
    );

    // 4. Resolver y validar la fecha; guardar la nota original
    for (const { primary: it, signals, upgradeId } of fresh) {
      const meta = metas.get(it.url) ?? null;
      const quirks = quirksFor(it.url);
      const pageDates = quirks.localAsUtc ? meta?.publishedCandidates.map(reinterpretLocalAsUtc) : meta?.publishedCandidates;
      const resolved = resolveDate(
        it.sourceKind === "google"
          ? { googleDate: it.publishedAt, now }
          : { signals, pageDates, url: it.url, now, preferSitemap: quirks.preferSitemap },
      );
      if (!resolved) {
        result.errors.push(`Sin fecha valida, se omite: ${it.title.slice(0, 70)} (${it.sourceName})`);
        continue;
      }
      if (resolved.note) result.errors.push(`Fecha no verificada (${it.sourceName}): ${resolved.note} | ${it.title.slice(0, 60)}`);

      const snippet = [meta?.description, it.snippet].filter(Boolean).sort((a, b) => b!.length - a!.length)[0] ?? "";
      if (upgradeId) {
        try {
          const clash = await db.article.findUnique({ where: { sourceUrl: it.url }, select: { id: true } });
          const prev = await db.article.findUnique({ where: { id: upgradeId }, select: { originalSnippet: true } });
          await db.article.update({
            where: { id: upgradeId },
            data: {
              ...(clash && clash.id !== upgradeId ? {} : { sourceUrl: it.url }),
              sourceName: it.sourceName,
              originalSnippet: snippet.length > (prev?.originalSnippet.length ?? 0) ? snippet : undefined,
              originalPublishedAt: resolved.date,
              publishedAt: resolved.date,
              dateSource: resolved.source,
              dateVerified: resolved.verified,
              sourceKind: it.sourceKind,
              imageUrl: meta?.image ?? it.imageUrl ?? null,
              imageCredit: meta?.image || it.imageUrl ? it.sourceName : null,
            },
          });
          result.upgraded++;
        } catch (e) {
          result.errors.push(`No se pudo actualizar "${it.title.slice(0, 50)}": ${(e as Error).message.slice(0, 80)}`);
        }
        continue;
      }
      try {
        await db.article.create({
          data: {
            sourceUrl: it.url,
            sourceName: it.sourceName,
            titleHash: hashTitle(it.title),
            originalTitle: it.title,
            originalSnippet: snippet,
            originalPublishedAt: resolved.date,
            publishedAt: resolved.date,
            dateSource: resolved.source,
            dateVerified: resolved.verified,
            sourceKind: it.sourceKind,
            imageUrl: meta?.image ?? it.imageUrl ?? null,
            imageCredit: meta?.image || it.imageUrl ? it.sourceName : null,
          },
        });
        result.created++;
      } catch (e) {
        result.errors.push(`No se pudo guardar "${it.title.slice(0, 50)}": ${(e as Error).message.slice(0, 80)}`);
      }
    }
    // 5. Descartar repetidas: queda la mas relevante de cada grupo (>= 70 % de parecido)
    result.duplicates = await db.article.count({ where: { status: "DUPLICATE" } });
    await dedupeAll();
    result.duplicates = await db.article.count({ where: { status: "DUPLICATE" } });

    // 6. Procesar con IA (o resumen basico) lo pendiente, de la mas nueva a la mas antigua
    const pending = await db.article.findMany({
      where: { status: { in: ["PENDING", "FAILED"] } },
      orderBy: { publishedAt: "desc" },
      // cada nota requiere leer su pagina: se procesan por tandas, las demas quedan para la proxima actualizacion
      take: PENDING_PER_RUN,
    });
    // Leer el texto real de cada nota (en paralelo y con limite) para resumir el contexto, no solo el titular
    const texts = new Map<string, Awaited<ReturnType<typeof fetchArticleText>>>();
    await settledLimited(
      pending.map((a) => async () => {
        texts.set(a.id, await fetchArticleText(a.sourceUrl));
      }),
      5,
      100,
    );
    for (const a of pending) {
      try {
        const page = texts.get(a.id);
        const r = await rewriteArticle({
          title: a.originalTitle,
          snippet: a.originalSnippet,
          sourceName: a.sourceName,
          text: page?.text,
          description: page?.description,
        });
        await db.article.update({
          where: { id: a.id },
          data: {
            ...r,
            keywords: r.keywords.join(","),
            slug: a.slug ?? `${slugify(r.title)}-${a.id.slice(-6)}`,
            status: "PUBLISHED",
            // la fecha ya fue validada al guardar la nota; no se vuelve a tocar
            publishedAt: a.publishedAt ?? a.originalPublishedAt,
          },
        });
        result.published++;
      } catch (e) {
        result.failed++;
        result.errors.push(`${a.id}: ${(e as Error).message}`);
        await db.article.update({ where: { id: a.id }, data: { status: "FAILED" } });
      }
    }

    // 7. Videos nuevos de YouTube (solo si hay canales o clave configurados)
    if (process.env.YOUTUBE_API_KEY || process.env.YOUTUBE_CHANNEL_IDS) {
      await discoverVideos().catch((e) => result.errors.push(`videos: ${(e as Error).message}`));
    }
    return result;
  } finally {
    running = false;
  }
}
