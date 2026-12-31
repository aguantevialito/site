// Repara notas ya guardadas con entidades HTML sin decodificar (p. ej. "&#8211;" en lugar de "–").
// Uso: npx tsx --env-file=.env scripts/fix-entities.ts
import { PrismaClient } from "@prisma/client";
import { decodeEntities } from "../src/lib/news/text";

const FIELDS = ["originalTitle", "originalSnippet", "title", "excerpt", "body", "metaDescription"] as const;
const ENTITY = /&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/i;

async function main() {
  const db = new PrismaClient();
  const articles = await db.article.findMany({
    select: { id: true, originalTitle: true, originalSnippet: true, title: true, excerpt: true, body: true, metaDescription: true },
  });
  let fixed = 0;
  for (const a of articles) {
    const data: Record<string, string> = {};
    for (const f of FIELDS) {
      const v = a[f];
      if (!v || !ENTITY.test(v)) continue;
      let d = decodeEntities(v);
      if (/&#(?:\d+|x[0-9a-f]+);/i.test(d)) d = decodeEntities(d);
      if (d !== v) data[f] = d;
    }
    if (Object.keys(data).length) {
      await db.article.update({ where: { id: a.id }, data });
      fixed++;
    }
  }
  console.log(`Notas revisadas: ${articles.length}. Reparadas: ${fixed}.`);
  await db.$disconnect();
}

main().then(() => process.exit(0));
