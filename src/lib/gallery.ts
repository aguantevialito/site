/**
 * Fuentes de imagenes con licencia abierta, consultadas por API oficial (sin scraping):
 *  - Wikimedia Commons (categorias del club y del estadio)
 *  - Openverse (buscador de imagenes con licencia Creative Commons, incluye Flickr)
 * Las imagenes se enlazan desde su origen. Siempre se muestra autoria, licencia y enlace a la fuente.
 *
 * Control de calidad:
 *  - Relevancia: cada foto debe nombrar al club (titulo o descripcion) o, en el caso del estadio,
 *    nombrar el estadio de Concepcion. Se descartan fotos de otros equipos, autos, atletismo, etc.
 *  - Enlaces: las miniaturas de Wikimedia usan anchos estandar (sino devuelven 429) y las de Openverse
 *    se verifican en el servidor; si fallan se prueba la imagen original y, si tambien falla, se descartan.
 */

import { createHash } from "node:crypto";
import { isCached, warmCache } from "./photo-cache";

export type Photo = {
  id: string;
  /** Clave estable derivada de la URL de origen. */
  key: string;
  /** URL que usa el navegador: nuestra copia en cache. */
  src: string;
  /** URL original en la fuente (solo uso interno del servidor). */
  origin: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string | null;
  sourceUrl: string;
  provider: "Wikimedia Commons" | "Openverse";
};

const UA = "VialFanSite/1.0 (sitio de hinchas de Arturo Fernandez Vial)";
const REVALIDATE = 6 * 3600; // el pool se refresca cada 6 horas
const THUMB_WIDTH = 960; // ancho estandar de miniatura en Wikimedia

type CommonsKind = "club" | "stadium";
type RawPhoto = Omit<Photo, "key" | "origin">; // aqui src es la URL de origen

const COMMONS_CATEGORIES: { name: string; kind: CommonsKind }[] = [
  { name: "Club Deportivo Arturo Fernández Vial", kind: "club" },
  { name: "Players of Club Deportivo Arturo Fernández Vial", kind: "club" },
  { name: "Teams of Club Deportivo Arturo Fernández Vial", kind: "club" },
  { name: "Coaches of Club Deportivo Arturo Fernández Vial", kind: "club" },
  { name: "Estadio Municipal de Concepción", kind: "stadium" },
];

const CLUB_RE = /vial/i;
const STADIUM_RE = /ester\s*roa|e\.?\s*roa\b|collao|estadio\s+(municipal|regional)\s+de\s+concepci[oó]n|estadio\s+de\s+concepci[oó]n/i;
// Solo se aplica al titulo: la descripcion de buenas fotos del estadio puede mencionar eventos.
const STADIUM_NOISE_RE = /atleta|athlet|taxi|great\s*wall|torneo|tren\b/i;

const stripHtml = (s: string) =>
  s
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const cleanTitle = (t: string) =>
  t
    .replace(/^File:/, "")
    .replace(/\.(jpe?g|png|webp|gif|tiff?)$/i, "")
    .replace(/[_]+/g, " ")
    .trim();

function isRelevantCommons(kind: CommonsKind, title: string, description: string): boolean {
  const text = `${title} ${description}`;
  if (kind === "club") return CLUB_RE.test(text);
  return STADIUM_RE.test(text) && !STADIUM_NOISE_RE.test(title);
}

async function commonsCategory({ name, kind }: { name: string; kind: CommonsKind }): Promise<RawPhoto[]> {
  const u = new URL("https://commons.wikimedia.org/w/api.php");
  u.search = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "categorymembers",
    gcmtitle: `Category:${name}`,
    gcmtype: "file",
    gcmlimit: "100",
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata",
    iiurlwidth: String(THUMB_WIDTH),
  }).toString();
  const res = await fetch(u, { headers: { "User-Agent": UA }, next: { revalidate: REVALIDATE } });
  if (!res.ok) return [];
  const json = await res.json();
  const pages = Object.values(json?.query?.pages ?? {}) as {
    pageid: number;
    title: string;
    imageinfo?: {
      thumburl?: string;
      url: string;
      mime: string;
      descriptionurl: string;
      extmetadata?: Record<string, { value: string }>;
    }[];
  }[];

  return pages.flatMap((p) => {
    const i = p.imageinfo?.[0];
    if (!i || !/^image\/(jpeg|png|webp)$/.test(i.mime)) return [];
    const m = i.extmetadata ?? {};
    const title = cleanTitle(p.title);
    if (!isRelevantCommons(kind, title, stripHtml(m.ImageDescription?.value ?? ""))) return [];
    return [
      {
        id: `commons-${p.pageid}`,
        src: i.thumburl ?? i.url,
        title,
        author: stripHtml(m.Artist?.value ?? "") || "Autor desconocido",
        license: m.LicenseShortName?.value ?? "Licencia abierta",
        licenseUrl: m.LicenseUrl?.value ?? null,
        sourceUrl: i.descriptionurl,
        provider: "Wikimedia Commons" as const,
      },
    ];
  });
}

type OpenverseResult = {
  id: string;
  title?: string;
  url: string;
  thumbnail?: string;
  creator?: string;
  source?: string;
  license: string;
  license_version?: string;
  license_url?: string;
  foreign_landing_url: string;
};

// Piezas de camisetas, escudos vectoriales y similares no son fotos.
const OPENVERSE_NOISE_RE = /\b(kit|body|arm|shorts|socks|template|logo|svg|escudo)\b/i;

async function imageOk(url: string): Promise<boolean> {
  try {
    const r = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(8000),
    });
    return r.ok && (r.headers.get("content-type") ?? "").startsWith("image/");
  } catch {
    return false;
  }
}

async function openverse(): Promise<RawPhoto[]> {
  // Por defecto solo licencias que permiten uso comercial, porque el sitio tendra tienda y sponsors.
  const allowNC = process.env.GALLERY_ALLOW_NONCOMMERCIAL === "true";
  // El acceso anonimo de Openverse admite como maximo 20 resultados por pagina.
  const fetchPage = async (page: number) => {
    const u = new URL("https://api.openverse.org/v1/images/");
    u.search = new URLSearchParams({
      q: '"Fernández Vial"',
      page_size: "20",
      page: String(page),
      mature: "false",
      ...(allowNC ? {} : { license_type: "commercial" }),
    }).toString();
    const res = await fetch(u, { headers: { "User-Agent": UA }, next: { revalidate: REVALIDATE } });
    if (!res.ok) return [];
    const json = await res.json();
    return (json?.results ?? []) as OpenverseResult[];
  };
  const pages = await Promise.allSettled([1, 2, 3, 4, 5].map(fetchPage));
  const candidates = pages
    .flatMap((p) => (p.status === "fulfilled" ? p.value : []))
    // Wikimedia ya se consulta directamente; aqui solo interesan otras fuentes (Flickr, etc.)
    .filter((r) => r.source !== "wikimedia" && r.source !== "commons")
    .filter((r) => CLUB_RE.test(r.title ?? "") && !OPENVERSE_NOISE_RE.test(r.title ?? ""));

  const checked = await Promise.all(
    candidates.map(async (r): Promise<RawPhoto | null> => {
      const src = r.thumbnail && (await imageOk(r.thumbnail)) ? r.thumbnail : (await imageOk(r.url)) ? r.url : null;
      if (!src) return null;
      return {
        id: `openverse-${r.id}`,
        src,
        title: (r.title ?? "Fernández Vial").trim(),
        author: r.creator || "Autor desconocido",
        license: `CC ${r.license.toUpperCase()}${r.license_version ? ` ${r.license_version}` : ""}`,
        licenseUrl: r.license_url ?? null,
        sourceUrl: r.foreign_landing_url,
        provider: "Openverse",
      };
    }),
  );
  return checked.filter((p): p is RawPhoto => p !== null);
}

/** Pool completo de fotos. Se arma una vez cada 6 horas por proceso y se reutiliza. */
let poolCache: { at: number; promise: Promise<Photo[]> } | null = null;

async function buildPool(): Promise<Photo[]> {
  const settled = await Promise.allSettled([...COMMONS_CATEGORIES.map(commonsCategory), openverse()]);
  const all = settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
  const seen = new Set<string>();
  return all
    .filter((p) => (seen.has(p.src) ? false : (seen.add(p.src), true)))
    .map((p) => {
      const key = createHash("sha1").update(p.src).digest("hex").slice(0, 16);
      return { ...p, key, origin: p.src, src: `/api/photo/${key}` };
    });
}

export function getPhotoPool(): Promise<Photo[]> {
  if (!poolCache || Date.now() - poolCache.at > REVALIDATE * 1000) {
    const promise = buildPool();
    // Descarga las fotos a la cache en segundo plano, sin bloquear la respuesta
    promise.then((pool) => void warmCache(pool)).catch(() => undefined);
    poolCache = { at: Date.now(), promise };
    // si falla por completo o queda vacio, no se conserva para reintentar pronto
    promise.then((p) => { if (p.length === 0 && poolCache?.promise === promise) poolCache = null; }).catch(() => { if (poolCache?.promise === promise) poolCache = null; });
  }
  return poolCache.promise;
}

export async function getPhotoByKey(key: string): Promise<Photo | undefined> {
  return (await getPhotoPool()).find((p) => p.key === key);
}

/** Elige n fotos al azar. Prefiere las que ya estan en la cache local para que carguen al instante. */
export async function pickForVisit(pool: Photo[], n: number): Promise<Photo[]> {
  const flags = await Promise.all(pool.map((p) => isCached(p.key)));
  const cached = pool.filter((_, i) => flags[i]);
  const rest = pool.filter((_, i) => !flags[i]);
  const first = pickRandom(cached, n);
  if (first.length >= n) return first;
  // Completa con fotos aun no descargadas (se descargaran en esta visita)
  return pickRandom([...first, ...pickRandom(rest, n - first.length)], n);
}

/** Elige n fotos al azar, intercalando fuentes para que no domine una sola. */
export function pickRandom(pool: Photo[], n: number): Photo[] {
  const shuffle = <T,>(a: T[]) => {
    const r = [...a];
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
  };
  const a = shuffle(pool.filter((p) => p.provider === "Wikimedia Commons"));
  const b = shuffle(pool.filter((p) => p.provider === "Openverse"));
  const out: Photo[] = [];
  while (out.length < n && (a.length || b.length)) {
    // 2 de Commons por cada 1 de Openverse mientras haya de ambas
    for (const src of [a, a, b]) {
      const p = src.pop();
      if (p && out.length < n) out.push(p);
    }
  }
  return shuffle(out);
}
