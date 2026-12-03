import { getPhotoByKey } from "@/lib/gallery";
import { getCachedPhoto } from "@/lib/photo-cache";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!/^[a-f0-9]{16}$/.test(key)) return new Response("Not found", { status: 404 });

  // Solo se sirven fotos que estan en la lista aprobada (no es un proxy abierto)
  const photo = await getPhotoByKey(key);
  if (!photo) return new Response("Not found", { status: 404 });

  try {
    const { data, contentType } = await getCachedPhoto(key, photo.origin);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("No disponible", { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
