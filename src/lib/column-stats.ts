import { db } from "@/lib/db";

export type ColumnStats = { likes: number; comments: number };

/** Contadores reales de likes y comentarios visibles. Si la BD falla devuelve ceros. */
export async function getColumnStats(slugs: string[]): Promise<Record<string, ColumnStats>> {
  const out: Record<string, ColumnStats> = Object.fromEntries(slugs.map((s) => [s, { likes: 0, comments: 0 }]));
  if (slugs.length === 0) return out;
  try {
    const [likes, comments] = await Promise.all([
      db.columnLike.groupBy({ by: ["columnSlug"], where: { columnSlug: { in: slugs } }, _count: { _all: true } }),
      db.columnComment.groupBy({
        by: ["columnSlug"],
        where: { columnSlug: { in: slugs }, status: "visible" },
        _count: { _all: true },
      }),
    ]);
    for (const l of likes) out[l.columnSlug].likes = l._count._all;
    for (const c of comments) out[c.columnSlug].comments = c._count._all;
  } catch {
    /* sin BD: se muestran ceros */
  }
  return out;
}
