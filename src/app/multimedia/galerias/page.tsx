import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import PhotoGallery from "@/components/PhotoGallery";
import SocialPhotos from "@/components/SocialPhotos";

export const metadata: Metadata = {
  title: "Galerías de fotos",
  description: "Galería de fotos de Arturo Fernández Vial con imágenes históricas, del estadio y de partidos.",
  alternates: { canonical: "/multimedia/galerias" },
};
export const dynamic = "force-dynamic";

export default function GaleriasPage() {
  return (
    <PageShell wide title="Galerías" intro="Fotos de Arturo Fernández Vial. Recarga la página para ver otra selección.">
      <p className="text-base">
        <Link
          href="/multimedia/galerias/camisetas"
          className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4"
        >
          Ver galería de Camisetas
        </Link>
      </p>
      <PhotoGallery count={18} />
      <SocialPhotos />
    </PageShell>
  );
}
