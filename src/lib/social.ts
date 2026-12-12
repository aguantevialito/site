/** Solo se aceptan URLs https de Instagram o Facebook, para no inyectar origenes arbitrarios en iframes. */
export function safeSocialUrl(raw: string, platform: "instagram" | "facebook"): string | null {
  try {
    const u = new URL(raw.trim());
    const host = u.hostname.replace(/^www\./, "");
    const ok = platform === "instagram" ? host === "instagram.com" : host === "facebook.com" || host === "fb.com";
    return u.protocol === "https:" && ok ? u.toString() : null;
  } catch {
    return null;
  }
}

export function instagramEmbedUrl(postUrl: string): string | null {
  const m = safeSocialUrl(postUrl, "instagram")?.match(/instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/);
  return m ? `https://www.instagram.com/${m[1]}/${m[2]}/embed/captioned/` : null;
}

export function facebookPluginUrl(pageUrl: string): string | null {
  const safe = safeSocialUrl(pageUrl, "facebook");
  if (!safe) return null;
  const p = new URLSearchParams({
    href: safe,
    tabs: "timeline",
    width: "340",
    height: "520",
    small_header: "true",
    adapt_container_width: "true",
    hide_cover: "false",
    show_facepile: "false",
  });
  return `https://www.facebook.com/plugins/page.php?${p}`;
}

export type ParsedSocialPhoto = { platform: "instagram" | "facebook" | "tiktok"; url: string; embed: string };

/**
 * Reconoce una publicacion publica con foto de Instagram (/p/) o Facebook (posts, photos, permalink)
 * y devuelve la URL canonica y el iframe oficial. Devuelve null si no es valida.
 */
export function parseSocialPhotoUrl(raw: string): ParsedSocialPhoto | null {
  const ig = safeSocialUrl(raw, "instagram");
  if (ig) {
    const m = new URL(ig).pathname.match(/^\/(?:[\w.]+\/)?(p|reel)\/([\w-]{5,20})/);
    if (!m) return null;
    const url = `https://www.instagram.com/${m[1]}/${m[2]}/`;
    return { platform: "instagram", url, embed: `${url}embed/captioned/` };
  }
  const fb = safeSocialUrl(raw, "facebook");
  if (fb) {
    const u = new URL(fb);
    const looksLikePost =
      /\/(posts|photos|photo|videos|permalink)\b/.test(u.pathname) ||
      /^\/(photo|permalink|story)\.php$/.test(u.pathname) ||
      /^\/share\/(p|v)\//.test(u.pathname);
    if (!looksLikePost) return null;
    u.hash = "";
    const url = u.toString();
    const p = new URLSearchParams({ href: url, show_text: "true", width: "500" });
    return { platform: "facebook", url, embed: `https://www.facebook.com/plugins/post.php?${p}` };
  }
  try {
    const u = new URL(raw.trim());
    if (u.protocol === "https:" && u.hostname.replace(/^(www|m)\./, "") === "tiktok.com") {
      const m = u.pathname.match(/^\/@([\w.-]+)\/(photo|video)\/(\d{8,25})/);
      if (m) {
        return {
          platform: "tiktok",
          url: `https://www.tiktok.com/@${m[1]}/${m[2]}/${m[3]}`,
          embed: `https://www.tiktok.com/embed/v2/${m[3]}`,
        };
      }
    }
  } catch {}
  return null;
}

/** Iframe oficial a partir de una publicacion ya guardada. */
export function socialPhotoEmbed(url: string): string | null {
  return parseSocialPhotoUrl(url)?.embed ?? null;
}
