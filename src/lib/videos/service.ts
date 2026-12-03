import { db } from "@/lib/db";
import { isTikTokShortLink, parseVideoUrl, type ParsedVideo, type Platform } from "./parse";

const UA = "VialFanSite/1.0 (sitio de hinchas de Arturo Fernandez Vial)";

type Meta = { title?: string; author?: string };

/**
 * TikTok: su oEmbed responde 200 aun con ids inexistentes, asi que se lee la pagina publica del video.
 * El JSON incrustado trae statusCode (0 = existe, 10204 = no existe) y la descripcion.
 * Si TikTok bloquea la consulta (captcha) no se puede decidir y se acepta sin verificar.
 */
async function fetchTikTokMeta(url: string): Promise<Meta | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
        "Accept-Language": "es",
      },
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 404) return null;
    const html = await res.text();
    const raw = html.match(/<script[^>]*id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
    if (!raw) return {};
    const detail = JSON.parse(raw)?.__DEFAULT_SCOPE__?.["webapp.video-detail"];
    if (!detail) return {};
    if (typeof detail.statusCode === "number" && detail.statusCode !== 0) return null;
    const item = detail.itemInfo?.itemStruct;
    return { title: item?.desc ? String(item.desc) : undefined, author: item?.author?.nickname ?? item?.author?.uniqueId };
  } catch {
    return {};
  }
}

/** Verifica que el video exista y entrega titulo/autor. */
async function fetchMeta(v: ParsedVideo): Promise<Meta | null> {
  const endpoints: Partial<Record<Platform, string>> = {
    youtube: `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(v.url)}`,
  };
  if (v.platform === "tiktok") return fetchTikTokMeta(v.url);
  const endpoint = endpoints[v.platform];
  if (!endpoint) return {}; // Instagram y X no permiten verificar sin credenciales
  try {
    const res = await fetch(endpoint, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(12000) });
    if (!res.ok) return null; // no existe, es privado o no es incrustable
    const j = (await res.json()) as { title?: string; author_name?: string };
    return { title: j.title, author: j.author_name };
  } catch {
    return null;
  }
}

/** Resuelve enlaces cortos de TikTok (solo hosts conocidos) a la URL completa. */
async function resolveShortLink(raw: string): Promise<string> {
  if (!isTikTokShortLink(raw)) return raw;
  try {
    const res = await fetch(raw, { redirect: "follow", headers: { "User-Agent": UA }, signal: AbortSignal.timeout(12000) });
    return res.url || raw;
  } catch {
    return raw;
  }
}

/** Titulo de respaldo a partir del usuario que aparece en la URL (TikTok y X). */
function fallbackTitle(v: ParsedVideo): string {
  const handle = v.url.match(/(?:tiktok\.com|x\.com)\/(@?[\w.-]+)\//)?.[1]?.replace(/^@/, "");
  if (!handle) return "";
  if (v.platform === "tiktok") return `Video de @${handle} en TikTok`;
  if (v.platform === "x") return `Publicación de @${handle} en X`;
  return "";
}

export type AddResult = { ok: true; id: string; created: boolean } | { ok: false; error: string };

export async function addVideoByUrl(
  rawUrl: string,
  opts: { title?: string; source?: "manual" | "auto" } = {},
): Promise<AddResult> {
  const parsed = parseVideoUrl(await resolveShortLink(rawUrl));
  if (!parsed) return { ok: false, error: "No reconozco ese enlace. Usa un enlace público de YouTube, TikTok, Instagram o X." };

  const meta = await fetchMeta(parsed);
  if (meta === null) return { ok: false, error: "El video no existe, es privado o no permite ser incrustado." };

  const title = (opts.title?.trim() || meta.title?.trim() || fallbackTitle(parsed)).slice(0, 160);
  if (!title) return { ok: false, error: "Falta un título para este video (Instagram y X no lo entregan automáticamente)." };

  const existing = await db.video.findUnique({
    where: { platform_externalId: { platform: parsed.platform, externalId: parsed.externalId } },
    select: { id: true },
  });
  if (existing) return { ok: true, id: existing.id, created: false };

  const row = await db.video.create({
    data: {
      platform: parsed.platform,
      externalId: parsed.externalId,
      url: parsed.url,
      title,
      author: (meta.author ?? "").slice(0, 80),
      isShort: parsed.isShort,
      source: opts.source ?? "manual",
    },
  });
  return { ok: true, id: row.id, created: true };
}
