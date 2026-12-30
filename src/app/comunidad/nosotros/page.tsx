import type { Metadata } from "next";
import PageShell from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Nosotros",
  description:
    "Aguante Vialito nace del encuentro de hinchas del Club Deportivo Arturo Fernández Vial repartidos por el país y unidos por un mismo sentimiento.",
  alternates: { canonical: "/comunidad/nosotros" },
};

export default function NosotrosPage() {
  return (
    <PageShell title="Nosotros" intro="La comunidad detrás de Aguante Vialito.">
      <p>
        Aguante Vialito nace del encuentro de hinchas del Club Deportivo Arturo Fernández Vial repartidos por distintas
        regiones del país y unidos por un sentimiento que no entiende de distancias. Somos una comunidad amplia y
        diversa donde conviven distintas generaciones y formas de vivir la pasión aurinegra: gente de la vieja escuela
        que lleva décadas siguiendo al club, hinchas de tablón y barra brava, quienes alientan desde la galería o siguen
        cada detalle del equipo desde la pantalla y las redes, aportadores constantes, adultos mayores y familias enteras
        que heredan este amor de generación en generación.
      </p>
      <p>
        Sabemos que reunir miradas, edades y personalidades tan distintas no siempre es tarea fácil, pero lejos de
        dividirnos, esa mezcla de cualidades es precisamente lo que nos fortalece cuando se pone al servicio del
        Almirante. En cada debate, en cada viaje y en cada iniciativa entendemos que todos sumamos desde nuestro propio
        lugar. Más allá de cualquier diferencia, nos mueve una convicción inquebrantable: respaldar a nuestra barra
        oficial, acompañar al plantel en todas las canchas y aportar como sea necesario para volver a levantar a
        Fernández Vial y mantener viva su historia ferroviaria y popular.
      </p>
    </PageShell>
  );
}
