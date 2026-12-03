import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";

/**
 * Imagen principal de cada nota (la que el propio medio declara como og:image).
 * Se descarga una vez, se reduce a 1200 px de ancho (JPEG) y se sirve desde nuestro servidor con su credito.
 * Solo se descargan URLs que el sistema guardo al leer la pagina de la nota en un medio ya configurado.
 */

// En Vercel solo /tmp es escribible; en local se usa .cache del proyecto
const DIR = path.join(process.env.VERCEL ? tmpdir() : path.join(process.cwd(), ".cache"), "news-images");
const UA = "Mozilla/5.0 (compatible; VialBot/1.0; +sitio de hinchas)";
const MAX_BYTES = 12 * 1024 * 1024;
const MAX_PARALLEL = 4;

export type NewsImage = { data: Buffer; contentType: string };

/** Solo https hacia hosts publicos (no localhost ni redes privadas). */
export function isPublicHttpsUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return false;
    if (/^\[.*\]$/.test(h)) return false; // IPv6 literal
    if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return false; // IPv4 literal
    return true;
  } catch {
    return false;
  }
}

let active = 0;
const waiters: (() => void)[] = [];
async function slot<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= MAX_PARALLEL) await new Promise<void>((r) => waiters.push(r));
  active++;
  try {
    return await fn();
  } finally {
    active--;
    waiters.shift()?.();
  }
}

const inflight = new Map<string, Promise<NewsImage>>();

export function getNewsImage(url: string): Promise<NewsImage> {
  if (!isPublicHttpsUrl(url)) return Promise.reject(new Error("URL de imagen no permitida"));
  const key = createHash("sha1").update(url).digest("hex").slice(0, 24);
  const running = inflight.get(key);
  if (running) return running;

  const job = (async () => {
    const file = path.join(DIR, `${key}.jpg`);
    try {
      return { data: await readFile(file), contentType: "image/jpeg" };
    } catch {
      /* no esta en cache */
    }
    return slot(async () => {
      const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "image/*" }, redirect: "follow", signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      // tras redirecciones, el destino tambien debe ser publico
      if (!isPublicHttpsUrl(res.url)) throw new Error("Redireccion no permitida");
      if (!(res.headers.get("content-type") ?? "").startsWith("image/")) throw new Error("No es una imagen");
      const raw = Buffer.from(await res.arrayBuffer());
      if (raw.length > MAX_BYTES) throw new Error("Imagen demasiado grande");
      const data = await sharp(raw).rotate().resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
      try {
        await mkdir(DIR, { recursive: true });
        await writeFile(file, data);
      } catch {
        /* el cache es opcional */
      }
      return { data, contentType: "image/jpeg" };
    });
  })().finally(() => inflight.delete(key));

  inflight.set(key, job);
  return job;
}
