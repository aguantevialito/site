import { normalizeTitle } from "./text";

/**
 * Parecido de contenido entre dos notas, de 0 a 1.
 *
 * Se compara el titular y el resumen/extracto disponible (no el texto completo del medio).
 * Pasos: se normaliza (minusculas, sin tildes), se quitan palabras vacias y el nombre del club
 * (aparece en todas y no aporta), y se reduce cada palabra a su raiz simple.
 * Luego se promedian dos medidas sobre el conjunto de palabras:
 *   - Jaccard: palabras compartidas / palabras totales de ambas notas.
 *   - Contencion: palabras compartidas / palabras de la nota mas corta (detecta que un texto
 *     esta casi contenido en el otro).
 * Con menos de 4 palabras utiles la contencion no es confiable y se usa solo Jaccard.
 */

/** 70 % por defecto. Se puede bajar con DUPLICATE_THRESHOLD en .env para agrupar notas que cuentan lo mismo con otras palabras. */
export const DUPLICATE_THRESHOLD = (() => {
  const v = Number(process.env.DUPLICATE_THRESHOLD);
  return v >= 0.3 && v <= 1 ? v : 0.7;
})();

const STOP = new Set(
  (
    "a al algo algun alguna ante aqui asi aun aunque bajo bien cada como con contra cual cuando de del desde donde dos el ella ellos en entre era eran es esa ese eso esta estan este esto fue fueron ha han hasta hay la las le les lo los mas me mi mucho muy ni no nos nuestro o otra otro para pero poco por porque que quien se sea segun ser si sido sin sobre son su sus tambien tanto te tiene tienen todo tras un una uno unos unas y ya " +
    // nombre del club y apodos: estan en casi todas las notas
    "fernandez vial arturo club deportivo almirante vialito aurinegro aurinegros aurinegra ferroviario ferroviarios corporacion maquinita " +
    // palabras de relleno periodistico
    "nuevo nueva tras ante luego ademas asi hoy ayer ultima ultimo noticia noticias segun"
  ).split(/\s+/),
);

/** Verbos y terminos que en el periodismo deportivo dicen lo mismo con distintas palabras. */
const SYNONYMS: Record<string, string> = {};
const GROUPS: Record<string, string> = {
  gana: "vence vencio derrota derroto gana gano supera supero doblega doblego bate bato golea goleo imponen impone impuso triunfa triunfo",
  sancion: "castiga castigo castigan suspende suspendio suspension sanciona sanciono sancionado sancionar penaliza penalizo",
  enfrenta: "chocara enfrentara medira jugara visitara recibira enfrentara enfrenta chocan",
  apela: "apelara apela apelo apelan recurre recurrira recurren reclama",
  ficha: "ficha ficho fichaje fichara refuerzo incorpora incorporo suma sumo contrata contrato",
  ascenso: "ascenso asciende ascendio ascender",
};
for (const [canon, words] of Object.entries(GROUPS)) for (const w of words.split(" ")) SYNONYMS[w] = canon;

/** Reduccion simple a raiz: quita plurales y terminaciones comunes. */
function stem(w: string): string {
  if (w.length > 5 && w.endsWith("ciones")) return w.slice(0, -6) + "cion";
  if (w.length > 4 && w.endsWith("es")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s")) return w.slice(0, -1);
  return w;
}

export function tokens(text: string): Set<string> {
  const out = new Set<string>();
  for (const w of normalizeTitle(text).split(" ")) {
    if (w.length < 3 || STOP.has(w) || (/^\d+$/.test(w) && w.length < 4)) continue;
    const s = SYNONYMS[w] ?? stem(w);
    if (s.length >= 3 && !STOP.has(s)) out.add(s);
  }
  return out;
}

export function similarity(a: string, b: string): number {
  const A = tokens(a);
  const B = tokens(b);
  if (A.size === 0 || B.size === 0) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  const union = A.size + B.size - inter;
  const jaccard = inter / union;
  if (Math.min(A.size, B.size) < 4) return jaccard;
  const containment = inter / Math.min(A.size, B.size);
  return (jaccard + containment) / 2;
}
