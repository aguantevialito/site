/**
 * Descarga las imágenes de camisetas de src/lib/kits.ts a public/camisetas/
 * (tamaño completo, redimensionadas a 900 px en WebP). Uso: npx tsx scripts/download-kits.ts
 */
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { KITS } from "../src/lib/kits";

const OUT = path.join(process.cwd(), "public", "camisetas");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36";

/** Miniatura de oldfootballshirts -> imagen a tamaño completo. */
const full = (url: string) => url.replace("/thumbs/", "/").replace(/_110x110x1\.jpg$/, ".jpg");

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  let ok = 0;
  for (const k of KITS) {
    const file = k.local;
    const dest = path.join(OUT, file);
    try {
      await fs.access(dest);
      ok++;
      continue;
    } catch {}
    try {
      const res = await fetch(full(k.img), { headers: { "user-agent": UA } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await sharp(buf).resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toFile(dest);
      ok++;
      console.log("OK  ", file);
    } catch (e) {
      console.log("FAIL", file, (e as Error).message);
    }
  }
  console.log(`${ok}/${KITS.length}`);
}
main();
