/**
 * PostgreSQL local para desarrollo (sin Docker ni instalador). Deja el servidor corriendo hasta Ctrl+C.
 * Datos en .cache/pgdata. Conexion: postgresql://postgres:postgres@localhost:5432/vial
 *
 * Uso: npm run db:local
 */
import fs from "node:fs";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";

const DB = "vial";
const dataDir = path.resolve(".cache/pgdata");
const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "postgres",
  password: "postgres",
  port: 5432,
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
});

async function main() {
  const fresh = !fs.existsSync(path.join(dataDir, "PG_VERSION"));
  if (fresh) await pg.initialise();
  await pg.start();
  if (fresh) await pg.createDatabase(DB);
  console.log(`\nPostgreSQL listo: postgresql://postgres:postgres@localhost:5432/${DB}?schema=public\nCtrl+C para detener.`);

  const stop = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  setInterval(() => undefined, 1 << 30);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
