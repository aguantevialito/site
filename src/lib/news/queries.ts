import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export const HOME_NEWS_COUNT = 6;
export const PAGE_SIZE = 12;

const published = { status: "PUBLISHED" as const };

/** Las 6 mas recientes. Al llegar una nueva, la mas antigua sale de la home y queda solo en el historico. */
export const getHomeNews = () =>
  db.article.findMany({ where: published, orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }], take: HOME_NEWS_COUNT });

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
  return { items, total: base, pages: Math.max(Math.ceil(base / PAGE_SIZE), 1) };
}

export const getArticle = (slug: string) =>
  db.article.findFirst({ where: { slug, ...published } });

export const getCategories = async () =>
  (await db.article.findMany({ where: published, distinct: ["category"], select: { category: true } }))
    .map((c) => c.category)
    .filter((c): c is string => !!c);
