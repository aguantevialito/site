import { XMLParser } from "fast-xml-parser";
import { isDateOnly, parseDate } from "./dates";
import { feedUrl, type DirectFeed, type NewsSitemap, type NewsSource } from "./sources";
import { stripHtml } from "./text";

export type RawItem = {
  sourceName: string;
  sourceKind: "google" | "feed" | "sitemap";
  url: string;
  title: string;
  snippet: string;
  /** Fecha que declara la fuente. Puede ser null si no es valida; entonces se intenta con la pagina. */
  publishedAt: Date | null;
  imageUrl?: string | null;
  /** Texto extra del feed (contenido completo) solo para decidir relevancia; no se guarda. */
  content?: string;
  /** URL del feed o mapa de origen (para comprobar que la pagina es del mismo medio). */
  origin?: string;
};

const parser = new XMLParser({ ignoreAttributes: false, textNodeName: "#text", cdataPropName: false });
const UA = "Mozilla/5.0 (compatible; VialBot/1.0)";

const text = (v: unknown): string => {
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && "#text" in v) return String((v as Record<string, unknown>)["#text"]);
  return "";
};

const asArray = <T,>(v: T | T[] | undefined): T[] => (Array.isArray(v) ? v : v ? [v] : []);

async function getXml(url: string, name: string) {
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  return parser.parse(await res.text());
}

// ---------------------------------------------------------------- Google News (fecha NO verificable)
export async function fetchSource(source: NewsSource): Promise<RawItem[]> {
  const xml = await getXml(feedUrl(source), source.name);
  const items = asArray<Record<string, unknown>>(xml?.rss?.channel?.item);

  return items.flatMap((it) => {
    const link = text(it.link);
    const fullTitle = stripHtml(text(it.title));
    if (!link || !fullTitle) return [];
    // Google News formatea los titulos como "Titular - Medio"
    const idx = fullTitle.lastIndexOf(" - ");
    const title = idx > 0 ? fullTitle.slice(0, idx) : fullTitle;
    const outlet = idx > 0 ? fullTitle.slice(idx + 3) : source.name;
    const desc = stripHtml(text(it.description));
    return [
      {
        sourceName: outlet || source.name,
        sourceKind: "google" as const,
        url: link,
        title,
        // la descripcion de Google solo repite el titular y el medio
        snippet: desc && !desc.startsWith(title) ? desc : "",
        publishedAt: parseDate(it.pubDate),
      },
    ];
  });
}

// ---------------------------------------------------------------- Feeds RSS/Atom de medios (fecha del medio)
function feedImage(it: Record<string, unknown>): string | null {
  const media = it["media:content"] ?? it["media:thumbnail"];
  const m = asArray<Record<string, unknown>>(media as never)[0];
  const candidates = [
    m?.["@_url"],
    (it.enclosure as Record<string, unknown> | undefined)?.["@_url"],
    String(it["content:encoded"] ?? it.description ?? "").match(/<img[^>]+src=["']([^"']+)/i)?.[1],
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.startsWith("https://")) return c;
  }
  return null;
}

export async function fetchDirectFeed(feed: DirectFeed): Promise<RawItem[]> {
  const xml = await getXml(feed.url, feed.name);
  const items = asArray<Record<string, unknown>>(xml?.rss?.channel?.item ?? xml?.feed?.entry);

  return items.flatMap((it) => {
    const linkField = it.link as unknown;
    const link =
      typeof linkField === "string"
        ? linkField
        : Array.isArray(linkField)
          ? String((linkField.find((l) => (l as Record<string, unknown>)["@_rel"] !== "self") as Record<string, unknown> | undefined)?.["@_href"] ?? "")
          : linkField && typeof linkField === "object" && "@_href" in (linkField as object)
            ? String((linkField as Record<string, unknown>)["@_href"])
            : text(linkField);
    const title = stripHtml(text(it.title));
    if (!link || !title) return [];
    const snippet = stripHtml(text(it.description ?? it.summary ?? "")).slice(0, 600);
    const content = stripHtml(text(it["content:encoded"] ?? it.content ?? "")).slice(0, 6000);
    const rawDate = it.pubDate ?? it["dc:date"] ?? it.published ?? it.updated;
    return [
      {
        sourceName: feed.name,
        sourceKind: "feed" as const,
        url: link,
        title,
        snippet,
        content,
        // una fecha sin hora no permite ordenar con precision: se descarta y se busca en la pagina
        publishedAt: isDateOnly(rawDate) ? null : parseDate(rawDate),
        imageUrl: feedImage(it),
        origin: feed.url,
      },
    ];
  });
}

// ---------------------------------------------------------------- Mapas de noticias (Google News sitemap)
export async function fetchSitemap(sm: NewsSitemap): Promise<RawItem[]> {
  const xml = await getXml(sm.url, sm.name);
  const urls = asArray<Record<string, unknown>>(xml?.urlset?.url);

  // El prefijo del espacio de nombres varia entre medios (news:, n:, etc.): se busca por el nombre local
  const byLocalName = (o: Record<string, unknown>, local: string) =>
    Object.entries(o).find(([k]) => k === local || k.endsWith(`:${local}`))?.[1];

  return urls.flatMap((u) => {
    const news = (byLocalName(u, "news") ?? {}) as Record<string, unknown>;
    const loc = text(u.loc);
    const title = stripHtml(text(byLocalName(news, "title")));
    if (!loc || !title) return [];
    const rawDate = byLocalName(news, "publication_date");
    return [
      {
        sourceName: sm.name,
        sourceKind: "sitemap" as const,
        url: loc,
        title,
        snippet: "",
        publishedAt: isDateOnly(rawDate) ? null : parseDate(rawDate),
        origin: sm.url,
      },
    ];
  });
}
