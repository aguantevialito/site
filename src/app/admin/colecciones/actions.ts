"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { cleanText, COLLECTION_PATH, isAdmin, isCategory, MAX_ITEMS, parseDay } from "@/lib/fan-collections";
import { isTikTokShortLink, parseVideoUrl } from "@/lib/videos/parse";

const ADMIN = "/admin/colecciones";

async function requireAdmin() {
  const a = await isAdmin();
  if (!a.ok) throw new Error("No autorizado");
  return a;
}

function refresh(id?: string) {
  revalidatePath(COLLECTION_PATH);
  revalidatePath(ADMIN);
  if (id) {
    revalidatePath(`${COLLECTION_PATH}/${id}`);
    revalidatePath(`${ADMIN}/${id}`);
  }
}

type Fields = {
  title: string;
  description: string;
  contributorName: string;
  contributorContact: string;
  category: string;
  receivedAt: Date;
  published: boolean;
};

/** Lee y valida los datos de la coleccion. Devuelve un mensaje de error o los datos. */
function readFields(fd: FormData): { error: string } | { data: Fields } {
  const title = cleanText(fd.get("title"), 120);
  const description = cleanText(fd.get("description"), 4000);
  const contributorName = cleanText(fd.get("contributorName"), 80);
  const contributorContact = cleanText(fd.get("contributorContact"), 160);
  const category = String(fd.get("category") ?? "");
  const receivedAt = parseDay(fd.get("receivedAt"));
  if (!title) return { error: "Escribe un título." } as const;
  if (!contributorName) return { error: "Escribe el nombre del aportador." } as const;
  if (!description) return { error: "Describe de qué trata la colección." } as const;
  if (!isCategory(category)) return { error: "Elige un tipo de colección." } as const;
  if (!receivedAt) return { error: "La fecha no es válida." } as const;
  return { data: { title, description, contributorName, contributorContact, category, receivedAt, published: fd.get("published") === "on" } } as const;
}

export async function createCollection(fd: FormData) {
  const a = await requireAdmin();
  const r = readFields(fd);
  if ("error" in r) redirect(`${ADMIN}?err=${encodeURIComponent(r.error)}`);
  const c = await db.fanCollection.create({ data: { ...r.data, createdById: a.userId }, select: { id: true } });
  refresh(c.id);
  redirect(`${ADMIN}/${c.id}?msg=creada`);
}

export async function updateCollection(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const r = readFields(fd);
  if ("error" in r) redirect(`${ADMIN}/${id}?err=${encodeURIComponent(r.error)}`);
  await db.fanCollection.update({ where: { id }, data: r.data }).catch(() => undefined);
  refresh(id);
  redirect(`${ADMIN}/${id}?msg=guardada`);
}

export async function deleteCollection(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("id") ?? "");
  if (fd.get("confirm") !== "ELIMINAR") redirect(`${ADMIN}/${id}?err=${encodeURIComponent("Escribe ELIMINAR para confirmar.")}`);
  await db.fanCollection.delete({ where: { id } }).catch(() => undefined);
  refresh(id);
  redirect(`${ADMIN}?msg=eliminada`);
}

export async function addVideos(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const lines = String(fd.get("urls") ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 20);
  const caption = cleanText(fd.get("caption"), 200);
  if (lines.length === 0) redirect(`${ADMIN}/${id}?err=${encodeURIComponent("Pega al menos un enlace.")}`);

  const count = await db.fanMedia.count({ where: { collectionId: id } });
  const last = await db.fanMedia.aggregate({ where: { collectionId: id }, _max: { sortOrder: true } });
  let order = last._max.sortOrder ?? 0;
  let added = 0;
  const errors: string[] = [];
  for (const line of lines) {
    if (count + added >= MAX_ITEMS) {
      errors.push(`Límite de ${MAX_ITEMS} elementos alcanzado`);
      break;
    }
    if (isTikTokShortLink(line)) {
      errors.push(`${line.slice(0, 50)}: abre el enlace corto de TikTok y copia el enlace completo`);
      continue;
    }
    const v = parseVideoUrl(line);
    if (!v) {
      errors.push(`${line.slice(0, 50)}: no es un enlace de YouTube, TikTok, Instagram o X`);
      continue;
    }
    await db.fanMedia.create({
      data: { collectionId: id, kind: "video", caption: lines.length === 1 ? caption : "", sortOrder: ++order, platform: v.platform, externalId: v.externalId, url: v.url },
    });
    added++;
  }
  refresh(id);
  const q = new URLSearchParams({ msg: `videos:${added}` });
  if (errors.length) q.set("err", errors.join(" | ").slice(0, 500));
  redirect(`${ADMIN}/${id}?${q}`);
}

export async function updateItem(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("collectionId") ?? "");
  const itemId = String(fd.get("itemId") ?? "");
  await db.fanMedia
    .updateMany({ where: { id: itemId, collectionId: id }, data: { caption: cleanText(fd.get("caption"), 200) } })
    .catch(() => undefined);
  refresh(id);
  redirect(`${ADMIN}/${id}?msg=elemento#elementos`);
}

export async function deleteItem(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("collectionId") ?? "");
  const itemId = String(fd.get("itemId") ?? "");
  await db.fanMedia.deleteMany({ where: { id: itemId, collectionId: id } });
  await db.fanCollection.updateMany({ where: { id, coverId: itemId }, data: { coverId: null } });
  refresh(id);
  redirect(`${ADMIN}/${id}?msg=quitado#elementos`);
}

export async function setCover(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("collectionId") ?? "");
  const itemId = String(fd.get("itemId") ?? "");
  const item = await db.fanMedia.findFirst({ where: { id: itemId, collectionId: id, kind: "image" }, select: { id: true } });
  if (item) await db.fanCollection.update({ where: { id }, data: { coverId: item.id } });
  refresh(id);
  redirect(`${ADMIN}/${id}?msg=portada#elementos`);
}

/** Mueve un elemento una posicion arriba o abajo. */
export async function moveItem(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("collectionId") ?? "");
  const itemId = String(fd.get("itemId") ?? "");
  const dir = fd.get("dir") === "up" ? -1 : 1;
  const items = await db.fanMedia.findMany({
    where: { collectionId: id },
    select: { id: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  const i = items.findIndex((x) => x.id === itemId);
  const j = i + dir;
  if (i >= 0 && j >= 0 && j < items.length) {
    [items[i], items[j]] = [items[j], items[i]];
    await db.$transaction(items.map((x, k) => db.fanMedia.update({ where: { id: x.id }, data: { sortOrder: k + 1 } })));
  }
  refresh(id);
  redirect(`${ADMIN}/${id}#elementos`);
}
