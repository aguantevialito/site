import Image from "next/image";
import Link from "next/link";
import MainNav, { SubNav } from "./MainNav";
import { NAV, SITE_NAME } from "@/lib/site";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-gold-500/25 bg-ink/95 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 px-4 xl:h-[4.5rem] xl:flex-nowrap">
        <Link
          href="/"
          className="order-1 flex shrink-0 items-center gap-2.5 py-2 xl:gap-3"
          aria-label={`${SITE_NAME}, inicio`}
        >
          <Image
            src="/badge.png"
            alt=""
            width={52}
            height={51}
            priority
            className="h-9 w-auto drop-shadow-[0_4px_12px_rgba(251,184,43,0.35)] sm:h-11 xl:h-12"
          />
          <span className="leading-none">
            <span className="block font-display text-lg font-bold uppercase tracking-wider sm:text-xl">
              Aguante <span className="text-gold-500">Vialito</span>
            </span>
            <span className="mt-1 hidden text-[0.7rem] uppercase tracking-[0.18em] text-white/60 sm:block">
              Hinchas del Almirante
            </span>
          </span>
        </Link>

        {/* Boton "Hazte socio" oculto temporalmente
        <Link
          href="/socios"
          className="btn btn-gold order-2 ml-auto whitespace-nowrap !px-4 !py-2 !text-sm xl:order-3 xl:ml-0 xl:!px-5 xl:!py-3 xl:!text-[0.95rem]"
        >
          Hazte socio
        </Link>
        */}

        {/* Menu siempre visible: debajo de la marca en pantallas angostas, en la misma linea desde xl */}
        <div className="order-3 w-full border-t border-white/10 py-0 xl:order-2 xl:w-auto xl:flex-1 xl:border-0 xl:p-0">
          <MainNav items={NAV} />
        </div>
      </div>
      <SubNav items={NAV} />
    </header>
  );
}
