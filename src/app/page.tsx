import Image from "next/image";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import Link from "next/link";
import NewsCard from "@/components/NewsCard";
import FeaturedColumnBanner from "@/components/columnas/FeaturedColumnBanner";
import { getColumnStats } from "@/lib/column-stats";
import { getHomeColumns } from "@/lib/columns";
import { getHomeNews } from "@/lib/news/queries";
import { refreshNewsIfStale } from "@/lib/news/refresh";

// Dinamica: cada visita ve las noticias mas recientes y, si hace falta, dispara la actualizacion
export const dynamic = "force-dynamic";

const QUICK = [
  { href: "/noticias", title: "Noticias", text: "Todo lo que se dice del Vial, resumido." },
  { href: "/multimedia/videos", title: "Videos", text: "Goles, Shorts y momentos de la hinchada." },
  { href: "/multimedia", title: "Fotos", text: "Historia aurinegra en imágenes." },
  { href: "/comunidad", title: "Comunidad", text: "Abre hilos y conversa con la hinchada." },
];

export default async function Home() {
  await refreshNewsIfStale();
  const news = await getHomeNews().catch(() => []);
  const [lead, ...rest] = news;
  const columns = getHomeColumns(2);
  const slugs = columns.map((c) => c.slug);
  const columnStats = await getColumnStats(slugs);
  const userId = columns.length ? (await auth())?.user?.id : undefined;
  const likedSlugs = new Set(
    userId
      ? (
          await db.columnLike
            .findMany({ where: { userId, columnSlug: { in: slugs } }, select: { columnSlug: true } })
            .catch(() => [])
        ).map((l) => l.columnSlug)
      : [],
  );

  return (
    <>
      <section className="hero-bg relative overflow-hidden text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 top-0 hidden h-full w-64 skew-x-[-14deg] bg-gold-500/90 md:block"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-6 md:py-8 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <p className="eyebrow">{lead ? "Noticia destacada" : "La hinchada del Almirante"}</p>
            {lead ? (
              <>
                <h1 className="mt-4 font-display text-3xl font-bold uppercase leading-[1.05] tracking-wide md:text-5xl">
                  <Link href={`/noticias/${lead.slug}`} className="hover:text-gold-500">
                    {lead.title}
                  </Link>
                </h1>
                <p className="mt-4 max-w-2xl text-base text-white/75 md:text-lg">{lead.excerpt}</p>
              </>
            ) : (
              <>
                <h1 className="mt-4 font-display text-5xl font-bold uppercase leading-[1.02] tracking-wide md:text-7xl">
                  Aguante <span className="text-gold-500">Vialito</span>
                </h1>
                <p className="mt-5 max-w-2xl text-lg text-white/75 md:text-xl">
                  El sitio de los hinchas del Club Deportivo Arturo Fernández Vial.
                </p>
              </>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              {lead && (
                <Link href={`/noticias/${lead.slug}`} className="btn btn-gold">
                  Leer noticia
                </Link>
              )}
              {/* Boton "Hazte socio" oculto temporalmente
              <Link href="/socios" className="btn btn-ghost">
                Hazte socio
              </Link>
              */}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <Image
              src="/badge.png"
              alt="Insignia del Club Deportivo Arturo Fernández Vial"
              width={420}
              height={415}
              priority
              className="mx-auto h-auto w-56 drop-shadow-[0_20px_50px_rgba(251,184,43,0.4)] md:w-72"
            />
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="glass rounded-2xl p-4">
                <h2 className="eyebrow !text-xs">Próximo partido</h2>
                <p className="mt-2 text-sm text-white/70">Pronto</p>
              </div>
              <div className="glass rounded-2xl p-4">
                <h2 className="eyebrow !text-xs">Último resultado</h2>
                <p className="mt-2 text-sm text-white/70">Pronto</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Accesos rápidos" className="relative z-10 mx-auto -mt-8 max-w-7xl px-4">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK.map((q) => (
            <li key={q.href}>
              <Link
                href={q.href}
                className="card card-hover group flex h-full items-center justify-between gap-3 bg-white p-5 shadow-lg"
              >
                <span>
                  <span className="block font-display text-xl font-bold uppercase tracking-wide">{q.title}</span>
                  <span className="mt-0.5 block text-sm text-neutral-700">{q.text}</span>
                </span>
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-gold-500 transition-transform group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow !text-gold-600">Actualidad</p>
            <h2 id="ultimas" className="mt-2 font-display text-3xl font-bold uppercase tracking-wide md:text-4xl">
              Últimas noticias
            </h2>
          </div>
          <Link href="/noticias" className="btn btn-ink">
            Ver todas
          </Link>
        </div>

        {/* Columna y noticias arrancan a la misma altura: ambas en la misma fila de la grilla */}
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
          {rest.length === 0 && !lead ? (
            <p className="text-neutral-700 lg:order-1">Aún no hay noticias publicadas.</p>
          ) : (
            <div aria-labelledby="ultimas" className="order-2 grid gap-6 md:grid-cols-2 lg:order-1">
              {rest.map((a) => (
                <NewsCard key={a.id} a={a} />
              ))}
            </div>
          )}
          {columns.length > 0 && (
            <div className="order-1 grid content-start gap-6 lg:order-2">
              {columns.map((c) => (
                <FeaturedColumnBanner
                  key={c.slug}
                  column={c}
                  stats={columnStats[c.slug]}
                  liked={likedSlugs.has(c.slug)}
                  loggedIn={!!userId}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
