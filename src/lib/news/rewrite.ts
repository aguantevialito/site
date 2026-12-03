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
Reescribes noticias con redacción propia a partir de los datos entregados.
Reglas estrictas:
- Usa SOLO hechos presentes en los datos. No inventes cifras, citas, nombres ni resultados.
- Mantén nombres propios y resultados deportivos tal como aparecen.
- No copies frases del original. Redacta con palabras propias.
- "title": distinto al titular original, claro y SEO, máximo 80 caracteres.
- "excerpt": bajada introductoria, máximo 150 caracteres.
- "body": resumen periodístico de 1 a 3 párrafos breves separados por "\\n\\n".
- "metaDescription": máximo 155 caracteres.
- "keywords": entre 4 y 8 palabras clave.
- "category": una de: ${CATEGORIES.join(", ")}.
Responde solo con JSON con esas claves.`;

export async function rewriteArticle(input: {
  title: string;
  snippet: string;
  sourceName: string;
}): Promise<Rewritten> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return fallback(input);

  const client = new OpenAI({ apiKey: key });
  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    temperature: 0.4,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: `Medio: ${input.sourceName}\nTitular original: ${input.title}\nExtracto: ${input.snippet || "(sin extracto)"}`,
      },
    ],
  });
  const json = JSON.parse(completion.choices[0]?.message?.content ?? "{}");

  const category = CATEGORIES.includes(json.category) ? json.category : "General";
  const title = truncate(String(json.title ?? "").trim(), 80);
  if (!title || title.toLowerCase() === input.title.toLowerCase()) {
    throw new Error("La IA devolvio un titular vacio o identico al original");
  }
  return {
    title,
    excerpt: truncate(String(json.excerpt ?? "").trim(), 150),
    body: String(json.body ?? "").trim(),
    metaDescription: truncate(String(json.metaDescription ?? json.excerpt ?? "").trim(), 155),
    keywords: Array.isArray(json.keywords) ? json.keywords.map(String).slice(0, 8) : [],
    category,
    aiGenerated: true,
  };
}

/** Modo sin IA: publica el titular recortado con atribucion. */
function fallback(input: { title: string; snippet: string; sourceName: string }): Rewritten {
  const title = truncate(input.title, 80);
  // Descripcion que el propio medio publica para vista previa (si es distinta del titular)
  const snip = input.snippet.replace(/\s*(\.\.\.)?\s*Read More\.*$/i, "").replace(/\s+/g, " ").trim();
  const useful = snip.length >= 40 && !snip.toLowerCase().startsWith(input.title.toLowerCase().slice(0, 40));
  return {
    title,
    excerpt: useful ? truncate(snip, 150) : truncate(`Según ${input.sourceName}: ${input.title}`, 150),
    body: useful
      ? `${input.title}.\n\n${snip}\n\nInformación publicada por ${input.sourceName}.`
      : `${input.title}.\n\nInformación publicada por ${input.sourceName}.`,
    metaDescription: truncate(useful ? snip : input.title, 155),
    keywords: ["Arturo Fernández Vial", "Vial", "fútbol chileno"],
    category: "General",
    aiGenerated: false,
  };
}