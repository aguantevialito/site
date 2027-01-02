import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { cleanText, COLLECTION_PATH, isAdmin, MAX_ITEMS, MAX_UPLOAD_BYTES, processImage } from "@/lib/fan-collections";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Sube UNA imagen a una coleccion. El navegador ya la reduce antes de enviarla; aqui se normaliza con sharp. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await isAdmin();
  if (!admin.ok) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let oh = "";
  try {
    oh = origin ? new URL(origin).host : "";
  } catch {}
  if (!origin || !host || oh !== host) return NextResponse.json({ error: "Origen no permitido" }, { status: 403 });

  const { id } = await params;
  const col = await db.fanCollection.findUnique({ where: { id }, select: { id: true, _count: { select: { items: true } } } });
  if (!col) return NextResponse.json({ error: "La colección no existe." }, { status: 404 });
  if (col._count.items >= MAX_ITEMS) return NextResponse.json({ error: `La colección ya tiene ${MAX_ITEMS} elementos.` }, { status: 400 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Falta el archivo." }, { status: 400 });
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "La imagen pesa más de 4 MB después de reducirla." }, { status: 400 });
  }
  if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type)) {
    return NextResponse.json({ error: "Formato no soportado. Usa JPG, PNG o WebP." }, { status: 400 });
  }

  let img;
  try {
    img = await processImage(Buffer.from(await file.arrayBuffer()));
  } catch {
    return NextResponse.json({ error: "No se pudo leer la imagen." }, { status: 400 });
  }

  const last = await db.fanMedia.aggregate({ where: { collectionId: id }, _max: { sortOrder: true } });
  const item = await db.fanMedia.create({
    data: {
      collectionId: id,
      kind: "image",
      caption: cleanText(form.get("caption"), 200),
      sortOrder: (last._max.sortOrder ?? 0) + 1,
      width: img.width,
      height: img.height,
      data: new Uint8Array(img.data),
      thumb: new Uint8Array(img.thumb),
    },
    select: { id: true },
  });
  revalidatePath(COLLECTION_PATH);
  revalidatePath(`${COLLECTION_PATH}/${id}`);
  return NextResponse.json({ ok: true, id: item.id });
}
