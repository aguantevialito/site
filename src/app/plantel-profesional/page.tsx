import type { Metadata } from "next";
import PageShell, { Notice } from "@/components/PageShell";
import { SQUAD } from "@/content/squad";
import { SRC } from "@/content/sources";

export const metadata: Metadata = {
  title: "Plantel Profesional",
  description: "Jugadores del plantel de Arturo Fernández Vial en la temporada 2026.",
  alternates: { canonical: "/plantel-profesional" },
};

const age = (iso: string) => {
  const b = new Date(iso);
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--;
  return a;
};

export default function PlantelPage() {
  return (
    <PageShell
      wide
      title="Plantel Profesional"
      intro="Jugadores del Vial en la temporada 2026, la del regreso a la competencia en Tercera División B."
      sources={[SRC.tm, SRC.bioIberia, SRC.emolResurgir, SRC.sabesZapata]}
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SQUAD.map((p) => (
          <li key={p.number} className="overflow-hidden rounded-lg border border-neutral-200">
            <div className="flex h-40 items-center justify-center bg-ink" aria-hidden="true">
              <span className="font-display text-7xl font-bold text-gold-500">{p.number}</span>
            </div>
            <div className="p-4">
              <h2 className="font-display text-xl font-bold">{p.name}</h2>
              <p className="text-base text-neutral-700">{p.position}</p>
              <dl className="mt-2 grid grid-cols-2 gap-x-2 text-sm">
                <dt className="text-neutral-700">Edad</dt>
                <dd>{age(p.birth)} años</dd>
                {p.heightM && (
                  <>
                    <dt className="text-neutral-700">Estatura</dt>
                    <dd>{p.heightM.toFixed(2).replace(".", ",")} m</dd>
                  </>
                )}
                <dt className="text-neutral-700">Se incorporó</dt>
                <dd>
                  {new Intl.DateTimeFormat("es-CL", { month: "short", year: "numeric" }).format(new Date(p.signed))}
                </dd>
              </dl>
            </div>
          </li>
        ))}
      </ul>
      <Notice>
        Esta lista es parcial: reúne a los 10 jugadores con ficha pública en Transfermarkt. Faltan el resto del plantel,
        el cuerpo técnico completo (José Zapata dirigió al equipo en 2026, según Sabes.cl), las fotos oficiales, la nacionalidad y las estadísticas por jugador. Se completarán con datos
        del club. Con la sanción de ANFA, la continuidad del plantel en 2027 está en incertidumbre.
      </Notice>
    </PageShell>
  );
}
