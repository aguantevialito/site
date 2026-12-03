import { createHash } from "node:crypto";

export function stripHtml(s: string): string {
  return s
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeTitle(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const hashTitle = (title: string) =>
  createHash("sha1").update(normalizeTitle(title)).digest("hex");

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

export function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).trimEnd() + "…";
}

/**
 * Cuantas veces el texto nombra al CLUB (no a la palabra "vial" en general).
 * "Fernandez Vial", "Vialito", "Furia Guerrera" cuentan siempre. "Vial" suelto cuenta solo si va con mayuscula
 * y no forma parte de expresiones viales ("Seguridad Vial", "Red Vial") ni de un apellido ("Fernando Vial").
 * Asi se evitan notas sobre transito, puentes ferroviarios o caminos.
 */
const ROAD_WORDS = new Set(
  "seguridad educacion red eje infraestructura conectividad movilidad unidad direccion obras obra plan sistema control accidentes accidente cultura corredor via ruta senalizacion siniestralidad transito vialidad trazado nudo paso proyecto conservacion ministerio departamento division".split(" "),
);
const CLUB_PREFIX = new Set(["club", "deportivo", "arturo", "cd", "c.d.", "corporacion", "almirante", "el", "del", "al", "a", "de", "por", "con", "vs", "v/s", "y", "e", "ante", "contra", "sobre", "en", "para"]);

export function clubMentions(text: string): number {
  let n = 0;
  n += (text.match(/fern[aá]ndez\s+vial/gi) ?? []).length;
  n += (text.match(/\bvialit[oa]s?\b|\bvialin[oa]s?\b|furia\s+guerrera|m[aá]quina\s+aurinegra/gi) ?? []).length;
  // "Vial" suelto, con mayuscula, que no sea parte de "Fernandez Vial" (ya contado)
  for (const m of text.matchAll(/(^|[^\p{L}])Vial(?![\p{L}])/gu)) {
    const before = text.slice(0, (m.index ?? 0) + m[1].length).trimEnd();
    const prev = before.split(/\s+/).pop() ?? "";
    const prevNorm = normalizeTitle(prev);
    if (/^fernandez$/.test(prevNorm)) continue; // ya contado
    if (ROAD_WORDS.has(prevNorm)) continue; // "Seguridad Vial"
    // apellido: palabra anterior con mayuscula que no es del club ("Fernando Vial")
    if (/^\p{Lu}/u.test(prev) && !CLUB_PREFIX.has(prevNorm) && prev.length > 1 && !/[:.!?"“”¿¡«»(-]$/.test(prev)) continue;
    n++;
  }
  return n;
}

/**
 * Una nota solo se guarda si su titular o extracto habla del club. Google News y los feeds devuelven paginas
 * que mencionan "vial" por otros motivos (transito, caminos, puentes) y eso no debe entrar.
 */
export const isRelevant = (title: string, snippet = "") => clubMentions(`${title}. ${snippet}`) >= 1;