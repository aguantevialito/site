import type { Metadata } from "next";
import Link from "next/link";
import PageShell, { H2, Notice } from "@/components/PageShell";
import { SRC } from "@/content/sources";

export const metadata: Metadata = {
  title: "Socios y abonados",
  description:
    "Cómo se sostiene hoy Arturo Fernández Vial con sus socios y abonados, y la situación de la Corporación tras recuperar el control del club.",
  alternates: { canonical: "/socios" },
};

export default function SociosPage() {
  return (
    <PageShell
      title="Socios"
      intro="Los hinchas mantienen vivo al Vial. Aquí, cómo se sostiene el club y qué sabemos hoy sobre ser socio."
      sources={[SRC.emolResurgir, SRC.bioConcesion, SRC.adnConcesion, SRC.dfConcesion, SRC.oficial]}
    >
      <H2>El club vive de su gente</H2>
      <p>
        En enero de 2026, el entonces presidente de la Corporación, Rolando Ramírez, explicó a Emol que el club se había
        sostenido gracias al apoyo de sus socios, los partidos amistosos y la ayuda de la hinchada con rifas y
        colectas. También informó que había en marcha una campaña de abonados. El entrenador José Toledo contó que,
        con recursos mínimos, el plantel entrenaba en un complejo facilitado por la Municipalidad de Chiguayante y que
        un hincha ofreció gratis sus instalaciones en Santa Juana para la pretemporada.
      </p>

      <H2>La Corporación recuperó el control</H2>
      <p>
        El 19 de junio de 2026 el Primer Juzgado Civil de Concepción dio por terminada la concesión que tenía la sociedad
        anónima (SADP) desde 2018. Ordenó devolver los bienes del club en 15 días y el pago de $22.209.500 por cánones
        adeudados. Con el control de vuelta, la dirigencia convocó a una asamblea para abrir el club a alianzas con
        empresas del Biobío, bajo un modelo que busca ser sostenible.
      </p>
      <Notice>
        El 26 de noviembre de 2026 la ANFA sancionó al club con dos años sin competir. La Corporación apela y postuló
        igualmente para 2027. Mientras se resuelve, la continuidad de los abonos y de los partidos de local está en
        incertidumbre.
      </Notice>

      <H2>¿Cómo me hago socio?</H2>
      <p>
        No encontramos información pública y confiable sobre cuotas, beneficios, ni un canal oficial de inscripción en
        línea. Para asociarte o apoyar la campaña de abonados, el camino directo es contactar a la Corporación. Su sede
        social está en calle O'Higgins, en Concepción.
      </p>
      <p className="flex flex-wrap gap-3 pt-2">
        <Link href="/contacto" className="btn btn-ink">
          Datos de contacto
        </Link>
        <Link href="/comunidad" className="btn btn-gold">
          Conversar en la comunidad
        </Link>
      </p>

      <H2>Lo que viene en esta sección</H2>
      <ul className="list-disc space-y-1 pl-6 text-base">
        <li>Alta y renovación de socios en línea.</li>
        <li>Pago online de cuotas y abonos.</li>
        <li>Beneficios y compra anticipada de entradas.</li>
      </ul>
      <p className="text-base text-neutral-700">
        Estas funciones se activarán cuando el club confirme sus condiciones y un medio de pago. Este sitio es de
        hinchas y no recibe pagos ni cuotas por su cuenta.
      </p>
    </PageShell>
  );
}
