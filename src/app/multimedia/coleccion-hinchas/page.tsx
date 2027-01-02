import type { Metadata } from "next";
import Link from "next/link";
import PageShell, { Notice } from "@/components/PageShell";
import { CATEGORIES, COLLECTION_PATH, fmtDay, isAdmin, isCategory, listCollections } from "@/lib/fan-collections";

export const metadata: Metadata = {
  title: "Colección de hinchas",
  description:
    "Objetos de colección, fotografías y videos que los hinchas de Arturo Fernández Vial comparten con la comunidad aurinegra.",
  alternates: { canonical: COLLECTION_PATH },
};
export const dynamic = "force-dynamic";

export default async function ColeccionHinchasPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const sp = await searchParams;
  const tipo = isCategory(sp.tipo) ? sp.tipo : undefined;
  const [cols, admin] = await Promise.all([listCollections({ onlyPublished: true, category: tipo }), isAdmin()]);
  const filters = [{ key: "", label: "Todas" }, ...Object.entries(CATEGORIES).map(([key, c]) => ({ key, label: c.label }))];

  return (
    <PageShell
      wide
      title="Colección de hinchas"
      intro="Los tesoros aurinegros de la hinchada: objetos de colección, fotografías y videos que nos compartieron."
    >
      <nav aria-label="Tipo de colección" className="flex flex-wrap gap-2 text-sm">
        {filters.map((f) => {
          const active = (tipo ?? "") === f.key;
          return (
            <Link
              key={f.key}
              href={f.key ? `${COLLECTION_PATH}?tipo=${f.key}` : COLLECTION_PATH}
              aria-current={active ? "page" : undefined}
              className={`rounded-full border px-4 py-1.5 ${active ? "border-gold-500 bg-gold-500 font-semibold" : "border-neutral-300 hover:border-gold-500"}`}
            >
              {f.label}
            </Link>
          );
        })}
      </nav>
      {tipo && <p className="text-base text-neutral-700">{CATEGORIES[tipo].hint}</p>}

      {cols.length === 0 ? (
        <Notice>Pronto publicaremos aquí las colecciones de los hinchas.</Notice>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cols.map((c) => (
            <li key={c.id}>
              <Link href={`${COLLECTION_PATH}/${c.id}`} className="card card-hover group block h-full overflow-hidden">
                <div className="relative aspect-[4/3] bg-ink">
                  {c.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.cover} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-300 group-hover:scale-[1.03]" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-5xl">🟡⚫</span>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-xs font-semibold text-gold-500">
                    {CATEGORIES[c.category].label}
                  </span>
                </div>
                <div className="p-4">
                  <h2 className="font-display text-xl font-bold uppercase leading-tight">{c.title}</h2>
                  <p className="mt-1 text-sm text-neutral-700">
                    Aportada por <strong>{c.contributorName}</strong> · {fmtDay(c.receivedAt)}
                  </p>
                  <p className="mt-2 text-xs text-neutral-600">
                    {c.images > 0 && `📷 ${c.images} ${c.images === 1 ? "foto" : "fotos"}`}
                    {c.images > 0 && c.videos > 0 && " · "}
                    {c.videos > 0 && `🎬 ${c.videos} ${c.videos === 1 ? "video" : "videos"}`}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="text-sm text-neutral-700">
        ¿Tienes una colección del Vial que quieras compartir?{" "}
        <Link href="/contacto" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
          Escríbenos
        </Link>{" "}
        y la publicamos con tu nombre. Las fotos y videos pertenecen a sus aportadores.
      </p>
      {admin.ok && (
        <p className="text-sm">
          <Link href="/admin/colecciones" className="underline">Administrar colecciones</Link>
        </p>
      )}
    </PageShell>
  );
}
