import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import AuthPanel from "@/components/AuthPanel";
import AuthorLine from "@/components/AuthorLine";
import { db } from "@/lib/db";
import { fmtDateTime, LIMITS } from "@/lib/community";
import ModDeleteForm from "@/components/ModDeleteForm";
import { createPost, deletePost, deleteThread } from "../../actions";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ aviso?: string }> };

const getThread = (id: string) =>
  db.thread.findFirst({
    where: { id, status: "APPROVED" },
    include: {
      author: { select: { name: true, provider: true } },
      posts: {
        where: { status: "APPROVED" },
        orderBy: { createdAt: "asc" },
        include: { author: { select: { name: true, provider: true } } },
      },
    },
  });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getThread((await params).id);
  if (!t) return {};
  return {
    title: t.title,
    description: t.body.slice(0, 150),
    alternates: { canonical: `/comunidad/hilo/${t.id}` },
  };
}

const AVISOS: Record<string, string> = {
  limite: "Alcanzaste el límite de publicaciones por hora. Intenta de nuevo más tarde.",
};

export default async function HiloPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { aviso } = await searchParams;
  const [t, session] = await Promise.all([getThread(id), auth()]);
  if (!t) notFound();
  const isMod = session?.user?.role === "ADMIN";

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <nav aria-label="Migas de pan" className="text-sm text-neutral-700">
        <Link href="/comunidad#foro" className="underline">Comunidad</Link> / {t.category}
      </nav>
      <h1 className="mt-3 font-display text-3xl font-bold leading-tight md:text-4xl">{t.title}</h1>

      <article className="mt-6 rounded-lg border-2 border-gold-500 p-5">
        <header className="flex flex-wrap items-baseline justify-between gap-2">
          <AuthorLine author={t.author} />
          <time dateTime={t.createdAt.toISOString()} className="text-sm text-neutral-700">
            {fmtDateTime(t.createdAt)}
          </time>
        </header>
        <p className="mt-3 whitespace-pre-line break-words text-justify hyphens-auto">{t.body}</p>
        {isMod && (
          <div className="mt-3 flex justify-end">
            <ModDeleteForm
              action={deleteThread}
              fields={{ id: t.id }}
              label="Eliminar hilo"
              confirmText="¿Eliminar este hilo y todas sus respuestas?"
            />
          </div>
        )}
      </article>

      <section id="respuestas" aria-labelledby="t-resp" className="mt-8 scroll-mt-6">
        <h2 id="t-resp" className="font-display text-2xl font-bold uppercase">
          Respuestas ({t.posts.length})
        </h2>

        {aviso && AVISOS[aviso] && (
          <p role="status" className="mt-4 rounded border-l-4 border-gold-500 bg-gold-50 p-4">{AVISOS[aviso]}</p>
        )}

        {t.posts.length === 0 ? (
          <p className="mt-4 text-neutral-700">Todavía nadie respondió. ¡Escribe la primera respuesta!</p>
        ) : (
          <ol className="mt-4 space-y-4">
            {t.posts.map((p, i) => (
              <li key={p.id}>
                <article className="rounded-lg border border-neutral-200 p-4">
                  <header className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span className="text-sm text-neutral-700">#{i + 1}</span>
                      <AuthorLine author={p.author} />
                    </span>
                    <time dateTime={p.createdAt.toISOString()} className="text-sm text-neutral-700">
                      {fmtDateTime(p.createdAt)}
                    </time>
                  </header>
                  <p className="mt-2 whitespace-pre-line break-words text-justify hyphens-auto">{p.body}</p>
                  {isMod && (
                    <div className="mt-2 flex justify-end">
                      <ModDeleteForm
                        action={deletePost}
                        fields={{ id: p.id, threadId: t.id }}
                        confirmText="¿Eliminar esta respuesta?"
                      />
                    </div>
                  )}
                </article>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-6">
          {session?.user ? (
            <form action={createPost} className="grid gap-2">
              <input type="hidden" name="threadId" value={t.id} />
              <label htmlFor="reply" className="font-semibold">Tu respuesta</label>
              <textarea
                id="reply"
                name="body"
                required
                rows={4}
                maxLength={LIMITS.post}
                className="rounded border border-neutral-400 p-3"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-neutral-700">Se publica de inmediato. Escribe con respeto.</p>
                <button className="rounded bg-ink px-5 py-2 font-semibold text-gold-500 hover:bg-ink-soft">
                  Responder
                </button>
              </div>
            </form>
          ) : null}
          <div className="mt-4">
            <AuthPanel redirectTo={`/comunidad/hilo/${t.id}`} />
          </div>
        </div>
      </section>
    </div>
  );
}
