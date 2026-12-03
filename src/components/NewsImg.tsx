"use client";

import { useState } from "react";

/**
 * Imagen de una nota: la foto del medio si existe; si no carga (o no hay), la portada de marca.
 * `eager` para la imagen principal de la pagina de la nota.
 */
export default function NewsImg({
  id,
  slug,
  hasImage,
  alt,
  className,
  eager = false,
}: {
  id: string;
  slug: string | null;
  hasImage: boolean;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const cover = `/api/cover/${slug}`;
  const [src, setSrc] = useState(hasImage ? `/api/news-image/${id}` : cover);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={1200}
      height={630}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => src !== cover && setSrc(cover)}
      className={className}
    />
  );
}
