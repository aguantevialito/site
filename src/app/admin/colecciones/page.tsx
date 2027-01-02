import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIES, COLLECTION_PATH, fmtDay, isAdmin, listCollections } from "@/lib/fan-collections";
import { createCollection } from "./actions";
import CollectionFields from "./CollectionFields";

export const metadata: Metadata = { title: "Administrar Colección de hinchas", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const MSG: Record<string, string> = { eliminada: "Colección eliminada." };

export default async function AdminColecciones({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string }> }) {
  if (!(await isAdmin()).ok) notFound();
  const sp = await searchParams;
  const cols = await listCollections({ onlyPublished: false });

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="font-display text-4xl font-bold uppercase">Colección de hinchas</h1>
      <p className="mt-2 text-sm">
        <Link href={COLLECTION_PATH} className="underline">Ver sección pública</Link> ·{" "}
        <Link href="/admin/videos" className="underline">Administrar videos</Link> ·{" "}
        <Link href="/admin/fotos" className="underline">Administrar fotos</Link>
      </p>

      {sp.msg && MSG[sp.msg] && <p role="status" className="mt-4 rounded border-l-4 border-gold-500 bg-gold-50 p-3">{MSG[sp.msg]}</p>}
      {sp.err && <p role="alert" className="mt-4 rounded border-l-4 border-red-700 bg-red-50 p-3 text-red-900">{sp.err}</p>}

      <section className="mt-8" aria-labelledby="nueva">
        <h2 id="nueva" className="font-display text-2xl font-bold uppercase">Nueva colección</h2>
        <p className="mt-1 text-sm text-neutral-700">
          Primero registra quién la aportó y de qué trata. En el paso siguiente subes las fotos y agregas los videos.
        </p>
        <form action={createCollection} className="mt-3 grid gap-3">
          <CollectionFields />
          <button className="justify-self-start rounded bg-ink px-5 py-2 font-semibold text-gold-500 hover:bg-ink-soft">
            Crear y agregar fotos o videos →
          </button>
        </form>
      </section>

      <section className="mt-10" aria-labelledby="lista">
        <h2 id="lista" className="font-display text-2xl font-bold uppercase">Colecciones ({cols.length})</h2>
        <ul className="mt-3 divide-y divide-neutral-200 rounded border border-neutral-200">
          {cols.map((c) => (
            <li key={c.id} className="flex items-center gap-3 p-3">
              {c.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.cover} alt="" className="size-14 shrink-0 rounded object-cover" />
              ) : (
                <span className="flex size-14 shrink-0 items-center justify-center rounded bg-neutral-100 text-xl">🖼️</span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{c.title}</p>
                <p className="text-xs text-neutral-700">
                  {CATEGORIES[c.category].label} · {c.contributorName} · {fmtDay(c.receivedAt)} · {c.images} fotos · {c.videos} videos ·{" "}
                  {c.published ? <span className="font-semibold text-green-800">publicada</span> : <span className="font-semibold text-amber-800">borrador</span>}
                </p>
              </div>
              <Link href={`/admin/colecciones/${c.id}`} className="rounded border border-neutral-500 px-3 py-1 text-sm">
                Editar
              </Link>
            </li>
          ))}
          {cols.length === 0 && <li className="p-3 text-neutral-700">Todavía no hay colecciones.</li>}
        </ul>
      </section>
    </div>
  );
}
