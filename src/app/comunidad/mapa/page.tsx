import type { Metadata } from "next";
import StadiumMap from "@/components/mapa/StadiumMap";
import PageShell from "@/components/PageShell";
import { getMapState, getVoter } from "@/lib/stadium-map";

export const metadata: Metadata = {
  title: "¿Dónde te pones para ver al Vial?",
  description:
    "Mapa interactivo de la hinchada de Fernández Vial: marca el lugar de la galería desde donde alientas y descubre cuántos aurinegros se ubican contigo.",
  alternates: { canonical: "/comunidad/mapa" },
};
export const dynamic = "force-dynamic";

export default async function MapaHinchadaPage() {
  const voter = await getVoter();
  const initial = await getMapState(voter);
  return (
    <PageShell
      wide
      share={false}
      ads={false}
      title="💛🖤 ¿Dónde te pones para ver al Vial?"
      intro="Todos tenemos nuestro rincón en la galería. Marca el tuyo y descubre cuántos aurinegros alientan desde el mismo lugar."
    >
      <StadiumMap initial={initial} />
    </PageShell>
  );
}
