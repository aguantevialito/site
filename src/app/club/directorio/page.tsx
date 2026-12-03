import type { Metadata } from "next";
import PageShell, { Notice } from "@/components/PageShell";
import { SRC } from "@/content/sources";

export const metadata: Metadata = {
  title: "Directorio",
  description: "Directiva de la Corporación Club Deportivo Arturo Fernández Vial.",
  alternates: { canonical: "/club/directorio" },
};

export default function DirectorioPage() {
  return (
    <PageShell
      title="Directorio"
      intro="La Corporación Club Deportivo Arturo Fernández Vial conduce al club."
      sources={[SRC.conquistador, SRC.emolResurgir, SRC.sabesZapata, SRC.nocheAurinegra]}
    >
      <div className="rounded-lg border border-neutral-200 p-5">
        <p className="text-sm uppercase tracking-wide text-neutral-700">Presidente</p>
        <p className="font-display text-3xl font-bold">César Torres</p>
        <p className="text-base text-neutral-700">Cargo confirmado en diciembre de 2026.</p>
      </div>
      <div className="rounded-lg border border-neutral-200 p-5">
        <p className="text-sm uppercase tracking-wide text-neutral-700">Presidente anterior de la Corporación</p>
        <p className="font-display text-3xl font-bold">Rolando Ramírez</p>
        <p className="text-base text-neutral-700">
          Presidía la Corporación en enero de 2026, cuando el club volvió a competir. Fue accionista y abogado de la
          sociedad anónima antes de alejarse de ella.
        </p>
      </div>
      <div className="rounded-lg border border-neutral-200 p-5">
        <p className="text-sm uppercase tracking-wide text-neutral-700">Entrenador</p>
        <p className="font-display text-3xl font-bold">José Zapata</p>
        <p className="text-base text-neutral-700">
          Dirigió al equipo en la temporada 2026 en Tercera B, según una entrevista de Sabes.cl de noviembre. Antes, José
          Toledo, ex jugador formado en el club, asumió como técnico en septiembre de 2025 y organizó una prueba masiva
          de jóvenes a la que llegaron cerca de 500 postulantes.
        </p>
      </div>
      <Notice>
        Aún no hay una lista oficial y verificada del resto del directorio. La completaremos cuando el club la publique.
      </Notice>
    </PageShell>
  );
}
