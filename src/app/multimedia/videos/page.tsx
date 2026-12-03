import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import PageShell from "@/components/PageShell";
import VideoCard, { type VideoCardData } from "@/components/VideoCard";
import { db } from "@/lib/db";
import { embedSrc, PLATFORM_LABEL, youtubeThumb, type Platform } from "@/lib/videos/parse";

export const metadata: Metadata = {
  title: "Videos",
  description: "Videos de Arturo Fernández Vial desde YouTube, TikTok, Instagram y X: partidos, hinchada y Shorts.",
  alternates: { canonical: "/multimedia/videos" },
};
export const dynamic = "force-dynamic";

const FILTERS = [
  { key: "", label: "Todos" },
  { key: "youtube", label: "YouTube" },
  { key: "tiktok", label: "TikTok" },
  { key: "instagram", label: "Instagram" },
  { key: "x", label: "X" },
  { key: "cortos", label: "Cortos (Shorts, Reels, TikTok)" },
];

export default async function VideosPage({ searchParams }: { searchParams: Promise<{ red?: string }> }) {
  const { red = "" } = await searchParams;
  const session = await auth();

  const where =
    red === "cortos" ? { isShort: true } : ["youtube", "tiktok", "instagram", "x"].includes(red) ? { platform: red } : {};
  const rows = await db.video.findMany({ where, orderBy: { createdAt: "desc" }, take: 60 });

  const videos: VideoCardData[] = rows.map((r) => ({
    id: r.id,
    platform: r.platform,
    label: PLATFORM_LABEL[r.platform as Platform] ?? r.platform,
    title: r.title,
    author: r.author,
    url: r.url,
    isShort: r.isShort,
    thumb: r.platform === "youtube" ? youtubeThumb(r.externalId) : null,
    embed: embedSrc(r),
  }));

  return (
    <PageShell
      wide
      title="Videos"
      intro="Videos del Vial desde YouTube, TikTok, Instagram y X. Se reproducen aquí con los reproductores oficiales."
    >
      <nav aria-label="Filtrar videos" className="flex flex-wrap gap-2 text-base">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key ? `/multimedia/videos?red=${f.key}` : "/multimedia/videos"}
            aria-current={red === f.key ? "true" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${red === f.key ? "border-gold-500 bg-gold-500 font-semibold" : "border-neutral-400"}`}
          >
            {f.label}
          </Link>
        ))}
        <Link href="/multimedia" className="ml-auto text-sm font-semibold underline">
          Ver fotos
        </Link>
      </nav>

      {videos.length === 0 ? (
        <p className="rounded border-l-4 border-gold-500 bg-gold-50 p-4 text-base">
          Aún no hay videos en esta categoría.
          {session?.user?.role === "ADMIN" && (
            <>
              {" "}
              <Link href="/admin/videos" className="font-semibold underline">Agregar videos</Link>
            </>
          )}
        </p>
      ) : (
        <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
          {videos.map((v) => (
            <VideoCard key={v.id} v={v} />
          ))}
        </ul>
      )}

      <p className="text-sm text-neutral-700">
        Los videos pertenecen a sus autores y se reproducen desde su plataforma de origen.
        {session?.user?.role === "ADMIN" && (
          <>
            {" "}
            <Link href="/admin/videos" className="font-semibold underline">Administrar videos</Link>
          </>
        )}
      </p>
    </PageShell>
  );
}
