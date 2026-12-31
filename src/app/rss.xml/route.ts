import { db } from "@/lib/db";
import { cleanArticle } from "@/lib/news/queries";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const items = await db.article
    .findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 30 })
    .then((rows) => rows.map(cleanArticle))
    .catch(() => []);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${esc(SITE_NAME)} - Noticias</title>
<link>${SITE_URL}/noticias</link>
<description>${esc(SITE_DESCRIPTION)}</description>
<language>es-cl</language>
${items
  .map(
    (a) => `<item>
<title>${esc(a.title ?? "")}</title>
<link>${SITE_URL}/noticias/${a.slug}</link>
<guid isPermaLink="true">${SITE_URL}/noticias/${a.slug}</guid>
<pubDate>${(a.publishedAt ?? a.createdAt).toUTCString()}</pubDate>
<description>${esc(a.excerpt ?? "")}</description>
</item>`,
  )
  .join("\n")}
</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
