import type { Metadata } from "next";
import PageShell, { H2, Notice } from "@/components/PageShell";
import { SRC } from "@/content/sources";

export const metadata: Metadata = {
  title: "Historia del club",
  description:
    "Historia de Arturo Fernández Vial: nacido de los ferroviarios de Concepción, ascenso récord a Primera en 1983 y la actualidad del club.",
  alternates: { canonical: "/club/historia" },
};

const timeline: { year: string; text: string }[] = [
  { year: "1897", text: "Trabajadores ferroviarios de Concepción fundan el club Internacional, antecedente directo del Vial." },
  { year: "1903", text: "Tras la mediación del almirante Arturo Fernández Vial en el conflicto de los trabajadores portuarios de Valparaíso, el club adopta su nombre actual (15 de junio)." },
  { year: "1910", text: "Primer gran triunfo: el Vial corta el dominio regional del invicto Concepción United." },
  { year: "1981", text: "Campeón de la recién creada Tercera División y ascenso a Segunda." },
  { year: "1982", text: "Campeón de la Segunda División con 56 puntos y ascenso a Primera." },
  { year: "1983", text: "Debut en Primera División, tras pasar de Tercera a Primera en solo dos temporadas, un hecho inédito en el fútbol chileno." },
  { year: "2013", text: "Campeón de Tercera División A." },
  { year: "2018", text: "La gestión del fútbol profesional pasa a una sociedad anónima (SADP) mediante un contrato de concesión con la Corporación." },
  { year: "2021", text: "Asciende a Primera B, trece años después de su último partido en esa categoría." },
  { year: "2022", text: "Pierde la categoría y vuelve a la Segunda División Profesional." },
  { year: "2024", text: "En medio de una severa crisis económica, el club pierde 12 puntos por deudas con jugadores y administrativos y desciende de la Segunda División Profesional." },
  { year: "2025", text: "Sin partidos oficiales durante todo el año." },
  { year: "2026", text: "La Corporación toma el control, regresa a la competencia en Tercera División B y, el 19 de junio, un tribunal pone fin a la concesión y ordena devolver los bienes del club." },
];

export default function HistoriaPage() {
  return (
    <PageShell
      title="Historia"
      intro="El club de fútbol vigente más antiguo de Concepción y de las regiones del Biobío y Ñuble."
      sources={[SRC.archivo, SRC.wikiEn, SRC.diarioHistoria, SRC.vuelve1b, SRC.adnDescenso, SRC.encancha, SRC.oficial, SRC.tenisMesa, SRC.emolResurgir, SRC.bioConcesion]}
    >
      <p>
        El Vial nació entre los trabajadores de la Empresa de los Ferrocarriles del Estado en Concepción. En 1903 tomó el
        nombre del almirante Arturo Fernández Vial, sobreviviente del combate naval de Iquique, en reconocimiento a su
        actuación pacífica durante la huelga portuaria y ferroviaria de ese año. Desde entonces el club se identifica con
        el mundo obrero y ferroviario, y por eso lo llaman "la máquina aurinegra".
      </p>
      <p>
        Sus apodos más conocidos son el Almirante, el Inmortal, Vialito y los Aurinegros. Su hinchada se conoce como La
        Furia Guerrera, y su rival tradicional es Deportes Concepción, en el clásico penquista.
      </p>

      <H2>Línea de tiempo</H2>
      <ol className="space-y-3 border-l-4 border-gold-500 pl-5">
        {timeline.map((t) => (
          <li key={t.year}>
            <span className="font-display text-xl font-bold">{t.year}</span>
            <p className="text-base">{t.text}</p>
          </li>
        ))}
      </ol>

      <H2>Situación actual</H2>
      <p>
        En 2026 el Vial volvió a competir en la Tercera División B. Clasificó a la liguilla de ascenso a Tercera A tras
        vencer 2-1 a Deportes Iberia, perdió en penales ante Mejillones en su primera opción y cayó 5-1 ante Municipal
        Puente Alto en la segunda.
      </p>
      <Notice>
        El 26 de noviembre de 2026 la ANFA sancionó al club con dos años sin participar en sus competencias, por los
        incidentes con bengalas en el partido ante Puente Alto. La directiva presidida por César Torres pidió la
        reconsideración de la medida y presentó su postulación para 2027. A la fecha de esta página la sanción sigue
        vigente.
      </Notice>

      <H2>Más que fútbol</H2>
      <p>
        El club mantiene otras ramas deportivas. En 2026 la rama de tenis de mesa se reunía en la sede de calle O'Higgins,
        en un espacio abierto a la comunidad.
      </p>
      <Notice>
        Las fuentes difieren en el año de fundación: algunas citan 1897 (club Internacional) y otras el 3 o el 15 de junio
        de 1903 (refundación con el nombre actual). Esta página usa 1897 como origen y 1903 como adopción del nombre.
      </Notice>
    </PageShell>
  );
}
