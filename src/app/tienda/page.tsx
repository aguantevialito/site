import type { Metadata } from "next";
import PageShell, { H2, Notice } from "@/components/PageShell";
import { SRC } from "@/content/sources";

export const metadata: Metadata = {
  title: "Tienda",
  description:
    "Camiseta aurinegra de Arturo Fernández Vial: colores, historial de marcas deportivas y dónde se han vendido camisetas del club.",
  alternates: { canonical: "/tienda" },
};

const history: { year: string; text: string }[] = [
  { year: "2020", text: "El club presentó a Puma como su marca de ropa para intentar el ascenso en la Segunda División Profesional." },
  { year: "2023", text: "A mediados de año, la marca chilena Onefit acordó vestir al club hasta fines de 2024, según su propio comunicado." },
  { year: "2024", text: "Onefit denunció públicamente que el club presentó otra marca antes de lo acordado y anunció una demanda civil por facturas impagas. En ese momento ni el club ni la ANFP habían respondido." },
];

export default function TiendaPage() {
  return (
    <PageShell
      title="Tienda"
      intro="La camiseta aurinegra, su historia y lo que hay hoy disponible."
      sources={[SRC.memoriaChilena, SRC.wikiEn, SRC.pumaVial, SRC.redgolOnefit, SRC.onefitTienda, SRC.bioConcesion]}
    >
      <H2>La camiseta del Almirante</H2>
      <p>
        La camiseta se identifica por sus franjas verticales negras y amarillas, los colores de la bandera de señalización
        ferroviaria, un guiño al origen obrero del club. La de local es amarilla con franjas negras, y la de visita es
        negra.
      </p>

      <H2>Marcas que han vestido al Vial</H2>
      <ol className="space-y-3 border-l-4 border-gold-500 pl-5">
        {history.map((h) => (
          <li key={h.year}>
            <span className="font-display text-xl font-bold">{h.year}</span>
            <p className="text-base">{h.text}</p>
          </li>
        ))}
      </ol>

      <H2>Dónde hay camisetas</H2>
      <p>
        No encontramos una tienda oficial en línea del club. Onefit mantiene en su sitio una sección con camisetas y ropa
        de Arturo Fernández Vial (incluida la camiseta oficial 2023), con tallas desde niño hasta adulto.
      </p>
      <p>
        <a
          href="https://onefit.cl/clubes/arturo-fernandez-vial/"
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="btn btn-ink"
        >
          Ver ropa en Onefit
        </a>
      </p>
      <Notice>
        Este es un enlace informativo. No podemos confirmar con el club si la venta de Onefit sigue autorizada. Tras el
        fallo de junio de 2026, la Corporación recuperó el control del club y sus bienes. Antes de comprar, confirma con la
        Corporación qué productos son oficiales y destinan fondos al club.
      </Notice>

      <H2>Entradas y membresías</H2>
      <p>
        Tampoco hay precios ni venta en línea de entradas de 2026 publicados por el club. Mira{" "}
        <a href="/socios" className="font-semibold underline">Socios</a> para saber cómo se sostiene el club hoy y{" "}
        <a href="/contacto" className="font-semibold underline">Contacto</a> para consultar directamente.
      </p>
    </PageShell>
  );
}
