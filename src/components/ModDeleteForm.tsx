"use client";

/** Formulario de borrado para moderadores. Pide confirmacion antes de enviar. */
export default function ModDeleteForm({
  action,
  fields,
  label = "Eliminar",
  confirmText = "¿Eliminar definitivamente?",
}: {
  action: (formData: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  label?: string;
  confirmText?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button
        type="submit"
        className="rounded border border-red-700 px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-700 hover:text-white"
      >
        🗑 {label}
      </button>
    </form>
  );
}
