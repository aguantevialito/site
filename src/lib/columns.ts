import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export type Periodicity = "diaria" | "semanal";

export type Column = {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  periodicity: Periodicity;
  author: string;
  excerpt: string;
  tags: string[];
  featured: boolean;
  content: string;
};

export const COLUMNS_DIR = path.join(process.cwd(), "content", "columnas");
export const BASE_TAGS = ["Hinchada", "Historia", "Amateurismo", "Dirigencia", "Leyendas"] as const;
export const PAGE_SIZE = 6;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function toDateString(v: unknown): string | null {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v.trim())) return v.trim().slice(0, 10);
  return null;
}

function parseFile(file: string): Column | null {
  try {
    const raw = fs.readFileSync(path.join(COLUMNS_DIR, file), "utf8");
    const { data, content } = matter(raw);
    const title = typeof data.title === "string" ? data.title.trim() : "";
    const date = toDateString(data.date);
    if (!title || !date) return null;
    const fileSlug = file.replace(/\.mdx?$/, "").replace(/^\d{4}-\d{2}-\d{2}-/, "");
    const slug = typeof data.slug === "string" && data.slug.trim() ? data.slug.trim() : fileSlug;
    if (!SLUG_RE.test(slug)) return null;
    const p = String(data.periodicity ?? data.frequency ?? "semanal").toLowerCase();
    const tags = Array.isArray(data.tags)
      ? data.tags.map((t) => String(t).replace(/^#/, "").trim()).filter(Boolean)
      : [];
    return {
      slug,
      title,
      date,
      periodicity: p === "diaria" ? "diaria" : "semanal",
      author: typeof data.author === "string" && data.author.trim() ? data.author.trim() : "Redacción",
      excerpt: typeof data.excerpt === "string" ? data.excerpt.trim() : "",
      tags,
      featured: data.featured === true,
      content,
    };
  } catch {
    return null;
  }
}

/** Todas las columnas, de la mas reciente a la mas antigua. Las que fallan al parsearse se ignoran. */
export function getAllColumns(): Column[] {
  let files: string[] = [];
  try {
    files = fs.readdirSync(COLUMNS_DIR).filter((f) => /\.mdx?$/.test(f));
  } catch {
    return [];
  }
  const seen = new Set<string>();
  return files
    .map(parseFile)
    .filter((c): c is Column => !!c)
    .filter((c) => (seen.has(c.slug) ? false : (seen.add(c.slug), true)))
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

export function getColumn(slug: string): Column | null {
  return getAllColumns().find((c) => c.slug === slug) ?? null;
}

/** Columna para la portada: la mas reciente con featured: true; si no hay, la mas reciente. */
export function getFeaturedColumn(): Column | null {
  const all = getAllColumns();
  return all.find((c) => c.featured) ?? all[0] ?? null;
}

/** Columnas de la portada: la destacada primero y luego las mas recientes distintas a ella. */
export function getHomeColumns(count = 2): Column[] {
  const all = getAllColumns();
  const first = all.find((c) => c.featured) ?? all[0];
  if (!first) return [];
  return [first, ...all.filter((c) => c.slug !== first.slug)].slice(0, count);
}

/** Tags base mas los que aparezcan en las columnas. */
export function getAllTags(): string[] {
  const set = new Map<string, string>();
  for (const t of BASE_TAGS) set.set(t.toLowerCase(), t);
  for (const c of getAllColumns()) for (const t of c.tags) if (!set.has(t.toLowerCase())) set.set(t.toLowerCase(), t);
  return [...set.values()];
}

export function getColumns({ tag, page = 1, pageSize = PAGE_SIZE }: { tag?: string; page?: number; pageSize?: number } = {}) {
  const t = tag?.trim().replace(/^#/, "").toLowerCase();
  const filtered = getAllColumns().filter((c) => !t || c.tags.some((x) => x.toLowerCase() === t));
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  return {
    items: filtered.slice((current - 1) * pageSize, current * pageSize),
    total: filtered.length,
    page: current,
    totalPages,
  };
}

export const PERIODICITY_LABEL: Record<Periodicity, string> = { diaria: "Diaria", semanal: "Semanal" };

export const fmtColumnDate = (d: string) =>
  new Intl.DateTimeFormat("es-CL", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
