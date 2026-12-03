"use client";

import { useState } from "react";

export type VideoCardData = {
  id: string;
  platform: string;
  label: string;
  title: string;
  author: string;
  url: string;
  isShort: boolean;
  thumb: string | null;
  embed: string | null;
};

const PLATFORM_STYLE: Record<string, string> = {
  youtube: "bg-red-700",
  tiktok: "bg-black",
  instagram: "bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af]",
  x: "bg-neutral-900",
};

/** Carga el reproductor solo al hacer clic, para no frenar la pagina con varios iframes. */
export default function VideoCard({ v }: { v: VideoCardData }) {
  const [playing, setPlaying] = useState(false);
  // Instagram y X necesitan mas alto que su formato de video
  const tall = v.platform === "instagram" || v.platform === "x";
  const box = tall ? "h-[560px]" : v.isShort ? "aspect-[9/16]" : "aspect-video";

  return (
    <li className="mb-4 break-inside-avoid">
      <article className="overflow-hidden rounded-2xl border border-neutral-200 transition-shadow hover:shadow-xl bg-white">
        <div className={`relative w-full bg-neutral-900 ${box}`}>
          {playing && v.embed ? (
            <iframe
              src={v.embed}
              title={v.title}
              className="absolute inset-0 h-full w-full border-0"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={`Reproducir: ${v.title}`}
              className="group absolute inset-0 flex h-full w-full items-center justify-center"
            >
              {v.thumb ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={v.thumb} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <span className={`absolute inset-0 ${PLATFORM_STYLE[v.platform] ?? "bg-neutral-800"}`} />
              )}
              <span className="absolute inset-0 bg-black/30 transition group-hover:bg-black/10" />
              <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gold-500 text-ink shadow-lg">
                <svg viewBox="0 0 24 24" className="ml-1 h-8 w-8" fill="currentColor" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
              <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-xs font-semibold text-white">
                {v.label}
                {v.isShort ? " · Corto" : ""}
              </span>
            </button>
          )}
        </div>
        <div className="p-3 text-sm">
          <h3 className="font-semibold leading-snug">{v.title}</h3>
          <p className="mt-1 text-xs text-neutral-700">
            {v.author && <>{v.author} · </>}
            <a href={v.url} target="_blank" rel="noopener noreferrer nofollow" className="underline">
              Ver en {v.label}
            </a>
          </p>
        </div>
      </article>
    </li>
  );
}
