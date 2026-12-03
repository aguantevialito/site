import type { Metadata } from "next";
import PageShell, { Notice } from "@/components/PageShell";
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
      sources={[SRC.emolVillarroel, SRC.laroja]}
    >
      <p>
        En 2009 el defensor David Villarroel, formado en el Vial, integró la selección chilena Sub 17 que disputó el
        Sudamericano de esa categoría. En esos años jugaba en la Tercera División.
      </p>
      <p>
        El interés de las selecciones por los jóvenes del club sigue. En enero de 2024 el entrenador de La Roja Sub 17,
        Hernán Caputto, visitó Concepción para observar partidos de Huachipato, la Universidad de Concepción y el Vial.
      </p>
      <Notice>
        Aún no tenemos datos oficiales de las series formativas actuales (categorías, entrenadores, nóminas ni
        calendario). Los publicaremos cuando el club los confirme.
      </Notice>
    </PageShell>
  );
}
