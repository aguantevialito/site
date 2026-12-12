"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { parseSocialPhotoUrl } from "@/lib/social";

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") throw new Error("No autorizado");
}

export async function addSocialPhotos(formData: FormData) {
  await requireAdmin();
  const lines = String(formData.get("urls") ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 30);
  const caption = String(formData.get("caption") ?? "").trim().slice(0, 160);
  if (lines.length === 0) redirect("/admin/fotos?msg=vacio");

  let added = 0;
  let known = 0;
  const errors: string[] = [];
  for (const line of lines) {
    const p = parseSocialPhotoUrl(line);
    if (!p) {
      errors.push(`${line.slice(0, 60)}: enlace no válido`);
      continue;
    }
    const exists = await db.socialPhoto.findUnique({ where: { url: p.url } });
    if (exists) {
      known++;
      continue;
    }
    await db.socialPhoto.create({
      data: { platform: p.platform, url: p.url, caption: lines.length === 1 ? caption : "" },
    });
    added++;
  }
  revalidatePath("/multimedia/galerias");
  revalidatePath("/multimedia");
  const q = new URLSearchParams({ added: String(added), known: String(known) });
  if (errors.length) q.set("err", errors.join(" | ").slice(0, 600));
  redirect(`/admin/fotos?${q}`);
}

export async function deleteSocialPhoto(formData: FormData) {
  await requireAdmin();
  await db.socialPhoto.delete({ where: { id: String(formData.get("id")) } }).catch(() => undefined);
  revalidatePath("/multimedia/galerias");
  revalidatePath("/multimedia");
  revalidatePath("/admin/fotos");
}
