import { createHash } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { resetPassword } from "../cuenta/actions";

export const metadata: Metadata = { title: "Nueva contraseña", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const ERRORES: Record<string, string> = {
  clave: "La contraseña debe tener entre 8 y 72 caracteres.",
  distinta: "Las contraseñas no coinciden.",
  limite: "Demasiados intentos. Inténtalo de nuevo en un rato.",
};

export default async function RestablecerPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const token = sp.token ?? "";
  const rec = token
    ? await db.passwordResetToken.findUnique({
        where: { tokenHash: createHash("sha256").update(token).digest("hex") },
        select: { expiresAt: true, usedAt: true },
      })
    : null;
  const valid = !!rec && !rec.usedAt && rec.expiresAt > new Date();

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <h1 className="font-display text-4xl font-bold uppercase">Nueva contraseña</h1>
      <div className="mt-2 h-1 w-24 bg-gold-500" />

      {!valid ? (
        <>
          <p role="alert" className="mt-6 rounded border-l-4 border-red-700 bg-red-50 p-4 text-red-900">
            El enlace no es válido o ya venció. Pide uno nuevo.
          </p>
          <p className="mt-6">
            <Link href="/recuperar" className="font-semibold underline">Recuperar contraseña</Link>
          </p>
        </>
      ) : (
        <>
          {sp.error && ERRORES[sp.error] && (
            <p role="alert" className="mt-4 rounded border-l-4 border-red-700 bg-red-50 p-3 text-red-900">
              {ERRORES[sp.error]}
            </p>
          )}
          <form action={resetPassword} className="mt-6 grid gap-4">
            <input type="hidden" name="token" value={token} />
            <label className="grid gap-1 font-semibold">
              Nueva contraseña
              <input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="rounded border border-neutral-400 p-2 font-normal" />
            </label>
            <label className="grid gap-1 font-semibold">
              Repite la contraseña
              <input name="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="rounded border border-neutral-400 p-2 font-normal" />
            </label>
            <button className="rounded bg-ink px-5 py-3 font-semibold text-gold-500 hover:bg-ink-soft">Guardar contraseña</button>
          </form>
        </>
      )}
    </div>
  );
}
