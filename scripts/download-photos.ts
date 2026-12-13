/**
 * Descarga las imágenes listadas en scripts/photo-links.txt a public/Vial/.
 * Uso: npx tsx scripts/download-photos.ts
 */
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const OUT = path.join(process.cwd(), "public", "Vial");
const LIST = path.join(process.cwd(), "scripts", "photo-links.txt");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36";
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  const urls = (await fs.readFile(LIST, "utf8"))
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));

  const existing = new Set(await fs.readdir(OUT));
  let added = 0;
  for (const url of urls) {
    const id = createHash("sha1").update(url).digest("hex").slice(0, 10);
    if ([...existing].some((f) => f.startsWith(`web-${id}.`))) {
      console.log("YA   ", url);
      continue;
    }
    try {
      const res = await fetch(url, { headers: { "user-agent": UA } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ext = TYPES[(res.headers.get("content-type") ?? "").split(";")[0]];
      if (!ext) throw new Error("no es una imagen");
      await fs.writeFile(path.join(OUT, `web-${id}.${ext}`), Buffer.from(await res.arrayBuffer()));
      added++;
      console.log("OK   ", url);
    } catch (e) {
      console.log("FALLÓ", url, (e as Error).message);
    }
  }
  console.log(`${added} nuevas`);
}
main();
