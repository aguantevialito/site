import Link from "next/link";
import type { Article } from "@prisma/client";
import NewsImg from "./NewsImg";

export const fmtDate = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("es-CL", { dateStyle: "long", timeZone: "America/Santiago" }).format(d) : "";

/** Fecha y hora en horario de Chile: el orden de las noticias es cronologico y la hora lo hace visible. */
export const fmtDateTime = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("es-CL", { dateStyle: "long", timeStyle: "short", timeZone: "America/Santiago" }).format(d) : "";

export default function NewsCard({ a, large = false }: { a: Article; large?: boolean }) {
  return (
    <article
      className={`card card-hover group relative flex flex-col overflow-hidden ${large ? "md:col-span-2" : ""}`}
    >
      <div className="overflow-hidden bg-ink">
        <NewsImg
          id={a.id}
          slug={a.slug}
          hasImage={!!a.imageUrl}
          alt=""
          className="aspect-[1200/630] w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className={`flex flex-1 flex-col p-5 ${large ? "md:p-8" : ""}`}>
        <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wide">
          {a.category && (
            <span className="rounded-full bg-gold-500 px-3 py-1 font-semibold text-ink">{a.category}</span>
          )}
          <time dateTime={a.publishedAt?.toISOString()} className="text-neutral-700">
            {fmtDateTime(a.publishedAt)}
          </time>
        </div>
        <h3 className={`mt-3 font-display font-semibold leading-tight ${large ? "text-3xl" : "text-xl"}`}>
          {/* El enlace cubre toda la tarjeta */}
          <Link href={`/noticias/${a.slug}`} className="after:absolute after:inset-0 hover:underline">
            {a.title}
          </Link>
        </h3>
        <p className="mt-2 text-neutral-700">{a.excerpt}</p>
        <p className="mt-auto pt-4 text-xs text-neutral-600">Fuente: {a.sourceName}</p>
      </div>
    </article>
  );
}
