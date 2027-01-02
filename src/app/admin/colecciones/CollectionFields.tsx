import { CATEGORIES, dayInput } from "@/lib/fan-collections";

type Values = {
  title?: string;
  category?: string;
  description?: string;
  contributorName?: string;
  contributorContact?: string;
  receivedAt?: Date;
  published?: boolean;
};

const input = "rounded border border-neutral-400 p-2 font-normal";

/** Campos de la coleccion: quien la aporto, cuando y de que trata. */
export default function CollectionFields({ v = {} }: { v?: Values }) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-semibold">
          Nombre del aportador *
          <input name="contributorName" required maxLength={80} defaultValue={v.contributorName} placeholder="Ej.: Juan Pérez" className={input} />
          <span className="text-xs font-normal text-neutral-600">Se muestra en el sitio.</span>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Contacto del aportador (privado)
          <input name="contributorContact" maxLength={160} defaultValue={v.contributorContact} placeholder="Correo, teléfono o @usuario" className={input} />
          <span className="text-xs font-normal text-neutral-600">Solo lo ves tú. No se publica.</span>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Fecha en que lo envió *
          <input type="date" name="receivedAt" required defaultValue={dayInput(v.receivedAt ?? new Date())} className={input} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Tipo de colección *
          <select name="category" required defaultValue={v.category ?? "objetos"} className={input}>
            {Object.entries(CATEGORIES).map(([k, c]) => (
              <option key={k} value={k}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="grid gap-1 text-sm font-semibold">
        Título *
        <input name="title" required maxLength={120} defaultValue={v.title} placeholder="Ej.: Camisetas de los 90 de la familia Pérez" className={input} />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        ¿De qué trata la colección? *
        <textarea
          name="description"
          required
          rows={5}
          maxLength={4000}
          defaultValue={v.description}
          placeholder="Qué objetos o momentos muestra, su historia, años, partidos…"
          className={input}
        />
      </label>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" name="published" defaultChecked={v.published ?? false} className="size-4" />
        Publicada (visible en el sitio)
      </label>
    </>
  );
}
