import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fmtDateTime } from "@/components/NewsCard";
import NewsImg from "@/components/NewsImg";
import AdSlot from "@/components/AdSlot";
import ShareButtons from "@/components/ShareButtons";
import DonationCallout from "@/components/DonationCallout";
import { getArticle } from "@/lib/news/queries";
import { SHARE_ENABLED, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getArticle((await params).slug);
  if (!a) return {};
  return {
    title: a.title ?? undefined,
    description: a.metaDescription ?? a.excerpt ?? undefined,
    keywords: a.keywords.split(",").filter(Boolean),
    alternates: { canonical: `/noticias/${a.slug}` },
    openGraph: {
      type: "article",
      title: a.title ?? undefined,
      description: a.metaDescription ?? undefined,
      publishedTime: a.publishedAt?.toISOString(),
      images: [{ url: a.imageUrl ? `/api/news-image/${a.id}` : `/api/cover/${a.slug}`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: a.title ?? undefined,
      description: a.metaDescription ?? undefined,
      images: [a.imageUrl ? `/api/news-image/${a.id}` : `/api/cover/${a.slug}`],
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const a = await getArticle((await params).slug);
  if (!a) notFound();

  const ld = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: a.title,
    description: a.metaDescription,
    image: `${SITE_URL}${a.imageUrl ? `/api/news-image/${a.id}` : `/api/cover/${a.slug}`}`,
    datePublished: a.publishedAt?.toISOString(),
    keywords: a.keywords.split(",").join(", "),
    mainEntityOfPage: `${SITE_URL}/noticias/${a.slug}`,
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: `${SITE_URL}/badge.png` } },
    isBasedOn: a.sourceUrl,
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-6">
      <nav aria-label="Migas de pan" className="text-sm text-neutral-700">
        <Link href="/noticias" className="underline">Noticias</Link>
        {a.category && <> / {a.category}</>}
      </nav>
      <h1 className="mt-3 font-display text-4xl font-bold leading-tight">{a.title}</h1>
      <p className="mt-3 text-sm text-neutral-700">
        <time dateTime={a.publishedAt?.toISOString()} className="font-semibold text-ink">
          {fmtDateTime(a.publishedAt)}
        </time>{" "}
        (hora de Chile)
      </p>
      <figure className="mt-5">
        <NewsImg
          id={a.id}
          slug={a.slug}
          hasImage={!!a.imageUrl}
          alt={a.imageUrl ? `Imagen de la noticia: ${a.title}` : `Portada: ${a.title}`}
          className="aspect-[1200/630] w-full rounded-2xl object-cover"
          eager
        />
        {a.imageUrl && a.imageCredit && (
          <figcaption className="mt-1.5 text-xs text-neutral-600">
            Imagen: {a.imageCredit}.{" "}
            <a href={a.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">
              Ver la nota original
            </a>
          </figcaption>
        )}
      </figure>
      <h2 className="mt-6 font-display text-sm font-semibold uppercase tracking-[0.2em] text-gold-600">Resumen</h2>
      <p className="mt-1 text-justify hyphens-auto text-xl text-neutral-700">{a.excerpt}</p>
      <div className="mt-6 space-y-4 text-justify hyphens-auto text-lg leading-relaxed">
        {a.body?.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
      </div>
      <DonationCallout />
      <AdSlot className="mt-8" />
      {SHARE_ENABLED && (
        <div className="mt-8">
          <ShareButtons title={a.title ?? SITE_NAME} url={`${SITE_URL}/noticias/${a.slug}`} heading="Compartir esta noticia" />
        </div>
      )}
      <p className="mt-8 border-t-4 border-gold-500 pt-4 text-sm text-neutral-700">
        Resumen elaborado a partir de información de {a.sourceName}.{" "}
        {a.dateVerified
          ? "La fecha y hora son las que informa el propio medio. "
          : "La fecha y hora las informa Google News y no pudieron contrastarse con el medio. "}
        <a href={a.sourceUrl} rel="noopener noreferrer nofollow" target="_blank" className="font-semibold underline">
          Leer la noticia original
        </a>
        .
      </p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </article>
  );
}
