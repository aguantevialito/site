import type { MetadataRoute } from "next";
import { getAllColumns } from "@/lib/columns";
import { db } from "@/lib/db";
import { IMPLEMENTED, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles = await db.article
    .findMany({ where: { status: "PUBLISHED" }, select: { slug: true, publishedAt: true }, orderBy: { publishedAt: "desc" }, take: 5000 })
    .catch(() => []);
  const collections = await db.fanCollection
    .findMany({ where: { published: true }, select: { id: true, updatedAt: true }, take: 1000 })
    .catch(() => []);
  return [
    { url: SITE_URL, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/noticias`, changeFrequency: "hourly", priority: 0.9 },
    ...IMPLEMENTED.filter((p) => !["/", "/noticias"].includes(p)).map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...getAllColumns().map((c) => ({
      url: `${SITE_URL}/columnas/${c.slug}`,
      lastModified: new Date(`${c.date}T00:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...collections.map((c) => ({
      url: `${SITE_URL}/multimedia/coleccion-hinchas/${c.id}`,
      lastModified: c.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
    ...articles.map((a) => ({
      url: `${SITE_URL}/noticias/${a.slug}`,
      lastModified: a.publishedAt ?? undefined,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
