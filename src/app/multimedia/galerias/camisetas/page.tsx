import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import KitGallery from "@/components/KitGallery";
import { KITS } from "@/lib/kits";

export const metadata: Metadata = {
  title: "Camisetas",
  description: "Galería de camisetas de Arturo Fernández Vial, de 1968 a 2026.",
  alternates: { canonical: "/multimedia/galerias/camisetas" },
};

export default function CamisetasPage() {
  return (
    <PageShell wide title="Camisetas" intro="La piel aurinegra, de 1968 a 2026.">
      <p className="text-base">
        <Link href="/multimedia/galerias" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
          ← Volver a Galerías
        </Link>
      </p>

      <KitGallery kits={KITS} />

      <aside className="rounded-2xl bg-neutral-50 p-5 text-sm text-neutral-700">
        <p>
          Créditos: imágenes de{" "}
          <a href="https://www.footballkitarchive.com/" target="_blank" rel="noopener noreferrer" className="font-semibold underline hover:text-ink">
            Football Kit Archive
          </a>{" "}
          y{" "}
          <a
            href="https://www.oldfootballshirts.com/en/teams/a/arturo-fernandez-vial/old-arturo-fernandez-vial-football-shirts-t2668.html"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline hover:text-ink"
          >
            oldfootballshirts.com
          </a>
          . Material de aficionados, no oficial del club. Todos los derechos pertenecen a sus titulares.
        </p>
      </aside>
    </PageShell>
  );
}
