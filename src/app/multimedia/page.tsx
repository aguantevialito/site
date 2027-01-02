import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import PhotoGallery from "@/components/PhotoGallery";

export const metadata: Metadata = {
  title: "Multimedia",
  description: "Fotos de Arturo Fernández Vial: historia, estadio y partidos. Una selección distinta en cada visita.",
  alternates: { canonical: "/multimedia" },
};
export const dynamic = "force-dynamic";

export default function MultimediaPage() {
  return (
    <PageShell
      wide
      title="Multimedia"
      intro="Fotos del Vial, de la historia al presente. La selección cambia en cada visita."
    >
      <p className="text-base">
        <Link href="/multimedia/videos" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
          Ir a Videos
        </Link>
        {" · "}
        <Link href="/multimedia/coleccion-hinchas" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
          Colección de hinchas
        </Link>
      </p>
      <PhotoGallery count={12} />
    </PageShell>
  );
}
