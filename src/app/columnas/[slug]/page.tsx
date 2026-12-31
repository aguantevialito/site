import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import ColumnBody from "@/components/columnas/ColumnBody";
import { StatsLine, TagChips } from "@/components/columnas/ColumnCard";
import LikeButton from "@/components/columnas/LikeButton";
import SignedCommentsSection from "@/components/columnas/SignedCommentsSection";
import { db } from "@/lib/db";
import { fmtColumnDate, getColumn, PERIODICITY_LABEL } from "@/lib/columns";
import { SITE_URL } from "@/lib/site";

// Dinamica: depende de la sesion (like propio) y de los contadores
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ aviso?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getColumn((await params).slug);
  if (!c) return {};
  return {
    title: c.title,
    description: c.excerpt,
    keywords: c.tags,
    authors: [{ name: c.author }],
    alternates: { canonical: `/columnas/${c.slug}` },
    openGraph: { type: "article", title: c.title, description: c.excerpt, publishedTime: c.date, tags: c.tags },
  };
}

export default async function ColumnaPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { aviso } = await searchParams;
  const column = getColumn(slug);
  if (!column) notFound();

  const session = await auth();
  const userId = session?.user?.id;
  const [likes, comments, mine] = await Promise.all([
    db.columnLike.count({ where: { columnSlug: slug } }).catch(() => 0),
    db.columnComment
      .findMany({
        where: { columnSlug: slug, status: "visible" },
        orderBy: { createdAt: "desc" },
        select: { id: true, authorSignature: true, body: true, createdAt: true },
        take: 200,
      })
      .catch(() => []),
    userId
      ? db.columnLike.findUnique({ where: { columnSlug_userId: { columnSlug: slug, userId } }, select: { id: true } }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: column.title,
    description: column.excerpt,
    datePublished: column.date,
    author: { "@type": "Person", name: column.author },
    mainEntityOfPage: `${SITE_URL}/columnas/${column.slug}`,
    keywords: column.tags.join(", "),
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <nav aria-label="Migas de pan" className="text-sm text-neutral-700">
        <Link href="/columnas" className="underline">Columna del Hincha</Link> / {column.title}
      </nav>

      <header className="mt-4 border-b-4 border-gold-500 pb-6">
        <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-wide">
          <span className="rounded-full bg-ink px-3 py-1 font-semibold text-gold-500">
            {PERIODICITY_LABEL[column.periodicity]}
          </span>
          <time dateTime={column.date} className="text-neutral-700">{fmtColumnDate(column.date)}</time>
        </div>
        <h1 className="mt-3 font-display text-4xl font-bold leading-tight md:text-5xl">{column.title}</h1>
        <p className="mt-3 text-neutral-700">Por <strong>{column.author}</strong></p>
        <div className="mt-4"><TagChips tags={column.tags} /></div>
      </header>

      <div className="mt-8"><ColumnBody source={column.content} /></div>

      <div id="interaccion" className="mt-10 flex flex-wrap items-center gap-4 border-t border-neutral-300 pt-6">
        <LikeButton slug={slug} count={likes} liked={!!mine} loggedIn={!!userId} />
        <StatsLine stats={{ likes, comments: comments.length }} className="text-neutral-700" />
      </div>

      <SignedCommentsSection slug={slug} comments={comments} loggedIn={!!userId} aviso={aviso} isMod={session?.user?.role === "ADMIN"} />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </article>
  );
}
