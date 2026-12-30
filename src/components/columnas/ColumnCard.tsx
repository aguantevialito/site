import Link from "next/link";
import { fmtColumnDate, PERIODICITY_LABEL, type Column } from "@/lib/columns";
import type { ColumnStats } from "@/lib/column-stats";

export function TagChips({ tags, linked = true }: { tags: string[]; linked?: boolean }) {
  if (tags.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {tags.map((t) => (
        <li key={t}>
          {linked ? (
            <Link
              href={`/columnas?tag=${encodeURIComponent(t)}`}
              className="relative z-10 inline-block rounded-full border border-gold-600/60 px-2.5 py-0.5 text-xs font-semibold text-gold-700 hover:bg-gold-500 hover:text-ink"
            >
              #{t}
            </Link>
          ) : (
            <span className="inline-block rounded-full border border-gold-500/60 px-2.5 py-0.5 text-xs font-semibold text-gold-500">
              #{t}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function StatsLine({ stats, className = "" }: { stats: ColumnStats; className?: string }) {
  return (
    <p className={`flex gap-4 text-sm ${className}`}>
      <span>♥ {stats.likes} {stats.likes === 1 ? "like" : "likes"}</span>
      <span>💬 {stats.comments} {stats.comments === 1 ? "comentario" : "comentarios"}</span>
    </p>
  );
}

export default function ColumnCard({ column, stats }: { column: Column; stats: ColumnStats }) {
  return (
    <article className="card card-hover group relative flex flex-col overflow-hidden border-t-4 border-t-gold-500 bg-white">
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wide">
          <span className="rounded-full bg-ink px-3 py-1 font-semibold text-gold-500">
            {PERIODICITY_LABEL[column.periodicity]}
          </span>
          <time dateTime={column.date} className="text-neutral-700">{fmtColumnDate(column.date)}</time>
        </div>
        <h3 className="mt-3 font-display text-xl font-semibold leading-tight">
          <Link href={`/columnas/${column.slug}`} className="after:absolute after:inset-0 hover:underline">
            {column.title}
          </Link>
        </h3>
        <p className="mt-2 text-neutral-700">{column.excerpt}</p>
        <div className="mt-4"><TagChips tags={column.tags} /></div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-xs text-neutral-700">
          <span>Por {column.author}</span>
          <StatsLine stats={stats} className="!text-xs" />
        </div>
      </div>
    </article>
  );
}
