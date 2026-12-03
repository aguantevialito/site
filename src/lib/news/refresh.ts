import { db } from "@/lib/db";
import { runIngest } from "./pipeline";

/**
 * Actualizacion de noticias al visitar el sitio (sin reloj ni procesos en segundo plano).
 *
 * Cuando alguien abre la home o /noticias:
 *  - Si la ultima actualizacion tiene menos de NEWS_REFRESH_MINUTES (15 por defecto): no se hace nada.
 *  - Si es mas antigua: ese visitante dispara la actualizacion. Un solo proceso a la vez aunque entren varios
 *    usuarios (el estado vive en la base de datos y se "reserva" de forma atomica).
 *  - Si pasaron mas de NEWS_WAIT_AFTER_HOURS (2 por defecto) desde la ultima, ese primer visitante espera hasta
 *    MAX_WAIT_MS por las noticias nuevas. Con una actualizacion mas reciente, la pagina se muestra al instante
 *    y las noticias nuevas aparecen en la siguiente visita.
 */

const STALE_MS = (Number(process.env.NEWS_REFRESH_MINUTES) || 15) * 60_000;
const WAIT_AFTER_MS = (Number(process.env.NEWS_WAIT_AFTER_HOURS) || 2) * 3600_000;
const MAX_WAIT_MS = 12_000;
/** Si una actualizacion "en curso" lleva mas de esto, se considera caida y otra puede tomar su lugar. */
const LOCK_TIMEOUT_MS = 10 * 60_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let inflight: Promise<void> | null = null;

async function claim(now: number): Promise<boolean> {
  await db.ingestState.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  const before = new Date(now - LOCK_TIMEOUT_MS);
  // Solo uno gana: la fila se actualiza si no hay una actualizacion en curso (iniciada y sin terminar) o si esta vencida
  const r = await db.$executeRaw`
    UPDATE "IngestState" SET "startedAt" = ${new Date(now)}
    WHERE "id" = 1
      AND ("startedAt" IS NULL OR "finishedAt" IS NOT NULL AND "finishedAt" >= "startedAt" OR "startedAt" < ${before})`;
  return r === 1;
}

async function run(): Promise<void> {
  try {
    const r = await runIngest();
    const summary = `encontradas ${r.found}, nuevas ${r.created}, actualizadas ${r.upgraded}, repetidas ${r.duplicates}, publicadas ${r.published}, errores ${r.errors.length}`;
    await db.ingestState.update({ where: { id: 1 }, data: { finishedAt: new Date(), summary } });
    console.log(`[news] actualizacion por visita: ${summary}`);
  } catch (e) {
    // aunque falle, se marca como terminada para reintentar recien al vencer el plazo y no en cada visita
    await db.ingestState.update({ where: { id: 1 }, data: { finishedAt: new Date(), summary: `error: ${(e as Error).message}`.slice(0, 200) } }).catch(() => undefined);
    console.error("[news] error en la actualizacion", e);
  } finally {
    inflight = null;
  }
}

export async function refreshNewsIfStale(): Promise<void> {
  try {
    const now = Date.now();
    const state = await db.ingestState.findUnique({ where: { id: 1 } });
    const lastDone = state?.finishedAt?.getTime() ?? 0;
    const age = now - lastDone;

    if (inflight) {
      // ya hay una en este proceso: quien llega tras una pausa larga espera igual que el primero
      if (age > WAIT_AFTER_MS) await Promise.race([inflight, sleep(MAX_WAIT_MS)]);
      return;
    }
    if (age < STALE_MS) return;
    if (!(await claim(now))) return; // otro visitante (u otro proceso) ya la inicio

    inflight = run();
    if (age > WAIT_AFTER_MS) await Promise.race([inflight, sleep(MAX_WAIT_MS)]);
  } catch (e) {
    // la actualizacion nunca debe impedir que la pagina cargue
    console.error("[news] no se pudo comprobar la actualizacion", e);
  }
}
