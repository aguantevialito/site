import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { moderate, saveSocialPage } from "./actions";

export const metadata: Metadata = { title: "Administrar comunidad", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function ModButtons({ kind, id }: { kind: "thread" | "post"; id: string }) {
  return (
    <form action={moderate} className="flex gap-2">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <button name="status" value="APPROVED" className="rounded bg-gold-500 px-3 py-1 text-sm font-semibold">
        Aprobar
      </button>
      <button name="status" value="REJECTED" className="rounded border border-neutral-500 px-3 py-1 text-sm">
        Rechazar
      </button>
    </form>
  );
}

export default async function AdminComunidad() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") notFound();

  const [threads, posts, pages] = await Promise.all([
    db.thread.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { author: true } }),
    db.post.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { author: true, thread: { select: { title: true } } } }),
    db.socialPage.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="font-display text-4xl font-bold uppercase">Administrar comunidad</h1>

      <section className="mt-8" aria-labelledby="mod">
        <h2 id="mod" className="font-display text-2xl font-bold uppercase">
          Moderación ({threads.length + posts.length} pendientes)
        </h2>
        <ul className="mt-4 space-y-3">
          {threads.map((t) => (
            <li key={t.id} className="rounded border border-neutral-300 p-4">
              <p className="text-sm text-neutral-700">
                Hilo nuevo de {t.author.name} ({t.author.provider}) · {t.category}
              </p>
              <p className="mt-1 font-semibold">{t.title}</p>
              <p className="my-2 whitespace-pre-line break-words">{t.body}</p>
              <ModButtons kind="thread" id={t.id} />
            </li>
          ))}
          {posts.map((p) => (
            <li key={p.id} className="rounded border border-neutral-300 p-4">
              <p className="text-sm text-neutral-700">
                Respuesta de {p.author.name} ({p.author.provider}) en "{p.thread.title}"
              </p>
              <p className="my-2 whitespace-pre-line break-words">{p.body}</p>
              <ModButtons kind="post" id={p.id} />
            </li>
          ))}
          {threads.length + posts.length === 0 && <li className="text-neutral-700">Nada pendiente.</li>}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="pg">
        <h2 id="pg" className="font-display text-2xl font-bold uppercase">Páginas de hinchas</h2>
        <p className="mt-1 text-sm text-neutral-700">
          Instagram: pega el enlace de la última publicación (https://www.instagram.com/p/…). Facebook: basta el enlace
          del perfil, y se muestra su línea de tiempo.
        </p>
        <div className="mt-4 space-y-4">
          {pages.map((pg) => (
            <form key={pg.id} action={saveSocialPage} className="grid gap-2 rounded border border-neutral-300 p-4">
              <input type="hidden" name="id" value={pg.id} />
              <h3 className="font-semibold">{pg.name}</h3>
              <div className="grid gap-2 sm:grid-cols-3">
                <label className="text-sm">
                  Red
                  <select name="platform" defaultValue={pg.platform} className="mt-1 block w-full rounded border border-neutral-400 p-2">
                    <option value="instagram">Instagram</option>
                    <option value="facebook">Facebook</option>
                  </select>
                </label>
                <label className="text-sm sm:col-span-2">
                  Usuario (sin @)
                  <input name="handle" defaultValue={pg.handle} className="mt-1 block w-full rounded border border-neutral-400 p-2" />
                </label>
              </div>
              <label className="text-sm">
                URL del perfil
                <input name="profileUrl" type="url" defaultValue={pg.profileUrl} className="mt-1 block w-full rounded border border-neutral-400 p-2" />
              </label>
              <label className="text-sm">
                URL de la última publicación (Instagram)
                <input name="latestPostUrl" type="url" defaultValue={pg.latestPostUrl} className="mt-1 block w-full rounded border border-neutral-400 p-2" />
              </label>
              <button className="justify-self-start rounded bg-ink px-4 py-2 font-semibold text-gold-500">Guardar</button>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
