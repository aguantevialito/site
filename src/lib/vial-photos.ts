import { promises as fs } from "node:fs";
import path from "node:path";

export type VialPhoto = { src: string; alt: string; caption?: string };

const DIR = path.join(process.cwd(), "public", "Vial");
const EXT = /\.(jpe?g|png|webp|avif)$/i;

/** "Fernández_Vial,_Los_Sports,_1925-07-24_(124).jpg" -> "Fernández Vial, Los Sports, 24-07-1925". Las numeradas no llevan texto. */
function captionFrom(file: string): string | undefined {
  const base = file.replace(EXT, "");
  if (/^[\d\-_ ()]+$/.test(base) || /^web-/.test(base)) return undefined;
  return base
    .replace(/_/g, " ")
    .replace(/\s*\(\d+\)\s*$/, "")
    .replace(/(\d{4})-(\d{2})-(\d{2})/, "$3-$2-$1")
    .trim();
}

/** Lista las fotos de public/Vial (carpeta local). Para agregar fotos basta con copiarlas ahí. */
export async function getVialPhotos(): Promise<VialPhoto[]> {
  let files: string[] = [];
  try {
    files = (await fs.readdir(DIR)).filter((f) => EXT.test(f));
  } catch {
    return [];
  }
  files.sort((a, b) => a.localeCompare(b, "es", { numeric: true }));
  return files.map((f) => {
    const caption = captionFrom(f);
    return {
      src: `/Vial/${encodeURIComponent(f)}`,
      alt: caption ? `${caption}` : "Foto de Arturo Fernández Vial",
      caption,
    };
  });
}
