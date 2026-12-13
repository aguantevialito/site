"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { label: string; href: string; children?: Item[] };

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

/** Barra principal: todas las categorias siempre visibles (sin boton de menu). En pantallas angostas pasa a 2 lineas. */
export default function MainNav({ items }: { items: Item[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Principal">
      <ul className="flex flex-wrap items-center justify-center gap-x-0.5 gap-y-0 xl:flex-nowrap xl:justify-end">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href} className="group relative">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative block whitespace-nowrap px-1 py-1 font-display text-[0.74rem] font-medium uppercase tracking-normal transition-colors hover:text-gold-500 sm:px-2.5 sm:py-1.5 sm:text-[0.88rem] sm:tracking-wide xl:py-2 ${
                  active ? "text-gold-500" : "text-white/90"
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-1 bottom-0 h-0.5 origin-left rounded-full bg-gold-500 transition-transform duration-200 sm:inset-x-2.5 ${
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                  }`}
                />
              </Link>
              {/* Desplegable en escritorio. En pantallas angostas las subcategorias salen en la barra secundaria. */}
              {item.children && (
                <ul className="invisible absolute left-0 top-full z-30 hidden min-w-52 translate-y-1 rounded-xl border border-white/10 bg-ink-soft p-2 opacity-0 shadow-2xl transition-all duration-150 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 xl:block">
                  {item.children.map((c) => (
                    <li key={c.href}>
                      <Link
                        href={c.href}
                        aria-current={isActive(pathname, c.href) ? "page" : undefined}
                        className="block rounded-lg px-3 py-2 text-sm text-white/90 hover:bg-gold-500 hover:text-ink"
                      >
                        {c.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}


/** Barra secundaria: subcategorias de la seccion actual (Club, Multimedia). */
export function SubNav({ items }: { items: Item[] }) {
  const pathname = usePathname();
  const section = items.find((i) => i.children && isActive(pathname, i.href));
  if (!section?.children) return null;
  // Solo se resalta la subcategoría más específica (Galerías no debe quedar activa dentro de Camisetas).
  const activeChild = section.children
    .filter((c) => isActive(pathname, c.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav aria-label={`Secciones de ${section.label}`} className="border-t border-gold-500/25 bg-ink-soft">
      <ul className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-0.5 px-3 py-1 sm:gap-x-1 sm:px-4">
        <li className="mr-1 font-display text-[0.7rem] uppercase tracking-[0.15em] text-gold-500 sm:mr-2 sm:text-xs sm:tracking-[0.2em]">{section.label}</li>
        {section.children.map((c) => (
          <li key={c.href}>
            <Link
              href={c.href}
              aria-current={c.href === activeChild ? "page" : undefined}
              className={`block rounded-full px-2.5 py-0.5 text-[0.8rem] transition-colors sm:px-3 sm:py-1 sm:text-sm hover:text-gold-500 ${
                c.href === activeChild ? "bg-gold-500 font-semibold text-ink hover:text-ink" : "text-white/85"
              }`}
            >
              {c.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
