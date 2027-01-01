import type { Metadata } from "next";
import PageShell, { H2, Notice } from "@/components/PageShell";
import { SRC } from "@/content/sources";

export const metadata: Metadata = {
  title: "Fútbol Joven",
  description: "Series formativas de Arturo Fernández Vial y jugadores que llegaron a las selecciones juveniles de Chile.",
  alternates: { canonical: "/futbol-joven" },
};

export default function JovenPage() {
  return (
    <PageShell
      title="Fútbol Joven"
      intro="La cantera aurinegra, de donde han salido jugadores para las selecciones juveniles."
      sources={[SRC.emolVillarroel, SRC.laroja, SRC.sabesCopaSub14, SRC.ramaFormativa, SRC.oficial]}
    >
      <p>
        En 2009 el defensor David Villarroel, formado en el Vial, integró la selección chilena Sub 17 que disputó el
        Sudamericano de esa categoría. En esos años jugaba en la Tercera División.
      </p>
      <p>
        El interés de las selecciones por los jóvenes del club sigue. En enero de 2024 el entrenador de La Roja Sub 17,
        Hernán Caputto, visitó Concepción para observar partidos de Huachipato, la Universidad de Concepción y el Vial.
      </p>
      <H2>Rama formativa</H2>
      <p>
        El club tiene una rama formativa que publica su actividad en Instagram. En 2026 organizó la Copa Formación Bío
        Bío Sub-14, que comenzó el 14 de agosto y reunió a ocho equipos de la región durante agosto, septiembre y
        octubre. El director deportivo de la rama formativa es Cristhián Aguilera. Participaron los equipos Almirante e
        Inmortales, de la propia rama, junto a Huachipato FC, Iberia de Los Ángeles, Huachipato Penco, Academia de
        Fútbol FESS, Academia Rodolfo Benedetti y Las Águilas de Huelpencillo.
      </p>
      <p className="flex flex-wrap gap-3 pt-2">
        <a
          href="https://www.instagram.com/fernandezvial_ramaformativa/"
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-gold"
        >
          Instagram de la rama formativa
        </a>
        <a href="https://cdfvial.cl/" target="_blank" rel="noopener noreferrer" className="btn btn-ink">
          Sitio oficial del club
        </a>
      </p>
      <Notice>
        Las categorías, entrenadores, nóminas y el calendario actuales de las series formativas se informan en el
        Instagram de la rama formativa. Aún no los publicamos aquí porque no pudimos leer ese perfil desde el sitio.
      </Notice>
    </PageShell>
  );
}
