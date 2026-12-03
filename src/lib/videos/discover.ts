import { XMLParser } from "fast-xml-parser";
import { db } from "@/lib/db";
import { parseVideoUrl } from "./parse";

/**
 * Descubrimiento automatico de videos de YouTube (unica plataforma con acceso oficial para esto):
 *  - Feeds RSS publicos de canales (YOUTUBE_CHANNEL_IDS, separados por coma). No requiere clave.
 *  - YouTube Data API v3 search (YOUTUBE_API_KEY). Opcional.
 * Solo se guardan videos cuyo titulo o descripcion nombre al Vial y hable de futbol.
 * TikTok, Instagram y X no ofrecen busqueda publica: sus videos se agregan por enlace desde /admin/videos.
 */

const UA = "VialFanSite/1.0 (sitio de hinchas de Arturo Fernandez Vial)";
const VIAL_RE = /vial/i;
const FOOTBALL_RE = /f[uú]tbol|gol(es)?\b|partido|hinchada|hincha|ascenso|aurinegr|ester\s*roa|collao|tercera|primera\s*b|segunda\s*divisi|furia\s*guerrera|almirante|noche\s*aurinegra|resumen|alineaci/i;
const ADMIRAL_RE = /almirante\s+arturo|combate\s+naval|iquique|esmeralda|prat\b/i;

type Found = { id: string; title: string; author: string; isShort: boolean };

const isRelevant = (title: string, description = "") => {
  const text = `${title} ${description}`;
  return VIAL_RE.test(text) && FOOTBALL_RE.test(text) && !(ADMIRAL_RE.test(text) && !/f[uú]tbol|club|hinchada/i.test(text));
};

async function fromChannelFeed(channelId: string): Promise<Found[]> {
  if (!/^UC[\w-]{22}$/.test(channelId)) return [];
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return [];
  const xml = new XMLParser({ ignoreAttributes: false }).parse(await res.text());
  const raw = xml?.feed?.entry;
  const entries: Record<string, any>[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return entries.flatMap((e) => {
    const id = String(e["yt:videoId"] ?? "");
    const title = String(e.title ?? "");
    const description = String(e["media:group"]?.["media:description"] ?? "");
    if (!/^[\w-]{11}$/.test(id) || !isRelevant(title, description)) return [];
    const link = String(e.link?.["@_href"] ?? "");
    return [{ id, title, author: String(e.author?.name ?? ""), isShort: link.includes("/shorts/") }];
  });
}

async function fromSearchApi(apiKey: string): Promise<Found[]> {
  const out: Found[] = [];
  for (const q of ['"Arturo Fernández Vial" fútbol', '"Fernández Vial" hinchada', '"Fernández Vial" Tercera División']) {
    const u = new URL("https://www.googleapis.com/youtube/v3/search");
    u.search = new URLSearchParams({
      part: "snippet",
      type: "video",
      q,
      maxResults: "25",
      videoEmbeddable: "true",
      regionCode: "CL",
      relevanceLanguage: "es",
      safeSearch: "moderate",
      key: apiKey,
    }).toString();
    const res = await fetch(u, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) continue;
    const j = (await res.json()) as {
      items?: { id?: { videoId?: string }; snippet?: { title?: string; description?: string; channelTitle?: string } }[];
    };
    for (const it of j.items ?? []) {
      const id = it.id?.videoId;
      const title = decode(it.snippet?.title ?? "");
      if (id && isRelevant(title, it.snippet?.description)) {
        out.push({ id, title, author: it.snippet?.channelTitle ?? "", isShort: /#shorts?\b/i.test(title) });
      }
    }
  }
  return out;
}

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

export type DiscoverResult = { found: number; created: number; errors: string[] };

export async function discoverVideos(): Promise<DiscoverResult> {
  const result: DiscoverResult = { found: 0, created: 0, errors: [] };
  const channels = (process.env.YOUTUBE_CHANNEL_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const apiKey = process.env.YOUTUBE_API_KEY;

  const jobs: Promise<Found[]>[] = [...channels.map(fromChannelFeed), ...(apiKey ? [fromSearchApi(apiKey)] : [])];
  const settled = await Promise.allSettled(jobs);
  const items = new Map<string, Found>();
  settled.forEach((s, i) => {
    if (s.status === "fulfilled") s.value.forEach((f) => items.set(f.id, f));
    else result.errors.push(`fuente ${i}: ${(s.reason as Error).message}`);
  });
  result.found = items.size;

  for (const f of items.values()) {
    const parsed = parseVideoUrl(`https://www.youtube.com/watch?v=${f.id}`);
    if (!parsed) continue;
    const exists = await db.video.findUnique({
      where: { platform_externalId: { platform: "youtube", externalId: f.id } },
      select: { id: true },
    });
    if (exists) continue;
    await db.video.create({
      data: {
        platform: "youtube",
        externalId: f.id,
        url: f.isShort ? `https://www.youtube.com/shorts/${f.id}` : parsed.url,
        title: f.title.slice(0, 160),
        author: f.author.slice(0, 80),
        isShort: f.isShort,
        source: "auto",
      },
    });
    result.created++;
  }
  return result;
}
