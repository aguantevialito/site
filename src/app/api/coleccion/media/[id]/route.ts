import { db } from "@/lib/db";
import { isAdmin } from "@/lib/fan-collections";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sirve una imagen de la Coleccion de hinchas. ?s=thumb entrega la miniatura. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9]{20,40}$/i.test(id)) return new Response("No encontrado", { status: 404 });
  const thumb = new URL(req.url).searchParams.get("s") === "thumb";

  const item = await db.fanMedia.findUnique({
    where: { id },
    select: { kind: true, data: !thumb, thumb, collection: { select: { published: true } } },
  });
  if (!item || item.kind !== "image") return new Response("No encontrado", { status: 404 });

  // Lo no publicado solo lo ve el administrador (vista previa) y nunca queda en caches compartidas.
  let cache = "public, max-age=86400, s-maxage=604800";
  if (!item.collection.published) {
    if (!(await isAdmin()).ok) return new Response("No encontrado", { status: 404 });
    cache = "private, no-store";
  }
  const bytes = thumb ? item.thumb : item.data;
  if (!bytes) return new Response("No encontrado", { status: 404 });

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": cache,
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
    },
  });
}
