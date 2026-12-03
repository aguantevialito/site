"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { discoverVideos } from "@/lib/videos/discover";
import { addVideoByUrl } from "@/lib/videos/service";

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") throw new Error("No autorizado");
}

export async function addVideo(formData: FormData) {
  await requireAdmin();
  const lines = String(formData.get("urls") ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 20);
  const title = String(formData.get("title") ?? "").trim();
  if (lines.length === 0) redirect("/admin/videos?msg=vacio");

  let added = 0;
  let known = 0;
  const errors: string[] = [];
  for (const line of lines) {
    // El titulo manual solo aplica cuando se agrega un unico enlace
    const r = await addVideoByUrl(line, { title: lines.length === 1 ? title : undefined });
    if (!r.ok) errors.push(`${line.slice(0, 60)}: ${r.error}`);
    else if (r.created) added++;
    else known++;
  }
  revalidatePath("/multimedia/videos");
  const q = new URLSearchParams({ added: String(added), known: String(known) });
  if (errors.length) q.set("err", errors.join(" | ").slice(0, 600));
  redirect(`/admin/videos?${q}`);
}

export async function deleteVideo(formData: FormData) {
  await requireAdmin();
  await db.video.delete({ where: { id: String(formData.get("id")) } }).catch(() => undefined);
  revalidatePath("/multimedia/videos");
  revalidatePath("/admin/videos");
}

export async function runDiscovery() {
  await requireAdmin();
  const r = await discoverVideos();
  revalidatePath("/multimedia/videos");
  const q = new URLSearchParams({ disc: `${r.created} nuevos de ${r.found} encontrados` });
  if (r.errors.length) q.set("err", r.errors.join(" | ").slice(0, 300));
  redirect(`/admin/videos?${q}`);
}
