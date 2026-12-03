/**
 * Lee el texto de una nota en el sitio del medio para poder resumirla.
 * - Los enlaces de Google News son intermedios: primero se resuelve la URL real del medio.
 * - Del HTML se toman los parrafos del contenido principal (sin menus, anuncios ni comentarios).
 * El texto se usa solo para redactar el resumen; no se guarda ni se muestra completo.
 */

const UA = "Mozilla/5.0 (compatible; VialBot/1.0; +sitio de hinchas)";
const MAX_HTML = 1_200_000;
const MAX_TEXT = 6000;

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&hellip;/g, "…")
    .replace(/&[a-z]+;/gi, " ");

// ------------------------------------------------------------------ enlaces de Google News

export function isGoogleNewsUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.hostname === "news.google.com" && /\/articles\/[^/]+/.test(u.pathname);
  } catch {
    return false;
  }
}

/** Resuelve el enlace de Google News a la URL del medio. Devuelve null si no se puede. */
export async function resolveGoogleNewsUrl(url: string): Promise<string | null> {
  try {
    const id = new URL(url).pathname.split("/").pop() ?? "";
    if (!id) return null;

    // Formato antiguo: la URL va dentro del identificador codificado
    const decoded = Buffer.from(id.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("latin1");
    const direct = decoded.match(/https?:\/\/[\x21-\x7e]+/)?.[0];
    if (direct && !decoded.startsWith("\x08\x13\x22AU_yqL")) return direct;

    // Formato nuevo: hay que pedirselo a Google
    const page = await fetch(`https://news.google.com/rss/articles/${id}`, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(10000),
    });
    const html = await page.text();
    const sg = html.match(/data-n-a-sg="([^"]+)"/)?.[1];
    const ts = html.match(/data-n-a-ts="([^"]+)"/)?.[1];
    if (!sg || !ts) return null;

    const inner = JSON.stringify([
      "garturlreq",
      [["X", "X", ["X", "X"], null, null, 1, 1, "US:en", null, 1, null, null, null, null, null, 0, 1], "X", "X", 1, [1, 1, 1], 1, 1, null, 0, 0, null, 0],
      id,
      Number(ts),
      sg,
    ]);
    const body = new URLSearchParams({ "f.req": JSON.stringify([[["Fbv4je", inner, null, "generic"]]]) });
    const res = await fetch("https://news.google.com/_/DotsSplashUi/data/batchexecute", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "User-Agent": UA },
      body,
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const raw = await res.text();
    const chunk = raw.split("\n\n")[1];
    const parsed = JSON.parse(chunk);
    const payload = JSON.parse(parsed[0][2]);
    const out = payload?.[1];
    return typeof out === "string" && /^https?:\/\//.test(out) ? out : null;
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------ extraccion de texto

/** Quita bloques que nunca son contenido de la nota. */
function cleanHtml(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|iframe|form|nav|header|footer|aside|figure|button|select)\b[\s\S]*?<\/\1>/gi, " ");
}

const BOILERPLATE =
  /(suscr[ií]bete|newsletter|todos los derechos|derechos reservados|pol[ií]tica de privacidad|t[eé]rminos y condiciones|s[ií]guenos en|compartir en|lee tambi[eé]n|te puede interesar|publicidad|cookies|haz clic|whatsapp|inscr[ií]bete|env[ií]a tu|comentarios?$)/i;

function paragraphsOf(fragment: string): string[] {
  const out: string[] = [];
  for (const m of fragment.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const t = decode(m[1].replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
    if (t.length < 50) continue;
    if (BOILERPLATE.test(t)) continue;
    out.push(t);
  }
  return out;
}

/** Parrafos del contenido principal: prefiere <article>; si no, el bloque con mas texto en <p>. */
export function extractParagraphs(html: string): string[] {
  const clean = cleanHtml(html);
  const articles = [...clean.matchAll(/<article\b[\s\S]*?<\/article>/gi)].map((m) => paragraphsOf(m[0]));
  let best = articles.sort((a, b) => b.join("").length - a.join("").length)[0] ?? [];
  if (best.join("").length < 300) best = paragraphsOf(clean);
  const seen = new Set<string>();
  return best.filter((p) => (seen.has(p) ? false : (seen.add(p), true)));
}

function metaDescription(html: string): string | null {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if (!/(property|name)\s*=\s*["'](og:description|description)["']/i.test(tag)) continue;
    const c = tag.match(/content\s*=\s*"([^"]*)"/i) ?? tag.match(/content\s*=\s*'([^']*)'/i);
    if (c?.[1]) return decode(c[1]).trim();
  }
  return null;
}

export type ArticleText = {
  /** URL real de la nota en el medio. */
  url: string;
  /** Descripcion declarada por el medio. */
  description: string | null;
  /** Texto del cuerpo (parrafos unidos), acotado. Vacio si no se pudo leer. */
  text: string;
};

/** Descarga y extrae el texto de la nota. Devuelve null si no se pudo leer. */
export async function fetchArticleText(url: string): Promise<ArticleText | null> {
  try {
    let target = url;
    if (isGoogleNewsUrl(url)) {
      // Google limita las consultas seguidas: un reintento tras una pausa corta
      let real = await resolveGoogleNewsUrl(url);
      if (!real) {
        await new Promise((r) => setTimeout(r, 1500));
        real = await resolveGoogleNewsUrl(url);
      }
      if (!real) return null;
      target = real;
    }
    const u = new URL(target);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(u.hostname) || u.hostname.endsWith(".local")) return null;

    const res = await fetch(target, {
      headers: { "User-Agent": UA, Accept: "text/html", "Accept-Language": "es-CL,es;q=0.9" },
      redirect: "follow",
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) return null;
    const html = (await res.text()).slice(0, MAX_HTML);

    const paragraphs = extractParagraphs(html);
    let text = "";
    for (const p of paragraphs) {
      if (text.length + p.length > MAX_TEXT) break;
      text += (text ? "\n\n" : "") + p;
    }
    return { url: res.url || target, description: metaDescription(html), text };
  } catch {
    return null;
  }
}
