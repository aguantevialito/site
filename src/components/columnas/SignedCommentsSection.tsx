import Link from "next/link";
import { addComment, deleteColumnComment } from "@/app/columnas/actions";
import ModDeleteForm from "@/components/ModDeleteForm";
import { fmtDateTime } from "@/lib/community";
import { COMMENT_LIMITS } from "@/lib/column-limits";

export type SignedComment = { id: string; authorSignature: string; body: string; createdAt: Date };

const AVISOS: Record<string, string> = {
  largo: `El comentario debe tener entre ${COMMENT_LIMITS.min} y ${COMMENT_LIMITS.max} caracteres.`,
  limite: "Alcanzaste el límite de comentarios por hora. Intenta de nuevo más tarde.",
};

export default function SignedCommentsSection({
  slug,
  comments,
  loggedIn,
  aviso,
  isMod = false,
}: {
  slug: string;
  comments: SignedComment[];
  loggedIn: boolean;
  aviso?: string;
  isMod?: boolean;
}) {
  const next = encodeURIComponent(`/columnas/${slug}`);
  return (
    <section id="comentarios" aria-labelledby="com-h" className="mt-10 scroll-mt-6">
      <h2 id="com-h" className="font-display text-2xl font-bold uppercase">Comentarios ({comments.length})</h2>

      {aviso && AVISOS[aviso] && (
        <p role="status" className="mt-4 rounded border-l-4 border-red-700 bg-red-50 p-4 text-red-900">{AVISOS[aviso]}</p>
      )}

      {loggedIn ? (
        <form action={addComment} className="mt-4 grid gap-2">
          <input type="hidden" name="slug" value={slug} />
          <label htmlFor="comentario" className="font-semibold">Deja tu mensaje de apoyo</label>
          <textarea
            id="comentario"
            name="body"
            required
            minLength={COMMENT_LIMITS.min}
            maxLength={COMMENT_LIMITS.max}
            rows={3}
            className="rounded border border-neutral-400 p-3"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-neutral-700">
              Entre {COMMENT_LIMITS.min} y {COMMENT_LIMITS.max} caracteres. Se publica con tu firma.
            </p>
            <button className="rounded bg-ink px-5 py-2 font-semibold text-gold-500 hover:bg-ink-soft">Comentar</button>
          </div>
        </form>
      ) : (
        <div className="mt-4 rounded border-l-4 border-gold-500 bg-gold-50 p-4">
          <p className="font-semibold">Inicia sesión para comentar.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Link href={`/ingresar?next=${next}`} className="rounded bg-ink px-5 py-2 font-semibold text-gold-500 hover:bg-ink-soft">Ingresar</Link>
            <Link href={`/registro?next=${next}`} className="rounded bg-gold-500 px-5 py-2 font-semibold text-ink hover:bg-gold-300">Crear cuenta</Link>
          </div>
        </div>
      )}

      {comments.length === 0 ? (
        <p className="mt-6 text-neutral-700">Aún no hay comentarios. ¡Sé el primero en apoyar!</p>
      ) : (
        <ol className="mt-6 space-y-4">
          {comments.map((c) => (
            <li key={c.id}>
              <article className="rounded-lg border border-neutral-200 p-4">
                <p className="whitespace-pre-line break-words text-justify hyphens-auto">{c.body}</p>
                <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-700">
                  <span>
                    — <strong>{c.authorSignature}</strong> ·{" "}
                    <time dateTime={c.createdAt.toISOString()}>{fmtDateTime(c.createdAt)}</time>
                  </span>
                  {isMod && (
                    <ModDeleteForm
                      action={deleteColumnComment}
                      fields={{ id: c.id, slug }}
                      confirmText="¿Eliminar este comentario?"
                    />
                  )}
                </footer>
              </article>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
