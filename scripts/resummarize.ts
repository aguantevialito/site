/**
 * Rehace el resumen de las notas ya publicadas leyendo el texto real de cada nota en el medio.
 * Solo actualiza una nota si logra leer su texto. Conserva el slug (la URL no cambia).
 *
 * Uso:  npm run news:resummarize            (solo notas sin IA o con resumen que repite el titular)
 *       npm run news:resummarize -- --all   (todas las publicadas)
 *       npm run news:resummarize -- --dry   (muestra el resultado sin guardar)
 */
import { PrismaClient } from "@prisma/client";
import { fetchArticleText } from "../src/lib/news/article-text";
import { rewriteArticle } from "../src/lib/news/rewrite";

const db = new PrismaClient();
const all = process.argv.includes("--all");
const dry = process.argv.includes("--dry");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const rows = await db.article.findMany({
    where: { status: "PUBLISHED", ...(all ? {} : { aiGenerated: false }) },
    orderBy: { publishedAt: "desc" },
  });
  console.log(`${rows.length} notas a revisar${dry ? " (simulacion)" : ""}`);

  let updated = 0;
  let skipped = 0;
  const queue = [...rows];
  const worker = async () => {
    for (let a = queue.shift(); a; a = queue.shift()) {
      const page = await fetchArticleText(a.sourceUrl);
      if (!page || page.text.length < 200) {
        skipped++;
        console.log(`- sin texto legible: ${a.originalTitle.slice(0, 70)} (${a.sourceName})`);
        continue;
      }
      try {
        const r = await rewriteArticle({
          title: a.originalTitle,
          snippet: a.originalSnippet,
          sourceName: a.sourceName,
          text: page.text,
          description: page.description,
        });
        if (dry) {
          console.log(`\n# ${r.title}\n${r.excerpt}\n\n${r.body}\n`);
        } else {
          await db.article.update({
            where: { id: a.id },
            data: {
              title: r.title,
              excerpt: r.excerpt,
              body: r.body,
              metaDescription: r.metaDescription,
              keywords: r.keywords.join(","),
              category: r.category === "General" && a.category ? a.category : r.category,
              aiGenerated: r.aiGenerated,
            },
          });
        }
        updated++;
      } catch (e) {
        skipped++;
        console.log(`- error: ${a.originalTitle.slice(0, 60)}: ${(e as Error).message.slice(0, 80)}`);
      }
      await sleep(150);
    }
  };
  await Promise.all(Array.from({ length: 3 }, worker));
  console.log(`\nActualizadas: ${updated}. Omitidas: ${skipped}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
