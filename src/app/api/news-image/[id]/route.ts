import { db } from "@/lib/db";
import { getNewsImage } from "@/lib/news/news-image";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9]{20,32}$/i.test(id)) return new Response("Not found", { status: 404 });

  const a = await db.article.findFirst({ where: { id, status: "PUBLISHED" }, select: { imageUrl: true } });
  if (!a?.imageUrl) return new Response("Not found", { status: 404 });

  try {
    const { data, contentType } = await getNewsImage(a.imageUrl);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=604800, s-maxage=2592000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    // la pagina cae a la portada de marca si la imagen del medio ya no esta disponible
    return new Response("No disponible", { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
