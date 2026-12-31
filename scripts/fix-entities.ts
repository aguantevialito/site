// Repara notas ya guardadas con entidades HTML sin decodificar (p. ej. "&#8211;" en lugar de "–").
// La ingesta de noticias ya lo hace sola en cada actualizacion; este script sirve para forzarlo.
// Uso: npx tsx --env-file=.env scripts/fix-entities.ts
import { db } from "../src/lib/db";
import { repairArticleEntities } from "../src/lib/news/fix-entities";

repairArticleEntities()
  .then(async (n) => {
    console.log(`Notas reparadas: ${n}.`);
    await db.$disconnect();
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
