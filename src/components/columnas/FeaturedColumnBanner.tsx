import Link from "next/link";
import { fmtColumnDate, PERIODICITY_LABEL, type Column } from "@/lib/columns";
import type { ColumnStats } from "@/lib/column-stats";
import ColumnBody from "./ColumnBody";
import LikeButton from "./LikeButton";

/** Widget de portada: la ultima columna. "Leer columna" despliega el texto completo en el mismo lugar. */
export default function FeaturedColumnBanner({
  column,
  stats,
  liked,
  loggedIn,
}: {
  column: Column;
  stats: ColumnStats;
  liked: boolean;
  loggedIn: boolean;
}) {
  const href = `/columnas/${column.slug}`;
  return (
    <aside
      id={`columna-${column.slug}`}
      aria-labelledby={`columna-titulo-${column.slug}`}
      className="relative scroll-mt-4 overflow-hidden rounded-2xl border-2 border-gold-500 bg-ink-soft/95 p-4 text-white shadow-xl"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="eyebrow !text-xs">Columna del Hincha</p>
        <span className="rounded-full bg-gold-500 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-ink">
          {PERIODICITY_LABEL[column.periodicity]}
        </span>
      </div>
      <h2 id={`columna-titulo-${column.slug}`} className="mt-2 font-display text-lg font-bold leading-snug">
        <Link href={href} className="hover:text-gold-500">{column.title}</Link>
      </h2>
      <p className="mt-2 text-xs text-white/60">
        {column.author} · <time dateTime={column.date}>{fmtColumnDate(column.date)}</time>
      </p>
      {column.tags.length > 0 && (
        <p className="mt-2 flex flex-wrap gap-1.5 text-[0.7rem] font-semibold text-gold-500">
          {column.tags.slice(0, 3).map((t) => (
            <span key={t} className="rounded-full border border-gold-500/50 px-2 py-0.5">#{t}</span>
          ))}
        </p>
      )}

      <details className="group mt-3">
        <summary className="btn btn-gold !inline-flex !px-3 !py-1.5 !text-sm cursor-pointer list-none [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Leer columna completa ▾</span>
          <span className="hidden group-open:inline">Cerrar columna ▴</span>
        </summary>
        <div className="mt-3 border-t border-white/15 pt-2">
          <p className="text-sm italic text-white/75">{column.excerpt}</p>
          <ColumnBody source={column.content} compact />
          <Link href={href} className="mt-4 inline-block text-xs font-semibold text-gold-500 underline">
            Abrir en su propia página →
          </Link>
        </div>
      </details>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <LikeButton slug={column.slug} count={stats.likes} liked={liked} loggedIn={loggedIn} from="home" dark compact />
        <Link
          href={`${href}#comentarios`}
          className="inline-flex items-center gap-1.5 rounded-full border-2 border-gold-500 px-3 py-1 text-sm font-semibold text-gold-500 hover:bg-gold-500 hover:text-ink"
        >
          💬 Comentar · {stats.comments}
        </Link>
      </div>
      <Link href="/columnas" className="mt-3 inline-block text-xs font-semibold text-gold-500 underline">
        Ver todas las columnas →
      </Link>
    </aside>
  );
}
