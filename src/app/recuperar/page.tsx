import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "../cuenta/actions";

export const metadata: Metadata = { title: "Recuperar contraseña", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const ERRORES: Record<string, string> = {
  correo: "Escribe un correo válido.",
  limite: "Demasiados intentos. Inténtalo de nuevo en un rato.",
};

export default async function RecuperarPage({
  searchParams,
}: {
  searchParams: Promise<{ enviado?: string; error?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <h1 className="font-display text-4xl font-bold uppercase">Recuperar contraseña</h1>
      <div className="mt-2 h-1 w-24 bg-gold-500" />

      {sp.enviado ? (
        <p role="status" className="mt-6 rounded border-l-4 border-gold-500 bg-gold-50 p-4">
          Si el correo está registrado, te enviamos un enlace para crear una nueva contraseña. Vale 1 hora. Revisa también
          la carpeta de spam.
        </p>
      ) : (
        <>
          <p className="mt-4 text-neutral-700">
            Escribe el correo con el que creaste tu cuenta y te enviaremos un enlace para elegir una nueva contraseña.
          </p>
          {sp.error && ERRORES[sp.error] && (
            <p role="alert" className="mt-4 rounded border-l-4 border-red-700 bg-red-50 p-3 text-red-900">
              {ERRORES[sp.error]}
            </p>
          )}
          <form action={requestPasswordReset} className="mt-6 grid gap-4">
            <label className="grid gap-1 font-semibold">
              Correo
              <input name="email" type="email" required autoComplete="email" className="rounded border border-neutral-400 p-2 font-normal" />
            </label>
            <button className="rounded bg-ink px-5 py-3 font-semibold text-gold-500 hover:bg-ink-soft">Enviar enlace</button>
          </form>
        </>
      )}

      <p className="mt-8 text-sm">
        <Link href="/ingresar" className="font-semibold underline">Volver a ingresar</Link>
      </p>
    </div>
  );
}
