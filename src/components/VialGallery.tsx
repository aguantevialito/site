"use client";

import { useCallback, useEffect, useState } from "react";
import type { VialPhoto } from "@/lib/vial-photos";

export default function VialGallery({ photos }: { photos: VialPhoto[] }) {
  const [idx, setIdx] = useState<number | null>(null);
  const n = photos.length;

  const go = useCallback((d: number) => setIdx((i) => (i === null ? i : (i + d + n) % n)), [n]);

  useEffect(() => {
    if (idx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIdx(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [idx, go]);

  const cur = idx === null ? null : photos[idx];

  return (
    <>
      <ul className="columns-2 gap-3 md:columns-3 lg:columns-4">
        {photos.map((p, i) => (
          <li key={p.src} className="mb-3 break-inside-avoid">
            <button
              type="button"
              onClick={() => setIdx(i)}
              className="group relative block w-full overflow-hidden rounded-xl bg-neutral-100 shadow-sm ring-gold-500 transition hover:shadow-lg hover:ring-2"
              aria-label={`Ampliar foto ${i + 1} de ${n}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.src}
                alt={p.alt}
                loading="lazy"
                className="block h-auto w-full transition duration-300 group-hover:scale-[1.03]"
              />
              {p.caption && (
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pb-2 pt-8 text-left text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">
                  {p.caption}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {cur && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visor de fotos"
          className="fixed inset-0 z-50 flex flex-col bg-black/90"
          onClick={() => setIdx(null)}
        >
          <div className="flex items-center justify-between px-4 py-3 text-sm text-white/80" onClick={(e) => e.stopPropagation()}>
            <span>
              {idx! + 1} / {n}
            </span>
            <button type="button" onClick={() => setIdx(null)} className="rounded px-3 py-1 font-semibold hover:bg-white/10">
              Cerrar ✕
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 md:px-16">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cur.src}
              alt={cur.alt}
              className="max-h-full max-w-full rounded object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            {n > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Foto anterior"
                  onClick={(e) => {
                    e.stopPropagation();
                    go(-1);
                  }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-4 py-3 text-2xl text-white hover:bg-gold-500 hover:text-black"
                >
                  ‹
                </button>
                <button
                  type="button"
                  aria-label="Foto siguiente"
                  onClick={(e) => {
                    e.stopPropagation();
                    go(1);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-4 py-3 text-2xl text-white hover:bg-gold-500 hover:text-black"
                >
                  ›
                </button>
              </>
            )}
          </div>
          <p className="min-h-10 px-4 py-3 text-center text-sm text-white/80">{cur.caption}</p>
        </div>
      )}
    </>
  );
}
