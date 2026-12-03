/**
 * Exporta prisma/dev.db (SQLite) a un JSON (prisma/export/sqlite-export.json).
 * Usa el modulo integrado node:sqlite (Node >= 22.5), sin dependencias nuevas.
 *
 * Uso:  npm run db:export
 *       npm run db:export -- ruta/a/otra.db
 */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

type Spec = { dates: string[]; bools: string[] };

// Orden de dependencias (padres antes que hijos). Debe coincidir con scripts/import-postgres.ts
export const TABLES: Record<string, Spec> = {
  User: { dates: ["createdAt"], bools: [] },
  SocialPage: { dates: ["updatedAt"], bools: [] },
  Video: { dates: ["createdAt"], bools: ["isShort"] },
  Article: {
    dates: ["originalPublishedAt", "publishedAt", "createdAt"],
    bools: ["aiGenerated", "featured", "dateVerified"],
  },
  Thread: { dates: ["createdAt", "lastPostAt"], bools: [] },
  Post: { dates: ["createdAt"], bools: [] },
  IngestState: { dates: ["startedAt", "finishedAt"], bools: [] },
};

/** SQLite guarda DateTime como entero (ms) con Prisma, pero tambien puede haber texto ISO. */
function toIso(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v === "number" || typeof v === "bigint") return new Date(Number(v)).toISOString();
  if (typeof v === "string") {
    const n = Number(v);
    const d = Number.isFinite(n) && v.trim() !== "" ? new Date(n) : new Date(v);
    if (Number.isNaN(d.getTime())) throw new Error(`Fecha invalida: ${v}`);
    return d.toISOString();
  }
  throw new Error(`Tipo de fecha no soportado: ${typeof v}`);
}

function main() {
  const dbPath = path.resolve(process.argv[2] ?? "prisma/dev.db");
  if (!fs.existsSync(dbPath)) throw new Error(`No existe ${dbPath}`);
  const sqlite = new DatabaseSync(dbPath, { readOnly: true });

  const out: Record<string, Record<string, unknown>[]> = {};
  for (const [table, spec] of Object.entries(TABLES)) {
    const rows = sqlite.prepare(`SELECT * FROM "${table}"`).all() as Record<string, unknown>[];
    out[table] = rows.map((r) => {
      const row: Record<string, unknown> = { ...r };
      for (const k of spec.dates) if (k in row) row[k] = toIso(row[k]);
      for (const k of spec.bools) if (k in row) row[k] = Number(row[k]) === 1;
      for (const [k, v] of Object.entries(row)) if (typeof v === "bigint") row[k] = Number(v);
      return row;
    });
    console.log(`${table.padEnd(12)} ${rows.length} filas`);
  }
  sqlite.close();

  const dir = path.resolve("prisma/export");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "sqlite-export.json");
  fs.writeFileSync(file, JSON.stringify(out, null, 2));
  console.log(`\nExportado a ${file}`);
}

main();
