import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import { SRC } from "@/content/sources";

export const metadata: Metadata = {
  title: "El Club",
  description: "Historia, directorio, palmarés y estadio del Club Deportivo Arturo Fernández Vial.",
  alternates: { canonical: "/club" },
};

const items = [
  { href: "/club/historia", t: "Historia", d: "De los ferroviarios de 1897 al presente." },
  { href: "/club/directorio", t: "Directorio", d: "Quiénes conducen hoy la Corporación." },
  { href: "/club/palmares", t: "Palmarés", d: "Títulos y ascensos del club." },
  { href: "/club/estadio", t: "Estadio", d: "El Ester Roa Rebolledo, la casa aurinegra." },
];

export default function ClubPage() {
  return (
    <PageShell
      title="El Club"
      intro="Club Deportivo Ferroviario Almirante Arturo Fernández Vial. Amarillo y negro, de Concepción."
      sources={[SRC.oficial, SRC.archivo]}
    >
      <ul className="grid gap-4 sm:grid-cols-2">
        {items.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              className="block rounded-lg border border-neutral-200 p-5 hover:border-gold-500 hover:shadow-md"
            >
              <h2 className="font-display text-2xl font-bold uppercase">{i.t}</h2>
              <p className="text-base text-neutral-700">{i.d}</p>
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
