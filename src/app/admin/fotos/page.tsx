import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { addSocialPhotos, deleteSocialPhoto } from "./actions";

export const metadata: Metadata = { title: "Administrar fotos de redes", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type SP = { added?: string; known?: string; err?: string; msg?: string };

export default async function AdminFotos({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") notFound();
  const sp = await searchParams;
  const photos = await db.socialPhoto.findMany({ orderBy: { createdAt: "desc" }, take: 200 });

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="font-display text-4xl font-bold uppercase">Fotos de redes sociales</h1>
      <p className="mt-2 text-sm">
        <Link href="/multimedia/galerias" className="underline">Ver galería pública</Link> ·{" "}
        <Link href="/admin/videos" className="underline">Administrar videos</Link>
      </p>

      {(sp.added || sp.known || sp.msg) && (
        <p role="status" className="mt-4 rounded border-l-4 border-gold-500 bg-gold-50 p-3">
          {sp.msg === "vacio" && "Pega al menos un enlace."}
          {sp.added !== undefined && `Agregadas: ${sp.added}. Ya existían: ${sp.known ?? 0}.`}
        </p>
      )}
      {sp.err && (
        <p role="alert" className="mt-4 rounded border-l-4 border-red-700 bg-red-50 p-3 text-red-900">
          {sp.err}
        </p>
      )}

      <section className="mt-8" aria-labelledby="add">
        <h2 id="add" className="font-display text-2xl font-bold uppercase">Agregar publicaciones</h2>
        <p className="mt-1 text-sm text-neutral-700">
          Un enlace por línea (hasta 30). Instagram: https://www.instagram.com/p/… TikTok: https://www.tiktok.com/@usuario/photo/… Facebook: enlace de una publicación o
          foto (…/posts/…, …/photos/…, …/permalink/…). Deben ser públicas y de Fernández Vial o la Furia Guerrera. La
          imagen no se copia: se muestra con el reproductor oficial de cada red y siempre enlaza al original.
        </p>
        <form action={addSocialPhotos} className="mt-3 grid gap-3">
          <textarea
            name="urls"
            rows={5}
            required
            placeholder="https://www.instagram.com/p/…&#10;https://www.facebook.com/…/posts/…"
            className="rounded border border-neutral-400 p-2"
          />
          <label className="grid gap-1 text-sm font-semibold">
            Descripción (opcional; solo si pegas un único enlace)
            <input name="caption" maxLength={160} className="rounded border border-neutral-400 p-2 font-normal" />
          </label>
          <button className="justify-self-start rounded bg-ink px-5 py-2 font-semibold text-gold-500 hover:bg-ink-soft">
            Agregar
          </button>
        </form>
      </section>

      <section className="mt-10" aria-labelledby="list">
        <h2 id="list" className="font-display text-2xl font-bold uppercase">Cargadas ({photos.length})</h2>
        <ul className="mt-3 divide-y divide-neutral-200 rounded border border-neutral-200">
          {photos.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{p.caption || p.url}</p>
                <p className="text-xs capitalize text-neutral-700">
                  {p.platform} ·{" "}
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="underline">abrir</a>
                </p>
              </div>
              <form action={deleteSocialPhoto}>
                <input type="hidden" name="id" value={p.id} />
                <button className="rounded border border-neutral-500 px-3 py-1 text-sm">Quitar</button>
              </form>
            </li>
          ))}
          {photos.length === 0 && <li className="p-3 text-neutral-700">Todavía no hay publicaciones.</li>}
        </ul>
      </section>
    </div>
  );
}
