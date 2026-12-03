"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { safeSocialUrl } from "@/lib/social";

async function requireAdmin() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") throw new Error("No autorizado");
}

export async function moderate(formData: FormData) {
  await requireAdmin();
  const kind = String(formData.get("kind"));
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  if (status !== "APPROVED" && status !== "REJECTED") return;
  const now = new Date();
  if (kind === "thread") {
    await db.thread.update({ where: { id }, data: { status, ...(status === "APPROVED" ? { lastPostAt: now } : {}) } });
  } else if (kind === "post") {
    const post = await db.post.update({ where: { id }, data: { status } });
    if (status === "APPROVED") await db.thread.update({ where: { id: post.threadId }, data: { lastPostAt: now } });
    revalidatePath(`/comunidad/hilo/${post.threadId}`);
  }
  revalidatePath("/comunidad");
  revalidatePath("/admin/comunidad");
}

export async function saveSocialPage(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const platform = String(formData.get("platform")) === "facebook" ? "facebook" : "instagram";
  const profile = String(formData.get("profileUrl") ?? "").trim();
  const latest = String(formData.get("latestPostUrl") ?? "").trim();
  const handle = String(formData.get("handle") ?? "").trim().replace(/^@/, "").slice(0, 60);
  await db.socialPage.update({
    where: { id },
    data: {
      platform,
      handle,
      profileUrl: profile ? (safeSocialUrl(profile, platform) ?? "") : "",
      latestPostUrl: latest ? (safeSocialUrl(latest, platform) ?? "") : "",
    },
  });
  revalidatePath("/comunidad");
  revalidatePath("/admin/comunidad");
}
