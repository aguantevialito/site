import type { Article, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { decodeEntities } from "./text";

const HAS_ENTITY = /&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/i;
const fixText = (s: string | null) => {
  if (!s || !HAS_ENTITY.test(s)) return s;
  const once = decodeEntities(s);
  return /&#(?:\d+|x[0-9a-f]+);/i.test(once) ? decodeEntities(once) : once;
};

/**
 * Corrige al mostrar las notas guardadas antes de decodificar entidades (p. ej. "&#8211;" en vez de "–").
 * Asi el sitio se ve bien aunque la base aun no se haya reparado con scripts/fix-entities.ts.
 */
export function cleanArticle<T extends Article>(a: T): T {
  return {
    ...a,
    originalTitle: fixText(a.originalTitle) ?? a.originalTitle,
    originalSnippet: fixText(a.originalSnippet) ?? a.originalSnippet,
    title: fixText(a.title),
    excerpt: fixText(a.excerpt),
    body: fixText(a.body),
    metaDescription: fixText(a.metaDescription),
  };
}

export const HOME_NEWS_COUNT = 6;
export const PAGE_SIZE = 12;

const published = { status: "PUBLISHED" as const };

/** Las 6 mas recientes. Al llegar una nueva, la mas antigua sale de la home y queda solo en el historico. */
export const getHomeNews = async () =>
  (
    await db.article.findMany({ where: published, orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }], take: HOME_NEWS_COUNT })
  ).map(cleanArticle);

export async function getNewsPage(opts: { page: number; q?: string; category?: string; historic?: boolean }) {
  const where: Prisma.ArticleWhereInput = { ...published };
  if (opts.category) where.category = opts.category;
  if (opts.q) {
    where.OR = [
      // PostgreSQL distingue mayusculas: sin "insensitive" la busqueda dejaria de encontrar resultados que SQLite si encontraba
      { title: { contains: opts.q, mode: "insensitive" } },
      { excerpt: { contains: opts.q, mode: "insensitive" } },
      { body: { contains: opts.q, mode: "insensitive" } },
    ];
  }
  const skip = (opts.historic ? HOME_NEWS_COUNT : 0) + (opts.page - 1) * PAGE_SIZE;
  const [items, total] = await Promise.all([
    db.article.findMany({ where, orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }], skip, take: PAGE_SIZE }),
    db.article.count({ where }),
  ]);
  const base = opts.historic ? Math.max(total - HOME_NEWS_COUNT, 0) : total;
  return { items: items.map(cleanArticle), total: base, pages: Math.max(Math.ceil(base / PAGE_SIZE), 1) };
}

export const getArticle = async (slug: string) => {
  const a = await db.article.findFirst({ where: { slug, ...published } });
  return a ? cleanArticle(a) : null;
};

export const getCategories = async () =>
  (await db.article.findMany({ where: published, distinct: ["category"], select: { category: true } }))
    .map((c) => c.category)
    .filter((c): c is string => !!c);
