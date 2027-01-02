import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { PLATFORM_LABEL, type Platform } from "@/lib/videos/parse";
import { addVideo, deleteVideo, runDiscovery } from "./actions";

export const metadata: Metadata = { title: "Administrar videos", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type SP = { added?: string; known?: string; err?: string; msg?: string; disc?: string };

export default async function AdminVideos({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") notFound();
  const sp = await searchParams;
  const videos = await db.video.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  const hasApi = !!process.env.YOUTUBE_API_KEY || !!process.env.YOUTUBE_CHANNEL_IDS;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="font-display text-4xl font-bold uppercase">Administrar videos</h1>
      <p className="mt-2 text-sm">
        <Link href="/multimedia/videos" className="underline">Ver galería pública</Link> ·{" "}
        <Link href="/admin/comunidad" className="underline">Administrar comunidad</Link> ·{" "}
        <Link href="/admin/colecciones" className="underline">Colección de hinchas</Link>
      </p>

      {(sp.added || sp.known || sp.msg || sp.disc) && (
        <p role="status" className="mt-4 rounded border-l-4 border-gold-500 bg-gold-50 p-3">
          {sp.msg === "vacio" && "Pega al menos un enlace."}
          {sp.added !== undefined && `Agregados: ${sp.added}. Ya existían: ${sp.known ?? 0}.`}
          {sp.disc && `Descubrimiento automático: ${sp.disc}.`}
        </p>
      )}
      {sp.err && (
        <p role="alert" className="mt-4 rounded border-l-4 border-red-700 bg-red-50 p-3 text-red-900">
          {sp.err}
        </p>
      )}

      <section className="mt-8" aria-labelledby="add">
        <h2 id="add" className="font-display text-2xl font-bold uppercase">Agregar por enlace</h2>
        <p className="mt-1 text-sm text-neutral-700">
          Un enlace por línea (hasta 20). Acepta YouTube (videos y Shorts), TikTok, Instagram (publicaciones y Reels) y X.
          Los enlaces cortos de TikTok (vm.tiktok.com) también funcionan. YouTube y TikTok se verifican y traen su
          título solos. En Instagram y X, escribe el título.
        </p>
        <form action={addVideo} className="mt-3 grid gap-3">
          <textarea
            name="urls"
            rows={4}
            required
            placeholder="https://www.youtube.com/shorts/…&#10;https://www.tiktok.com/@usuario/video/…"
            className="rounded border border-neutral-400 p-2"
          />
          <label className="grid gap-1 text-sm font-semibold">
            Título (opcional; solo si pegas un único enlace)
            <input name="title" maxLength={160} className="rounded border border-neutral-400 p-2 font-normal" />
          </label>
          <button className="justify-self-start rounded bg-ink px-5 py-2 font-semibold text-gold-500 hover:bg-ink-soft">
            Agregar
          </button>
        </form>
      </section>

      <section className="mt-10" aria-labelledby="disc">
        <h2 id="disc" className="font-display text-2xl font-bold uppercase">Descubrimiento en YouTube</h2>
        <p className="mt-1 text-sm text-neutral-700">
          {hasApi
            ? "Busca videos nuevos del Vial en los canales y la búsqueda configurados. También corre con cada ingesta de noticias."
            : "Sin configurar. Define YOUTUBE_API_KEY (búsqueda) o YOUTUBE_CHANNEL_IDS (canales a seguir) en .env."}
        </p>
        <form action={runDiscovery} className="mt-3">
          <button disabled={!hasApi} className="rounded bg-gold-500 px-4 py-2 font-semibold disabled:opacity-50">
            Buscar ahora
          </button>
        </form>
      </section>

      <section className="mt-10" aria-labelledby="list">
        <h2 id="list" className="font-display text-2xl font-bold uppercase">Videos cargados ({videos.length})</h2>
        <ul className="mt-3 divide-y divide-neutral-200 rounded border border-neutral-200">
          {videos.map((v) => (
            <li key={v.id} className="flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{v.title}</p>
                <p className="text-xs text-neutral-700">
                  {PLATFORM_LABEL[v.platform as Platform] ?? v.platform}
                  {v.isShort ? " · corto" : ""} · {v.source === "auto" ? "automático" : "manual"} ·{" "}
                  <a href={v.url} target="_blank" rel="noopener noreferrer" className="underline">abrir</a>
                </p>
              </div>
              <form action={deleteVideo}>
                <input type="hidden" name="id" value={v.id} />
                <button className="rounded border border-neutral-500 px-3 py-1 text-sm">Quitar</button>
              </form>
            </li>
          ))}
          {videos.length === 0 && <li className="p-3 text-neutral-700">Todavía no hay videos.</li>}
        </ul>
      </section>
    </div>
  );
}
