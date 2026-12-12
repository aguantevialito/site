"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Props = {
  title: string;
  /** URL absoluta a compartir. Si se omite, se usa base + ruta actual. */
  url?: string;
  /** Origen del sitio (SITE_URL), para armar la URL a partir de la ruta actual. */
  base?: string;
  /** "dark" para fondos oscuros (pie de pagina). */
  variant?: "light" | "dark";
  heading?: string;
};

export default function ShareButtons({ title, url, base = "", variant = "light", heading = "Compartir" }: Props) {
  const pathname = usePathname();
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  useEffect(() => setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);

  const target = url ?? `${base.replace(/\/$/, "")}${pathname}`;
  const u = encodeURIComponent(target);
  const t = encodeURIComponent(title);
  const links: { name: string; href: string }[] = [
    { name: "WhatsApp", href: `https://wa.me/?text=${t}%20${u}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: "X", href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
    { name: "Telegram", href: `https://t.me/share/url?url=${u}&text=${t}` },
    { name: "Correo", href: `mailto:?subject=${t}&body=${t}%0A${u}` },
  ];

  const btn =
    variant === "dark"
      ? "border-white/30 text-white hover:border-gold-500 hover:text-gold-500"
      : "border-neutral-400 text-ink hover:border-gold-500 hover:bg-gold-500";
  const cls = `rounded-full border px-3 py-1 text-sm font-semibold transition-colors ${btn}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(target);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copia este enlace:", target);
    }
  }

  return (
    <div role="group" aria-label={heading} className="flex flex-wrap items-center gap-2">
      <span className={`mr-1 text-sm font-semibold ${variant === "dark" ? "text-white" : "text-ink"}`}>{heading}:</span>
      {canNativeShare && (
        <button type="button" className={cls} onClick={() => navigator.share({ title, url: target }).catch(() => undefined)}>
          Compartir…
        </button>
      )}
      {links.map((l) => (
        <a
          key={l.name}
          href={l.href}
          target={l.name === "Correo" ? undefined : "_blank"}
          rel="noopener noreferrer"
          aria-label={`Compartir en ${l.name}`}
          className={cls}
        >
          {l.name}
        </a>
      ))}
      <button type="button" className={cls} onClick={copy} aria-live="polite">
        {copied ? "¡Enlace copiado!" : "Copiar enlace"}
      </button>
    </div>
  );
}
