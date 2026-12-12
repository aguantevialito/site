import type { Metadata } from "next";
import Link from "next/link";
import PageShell, { Notice } from "@/components/PageShell";
import { SRC } from "@/content/sources";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Cómo contactar al Club Deportivo Arturo Fernández Vial.",
  alternates: { canonical: "/contacto" },
};

export default function ContactoPage() {
  return (
    <PageShell
      ads={false}
      title="Contacto"
      intro="Canales para comunicarte con el club y con la comunidad de hinchas."
      sources={[SRC.oficial, SRC.tenisMesa]}
    >
      <ul className="space-y-3">
        <li>
          <strong>Sitio oficial del club: </strong>
          Sin información oficial
        </li>
        <li>
          <strong>Sede social: </strong>calle O'Higgins, Concepción.
        </li>
        <li>
          <strong>Estadio: </strong>Avenida Collao 481, Concepción.
        </li>
        <li>
          <strong>Hinchas: </strong>
          <Link href="/comunidad#paginas" className="underline">páginas de hinchas en redes</Link> y{" "}
          <Link href="/comunidad#muro" className="underline">muro de la comunidad</Link>.
        </li>
      </ul>
      <Notice>
        Falta confirmar el número de la sede, un correo y un teléfono oficiales. Este sitio es de hinchas y aún no
        tiene formulario de contacto.
      </Notice>
    </PageShell>
  );
}
