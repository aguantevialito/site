import { parseDateFlexible } from "./dates";
import { stripHtml } from "./text";

export type PageMeta = {
  image: string | null;
  description: string | null;
  /** Todas las fechas de publicacion que declara la pagina (metadatos, JSON-LD, etiqueta visible). Pueden discrepar. */
  publishedCandidates: Date[];
};

const UA = "Mozilla/5.0 (compatible; VialBot/1.0; +sitio de hinchas)";

/** Dominio base (ultimos 2 o 3 labels) para comprobar que la pagina es del mismo medio que el feed. */
export function baseDomain(host: string): string {
  const parts = host.replace(/^www\./, "").toLowerCase().split(".");
  const cc = ["cl", "ar", "pe", "co", "uk", "mx"];
  const take = parts.length >= 3 && ["com", "co", "org", "net"].includes(parts[parts.length - 2]) && cc.includes(parts[parts.length - 1]) ? 3 : 2;
  return parts.slice(-take).join(".");
}

export function sameSite(url: string, feedUrl: string): boolean {
  try {
    const a = new URL(url);
    const b = new URL(feedUrl);
    return (a.protocol === "https:" || a.protocol === "http:") && baseDomain(a.hostname) === baseDomain(b.hostname);
  } catch {
    return false;
  }
}

const decodeEntities = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));

/** Valor de una etiqueta <meta> sin importar el orden de sus atributos. */
function metaContent(html: string, key: string, attr: "property" | "name" | "itemprop" = "property"): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const k = tag.match(new RegExp(`${attr}\\s*=\\s*["']${key}["']`, "i"));
    if (!k) continue;
    const c = tag.match(/content\s*=\s*"([^"]*)"/i) ?? tag.match(/content\s*=\s*'([^']*)'/i);
    if (c?.[1]) return decodeEntities(c[1]).trim();
  }
  return null;
}

/** Lee la pagina de la nota y extrae imagen principal, descripcion y fecha de publicacion declaradas por el medio. */
export async function fetchPageMeta(url: string): Promise<PageMeta | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/html" },
      redirect: "follow",
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) return null;
    const html = (await res.text()).slice(0, 900_000);

    const rawImage = metaContent(html, "og:image") ?? metaContent(html, "twitter:image", "name");
    let image: string | null = null;
    if (rawImage) {
      try {
        const abs = new URL(rawImage, res.url);
        if (abs.protocol === "https:") image = abs.toString();
      } catch {}
    }

    const description = metaContent(html, "og:description") ?? metaContent(html, "description", "name");

    // Un solo metadato puede estar mal (hay medios con +1 h de error en article:published_time).
    // Se reunen todas las senales de la pagina para contrastarlas con el feed.
    const raws: string[] = [];
    const og = metaContent(html, "article:published_time");
    if (og) raws.push(og);
    for (const m of html.matchAll(/<meta[^>]+itemprop=["']datePublished["'][^>]*>/gi)) {
      const v = m[0].match(/content=["']([^"']+)/i)?.[1];
      if (v) raws.push(v);
      if (raws.length > 4) break;
    }
    for (const m of html.matchAll(/"datePublished"\s*:\s*"([^"]+)"/g)) {
      raws.push(m[1]);
      if (raws.length > 8) break;
    }
    const timeTag = html.match(/<time[^>]+datetime=["']([^"']+)["']/i)?.[1];
    if (timeTag) raws.push(timeTag);

    const seen = new Set<number>();
    const publishedCandidates: Date[] = [];
    for (const r of raws) {
      const d = parseDateFlexible(r);
      if (d && !seen.has(d.getTime())) {
        seen.add(d.getTime());
        publishedCandidates.push(d);
      }
    }

    return {
      image,
      description: description ? stripHtml(description).slice(0, 600) : null,
      publishedCandidates,
    };
  } catch {
    return null;
  }
}
