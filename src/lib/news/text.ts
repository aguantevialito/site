import { createHash } from "node:crypto";

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ", quot: '"', apos: "'", lt: "<", gt: ">", ndash: "–", mdash: "—", hellip: "…",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»", iexcl: "¡", iquest: "¿",
  aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", uuml: "ü",
  Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Ntilde: "Ñ", Uuml: "Ü",
};

const fromCode = (n: number, raw: string) => {
  try {
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : raw;
  } catch {
    return raw;
  }
};

/** Convierte entidades HTML (&#8211;, &#x2013;, &ndash;, &amp;...) en su caracter. Una sola pasada, sin doble decodificado. */
export function decodeEntities(s: string): string {
  return s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z][a-z0-9]*));/gi, (raw, dec, hex, name) => {
    if (dec) return fromCode(Number(dec), raw);
    if (hex) return fromCode(parseInt(hex, 16), raw);
    if (name === "amp") return "&";
    return NAMED_ENTITIES[name] ?? raw;
  });
}

export function stripHtml(s: string): string {
  // Primero se quitan las etiquetas y despues se decodifica, para que "&lt;b&gt;" no se convierta en una etiqueta real
  let out = decodeEntities(s.replace(/<[^>]*>/g, " "));
  // Algunos feeds llegan con doble codificado ("&amp;#8211;"): si quedaron entidades numericas, se decodifican otra vez
  if (/&#(?:\d+|x[0-9a-f]+);/i.test(out)) out = decodeEntities(out);
  return out.replace(/\s+/g, " ").trim();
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