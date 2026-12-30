import Link from "next/link";

export const columnsHref = (tag?: string, page?: number) => {
  const q = new URLSearchParams();
  if (tag) q.set("tag", tag);
  if (page && page > 1) q.set("page", String(page));
  const s = q.toString();
  return s ? `/columnas?${s}` : "/columnas";
};

/** Filtro por tags. Cada enlace lleva a la pagina 1 del tag elegido. */
export default function TagFilterBar({ tags, active }: { tags: string[]; active?: string }) {
  const isActive = (t: string) => active?.toLowerCase() === t.toLowerCase();
  const base = "inline-block rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors";
  return (
    <nav aria-label="Filtrar por tag">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            href="/columnas"
            aria-current={!active ? "true" : undefined}
            className={`${base} ${!active ? "border-ink bg-ink text-gold-500" : "border-neutral-400 hover:border-ink"}`}
          >
            Todas
          </Link>
        </li>
        {tags.map((t) => (
          <li key={t}>
            <Link
              href={columnsHref(t)}
              aria-current={isActive(t) ? "true" : undefined}
              className={`${base} ${isActive(t) ? "border-gold-500 bg-gold-500 text-ink" : "border-neutral-400 hover:border-gold-600 hover:bg-gold-50"}`}
            >
              #{t}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
