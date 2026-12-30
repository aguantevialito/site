import Link from "next/link";
import { columnsHref } from "./TagFilterBar";

export default function Pagination({ page, totalPages, tag }: { page: number; totalPages: number; tag?: string }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const box = "inline-flex min-w-10 items-center justify-center rounded border px-3 py-2 text-sm font-semibold";
  return (
    <nav aria-label="Paginación" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={columnsHref(tag, page - 1)} rel="prev" className={`${box} border-neutral-400 hover:bg-gold-50`}>← Anterior</Link>
      ) : (
        <span aria-disabled="true" className={`${box} border-neutral-200 text-neutral-400`}>← Anterior</span>
      )}
      {pages.map((p) => (
        <Link
          key={p}
          href={columnsHref(tag, p)}
          aria-current={p === page ? "page" : undefined}
          className={`${box} ${p === page ? "border-ink bg-ink text-gold-500" : "border-neutral-400 hover:bg-gold-50"}`}
        >
          {p}
        </Link>
      ))}
      {page < totalPages ? (
        <Link href={columnsHref(tag, page + 1)} rel="next" className={`${box} border-neutral-400 hover:bg-gold-50`}>Siguiente →</Link>
      ) : (
        <span aria-disabled="true" className={`${box} border-neutral-200 text-neutral-400`}>Siguiente →</span>
      )}
    </nav>
  );
}
