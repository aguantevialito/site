import type { Metadata } from "next";
import PageShell, { Notice } from "@/components/PageShell";
import { SRC } from "@/content/sources";

export const metadata: Metadata = {
  title: "Estadio Ester Roa Rebolledo",
  description: "Estadio Municipal Alcaldesa Ester Roa Rebolledo de Concepción: capacidad, dirección e historia.",
  alternates: { canonical: "/club/estadio" },
};

const facts: [string, string][] = [
  ["Nombre oficial", "Estadio Municipal de Concepción Alcaldesa Ester Roa Rebolledo"],
  ["Dirección", "Avenida Collao 481, Concepción, Región del Biobío"],
  ["Capacidad", "30.448 espectadores tras la remodelación de 2015"],
  ["Construcción", "1962, con el nombre original de Estadio Regional"],
  ["Propietario", "Ilustre Municipalidad de Concepción"],
  ["Usos", "Fútbol y atletismo"],
];

export default function EstadioPage() {
  return (
    <PageShell
      title="Estadio"
      intro="El Ester Roa Rebolledo, en el sector de Collao, es la casa histórica del Vial."
      sources={[SRC.estadioEn, SRC.estadioCanchero, SRC.estadioWorld, SRC.nocheAurinegra]}
    >
      <dl className="divide-y divide-neutral-200 rounded-lg border border-neutral-200">
        {facts.map(([k, v]) => (
          <div key={k} className="grid gap-1 p-4 sm:grid-cols-3">
            <dt className="font-semibold">{k}</dt>
            <dd className="sm:col-span-2">{v}</dd>
          </div>
        ))}
      </dl>
      <p>
        Lleva el nombre de Ester Roa Rebolledo, alcaldesa de Concepción entre 1956 y 1963. Fue sede de partidos de la Copa
        América 1991. Lo comparte con otros equipos de la ciudad, como
        Deportes Concepción.
      </p>
      <p>
        En 2026 el club presentó a su plantel en el Ester Roa durante la Noche Aurinegra, su regreso al estadio.
      </p>
      <Notice>
        Las fuentes dan capacidades distintas (entre 30.448 y 35.000, según la época). Usamos la cifra posterior a la
        remodelación de 2015. El estadio donde el Vial jugará de local en próximas temporadas depende de su
        situación deportiva.
      </Notice>
    </PageShell>
  );
}
