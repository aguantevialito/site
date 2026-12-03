"use client";

import { useState } from "react";
import type { Photo } from "@/lib/gallery";

/** Tarjeta de foto. Si la imagen falla al cargar en el navegador, la tarjeta se oculta. */
export default function PhotoCard({ photo: p }: { photo: Photo }) {
  const [broken, setBroken] = useState(false);
  if (broken) return null;

  return (
    <li className="mb-4 break-inside-avoid">
      <figure className="overflow-hidden rounded-2xl border border-neutral-200 transition-shadow hover:shadow-xl bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={p.src}
          alt={p.title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="w-full bg-neutral-100"
        />
        <figcaption className="p-3 text-xs text-neutral-700">
          <p className="font-semibold text-ink">{p.title}</p>
          <p>
            {p.author} ·{" "}
            {p.licenseUrl ? (
              <a href={p.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">
                {p.license}
              </a>
            ) : (
              p.license
            )}
          </p>
          <p>
            <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">
              Ver en {p.provider}
            </a>
          </p>
        </figcaption>
      </figure>
    </li>
  );
}
