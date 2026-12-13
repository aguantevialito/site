import type { Metadata } from "next";
import Link from "next/link";
import PageShell, { Notice } from "@/components/PageShell";
import VialGallery from "@/components/VialGallery";
import { getVialPhotos } from "@/lib/vial-photos";

export const metadata: Metadata = {
  title: "Galerías de fotos",
  description: "Galería de fotos de Arturo Fernández Vial: historia, hinchada y partidos.",
  alternates: { canonical: "/multimedia/galerias" },
};
export const dynamic = "force-dynamic";

export default async function GaleriasPage() {
  const photos = await getVialPhotos();

  return (
    <PageShell wide title="Galerías" intro="Fotos de Arturo Fernández Vial. Toca una imagen para verla en grande.">
      <p className="text-base">
        <Link
          href="/multimedia/galerias/camisetas"
          className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4"
        >
          Ver galería de Camisetas
        </Link>
      </p>

      {photos.length === 0 ? <Notice>Pronto publicaremos fotos aquí.</Notice> : <VialGallery photos={photos} />}

      <p className="text-sm text-neutral-700">Las fotos pertenecen a sus autores.</p>
    </PageShell>
  );
}
