import type { Metadata } from "next";
import StadiumMap from "@/components/mapa/StadiumMap";
import PageShell from "@/components/PageShell";
import { getMapState, getVoter, MAPS } from "@/lib/stadium-map";

export const metadata: Metadata = {
  title: "Mapa con público · ¿Dónde te pones para ver al Vial?",
  description:
    "Marca tu lugar en la galería superior de la Furia Guerrera y descubre cuántos aurinegros alientan desde el mismo sector.",
  alternates: { canonical: "/comunidad/mapa-publico" },
};
export const dynamic = "force-dynamic";

export default async function MapaPublicoPage() {
  const cfg = MAPS.publico;
  const initial = await getMapState(await getVoter(), false, "publico");
  return (
    <PageShell
      wide
      share={false}
      ads={false}
      title="💛🖤 ¿Dónde te pones para ver al Vial?"
      intro="Furia Guerrera · Galería superior. Todos tenemos nuestro rincón en la galería. Marca el tuyo y descubre cuántos aurinegros alientan desde el mismo lugar."
    >
      <StadiumMap
        initial={initial}
        map={{ key: cfg.key, src: cfg.src, w: cfg.w, h: cfg.h, heading: cfg.heading, alt: cfg.alt }}
      />
    </PageShell>
  );
}
