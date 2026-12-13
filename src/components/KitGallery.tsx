"use client";

import { useEffect, useState } from "react";
import type { Kit } from "@/lib/kits";

const FILTERS = [
  { label: "Todas", from: 0, to: 9999 },
  { label: "2020 →", from: 2020, to: 9999 },
  { label: "2010s", from: 2010, to: 2019 },
  { label: "2000s", from: 2000, to: 2009 },
  { label: "1990s", from: 1990, to: 1999 },
  { label: "1960–80s", from: 0, to: 1989 },
];

export default function KitGallery({ kits }: { kits: Kit[] }) {
  const [filter, setFilter] = useState(0);
  const [open, setOpen] = useState<Kit | null>(null);

  const f = FILTERS[filter];
  const visible = kits.filter((k) => k.year >= f.from && k.year <= f.to);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filtrar por época">
        {FILTERS.map((x, i) => (
          <button
            key={x.label}
            type="button"
            role="tab"
            aria-selected={i === filter}
            onClick={() => setFilter(i)}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
              i === filter
                ? "border-ink bg-ink text-gold-500"
                : "border-neutral-300 bg-white hover:border-gold-500"
            }`}
          >
            {x.label}
          </button>
        ))}
        <span className="ml-auto text-sm text-neutral-600">{visible.length} camisetas</span>
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {visible.map((k) => (
          <li key={k.img}>
            <button
              type="button"
              onClick={() => setOpen(k)}
              className="group relative block w-full overflow-hidden rounded-xl border border-neutral-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-gold-500 hover:shadow-md"
            >
              <span className="absolute left-1.5 top-1.5 z-10 rounded bg-gold-500 px-2 py-1 text-xs font-bold leading-none text-ink shadow">
                {k.season}
              </span>
              <span className="flex aspect-square items-center justify-center bg-[#f6f4ed]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/camisetas/${k.local}`}
                  alt={`Camiseta ${k.type} ${k.season} de Fernández Vial`}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain transition duration-300 group-hover:scale-110"
                />
              </span>
              <span className="block truncate px-2 py-1.5 text-center text-xs font-semibold">{k.type}</span>
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Camiseta ${open.type} ${open.season}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setOpen(null)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex aspect-square max-h-[75vh] items-center justify-center bg-[#f6f4ed]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/camisetas/${open.local}`}
                alt={`Camiseta ${open.type} ${open.season} de Fernández Vial`}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-neutral-200 p-4">
              <p className="font-display text-xl font-bold uppercase">
                {open.type} {open.season}
              </p>
              <div className="flex gap-3 text-sm">
                <a href={open.page} target="_blank" rel="noopener noreferrer" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
                  Ver ficha
                </a>
                <button type="button" onClick={() => setOpen(null)} className="font-semibold underline">
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
