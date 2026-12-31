"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { LIMITS, THREAD_CATEGORIES } from "@/lib/community";

async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Debes iniciar sesión");
  return session.user;
}

async function overLimit(userId: string) {
  const since = new Date(Date.now() - 3600_000);
  const [t, p] = await Promise.all([
    db.thread.count({ where: { authorId: userId, createdAt: { gte: since } } }),
    db.post.count({ where: { authorId: userId, createdAt: { gte: since } } }),
  ]);
  return t + p >= LIMITS.perHour;
}

const clean = (v: FormDataEntryValue | null) => String(v ?? "").replace(/\r\n/g, "\n").trim();

export async function createThread(formData: FormData) {
  const user = await requireUser();
  const title = clean(formData.get("title")).replace(/\s+/g, " ");
  const body = clean(formData.get("body"));
  const cat = clean(formData.get("category"));
  const category = (THREAD_CATEGORIES as readonly string[]).includes(cat) ? cat : "General";

  if (title.length < LIMITS.titleMin || title.length > LIMITS.title) return;
  if (!body || body.length > LIMITS.thread) return;
  if (await overLimit(user.id)) redirect("/comunidad?aviso=limite#foro");

  const thread = await db.thread.create({
    data: { title, body, category, authorId: user.id, status: "APPROVED" },
  });
  revalidatePath("/comunidad");
  redirect(`/comunidad/hilo/${thread.id}`);
}

export async function createPost(formData: FormData) {
  const user = await requireUser();
  const threadId = clean(formData.get("threadId"));
  const body = clean(formData.get("body"));
  if (!threadId || !body || body.length > LIMITS.post) return;

  const thread = await db.thread.findFirst({ where: { id: threadId, status: "APPROVED" }, select: { id: true } });
  if (!thread) return;
  if (await overLimit(user.id)) redirect(`/comunidad/hilo/${threadId}?aviso=limite`);

  await db.$transaction([
    db.post.create({ data: { threadId, authorId: user.id, body, status: "APPROVED" } }),
    db.thread.update({ where: { id: threadId }, data: { lastPostAt: new Date() } }),
  ]);
  revalidatePath("/comunidad");
  revalidatePath(`/comunidad/hilo/${threadId}`);
  redirect(`/comunidad/hilo/${threadId}#respuestas`);
}

async function requireModerator() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") throw new Error("No autorizado");
}

/** Solo moderadores (rol ADMIN). Borra el hilo con todas sus respuestas. */
export async function deleteThread(formData: FormData) {
  await requireModerator();
  const id = clean(formData.get("id"));
  if (!id) return;
  await db.thread.deleteMany({ where: { id } });
  revalidatePath("/comunidad");
  redirect("/comunidad#foro");
}

/** Solo moderadores (rol ADMIN). Borra una respuesta del foro. */
export async function deletePost(formData: FormData) {
  await requireModerator();
  const id = clean(formData.get("id"));
  const threadId = clean(formData.get("threadId"));
  if (!id) return;
  await db.post.deleteMany({ where: { id } });
  revalidatePath("/comunidad");
  if (threadId) revalidatePath(`/comunidad/hilo/${threadId}`);
  redirect(threadId ? `/comunidad/hilo/${threadId}#respuestas` : "/comunidad");
}
