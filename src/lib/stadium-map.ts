import { cookies } from "next/headers";
import { auth } from "@/auth";
import { db } from "@/lib/db";

/** Tamano de la foto public/mapa/estadio.jpg. Los poligonos usan estas coordenadas y el SVG usa el mismo viewBox. */
export const PHOTO_W = 1000;
export const PHOTO_H = 536;
export const PHOTO_SRC = "/mapa/estadio.jpg";

export type Pt = [number, number];

export type ZoneDTO = {
  id: number;
  number: number;
  label: string;
  points: Pt[];
  active: boolean;
  count: number;
};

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

export function defaultZones(): { number: number; label: string; points: Poly }[] {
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
export function parsePoints(raw: unknown): Pt[] | null {
  if (!Array.isArray(raw) || raw.length < 3 || raw.length > 60) return null;
  const out: Pt[] = [];
  for (const p of raw) {
    if (!Array.isArray(p) || p.length !== 2) return null;
    const x = Number(p[0]);
    const y = Number(p[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    out.push([r1(Math.min(PHOTO_W, Math.max(0, x))), r1(Math.min(PHOTO_H, Math.max(0, y)))]);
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

let seeding: Promise<unknown> | null = null;

/** Crea las zonas por defecto la primera vez (tabla vacia). */
export async function ensureZones() {
  if ((await db.stadiumZone.count()) > 0) return;
  seeding ??= db.stadiumZone
    .createMany({
      data: defaultZones().map((z) => ({ number: z.number, label: z.label, points: z.points })),
      skipDuplicates: true,
    })
    .finally(() => {
      seeding = null;
    });
  await seeding;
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

export async function getMapState(voter: Voter | null, includeInactive = false): Promise<MapState> {
  await ensureZones();
  const [zones, groups] = await Promise.all([
    db.stadiumZone.findMany({ where: includeInactive ? {} : { active: true }, orderBy: { number: "asc" } }),
    db.zoneVote.groupBy({ by: ["zoneId"], _count: { _all: true } }),
  ]);
  const counts = new Map(groups.map((g) => [g.zoneId, g._count._all]));
  const list: ZoneDTO[] = zones.map((z) => ({
    id: z.id,
    number: z.number,
    label: z.label,
    points: parsePoints(z.points) ?? [],
    active: z.active,
    count: counts.get(z.id) ?? 0,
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
    const vote = keys.length ? await db.zoneVote.findFirst({ where: { voterKey: { in: keys } }, orderBy: { voterKey: "desc" } }) : null;
    const z = vote && counted.find((c) => c.id === vote.zoneId);
    if (vote && z) {
      mine = { zoneId: z.id, number: z.number, alias: vote.alias ?? "", count: z.count, pct: pct(z.count) };
      identity = vote.voterKey.startsWith("u:") ? "user" : "anon";
    } else if (voter.userId) identity = "user";
  }
  return { zones: list, total, popular, top, sectors, mine, identity };
}
