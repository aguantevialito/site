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
