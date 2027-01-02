import sharp from "sharp";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { embedSrc, PLATFORM_LABEL, youtubeThumb, type Platform } from "@/lib/videos/parse";

export const COLLECTION_PATH = "/multimedia/coleccion-hinchas";

export const CATEGORIES = {
  objetos: { label: "Objetos de colección", hint: "Camisetas, entradas, banderas, insignias, recortes y otros tesoros aurinegros." },
  fotos: { label: "Fotografías", hint: "Fotos de hinchas en el estadio, viajes, la barra y recuerdos familiares." },
  videos: { label: "Videos", hint: "Videos enviados por hinchas." },
} as const;

export type Category = keyof typeof CATEGORIES;

export const isCategory = (v: unknown): v is Category => typeof v === "string" && v in CATEGORIES;

/** Maximo de elementos por coleccion y tamano maximo de archivo que acepta el servidor. */
export const MAX_ITEMS = 200;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export async function isAdmin(): Promise<{ ok: boolean; userId: string | null }> {
  const s = await auth().catch(() => null);
  return { ok: s?.user?.role === "ADMIN", userId: s?.user?.id ?? null };
}

// ---------------------------------------------------------------- limpieza de datos

export function cleanText(raw: unknown, max: number): string {
  return typeof raw === "string"
    ? raw
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
        .replace(/\r\n/g, "\n")
        .trim()
        .slice(0, max)
    : "";
}

/** "AAAA-MM-DD" a fecha (mediodia UTC para que no cambie el dia por zona horaria). Null si no es valida. */
export function parseDay(raw: unknown): Date | null {
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const d = new Date(`${raw}T12:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.getUTCFullYear() < 1900 || d.getTime() > Date.now() + 86_400_000) return null;
  return d;
}

export const dayInput = (d: Date) => d.toISOString().slice(0, 10);

export const fmtDay = (d: Date) =>
  new Intl.DateTimeFormat("es-CL", { dateStyle: "long", timeZone: "UTC" }).format(d);

// ---------------------------------------------------------------- imagenes

export type ProcessedImage = { data: Buffer; thumb: Buffer; width: number; height: number };

/**
 * Normaliza una imagen subida: respeta la orientacion, la reduce a 1600 px, la guarda como JPEG
 * y elimina los metadatos (EXIF con ubicacion GPS, modelo de telefono, etc.).
 */
export async function processImage(input: Buffer): Promise<ProcessedImage> {
  const meta = await sharp(input, { failOn: "error" }).metadata();
  if (!meta.width || !meta.height) throw new Error("El archivo no es una imagen válida.");
  const base = () => sharp(input, { failOn: "error" }).rotate();
  const main = await base()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });
  const thumb = await base()
    .resize({ width: 480, height: 480, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 74, mozjpeg: true })
    .toBuffer();
  return { data: main.data, thumb, width: main.info.width, height: main.info.height };
}

export const mediaSrc = (id: string, size: "thumb" | "full" = "full") => `/api/coleccion/media/${id}${size === "thumb" ? "?s=thumb" : ""}`;

// ---------------------------------------------------------------- consultas (sin traer los bytes)

const ITEM_SELECT = {
  id: true,
  kind: true,
  caption: true,
  sortOrder: true,
  width: true,
  height: true,
  platform: true,
  externalId: true,
  url: true,
} as const;

export type ItemDTO = {
  id: string;
  kind: "image" | "video";
  caption: string;
  width: number | null;
  height: number | null;
  src: string | null;
  thumb: string | null;
  video: { platform: string; label: string; url: string; embed: string | null; thumb: string | null; isShort: boolean } | null;
};

type RawItem = {
  id: string;
  kind: string;
  caption: string;
  width: number | null;
  height: number | null;
  platform: string | null;
  externalId: string | null;
  url: string | null;
};

export function toItem(i: RawItem): ItemDTO {
  if (i.kind === "video" && i.platform && i.externalId && i.url) {
    const v = { platform: i.platform, externalId: i.externalId, url: i.url };
    return {
      id: i.id,
      kind: "video",
      caption: i.caption,
      width: null,
      height: null,
      src: null,
      thumb: null,
      video: {
        platform: i.platform,
        label: PLATFORM_LABEL[i.platform as Platform] ?? i.platform,
        url: i.url,
        embed: embedSrc(v),
        thumb: i.platform === "youtube" ? youtubeThumb(i.externalId) : null,
        isShort: /\/shorts\/|\/reel/.test(i.url) || i.platform === "tiktok",
      },
    };
  }
  return { id: i.id, kind: "image", caption: i.caption, width: i.width, height: i.height, src: mediaSrc(i.id), thumb: mediaSrc(i.id, "thumb"), video: null };
}

export type CollectionCard = {
  id: string;
  title: string;
  category: Category;
  contributorName: string;
  receivedAt: Date;
  published: boolean;
  images: number;
  videos: number;
  cover: string | null;
};

/** Listado de colecciones con su portada y conteos. */
export async function listCollections(opts: { onlyPublished: boolean; category?: Category }): Promise<CollectionCard[]> {
  const rows = await db.fanCollection.findMany({
    where: { ...(opts.onlyPublished ? { published: true } : {}), ...(opts.category ? { category: opts.category } : {}) },
    orderBy: [{ receivedAt: "desc" }, { createdAt: "desc" }],
    take: 300,
    select: {
      id: true,
      title: true,
      category: true,
      contributorName: true,
      receivedAt: true,
      published: true,
      coverId: true,
      items: { select: { id: true, kind: true, platform: true, externalId: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
    },
  });
  return rows.map((c) => {
    const imgs = c.items.filter((i) => i.kind === "image");
    const vids = c.items.filter((i) => i.kind === "video");
    const coverImg = imgs.find((i) => i.id === c.coverId) ?? imgs[0];
    const yt = vids.find((v) => v.platform === "youtube" && v.externalId);
    return {
      id: c.id,
      title: c.title,
      category: isCategory(c.category) ? c.category : "objetos",
      contributorName: c.contributorName,
      receivedAt: c.receivedAt,
      published: c.published,
      images: imgs.length,
      videos: vids.length,
      cover: coverImg ? mediaSrc(coverImg.id, "thumb") : yt?.externalId ? youtubeThumb(yt.externalId) : null,
    };
  });
}

export async function getCollection(id: string, opts: { onlyPublished: boolean }) {
  if (!/^[a-z0-9]{20,40}$/i.test(id)) return null;
  const c = await db.fanCollection.findUnique({
    where: { id },
    include: { items: { select: ITEM_SELECT, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] } },
  });
  if (!c || (opts.onlyPublished && !c.published)) return null;
  return { ...c, category: isCategory(c.category) ? c.category : ("objetos" as Category), items: c.items.map(toItem) };
}
