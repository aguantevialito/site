"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type Row = { name: string; state: "espera" | "subiendo" | "ok" | "error"; msg?: string };

const MAX_SIDE = 2000;

/** Reduce la foto en el navegador (las de telefono pesan 3 a 10 MB) para no superar el limite del servidor. */
async function shrink(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("El navegador no pudo abrir la imagen (¿es HEIC? conviértela a JPG).");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size < 3 * 1024 * 1024 && /jpeg|png|webp/.test(file.type)) {
    bmp.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.88));
  if (!blob) throw new Error("No se pudo procesar la imagen.");
  return blob;
}

export default function ImageUploader({ collectionId }: { collectionId: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(files: File[]) {
    if (!files.length || busy) return;
    setBusy(true);
    const list: Row[] = files.map((f) => ({ name: f.name, state: "espera" }));
    setRows(list);
    const set = (i: number, r: Partial<Row>) => setRows((rs) => rs.map((x, k) => (k === i ? { ...x, ...r } : x)));

    for (let i = 0; i < files.length; i++) {
      set(i, { state: "subiendo" });
      try {
        const blob = await shrink(files[i]);
        const fd = new FormData();
        fd.append("file", blob, files[i].name.replace(/\.\w+$/, "") + ".jpg");
        // El pie de foto comun solo se aplica si se sube una sola imagen
        if (files.length === 1 && caption.trim()) fd.append("caption", caption.trim());
        const r = await fetch(`/api/admin/colecciones/${collectionId}/imagenes`, { method: "POST", body: fd });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
        set(i, { state: "ok" });
      } catch (e) {
        set(i, { state: "error", msg: e instanceof Error ? e.message : "Error" });
      }
    }
    setBusy(false);
    setCaption("");
    if (input.current) input.current.value = "";
    router.refresh();
  }

  const done = rows.filter((r) => r.state === "ok").length;

  return (
    <div className="grid gap-3">
      <label className="grid gap-1 text-sm font-semibold">
        Pie de foto (opcional; solo si subes una imagen)
        <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} className="rounded border border-neutral-400 p-2 font-normal" />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Fotos (puedes elegir varias)
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          multiple
          disabled={busy}
          onChange={(e) => upload(Array.from(e.target.files ?? []))}
          className="rounded border border-dashed border-neutral-400 p-3 font-normal file:mr-3 file:rounded file:border-0 file:bg-ink file:px-4 file:py-2 file:font-semibold file:text-gold-500"
        />
        <span className="text-xs font-normal text-neutral-600">
          JPG, PNG o WebP. Se reducen a 1600 px y se eliminan los datos de ubicación de la foto.
        </span>
      </label>
      {rows.length > 0 && (
        <div role="status" className="rounded border border-neutral-200 p-3 text-sm">
          <p className="font-semibold">
            {busy ? "Subiendo…" : "Listo."} {done} de {rows.length} fotos subidas.
          </p>
          <ul className="mt-2 max-h-48 space-y-1 overflow-auto">
            {rows.map((r, i) => (
              <li key={i} className={r.state === "error" ? "text-red-800" : "text-neutral-700"}>
                {r.state === "ok" ? "✅" : r.state === "error" ? "⚠️" : r.state === "subiendo" ? "⏳" : "•"} {r.name}
                {r.msg ? ` — ${r.msg}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
