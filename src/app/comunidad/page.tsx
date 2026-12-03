import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import AuthPanel from "@/components/AuthPanel";
import PageShell from "@/components/PageShell";
import AuthorLine from "@/components/AuthorLine";
import { db } from "@/lib/db";
import { fmtDateTime, LIMITS, THREAD_CATEGORIES } from "@/lib/community";
import { facebookPluginUrl, instagramEmbedUrl } from "@/lib/social";
import { createThread } from "./actions";

export const metadata: Metadata = {
  title: "Comunidad",
  description:
    "Foro de hinchas de Arturo Fernández Vial: abre hilos, responde y revisa las principales páginas de hinchas en Instagram y Facebook.",
  alternates: { canonical: "/comunidad" },
};
export const dynamic = "force-dynamic";

type SP = { aviso?: string; categoria?: string };

const AVISOS: Record<string, string> = {
  limite: "Alcanzaste el límite de publicaciones por hora. Intenta de nuevo más tarde.",
};

export default async function ComunidadPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const session = await auth();
  const categoria = (THREAD_CATEGORIES as readonly string[]).includes(sp.categoria ?? "") ? sp.categoria : undefined;

  const [threads, pages] = await Promise.all([
    db.thread.findMany({
      where: { status: "APPROVED", ...(categoria ? { category: categoria } : {}) },
      orderBy: { lastPostAt: "desc" },
      take: 40,
      include: {
        author: { select: { name: true, provider: true } },
        _count: { select: { posts: { where: { status: "APPROVED" } } } },
      },
    }),
    db.socialPage.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <PageShell
      wide
      title="Comunidad"
      intro="Conversa con la hinchada y sigue a las principales páginas aurinegras en redes."
    >
      <nav aria-label="Secciones de comunidad" className="mt-4 flex gap-4 text-sm font-semibold">
        <a href="#foro" className="underline decoration-gold-500 decoration-2 underline-offset-4">Foro de hinchas</a>
        <a href="#paginas" className="underline decoration-gold-500 decoration-2 underline-offset-4">Páginas de hinchas</a>
      </nav>

      {/* PARTE 1: foro con hilos */}
      <section id="foro" aria-labelledby="t-foro" className="mt-10 scroll-mt-6">
        <h2 id="t-foro" className="font-display text-3xl font-bold uppercase">Foro de hinchas</h2>

        {sp.aviso && AVISOS[sp.aviso] && (
          <p role="status" className="mt-4 rounded border-l-4 border-gold-500 bg-gold-50 p-4">{AVISOS[sp.aviso]}</p>
        )}

        <div className="mt-4">
          <AuthPanel redirectTo="/comunidad#foro" />
        </div>

        {session?.user && (
          <details className="mt-4 rounded-lg border border-neutral-300 p-5" open={sp.aviso === undefined ? false : undefined}>
            <summary className="cursor-pointer font-display text-xl font-bold uppercase">Abrir un hilo nuevo</summary>
            <form action={createThread} className="mt-4 grid gap-3">
              <label className="grid gap-1 font-semibold">
                Título
                <input
                  name="title"
                  required
                  minLength={LIMITS.titleMin}
                  maxLength={LIMITS.title}
                  className="rounded border border-neutral-400 p-2 font-normal"
                />
              </label>
              <label className="grid gap-1 font-semibold">
                Tema
                <select name="category" className="rounded border border-neutral-400 p-2 font-normal">
                  {THREAD_CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 font-semibold">
                Mensaje
                <textarea
                  name="body"
                  required
                  rows={5}
                  maxLength={LIMITS.thread}
                  className="rounded border border-neutral-400 p-2 font-normal"
                />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-neutral-700">Se publica de inmediato. Escribe con respeto.</p>
                <button className="rounded bg-ink px-5 py-2 font-semibold text-gold-500 hover:bg-ink-soft">
                  Publicar hilo
                </button>
              </div>
            </form>
          </details>
        )}

        <nav aria-label="Filtrar por tema" className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/comunidad#foro"
            aria-current={!categoria ? "true" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${!categoria ? "border-gold-500 bg-gold-500 font-semibold" : "border-neutral-400"}`}
          >
            Todos
          </Link>
          {THREAD_CATEGORIES.map((c) => (
            <Link
              key={c}
              href={`/comunidad?categoria=${encodeURIComponent(c)}#foro`}
              aria-current={categoria === c ? "true" : undefined}
              className={`rounded-full border px-3 py-1 text-sm ${categoria === c ? "border-gold-500 bg-gold-500 font-semibold" : "border-neutral-400"}`}
            >
              {c}
            </Link>
          ))}
        </nav>

        {threads.length === 0 ? (
          <p className="mt-6 text-neutral-700">Aún no hay hilos en este tema. ¡Abre el primero!</p>
        ) : (
          <ul className="mt-4 divide-y divide-neutral-200 rounded-lg border border-neutral-200">
            {threads.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <h3 className="font-display text-xl font-semibold leading-tight">
                    <Link href={`/comunidad/hilo/${t.id}`} className="hover:underline">
                      {t.title}
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm text-neutral-700">
                    <span className="mr-2 rounded bg-gold-500 px-2 py-0.5 text-xs font-semibold text-ink">{t.category}</span>
                    por <AuthorLine author={t.author} /> · {fmtDateTime(t.createdAt)}
                  </p>
                </div>
                <div className="text-right text-sm text-neutral-700">
                  <p className="font-semibold text-ink">{t._count.posts} respuestas</p>
                  <p>Última actividad {fmtDateTime(t.lastPostAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* PARTE 2: páginas de hinchas */}
      <section id="paginas" aria-labelledby="t-paginas" className="mt-16 scroll-mt-6">
        <h2 id="t-paginas" className="font-display text-3xl font-bold uppercase">Páginas de hinchas</h2>
        <p className="mt-2 text-neutral-700">
          Las cuentas que más hablan del Vial en redes. Cada tarjeta muestra su última publicación.
        </p>
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {pages.map((pg) => {
            const embed =
              pg.platform === "instagram"
                ? pg.latestPostUrl && instagramEmbedUrl(pg.latestPostUrl)
                : pg.profileUrl && facebookPluginUrl(pg.profileUrl);
            return (
              <article key={pg.id} className="flex flex-col rounded-lg border border-neutral-200 p-4">
                <h3 className="font-display text-xl font-semibold">{pg.name}</h3>
                <p className="text-sm capitalize text-neutral-700">
                  {pg.platform}
                  {pg.handle && ` · @${pg.handle}`}
                </p>
                <div className="mt-3 flex-1">
                  {embed ? (
                    <iframe
                      src={embed}
                      title={`Última publicación de ${pg.name}`}
                      loading="lazy"
                      className="h-[520px] w-full rounded border-0"
                      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                    />
                  ) : (
                    <p className="rounded bg-gold-50 p-3 text-sm">Publicación no disponible por ahora.</p>
                  )}
                </div>
                {pg.profileUrl && (
                  <a
                    href={pg.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 font-semibold underline decoration-gold-500 decoration-2 underline-offset-4"
                  >
                    Ver perfil
                  </a>
                )}
              </article>
            );
          })}
        </div>
        {session?.user?.role === "ADMIN" && (
          <p className="mt-4 text-sm">
            <Link href="/admin/comunidad" className="font-semibold underline">Administrar comunidad</Link>
          </p>
        )}
      </section>
    </PageShell>
  );
}
