export type Platform = "youtube" | "tiktok" | "instagram" | "x";

export type ParsedVideo = {
  platform: Platform;
  externalId: string;
  url: string; // URL canonica
  isShort: boolean; // vertical: YouTube Shorts, TikTok, Reels
};

export const PLATFORM_LABEL: Record<Platform, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  x: "X (Twitter)",
};

const host = (u: URL) => u.hostname.replace(/^(www|m|mobile)\./, "").toLowerCase();

/** Hosts de enlaces cortos de TikTok que hay que resolver siguiendo la redireccion. */
export const TIKTOK_SHORT_HOSTS = ["vm.tiktok.com", "vt.tiktok.com"];

export function isTikTokShortLink(raw: string): boolean {
  try {
    const u = new URL(raw);
    return TIKTOK_SHORT_HOSTS.includes(host(u)) || (host(u) === "tiktok.com" && /^\/t\//.test(u.pathname));
  } catch {
    return false;
  }
}

/** Reconoce la plataforma y el id a partir de una URL publica. Devuelve null si no es valida. */
export function parseVideoUrl(raw: string): ParsedVideo | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const h = host(u);

  // YouTube
  if (h === "youtu.be") {
    const id = u.pathname.slice(1).split("/")[0];
    return /^[\w-]{11}$/.test(id) ? yt(id, false) : null;
  }
  if (h === "youtube.com" || h === "youtube-nocookie.com" || h === "music.youtube.com") {
    const shorts = u.pathname.match(/^\/shorts\/([\w-]{11})/);
    if (shorts) return yt(shorts[1], true);
    const embed = u.pathname.match(/^\/(?:embed|live|v)\/([\w-]{11})/);
    if (embed) return yt(embed[1], false);
    const v = u.searchParams.get("v");
    if (u.pathname === "/watch" && v && /^[\w-]{11}$/.test(v)) return yt(v, false);
    return null;
  }

  // TikTok
  if (h === "tiktok.com") {
    const m = u.pathname.match(/^\/@([\w.-]+)\/video\/(\d{8,25})/);
    if (m) {
      return { platform: "tiktok", externalId: m[2], url: `https://www.tiktok.com/@${m[1]}/video/${m[2]}`, isShort: true };
    }
    return null;
  }

  // Instagram
  if (h === "instagram.com") {
    const m = u.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]{5,20})/);
    if (m) {
      const kind = m[1] === "reels" ? "reel" : m[1];
      return {
        platform: "instagram",
        externalId: m[2],
        url: `https://www.instagram.com/${kind}/${m[2]}/`,
        isShort: kind === "reel",
      };
    }
    return null;
  }

  // X / Twitter
  if (h === "x.com" || h === "twitter.com") {
    const m = u.pathname.match(/^\/([\w]{1,15})\/status\/(\d{5,25})/);
    if (m) return { platform: "x", externalId: m[2], url: `https://x.com/${m[1]}/status/${m[2]}`, isShort: false };
    return null;
  }

  return null;
}

const yt = (id: string, isShort: boolean): ParsedVideo => ({
  platform: "youtube",
  externalId: id,
  url: isShort ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
  isShort,
});

/** URL del iframe oficial de cada plataforma. */
export function embedSrc(v: { platform: string; externalId: string; url: string }): string | null {
  switch (v.platform) {
    case "youtube":
      return `https://www.youtube-nocookie.com/embed/${v.externalId}?autoplay=1&rel=0&playsinline=1`;
    case "tiktok":
      return `https://www.tiktok.com/player/v1/${v.externalId}?autoplay=1&description=1&music_info=1&rel=0`;
    case "instagram": {
      const m = v.url.match(/instagram\.com\/(p|reel|tv)\/([\w-]+)/);
      return m ? `https://www.instagram.com/${m[1]}/${m[2]}/embed/captioned/` : null;
    }
    case "x":
      return `https://platform.twitter.com/embed/Tweet.html?id=${v.externalId}&lang=es&dnt=true`;
    default:
      return null;
  }
}

export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
