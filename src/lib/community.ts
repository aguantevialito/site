export const THREAD_CATEGORIES = [
  "General",
  "Partidos",
  "Hinchada",
  "Club",
  "Fichajes",
  "Fotos y recuerdos",
] as const;

export const LIMITS = { title: 120, titleMin: 5, thread: 2000, post: 1000, perHour: 10 } as const;

type Author = { name: string; provider: string };

/** Datos para mostrar al autor. Para Instagram el nombre es @usuario y se enlaza a su perfil. */
export function authorInfo(a: Author): { label: string; via: string | null; href: string | null } {
  if (a.provider === "instagram") {
    const handle = a.name.replace(/^@/, "");
    const valid = /^[A-Za-z0-9._]{1,30}$/.test(handle);
    return { label: `@${handle}`, via: "Instagram", href: valid ? `https://www.instagram.com/${handle}/` : null };
  }
  if (a.provider === "facebook") return { label: a.name, via: "Facebook", href: null };
  if (a.provider === "google") return { label: a.name, via: "Google", href: null };
  return { label: a.name, via: null, href: null };
}

export const fmtDateTime = (d: Date) =>
  new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Santiago" }).format(d);
