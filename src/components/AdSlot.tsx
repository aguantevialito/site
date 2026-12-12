"use client";

import { useEffect, useRef } from "react";

const CLIENT = "ca-pub-9823037350067355";
// ID del bloque de anuncios creado en AdSense (Anuncios > Por bloque de anuncios > Display adaptable).
const SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT ?? "";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * Bloque de anuncios adaptable. Se coloca siempre despues del contenido, nunca antes ni sobre el.
 * - Sin ID de bloque (NEXT_PUBLIC_ADSENSE_SLOT) no dibuja nada, asi no deja huecos vacios.
 * - Reserva altura minima para que la pagina no salte al cargar el anuncio.
 * - Si Google no tiene anuncio que mostrar, el bloque completo se oculta.
 */
export default function AdSlot({ className = "" }: { className?: string }) {
  const pushed = useRef(false);

  useEffect(() => {
    if (!SLOT || pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* el script puede estar bloqueado por el navegador */
    }
  }, []);

  if (!SLOT) return null;

  return (
    <aside
      aria-label="Publicidad"
      className={`has-[ins[data-ad-status=unfilled]]:hidden mx-auto w-full max-w-3xl overflow-hidden ${className}`}
    >
      <p className="mb-1 text-center text-[11px] uppercase tracking-widest text-neutral-500">Publicidad</p>
      <ins
        className="adsbygoogle block min-h-[100px] w-full"
        style={{ display: "block" }}
        data-ad-client={CLIENT}
        data-ad-slot={SLOT}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
