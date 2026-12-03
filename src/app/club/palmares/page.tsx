import type { Metadata } from "next";
import PageShell, { Notice } from "@/components/PageShell";
import { SRC } from "@/content/sources";

export const metadata: Metadata = {
  title: "Palmarés",
  description: "Títulos y ascensos de Arturo Fernández Vial: Tercera 1981, Segunda 1982, Tercera A 2013 y ascenso a Primera B en 2021.",
  alternates: { canonical: "/club/palmares" },
};

const rows = [
  { year: "1981", cat: "Tercera División", res: "Campeón", note: "Ascenso a Segunda División" },
  { year: "1982", cat: "Segunda División", res: "Campeón (56 puntos)", note: "Ascenso a Primera División" },
  { year: "2013", cat: "Tercera División A", res: "Campeón", note: "Incluye el título del Apertura de Tercera A" },
  { year: "2020", cat: "Segunda División Profesional", res: "1.er lugar", note: "Ascenso a Primera B (confirmado en 2021)" },
];

export default function PalmaresPage() {
  return (
    <PageShell
      title="Palmarés"
      intro="Campeonatos y ascensos documentados del club."
      sources={[SRC.wikiEn, SRC.vuelve1b, SRC.archivo]}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-base">
          <caption className="sr-only">Títulos y ascensos de Arturo Fernández Vial</caption>
          <thead>
            <tr className="bg-ink text-gold-500">
              <th scope="col" className="p-3">Año</th>
              <th scope="col" className="p-3">Competencia</th>
              <th scope="col" className="p-3">Resultado</th>
              <th scope="col" className="p-3">Observación</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.year} className="border-b border-neutral-200">
                <th scope="row" className="p-3 font-display text-xl">{r.year}</th>
                <td className="p-3">{r.cat}</td>
                <td className="p-3 font-semibold">{r.res}</td>
                <td className="p-3">{r.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        El logro más recordado es el de 1981 y 1982: el Vial fue campeón de Tercera y de Segunda en dos temporadas
        seguidas y debutó en Primera en 1983.
      </p>
      <Notice>
        Esta tabla reúne los títulos que aparecen en las fuentes consultadas. Puede haber otros logros regionales o
        amateur que aún no incluimos.
      </Notice>
    </PageShell>
  );
}
