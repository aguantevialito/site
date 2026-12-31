"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getColumn } from "@/lib/columns";
import { authorInfo } from "@/lib/community";
import { COMMENT_LIMITS } from "@/lib/column-limits";

const back = (slug: string, extra = "") => `/columnas/${slug}${extra}`;

/** Devuelve el usuario o redirige a login conservando la URL de retorno. */
async function requireUser(slug: string) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/ingresar?next=${encodeURIComponent(back(slug))}`);
  }
  return session.user;
}

/** Destino tras la accion: la portada si se origino ahi, si no la columna. */
const fromHome = (fd: FormData) => fd.get("from") === "home";
const returnTo = (fd: FormData, slug: string, anchor: string) =>
  fromHome(fd) ? `/#columna-${slug}` : back(slug, anchor);

/** Slug recibido del formulario, validado contra las columnas reales. */
function validSlug(formData: FormData): string | null {
  const slug = String(formData.get("slug") ?? "");
  return getColumn(slug) ? slug : null;
}

export async function toggleLike(formData: FormData) {
  const slug = validSlug(formData);
  if (!slug) return;
  const user = await requireUser(slug);

  const where = { columnSlug_userId: { columnSlug: slug, userId: user.id } };
  const existing = await db.columnLike.findUnique({ where, select: { id: true } });
  if (existing) {
    await db.columnLike.deleteMany({ where: { columnSlug: slug, userId: user.id } });
  } else {
    // El unique (columnSlug, userId) evita duplicados ante doble clic simultaneo
    await db.columnLike.create({ data: { columnSlug: slug, userId: user.id } }).catch(() => undefined);
  }
  revalidatePath(back(slug));
  revalidatePath("/columnas");
  revalidatePath("/");
  redirect(returnTo(formData, slug, "#interaccion"));
}

export async function addComment(formData: FormData) {
  const slug = validSlug(formData);
  if (!slug) return;
  const user = await requireUser(slug);

  const body = String(formData.get("body") ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/<[^>]*>/g, "") // sin HTML; ademas React escapa al renderizar
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
  if (body.length < COMMENT_LIMITS.min || body.length > COMMENT_LIMITS.max) {
    redirect(fromHome(formData) ? `/?aviso=largo#columna-${slug}` : back(slug, "?aviso=largo#comentarios"));
  }

  const since = new Date(Date.now() - 3600_000);
  const recent = await db.columnComment.count({ where: { userId: user.id, createdAt: { gte: since } } });
  if (recent >= COMMENT_LIMITS.perHour) redirect(fromHome(formData) ? `/?aviso=limite#columna-${slug}` : back(slug, "?aviso=limite#comentarios"));

  const me = await db.user.findUnique({ where: { id: user.id }, select: { name: true, provider: true } });
  const signature = me ? authorInfo(me).label : "Hincha";

  await db.columnComment.create({
    data: { columnSlug: slug, userId: user.id, authorSignature: signature.slice(0, 80), body, status: "visible" },
  });
  revalidatePath(back(slug));
  revalidatePath("/columnas");
  revalidatePath("/");
  redirect(returnTo(formData, slug, "#comentarios"));
}

/** Solo moderadores (rol ADMIN). Borra un comentario de una columna. */
export async function deleteColumnComment(formData: FormData) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") throw new Error("No autorizado");
  const id = String(formData.get("id") ?? "");
  const slug = validSlug(formData);
  if (!id || !slug) return;
  await db.columnComment.deleteMany({ where: { id, columnSlug: slug } });
  revalidatePath(back(slug));
  revalidatePath("/columnas");
  revalidatePath("/");
  redirect(back(slug, "#comentarios"));
}
