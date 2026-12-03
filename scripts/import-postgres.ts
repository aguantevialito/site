/**
 * Importa prisma/export/sqlite-export.json a PostgreSQL (DATABASE_URL / DIRECT_URL).
 * Es idempotente: las filas que ya existen (misma clave primaria o unica) se omiten.
 *
 * Uso:  npm run db:import
 *       npm run db:import -- ruta/al/export.json
 */
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL || process.env.DATABASE_URL });

type Row = Record<string, unknown>;

const DATE_FIELDS: Record<string, string[]> = {
  User: ["createdAt"],
  SocialPage: ["updatedAt"],
  Video: ["createdAt"],
  Article: ["originalPublishedAt", "publishedAt", "createdAt"],
  Thread: ["createdAt", "lastPostAt"],
  Post: ["createdAt"],
  IngestState: ["startedAt", "finishedAt"],
};

const revive = (table: string, rows: Row[]): Row[] =>
  rows.map((r) => {
    const row = { ...r };
    for (const k of DATE_FIELDS[table]) {
      if (row[k] !== null && row[k] !== undefined) row[k] = new Date(row[k] as string);
    }
    return row;
  });

async function insert(table: string, rows: Row[], fn: (data: Row[]) => Promise<{ count: number }>) {
  const data = revive(table, rows);
  let inserted = 0;
  for (let i = 0; i < data.length; i += 200) inserted += (await fn(data.slice(i, i + 200))).count;
  console.log(`${table.padEnd(12)} origen ${rows.length}, insertadas ${inserted}, ya existian ${rows.length - inserted}`);
}

async function main() {
  const file = path.resolve(process.argv[2] ?? "prisma/export/sqlite-export.json");
  if (!fs.existsSync(file)) throw new Error(`No existe ${file}. Ejecuta antes: npm run db:export`);
  const data = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, Row[]>;

  // Padres antes que hijos por las claves foraneas: User -> Thread -> Post
  /* eslint-disable @typescript-eslint/no-explicit-any */
  await insert("User", data.User ?? [], (d) => db.user.createMany({ data: d as any, skipDuplicates: true }));
  await insert("SocialPage", data.SocialPage ?? [], (d) => db.socialPage.createMany({ data: d as any, skipDuplicates: true }));
  await insert("Video", data.Video ?? [], (d) => db.video.createMany({ data: d as any, skipDuplicates: true }));
  await insert("Article", data.Article ?? [], (d) => db.article.createMany({ data: d as any, skipDuplicates: true }));
  await insert("Thread", data.Thread ?? [], (d) => db.thread.createMany({ data: d as any, skipDuplicates: true }));
  await insert("Post", data.Post ?? [], (d) => db.post.createMany({ data: d as any, skipDuplicates: true }));
  await insert("IngestState", data.IngestState ?? [], (d) => db.ingestState.createMany({ data: d as any, skipDuplicates: true }));

  // Verificacion de conteos
  console.log("\nVerificacion (origen vs PostgreSQL):");
  const counts: Record<string, number> = {
    User: await db.user.count(),
    SocialPage: await db.socialPage.count(),
    Video: await db.video.count(),
    Article: await db.article.count(),
    Thread: await db.thread.count(),
    Post: await db.post.count(),
    IngestState: await db.ingestState.count(),
  };
  let ok = true;
  for (const [t, n] of Object.entries(counts)) {
    const src = (data[t] ?? []).length;
    const flag = n >= src ? "OK" : "FALTAN FILAS";
    if (n < src) ok = false;
    console.log(`${t.padEnd(12)} ${src} -> ${n}  ${flag}`);
  }
  if (!ok) process.exitCode = 1;
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
