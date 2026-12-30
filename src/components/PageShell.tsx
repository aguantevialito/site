import Image from "next/image";
import { SHARE_ENABLED, SITE_NAME, SITE_URL } from "@/lib/site";
import AdSlot from "./AdSlot";
import ShareButtons from "./ShareButtons";

export type Source = { label: string; url: string };

export default function PageShell({
  title,
  intro,
  sources,
  children,
  wide = false,
  share = true,
  ads = true,
}: {
  share?: boolean;
  /** Bloque de anuncios al final del contenido. */
  ads?: boolean;
  title: string;
  intro?: string;
  sources?: Source[];
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <>
      <div className="hero-bg relative overflow-hidden text-white">
        <Image
          src="/badge.png"
          alt=""
          width={420}
          height={415}
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-1/2 hidden h-[130%] w-auto -translate-y-1/2 opacity-[0.12] md:block"
        />
        <div className={`relative mx-auto px-4 py-6 md:py-8 ${wide ? "max-w-7xl" : "max-w-3xl"}`}>
          <p className="eyebrow">Aguante Vialito</p>
          <h1 className="mt-3 font-display text-4xl font-bold uppercase leading-tight tracking-wide md:text-6xl">
            {title}
          </h1>
          {intro && <p className="mt-4 max-w-2xl text-lg text-white/75 md:text-xl">{intro}</p>}
        </div>
        <div className="h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-transparent" />
      </div>

      <div className={`mx-auto px-4 py-6 md:py-8 ${wide ? "max-w-7xl" : "max-w-3xl"}`}>
        <div className="space-y-5 text-lg leading-relaxed [&_p]:text-justify [&_p]:hyphens-auto">{children}</div>
        {ads && <AdSlot className="mt-10" />}
        {share && SHARE_ENABLED && (
          <div className="mt-10 border-t border-neutral-200 pt-5">
            <ShareButtons title={`${title} | ${SITE_NAME}`} base={SITE_URL} heading="Compartir esta página" />
          </div>
        )}
        {sources && sources.length > 0 && (
          <aside aria-label="Fuentes" className="mt-14 rounded-2xl bg-neutral-50 p-5 text-sm text-neutral-700">
            <p className="font-semibold text-ink">Fuentes consultadas (información recopilada el 1 de diciembre de 2026)</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-ink">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </>
  );
}

export function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 pt-6 font-display text-2xl font-bold uppercase tracking-wide md:text-3xl">
      <span aria-hidden="true" className="h-7 w-1.5 rounded-full bg-gold-500" />
      {children}
    </h2>
  );
}

export function Notice({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border-l-4 border-gold-500 bg-gold-50 p-4 text-base">{children}</p>;
}
