import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell, { H2, Notice } from "@/components/PageShell";
import VialGallery from "@/components/VialGallery";
import VideoCard, { type VideoCardData } from "@/components/VideoCard";
import { CATEGORIES, COLLECTION_PATH, fmtDay, getCollection, isAdmin } from "@/lib/fan-collections";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params;
  const c = await getCollection(id, { onlyPublished: true });
  if (!c) return { title: "Colección de hinchas", robots: { index: false } };
  return {
    title: `${c.title} · Colección de hinchas`,
    description: `${CATEGORIES[c.category].label} aportada por ${c.contributorName}. ${c.description.slice(0, 140)}`,
    alternates: { canonical: `${COLLECTION_PATH}/${c.id}` },
  };
}

export default async function ColeccionPage({ params }: P) {
  const { id } = await params;
  const admin = await isAdmin();
  // El administrador puede ver la coleccion como vista previa antes de publicarla
  const c = await getCollection(id, { onlyPublished: !admin.ok });
  if (!c) notFound();

  const photos = c.items
    .filter((i) => i.kind === "image" && i.src)
    .map((i, n) => ({ src: i.src!, alt: i.caption || `${c.title}, foto ${n + 1}`, caption: i.caption || undefined }));
  const videos: VideoCardData[] = c.items
    .filter((i) => i.kind === "video" && i.video)
    .map((i) => ({
      id: i.id,
      platform: i.video!.platform,
      label: i.video!.label,
      title: i.caption || c.title,
      author: c.contributorName,
      url: i.video!.url,
      isShort: i.video!.isShort,
      thumb: i.video!.thumb,
      embed: i.video!.embed,
    }));

  return (
    <PageShell wide title={c.title} intro={`${CATEGORIES[c.category].label} · aportada por ${c.contributorName} · ${fmtDay(c.receivedAt)}`}>
      <p className="text-base">
        <Link href={COLLECTION_PATH} className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
          ← Volver a la Colección de hinchas
        </Link>
        {admin.ok && (
          <>
            {" "}·{" "}
            <Link href={`/admin/colecciones/${c.id}`} className="underline">Editar</Link>
          </>
        )}
      </p>
      {!c.published && <Notice>Vista previa: esta colección todavía no está publicada.</Notice>}

      <div className="whitespace-pre-line">{c.description}</div>

      {photos.length > 0 && (
        <>
          <H2>Fotos ({photos.length})</H2>
          <VialGallery photos={photos} />
        </>
      )}
      {videos.length > 0 && (
        <>
          <H2>Videos ({videos.length})</H2>
          <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3">
            {videos.map((v) => (
              <VideoCard key={v.id} v={v} />
            ))}
          </ul>
        </>
      )}
      {photos.length === 0 && videos.length === 0 && <Notice>Esta colección todavía no tiene fotos ni videos.</Notice>}

      <p className="text-sm text-neutral-700">
        Material compartido por {c.contributorName}. Las fotos y videos pertenecen a su aportador; no los reutilices sin su permiso.
      </p>
    </PageShell>
  );
}
