import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

/**
 * Cache en disco de las fotos de la galeria.
 * Wikimedia limita (429) las cargas masivas directas desde el navegador, por eso cada foto se descarga
 * una sola vez, de a una y con pausa, y luego se sirve desde nuestro servidor.
 * Si el origen pide esperar (Retry-After), se pausan todas las descargas hasta que pase ese tiempo.
 */

// En Vercel solo /tmp es escribible; en local se usa .cache del proyecto
const DIR = path.join(process.env.VERCEL ? tmpdir() : path.join(process.cwd(), ".cache"), "photos");
const UA = "VialFanSite/1.0 (sitio de hinchas de Arturo Fernandez Vial)";
const MAX_BYTES = 8 * 1024 * 1024;
const GAP_MS = 400;
const MAX_BLOCK_MS = 15 * 60_000;

type Meta = { contentType: string };
export type CachedPhoto = { data: Buffer; contentType: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const binPath = (key: string) => path.join(DIR, `${key}.bin`);

let queue: Promise<unknown> = Promise.resolve();
let blockedUntil = 0;
let warming = false;
const inflight = new Map<string, Promise<CachedPhoto>>();

export async function isCached(key: string): Promise<boolean> {
  try {
    await access(binPath(key));
    return true;
  } catch {
    return false;
  }
}

async function readCached(key: string): Promise<CachedPhoto | null> {
  try {
    const [data, meta] = await Promise.all([
      readFile(binPath(key)),
      readFile(path.join(DIR, `${key}.json`), "utf8"),
    ]);
    return { data, contentType: (JSON.parse(meta) as Meta).contentType };
  } catch {
    return null;
  }
}

async function download(origin: string): Promise<CachedPhoto> {
  if (Date.now() < blockedUntil) throw new Error("Origen en pausa por limite de peticiones");
  const res = await fetch(origin, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30000) });
  if (res.status === 429) {
    const wait = Math.min((Number(res.headers.get("retry-after")) || 60) * 1000, MAX_BLOCK_MS);
    blockedUntil = Date.now() + wait;
    throw new Error("Limite de peticiones del origen");
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const contentType = res.headers.get("content-type")?.split(";")[0] ?? "";
  if (!/^image\/(jpeg|png|webp)$/.test(contentType)) throw new Error(`Tipo no permitido: ${contentType}`);
  const data = Buffer.from(await res.arrayBuffer());
  if (data.length > MAX_BYTES) throw new Error("Imagen demasiado grande");
  return { data, contentType };
}

/** Devuelve la foto desde disco o la descarga (en cola, una a la vez). */
export function getCachedPhoto(key: string, origin: string): Promise<CachedPhoto> {
  const running = inflight.get(key);
  if (running) return running;

  const job = (async () => {
    const hit = await readCached(key);
    if (hit) return hit;

    const result = queue.then(async () => {
      try {
        const photo = await download(origin);
        try {
          await mkdir(DIR, { recursive: true });
          await Promise.all([
            writeFile(binPath(key), photo.data),
            writeFile(path.join(DIR, `${key}.json`), JSON.stringify({ contentType: photo.contentType } satisfies Meta)),
          ]);
        } catch {
          /* el cache es opcional: si no se puede escribir, igual se sirve la foto */
        }
        return photo;
      } finally {
        await sleep(GAP_MS);
      }
    });
    queue = result.catch(() => undefined);
    return result;
  })().finally(() => inflight.delete(key));

  inflight.set(key, job);
  return job;
}

/** Descarga en segundo plano las fotos que faltan, de a una. Respeta las pausas del origen. */
export async function warmCache(items: { key: string; origin: string }[]): Promise<void> {
  if (warming) return;
  warming = true;
  try {
    for (const it of items) {
      if (await isCached(it.key)) continue;
      const wait = blockedUntil - Date.now();
      if (wait > 0) await sleep(wait + 1000);
      await getCachedPhoto(it.key, it.origin).catch(() => undefined);
    }
  } finally {
    warming = false;
  }
}
