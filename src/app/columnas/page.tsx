import type { Metadata } from "next";
import Link from "next/link";
import ColumnCard from "@/components/columnas/ColumnCard";
import Pagination from "@/components/columnas/Pagination";
import TagFilterBar from "@/components/columnas/TagFilterBar";
import { getAllTags, getColumns } from "@/lib/columns";
import { getColumnStats } from "@/lib/column-stats";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ tag?: string; page?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { tag } = await searchParams;
  const clean = tag?.replace(/^#/, "").slice(0, 40);
  return {
    title: clean ? `Columna del Hincha: #${clean}` : "Columna del Hincha",
    description: "Columnas de opinión e historia escritas por y para la hinchada aurinegra de Fernández Vial.",
    alternates: { canonical: clean ? `/columnas?tag=${encodeURIComponent(clean)}` : "/columnas" },
  };
}

export default async function ColumnasPage({ searchParams }: Props) {
  const sp = await searchParams;
  const tag = sp.tag?.replace(/^#/, "").trim().slice(0, 40) || undefined;
  const { items, total, page, totalPages } = getColumns({ tag, page: Number(sp.page) || 1 });
  const stats = await getColumnStats(items.map((c) => c.slug));
  const tags = getAllTags();
  const activeTag = tag ? (tags.find((t) => t.toLowerCase() === tag.toLowerCase()) ?? tag) : undefined;

  return (
    <>
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-7xl px-4 py-10">
          <p className="eyebrow">Opinión e historia</p>
          <h1 className="mt-2 font-display text-4xl font-bold uppercase tracking-wide md:text-5xl">
            Columna del <span className="text-gold-500">Hincha</span>
          </h1>
          <p className="mt-3 max-w-2xl text-white/75">
            Textos diarios y semanales sobre la hinchada, la historia y la mística del Almirante.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10">
        <TagFilterBar tags={tags} active={activeTag} />

        {items.length === 0 ? (
          <div className="mt-10 rounded-lg border border-neutral-300 p-8 text-center">
            <p className="text-lg font-semibold">
              {activeTag ? `Todavía no hay columnas con #${activeTag}.` : "Todavía no hay columnas publicadas."}
            </p>
            <p className="mt-1 text-neutral-700">Vuelve pronto, estamos escribiendo nuevas columnas.</p>
            {activeTag && (
              <Link href="/columnas" className="btn btn-ink mt-5">Limpiar filtros</Link>
            )}
          </div>
        ) : (
          <>
            <p className="mt-6 text-sm text-neutral-700">
              {total} {total === 1 ? "columna" : "columnas"}
              {activeTag ? ` con #${activeTag}` : ""}
            </p>
            <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {items.map((c) => (
                <ColumnCard key={c.slug} column={c} stats={stats[c.slug]} />
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} tag={activeTag} />
          </>
        )}
      </div>
    </>
  );
}
