import Image from "next/image";
import Link from "next/link";
import { SHARE_ENABLED, SITE_NAME, SITE_URL } from "@/lib/site";
import ShareButtons from "./ShareButtons";
import VisitCounter from "./VisitCounter";

const cols = [
  {
    title: "El club",
    links: [
      ["Historia", "/club/historia"],
      ["Palmarés", "/club/palmares"],
      ["Estadio", "/club/estadio"],
      ["Plantel", "/plantel-profesional"],
    ],
  },
  {
    title: "Contenido",
    links: [
      ["Noticias", "/noticias"],
      ["Videos", "/multimedia/videos"],
      ["Fotos", "/multimedia"],
      ["RSS", "/rss.xml"],
    ],
  },
  {
    title: "Hinchada",
    links: [
      ["Comunidad", "/comunidad"],
      ["Socios", "/socios"],
      ["Tienda", "/tienda"],
      ["Contacto", "/contacto"],
    ],
  },
] as const;

export default function Footer() {
  return (
    <footer className="mt-20 bg-ink text-white/80">
      <div className="h-1 bg-gradient-to-r from-transparent via-gold-500 to-transparent" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <div className="flex items-center gap-3">
            <Image src="/badge.png" alt="" width={56} height={55} className="h-14 w-auto" />
            <p className="font-display text-xl font-bold uppercase tracking-wider text-white">
              Aguante <span className="text-gold-500">Vialito</span>
            </p>
          </div>
          <p className="mt-4 max-w-xs text-sm text-white/65">
            Sitio de hinchas del Club Deportivo Arturo Fernández Vial. Noticias, fotos, videos y comunidad aurinegra.
          </p>
          <div className="mt-5">
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-gold-500">
              Apoya este proyecto
            </h2>
            <p className="mt-2 max-w-xs text-sm text-white/65">
              Tu colaboración nos ayuda a seguir compartiendo la pasión aurinegra.
            </p>
            <Link href="/apoyanos" className="mt-2 inline-block text-sm font-semibold text-white transition-colors hover:text-gold-500">
              ❤️ Colabora con Aguante Vialito
            </Link>
          </div>
          {SHARE_ENABLED && (
            <div className="mt-5">
              <ShareButtons
                variant="dark"
                heading="Comparte el sitio"
                title={`${SITE_NAME}: sitio de hinchas del Arturo Fernández Vial`}
                url={SITE_URL}
              />
            </div>
          )}
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-gold-500">{c.title}</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="transition-colors hover:text-gold-500">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-white/50">
          © {new Date().getFullYear()} {SITE_NAME}. Sitio de hinchas, no oficial. El escudo y las marcas pertenecen al
          club. Las fotos y videos pertenecen a sus autores.
        </p>
        <VisitCounter />
        </div>
      </div>
    </footer>
  );
}
