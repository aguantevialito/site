import type { Metadata } from "next";
import Link from "next/link";
import NewsCard from "@/components/NewsCard";
import PageShell from "@/components/PageShell";
import { getCategories, getNewsPage } from "@/lib/news/queries";
import { refreshNewsIfStale } from "@/lib/news/refresh";

export const metadata: Metadata = {
  title: "Noticias",
  description: "Últimas noticias de Arturo Fernández Vial.",
  alternates: { canonical: "/noticias" },
};
export const dynamic = "force-dynamic";

type SP = { q?: string; categoria?: string; pagina?: string; historico?: string };

export default async function NoticiasPage({ searchParams }: { searchParams: Promise<SP> }) {
  await refreshNewsIfStale();
  const sp = await searchParams;
  const page = Math.max(parseInt(sp.pagina ?? "1", 10) || 1, 1);
  const historic = sp.historico === "1";
  const [{ items, pages, total }, categories] = await Promise.all([
    getNewsPage({ page, q: sp.q?.trim() || undefined, category: sp.categoria || undefined, historic }),
    getCategories().catch(() => []),
  ]);

  const href = (over: Partial<SP>) => {
    const p = new URLSearchParams();
    const m = { ...sp, ...over };
    for (const [k, v] of Object.entries(m)) if (v && !(k === "pagina" && v === "1")) p.set(k, v);
    const s = p.toString();
    return `/noticias${s ? `?${s}` : ""}`;
  };

  return (
    <PageShell
      wide
      title={historic ? "Histórico de noticias" : "Noticias"}
      intro="Lo último del Vial en la prensa deportiva, resumido para la hinchada."
    >

      <div className="mt-6 flex flex-wrap items-end gap-4">
        <form role="search" className="flex gap-2">
          <label className="sr-only" htmlFor="q">Buscar noticias</label>
          <input
            id="q"
            name="q"
            defaultValue={sp.q}
            placeholder="Buscar noticias"
            className="w-64 rounded border border-neutral-400 px-3 py-2"
          />
          {sp.categoria && <input type="hidden" name="categoria" value={sp.categoria} />}
          {historic && <input type="hidden" name="historico" value="1" />}
          <button className="rounded bg-ink px-4 py-2 font-semibold text-gold-500 hover:bg-ink-soft">Buscar</button>
        </form>
        <nav aria-label="Filtros" className="flex flex-wrap gap-2">
          <Link
            href={href({ categoria: undefined, pagina: undefined })}
            aria-current={!sp.categoria ? "true" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${!sp.categoria ? "bg-gold-500 border-gold-500 font-semibold" : "border-neutral-400"}`}
          >
            Todas
          </Link>
          {categories.map((c) => (
            <Link
              key={c}
              href={href({ categoria: c, pagina: undefined })}
              aria-current={sp.categoria === c ? "true" : undefined}
              className={`rounded-full border px-3 py-1 text-sm ${sp.categoria === c ? "bg-gold-500 border-gold-500 font-semibold" : "border-neutral-400"}`}
            >
              {c}
            </Link>
          ))}
        </nav>
        <Link
          href={href({ historico: historic ? undefined : "1", pagina: undefined })}
          className="ml-auto text-sm font-semibold underline decoration-gold-500 decoration-2 underline-offset-4"
        >
          {historic ? "Ver portada" : "Ver histórico"}
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="mt-10 text-neutral-700">No se encontraron noticias.</p>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((a, i) => (
            <NewsCard key={a.id} a={a} large={!historic && page === 1 && !sp.q && i === 0} />
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Paginación" className="mt-10 flex items-center justify-center gap-4">
          {page > 1 && <Link href={href({ pagina: String(page - 1) })} className="font-semibold underline">Anterior</Link>}
          <span>
            Página {page} de {pages} ({total} noticias)
          </span>
          {page < pages && <Link href={href({ pagina: String(page + 1) })} className="font-semibold underline">Siguiente</Link>}
        </nav>
      )}
    </PageShell>
  );
}
