import { db } from "@/lib/db";
import { decodeEntities } from "./text";

const FIELDS = ["originalTitle", "originalSnippet", "title", "excerpt", "body", "metaDescription"] as const;
const ENTITY = /&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/i;

const decodeTwice = (v: string) => {
  const once = decodeEntities(v);
  return /&#(?:\d+|x[0-9a-f]+);/i.test(once) ? decodeEntities(once) : once;
};

/** Repara en la base las notas con entidades HTML sin decodificar ("&#8211;" -> "–"). Devuelve cuantas cambio. */
export async function repairArticleEntities(): Promise<number> {
  const rows = await db.article.findMany({
    where: { OR: FIELDS.map((f) => ({ [f]: { contains: "&" } })) },
    select: { id: true, originalTitle: true, originalSnippet: true, title: true, excerpt: true, body: true, metaDescription: true },
  });
  let fixed = 0;
  for (const a of rows) {
    const data: Record<string, string> = {};
    for (const f of FIELDS) {
      const v = a[f];
      if (!v || !ENTITY.test(v)) continue;
      const d = decodeTwice(v);
      if (d !== v) data[f] = d;
    }
    if (Object.keys(data).length) {
      await db.article.update({ where: { id: a.id }, data });
      fixed++;
    }
  }
  return fixed;
}
