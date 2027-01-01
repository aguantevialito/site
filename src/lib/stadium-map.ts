import { cookies } from "next/headers";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export type Pt = [number, number];

/** Mapas disponibles. Cada uno tiene su foto, sus zonas y sus registros (un hincha puede marcar un lugar en cada mapa). */
export type MapKey = "estadio" | "publico";

export type MapConfig = {
  key: MapKey;
  /** Foto en /public. Los poligonos usan las coordenadas de la foto y el SVG usa el mismo viewBox. */
  src: string;
  w: number;
  h: number;
  /** Texto de la cabecera del mapa */
  heading: string;
  alt: string;
  path: string;
};

export const MAPS: Record<MapKey, MapConfig> = {
  estadio: {
    key: "estadio",
    src: "/mapa/estadio.jpg",
    w: 1000,
    h: 536,
    heading: "Estadio Ester Roa Rebolledo",
    alt: "Fotografía panorámica del estadio con las graderías",
    path: "/comunidad/mapa",
  },
  publico: {
    key: "publico",
    src: "/mapa/galeria-superior.jpg",
    w: 1080,
    h: 568,
    heading: "Galería superior · Furia Guerrera",
    alt: "Galería superior del estadio llena de hinchas de Fernández Vial",
    path: "/comunidad/mapa-publico",
  },
};

export function mapKey(raw: unknown): MapKey {
  return raw === "publico" ? "publico" : "estadio";
}

// Compatibilidad con el mapa original
export const PHOTO_W = MAPS.estadio.w;
export const PHOTO_H = MAPS.estadio.h;
export const PHOTO_SRC = MAPS.estadio.src;

export type ZoneDTO = {
  id: number;
  number: number;
  label: string;
  points: Pt[];
  active: boolean;
  count: number;
  /** Apodos de los hinchas registrados en la zona (solo quienes escribieron uno), del mas reciente al mas antiguo. */
  aliases: string[];
  /** Total de hinchas con apodo en la zona (puede superar aliases.length). */
  named: number;
};

/** Maximo de apodos que se envian por zona; el resto se informa como numero. */
export const ALIASES_PER_ZONE = 60;

export type MapState = {
  zones: ZoneDTO[];
  total: number;
  popular: { id: number; number: number; count: number } | null;
  top: { id: number; number: number; count: number; pct: number }[];
  sectors: { label: string; count: number; pct: number }[];
  mine: { zoneId: number; number: number; alias: string; count: number; pct: number } | null;
  /** "user" si el registro pertenece a una cuenta; "anon" si solo a este navegador. */
  identity: "user" | "anon";
};

// ---------------------------------------------------------------- geometria por defecto

type Poly = Pt[];

function sample(poly: Poly, x: number): number {
  if (x <= poly[0][0]) return poly[0][1];
  for (let i = 1; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x0, y0] = poly[i - 1];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return poly[poly.length - 1][1];
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Divide una franja de grada (borde superior e inferior como polilineas) en columnas siguiendo ambas curvas. */
function band(top: Poly, bottom: Poly, x0: number, x1: number, cols: number): Poly[] {
  const out: Poly[] = [];
  const step = (x1 - x0) / cols;
  for (let c = 0; c < cols; c++) {
    const a = x0 + c * step;
    const b = a + step;
    const t: Poly = [[a, sample(top, a)]];
    for (const p of top) if (p[0] > a && p[0] < b) t.push(p);
    t.push([b, sample(top, b)]);
    const d: Poly = [[b, sample(bottom, b)]];
    for (const p of [...bottom].reverse()) if (p[0] > a && p[0] < b) d.push(p);
    d.push([a, sample(bottom, a)]);
    out.push([...t, ...d].map(([x, y]) => [r1(x), r1(y)] as Pt));
  }
  return out;
}

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Divide un cuadrilatero (perspectiva) en cols x rows con interpolacion bilineal. */
function quad(tl: Pt, tr: Pt, br: Pt, bl: Pt, cols: number, rows: number): Poly[] {
  const at = (u: number, v: number): Pt => {
    const top = lerp(tl, tr, u);
    const bot = lerp(bl, br, u);
    const p = lerp(top, bot, v);
    return [r1(p[0]), r1(p[1])];
  };
  const out: Poly[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      out.push([at(c / cols, r / rows), at((c + 1) / cols, r / rows), at((c + 1) / cols, (r + 1) / rows), at(c / cols, (r + 1) / rows)]);
  return out;
}

// Bordes medidos sobre la foto: la grada alta (letras CONCEPCION) y la baja se curvan hacia la camara a la izquierda.
const UPPER_TOP: Poly = [[0, 190], [100, 193], [200, 198], [300, 203], [400, 202], [500, 201], [700, 201], [800, 203], [955, 205]];
const UPPER_BOTTOM: Poly = [[0, 243], [100, 234], [200, 230], [300, 229], [500, 228], [700, 228], [800, 229], [955, 230]];
const LOWER_TOP: Poly = [[0, 250], [100, 243], [200, 238], [300, 236], [955, 236]];
const LOWER_BOTTOM: Poly = [[0, 298], [60, 290], [150, 268], [230, 257], [300, 254], [500, 252], [700, 249], [955, 248]];

/** Divide una franja (entre dos polilineas) en cols x rows, siguiendo la curvatura de ambos bordes. */
function grid(top: Poly, bottom: Poly, x0: number, x1: number, cols: number, rows: number): Poly[] {
  const out: Poly[] = [];
  const at = (x: number, v: number): Pt => [r1(x), r1(sample(top, x) + (sample(bottom, x) - sample(top, x)) * v)];
  const step = (x1 - x0) / cols;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const a = x0 + c * step;
      const b = a + step;
      out.push([at(a, r / rows), at(b, r / rows), at(b, (r + 1) / rows), at(a, (r + 1) / rows)]);
    }
  return out;
}

// Galeria superior con publico (foto 1080 x 568): la hinchada ocupa desde bajo el techo hasta los lienzos.
const CROWD_TOP: Poly = [[10, 168], [300, 166], [540, 165], [800, 164], [1062, 166]];
const CROWD_BOTTOM: Poly = [[10, 262], [300, 261], [540, 260], [800, 258], [1062, 258]];

export function defaultZones(map: MapKey = "estadio"): { number: number; label: string; points: Poly }[] {
  if (map === "publico") {
    const rows = ["Fila alta", "Fila media alta", "Fila media baja", "Fila baja"];
    return grid(CROWD_TOP, CROWD_BOTTOM, 10, 1062, 10, 4).map((poly, i) => ({
      number: i + 1,
      label: `Galería superior · ${rows[Math.floor(i / 10)]}`,
      points: poly,
    }));
  }
  const shapes: { label: string; poly: Poly }[] = [
    ...band(UPPER_TOP, UPPER_BOTTOM, 0, 955, 12).map((poly) => ({ label: "Galería alta", poly })),
    ...band(LOWER_TOP, LOWER_BOTTOM, 0, 955, 12).map((poly) => ({ label: "Galería baja", poly })),
    ...quad([0, 364], [268, 480], [222, 536], [0, 536], 3, 2).map((poly) => ({ label: "Sector cercano izquierdo", poly })),
    ...quad([735, 470], [945, 392], [942, 448], [745, 488], 4, 1).map((poly) => ({ label: "Sector cercano derecho", poly })),
  ];
  return shapes.map((s, i) => ({ number: i + 1, label: s.label, points: s.poly }));
}

// ---------------------------------------------------------------- validacion

/** Devuelve los puntos limpios o null si no son un poligono valido dentro de la foto. */
export function parsePoints(raw: unknown, map: MapKey = "estadio"): Pt[] | null {
  if (!Array.isArray(raw) || raw.length < 3 || raw.length > 60) return null;
  const { w, h } = MAPS[map];
  const out: Pt[] = [];
  for (const p of raw) {
    if (!Array.isArray(p) || p.length !== 2) return null;
    const x = Number(p[0]);
    const y = Number(p[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    out.push([r1(Math.min(w, Math.max(0, x))), r1(Math.min(h, Math.max(0, y)))]);
  }
  return out;
}

export function cleanAlias(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw
    .replace(/[\u0000-\u001f\u007f<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 30);
  return s || null;
}

export function cleanLabel(raw: unknown): string {
  return typeof raw === "string" ? raw.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 60) : "";
}

// ---------------------------------------------------------------- base de datos

const seeding: Partial<Record<MapKey, Promise<unknown>>> = {};

/** Crea las zonas por defecto de un mapa la primera vez (sin zonas). */
export async function ensureZones(map: MapKey = "estadio") {
  if ((await db.stadiumZone.count({ where: { map } })) > 0) return;
  seeding[map] ??= db.stadiumZone
    .createMany({
      data: defaultZones(map).map((z) => ({ map, number: z.number, label: z.label, points: z.points })),
      skipDuplicates: true,
    })
    .finally(() => {
      delete seeding[map];
    });
  await seeding[map];
}

export const VOTER_COOKIE = "vial_vid";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type Voter = { primary: string | null; anon: string | null; userId: string | null; cookieId: string | null };

/** Identifica a quien consulta: cuenta (si inicio sesion) y/o id anonimo de la cookie. */
export async function getVoter(): Promise<Voter> {
  const jar = await cookies();
  const c = jar.get(VOTER_COOKIE)?.value ?? null;
  const cookieId = c && UUID.test(c) ? c : null;
  const session = await auth().catch(() => null);
  const userId = session?.user?.id ?? null;
  return {
    userId,
    cookieId,
    anon: cookieId ? `a:${cookieId}` : null,
    primary: userId ? `u:${userId}` : cookieId ? `a:${cookieId}` : null,
  };
}

export async function getMapState(voter: Voter | null, includeInactive = false, map: MapKey = "estadio"): Promise<MapState> {
  await ensureZones(map);
  const [zones, groups, named] = await Promise.all([
    db.stadiumZone.findMany({ where: includeInactive ? { map } : { map, active: true }, orderBy: { number: "asc" } }),
    db.zoneVote.groupBy({ by: ["zoneId"], where: { map }, _count: { _all: true } }),
    db.zoneVote.findMany({
      where: { map, alias: { not: null } },
      select: { zoneId: true, alias: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);
  const counts = new Map(groups.map((g) => [g.zoneId, g._count._all]));
  const aliasesBy = new Map<number, string[]>();
  const namedBy = new Map<number, number>();
  for (const v of named) {
    if (!v.alias) continue;
    namedBy.set(v.zoneId, (namedBy.get(v.zoneId) ?? 0) + 1);
    const arr = aliasesBy.get(v.zoneId) ?? [];
    if (arr.length < ALIASES_PER_ZONE) arr.push(v.alias);
    aliasesBy.set(v.zoneId, arr);
  }
  const list: ZoneDTO[] = zones.map((z) => ({
    id: z.id,
    number: z.number,
    label: z.label,
    points: parsePoints(z.points, map) ?? [],
    active: z.active,
    count: counts.get(z.id) ?? 0,
    aliases: aliasesBy.get(z.id) ?? [],
    named: namedBy.get(z.id) ?? 0,
  }));
  const counted = list.filter((z) => z.active);
  const total = counted.reduce((a, z) => a + z.count, 0);
  const sorted = [...counted].sort((a, b) => b.count - a.count || a.number - b.number);
  const popular = sorted[0] && sorted[0].count > 0 ? { id: sorted[0].id, number: sorted[0].number, count: sorted[0].count } : null;
  const pct = (n: number) => (total ? Math.round((n / total) * 1000) / 10 : 0);
  const top = sorted
    .filter((z) => z.count > 0)
    .slice(0, 5)
    .map((z) => ({ id: z.id, number: z.number, count: z.count, pct: pct(z.count) }));

  const bySector = new Map<string, number>();
  for (const z of counted) bySector.set(z.label || "Sin sector", (bySector.get(z.label || "Sin sector") ?? 0) + z.count);
  const sectors = [...bySector.entries()]
    .map(([label, count]) => ({ label, count, pct: pct(count) }))
    .sort((a, b) => b.count - a.count);

  let mine: MapState["mine"] = null;
  let identity: MapState["identity"] = "anon";
  if (voter) {
    const keys = [voter.userId ? `u:${voter.userId}` : null, voter.anon].filter(Boolean) as string[];
    const vote = keys.length ? await db.zoneVote.findFirst({ where: { map, voterKey: { in: keys } }, orderBy: { voterKey: "desc" } }) : null;
    const z = vote && counted.find((c) => c.id === vote.zoneId);
    if (vote && z) {
      mine = { zoneId: z.id, number: z.number, alias: vote.alias ?? "", count: z.count, pct: pct(z.count) };
      identity = vote.voterKey.startsWith("u:") ? "user" : "anon";
    } else if (voter.userId) identity = "user";
  }
  return { zones: list, total, popular, top, sectors, mine, identity };
}
