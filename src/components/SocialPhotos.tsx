import Link from "next/link";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { facebookPluginUrl, socialPhotoEmbed } from "@/lib/social";

const LABEL: Record<string, string> = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok" };

/** Fotos de partidos y de la barra publicadas en Instagram y Facebook, mostradas con el embed oficial. */
export default async function SocialPhotos({ limit = 24 }: { limit?: number }) {
  const [session, rows] = await Promise.all([
    auth(),
    db.socialPhoto.findMany({ orderBy: { createdAt: "desc" }, take: limit }).catch(() => []),
  ]);
  const isAdmin = session?.user?.role === "ADMIN";
  const items = rows.flatMap((r) => {
    const embed = socialPhotoEmbed(r.url);
    return embed ? [{ ...r, embed }] : [];
  });

  const profiles = [
    { name: "Facebook", href: "https://www.facebook.com/fernandezvial/photos", embed: facebookPluginUrl("https://www.facebook.com/fernandezvial") },
    { name: "Instagram", href: "https://www.instagram.com/fernandezvialcd/", embed: "https://www.instagram.com/fernandezvialcd/embed" },
  ];

  return (
    <section aria-labelledby="t-redes" className="mt-12">
      <h2 id="t-redes" className="font-display text-3xl font-bold uppercase">Desde las redes</h2>
      <p className="mt-2 text-neutral-700">
        Fotos de partidos y de la Furia Guerrera publicadas en Instagram y Facebook. Se muestran con el visor oficial de
        cada red y pertenecen a sus autores.
      </p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {profiles.map((p) =>
          p.embed ? (
            <article key={p.name} className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
              <iframe
                src={p.embed}
                title={`Perfil oficial del club en ${p.name}`}
                loading="lazy"
                className="h-[600px] w-full border-0"
                sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                referrerPolicy="strict-origin-when-cross-origin"
              />
              <p className="p-3 text-xs">
                <a href={p.href} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold underline">
                  Ver más fotos en {p.name}
                </a>
              </p>
            </article>
          ) : null,
        )}
      </div>
      {items.length === 0 ? (
        <p className="mt-4 rounded border-l-4 border-gold-500 bg-gold-50 p-4 text-base">
          Aún no hay publicaciones.{" "}
          <Link href="/admin/fotos" className="font-semibold underline">Agregar publicaciones</Link>
        </p>
      ) : (
        <ul className="mt-6 columns-1 gap-4 sm:columns-2 lg:columns-3">
          {items.map((p) => (
            <li key={p.id} className="mb-4 break-inside-avoid">
              <article className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                <iframe
                  src={p.embed}
                  title={p.caption || `Publicación de ${LABEL[p.platform] ?? p.platform}`}
                  loading="lazy"
                  className="h-[600px] w-full border-0"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                  referrerPolicy="strict-origin-when-cross-origin"
                />
                <p className="p-3 text-xs text-neutral-700">
                  {p.caption && <>{p.caption} · </>}
                  <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="underline">
                    Ver en {LABEL[p.platform] ?? p.platform}
                  </a>
                </p>
              </article>
            </li>
          ))}
        </ul>
      )}
      {isAdmin && items.length > 0 && (
        <p className="mt-2 text-sm">
          <Link href="/admin/fotos" className="font-semibold underline">Administrar fotos de redes</Link>
        </p>
      )}
    </section>
  );
}
