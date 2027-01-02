import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ImageUploader from "@/components/coleccion/ImageUploader";
import { db } from "@/lib/db";
import { CATEGORIES, COLLECTION_PATH, fmtDay, getCollection, isAdmin, MAX_ITEMS } from "@/lib/fan-collections";
import { fmtDateTime } from "@/lib/community";
import { addVideos, deleteCollection, deleteItem, moveItem, setCover, updateCollection, updateItem } from "../actions";
import CollectionFields from "../CollectionFields";

export const metadata: Metadata = { title: "Editar colección", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type SP = { msg?: string; err?: string };

const MSG: Record<string, string> = {
  creada: "Colección creada. Ahora sube las fotos o agrega los videos. Queda como borrador hasta que marques “Publicada”.",
  guardada: "Cambios guardados.",
  elemento: "Pie de foto guardado.",
  quitado: "Elemento quitado.",
  portada: "Portada actualizada.",
};

const btn = "rounded border border-neutral-500 px-2.5 py-1 text-xs";

export default async function EditColeccion({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  if (!(await isAdmin()).ok) notFound();
  const { id } = await params;
  const sp = await searchParams;
  const c = await getCollection(id, { onlyPublished: false });
  if (!c) notFound();
  const creator = c.createdById ? await db.user.findUnique({ where: { id: c.createdById }, select: { name: true } }) : null;
  const coverId = c.coverId ?? c.items.find((i) => i.kind === "image")?.id;
  const msg = sp.msg?.startsWith("videos:") ? `Videos agregados: ${sp.msg.slice(7)}.` : sp.msg ? MSG[sp.msg] : undefined;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <p className="text-sm">
        <Link href="/admin/colecciones" className="underline">← Todas las colecciones</Link> ·{" "}
        <Link href={`${COLLECTION_PATH}/${c.id}`} className="underline">{c.published ? "Ver publicada" : "Vista previa"}</Link>
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold uppercase">{c.title}</h1>
      <p className="mt-1 text-sm text-neutral-700">
        {CATEGORIES[c.category].label} · aportada por <strong>{c.contributorName}</strong> el {fmtDay(c.receivedAt)} ·{" "}
        {c.published ? <span className="font-semibold text-green-800">publicada</span> : <span className="font-semibold text-amber-800">borrador</span>}
      </p>
      <p className="mt-1 text-xs text-neutral-600">
        Registrada el {fmtDateTime(c.createdAt)}
        {creator ? ` por ${creator.name}` : ""} · última modificación {fmtDateTime(c.updatedAt)}
        {c.contributorContact ? ` · contacto: ${c.contributorContact}` : ""}
      </p>

      {msg && <p role="status" className="mt-4 rounded border-l-4 border-gold-500 bg-gold-50 p-3">{msg}</p>}
      {sp.err && <p role="alert" className="mt-4 rounded border-l-4 border-red-700 bg-red-50 p-3 text-red-900">{sp.err}</p>}

      <section className="mt-8" aria-labelledby="fotos">
        <h2 id="fotos" className="font-display text-2xl font-bold uppercase">Subir fotos</h2>
        <div className="mt-3">
          <ImageUploader collectionId={c.id} />
        </div>
      </section>

      <section className="mt-10" aria-labelledby="videos">
        <h2 id="videos" className="font-display text-2xl font-bold uppercase">Agregar videos</h2>
        <p className="mt-1 text-sm text-neutral-700">
          Un enlace por línea (YouTube, TikTok, Instagram o X). Si el hincha te mandó el video por WhatsApp, súbelo a YouTube
          como “No listado” y pega aquí el enlace.
        </p>
        <form action={addVideos} className="mt-3 grid gap-3">
          <input type="hidden" name="id" value={c.id} />
          <textarea name="urls" rows={3} required placeholder="https://www.youtube.com/watch?v=…" className="rounded border border-neutral-400 p-2" />
          <label className="grid gap-1 text-sm font-semibold">
            Descripción del video (opcional; solo si pegas un enlace)
            <input name="caption" maxLength={200} className="rounded border border-neutral-400 p-2 font-normal" />
          </label>
          <button className="justify-self-start rounded bg-ink px-5 py-2 font-semibold text-gold-500 hover:bg-ink-soft">Agregar videos</button>
        </form>
      </section>

      <section id="elementos" className="mt-10 scroll-mt-6" aria-labelledby="t-elementos">
        <h2 id="t-elementos" className="font-display text-2xl font-bold uppercase">
          Contenido ({c.items.length} de {MAX_ITEMS})
        </h2>
        <ul className="mt-3 divide-y divide-neutral-200 rounded border border-neutral-200">
          {c.items.map((it, i) => (
            <li key={it.id} className="flex flex-wrap items-start gap-3 p-3">
              {it.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.thumb!} alt="" className="size-20 shrink-0 rounded object-cover" />
              ) : it.video?.thumb ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.video.thumb} alt="" className="size-20 shrink-0 rounded object-cover" />
              ) : (
                <span className="flex size-20 shrink-0 items-center justify-center rounded bg-neutral-900 text-2xl text-white">▶</span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs text-neutral-700">
                  #{i + 1} · {it.kind === "image" ? `Foto ${it.width}×${it.height}` : `Video de ${it.video?.label}`}
                  {it.id === coverId && <strong className="ml-1 text-green-800">· portada</strong>}
                  {it.video && (
                    <>
                      {" "}· <a href={it.video.url} target="_blank" rel="noopener noreferrer" className="underline">abrir</a>
                    </>
                  )}
                </p>
                <form action={updateItem} className="mt-1 flex gap-2">
                  <input type="hidden" name="collectionId" value={c.id} />
                  <input type="hidden" name="itemId" value={it.id} />
                  <input name="caption" defaultValue={it.caption} maxLength={200} placeholder="Pie de foto o descripción" aria-label="Pie de foto" className="min-w-0 flex-1 rounded border border-neutral-400 p-1.5 text-sm" />
                  <button className={btn}>Guardar</button>
                </form>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["up", "down"] as const).map((dir) => (
                  <form key={dir} action={moveItem}>
                    <input type="hidden" name="collectionId" value={c.id} />
                    <input type="hidden" name="itemId" value={it.id} />
                    <input type="hidden" name="dir" value={dir} />
                    <button className={btn} disabled={dir === "up" ? i === 0 : i === c.items.length - 1} aria-label={dir === "up" ? "Subir" : "Bajar"}>
                      {dir === "up" ? "↑" : "↓"}
                    </button>
                  </form>
                ))}
                {it.kind === "image" && it.id !== coverId && (
                  <form action={setCover}>
                    <input type="hidden" name="collectionId" value={c.id} />
                    <input type="hidden" name="itemId" value={it.id} />
                    <button className={btn}>Usar de portada</button>
                  </form>
                )}
                <form action={deleteItem}>
                  <input type="hidden" name="collectionId" value={c.id} />
                  <input type="hidden" name="itemId" value={it.id} />
                  <button className={`${btn} border-red-700 text-red-800`}>Quitar</button>
                </form>
              </div>
            </li>
          ))}
          {c.items.length === 0 && <li className="p-3 text-neutral-700">Todavía no hay fotos ni videos.</li>}
        </ul>
      </section>

      <section className="mt-10" aria-labelledby="datos">
        <h2 id="datos" className="font-display text-2xl font-bold uppercase">Datos de la colección</h2>
        <form action={updateCollection} className="mt-3 grid gap-3">
          <input type="hidden" name="id" value={c.id} />
          <CollectionFields v={c} />
          <button className="justify-self-start rounded bg-ink px-5 py-2 font-semibold text-gold-500 hover:bg-ink-soft">Guardar cambios</button>
        </form>
      </section>

      <section className="mt-10 rounded border border-red-300 p-4" aria-labelledby="borrar">
        <h2 id="borrar" className="font-display text-xl font-bold uppercase text-red-900">Eliminar colección</h2>
        <p className="mt-1 text-sm text-neutral-700">Borra la colección con todas sus fotos y videos. No se puede deshacer.</p>
        <form action={deleteCollection} className="mt-3 flex flex-wrap gap-2">
          <input type="hidden" name="id" value={c.id} />
          <input name="confirm" placeholder="Escribe ELIMINAR" aria-label="Confirmación" className="rounded border border-neutral-400 p-2 text-sm" />
          <button className="rounded bg-red-800 px-4 py-2 text-sm font-semibold text-white">Eliminar</button>
        </form>
      </section>
    </div>
  );
}
