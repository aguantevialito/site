import Link from "next/link";
import { getPhotoPool, pickForVisit } from "@/lib/gallery";
import PhotoCard from "./PhotoCard";

/** Galeria con fotos distintas en cada visita. Debe usarse en paginas dinamicas. */
export default async function PhotoGallery({ count = 18 }: { count?: number }) {
  const pool = await getPhotoPool().catch(() => []);
  const photos = await pickForVisit(pool, count);

  if (photos.length === 0) {
    return (
      <p className="rounded border-l-4 border-gold-500 bg-gold-50 p-4">
        No pudimos cargar las fotos en este momento. Intenta de nuevo en unos minutos.
      </p>
    );
  }

  return (
    <>
      <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3">
        {photos.map((p) => (
          <PhotoCard key={p.id} photo={p} />
        ))}
      </ul>
      <p className="mt-6 text-sm text-neutral-700">
        Las fotos pertenecen a sus autores y se muestran bajo licencias abiertas, enlazadas desde su origen.{" "}
        <Link href="/multimedia" className="font-semibold underline">
          Ver otras fotos
        </Link>
      </p>
    </>
  );
}
