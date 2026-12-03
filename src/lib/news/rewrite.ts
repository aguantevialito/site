import OpenAI from "openai";
import { truncate } from "./text";

export type Rewritten = {
  title: string;
  excerpt: string;
  body: string;
  metaDescription: string;
  keywords: string[];
  category: string;
  aiGenerated: boolean;
};

export const CATEGORIES = [
  "Primer equipo",
  "Resultados",
  "Fichajes",
  "Club",
  "Femenino",
  "Fútbol joven",
  "Hinchas",
  "General",
] as const;

const SYSTEM = `Eres periodista deportivo chileno del sitio de hinchas de Arturo Fernández Vial.
Tu trabajo es que el lector se informe SIN tener que abrir la nota original: resumes lo importante y lo expones en el sitio.
Reglas estrictas:
- Usa SOLO hechos presentes en los datos. No inventes cifras, citas, nombres, fechas ni resultados.
- Mantén nombres propios y resultados deportivos tal como aparecen.
- Redacta con palabras propias; no copies frases del original.
- Responde: qué pasó, quién está involucrado, cuándo, por qué y qué viene después (solo lo que el texto diga).
- Nunca invites a abrir el enlace ni uses frases como "lee más", "descubre", "no te lo pierdas", "revisa la nota". Tampoco dejes intriga: di el dato.
- "title": informativo, con el hecho central dicho de forma explícita (sin gancho ni titular incompleto), distinto al original, máximo 100 caracteres.
- "excerpt": bajada con el dato más importante, máximo 160 caracteres.
- "body": resumen de 2 a 4 párrafos breves separados por "\\n\\n" con el contexto clave. Si el texto es corto, haz menos párrafos sin rellenar.
- "metaDescription": máximo 155 caracteres.
- "keywords": entre 4 y 8 palabras clave.
- "category": una de: ${CATEGORIES.join(", ")}.
Responde solo con JSON con esas claves.`;

export type RewriteInput = {
  title: string;
  snippet: string;
  sourceName: string;
  /** Texto de la nota leido en el sitio del medio (si se pudo). */
  text?: string;
  /** Descripcion que declara el medio. */
  description?: string | null;
};

export async function rewriteArticle(input: RewriteInput): Promise<Rewritten> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return fallback(input);

  const client = new OpenAI({ apiKey: key });
  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: [
          `Medio: ${input.sourceName}`,
          `Titular original: ${input.title}`,
          input.description ? `Descripción del medio: ${input.description}` : "",
          `Extracto: ${input.snippet || "(sin extracto)"}`,
          input.text ? `Texto de la nota:\n${input.text}` : "Texto de la nota: (no disponible; resume solo con los datos anteriores sin inventar)",
        ]
          .filter(Boolean)
          .join("\n"),
      },
    ],
  });
  const json = JSON.parse(completion.choices[0]?.message?.content ?? "{}");

  const category = CATEGORIES.includes(json.category) ? json.category : "General";
  const title = truncate(String(json.title ?? "").trim(), 100);
  if (!title || title.toLowerCase() === input.title.toLowerCase()) {
    throw new Error("La IA devolvio un titular vacio o identico al original");
  }
  return {
    title,
    excerpt: truncate(String(json.excerpt ?? "").trim(), 160),
    body: String(json.body ?? "").trim(),
    metaDescription: truncate(String(json.metaDescription ?? json.excerpt ?? "").trim(), 155),
    keywords: Array.isArray(json.keywords) ? json.keywords.map(String).slice(0, 8) : [],
    category,
    aiGenerated: true,
  };
}

/** Parte un texto en oraciones. */
function sentencesOf(text: string): string[] {
  return text
    .replace(/\s*[•·▪‣]\s*/g, "\n")
    .split("\n")
    .flatMap((part) => part.replace(/\s+/g, " ").split(/(?<=[.!?…])\s+(?=[A-ZÁÉÍÓÚÑ¿¡"“«])/))
    .map((s) => s.trim())
    .filter((s) => s.length >= 25);
}

/** Corta en el limite de una palabra, sin puntos suspensivos. */
function cutWords(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(" ") > max * 0.6 ? cut.lastIndexOf(" ") : max).trimEnd();
}

/**
 * Modo sin IA: arma el resumen con las primeras oraciones informativas del texto de la nota
 * (nunca solo el titular). Para una redaccion propia, configura OPENAI_API_KEY.
 */
function fallback(input: RewriteInput): Rewritten {
  const title = cutWords(input.title, 110);
  const snip = input.snippet.replace(/\s*(\.\.\.)?\s*Read More\.*$/i, "").replace(/\s+/g, " ").trim();
  const titleKey = input.title.toLowerCase().slice(0, 40);
  const source = [input.text, input.description, snip].find((s) => s && s.length >= 80) ?? "";
  const sentences = sentencesOf(source).filter((s) => !s.toLowerCase().startsWith(titleKey));

  if (sentences.length === 0) {
    const useful = snip.length >= 40 && !snip.toLowerCase().startsWith(titleKey);
    return {
      title,
      excerpt: useful ? truncate(snip, 160) : truncate(`Según ${input.sourceName}: ${input.title}`, 160),
      body: useful ? `${input.title}.\n\n${snip}` : `${input.title}.`,
      metaDescription: truncate(useful ? snip : input.title, 155),
      keywords: ["Arturo Fernández Vial", "Vial", "fútbol chileno"],
      category: "General",
      aiGenerated: false,
    };
  }

  // Resumen: hasta ~800 caracteres, en parrafos de 2 oraciones
  const picked: string[] = [];
  let len = 0;
  for (const s of sentences) {
    if (len + s.length > 800 && picked.length >= 2) break;
    picked.push(s);
    len += s.length;
    if (picked.length >= 6) break;
  }
  // la bajada ya dice la primera oracion: el cuerpo continua desde la segunda
  const rest = picked.length > 1 ? picked.slice(1) : picked;
  const paragraphs: string[] = [];
  for (let i = 0; i < rest.length; i += 2) paragraphs.push(rest.slice(i, i + 2).join(" "));

  return {
    title,
    excerpt: truncate(picked[0], 160),
    body: paragraphs.join("\n\n"),
    metaDescription: truncate(picked.slice(0, 2).join(" "), 155),
    keywords: ["Arturo Fernández Vial", "Vial", "fútbol chileno"],
    category: "General",
    aiGenerated: false,
  };
}