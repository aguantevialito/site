import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import SocialButtons from "@/components/SocialButtons";
import { registerUser } from "../cuenta/actions";

export const metadata: Metadata = { title: "Crear cuenta", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const ERRORES: Record<string, string> = {
  nombre: "El nombre debe tener entre 2 y 40 caracteres.",
  correo: "Ingresa un correo válido.",
  clave: "La contraseña debe tener entre 8 y 72 caracteres.",
  existe: "Ya existe una cuenta con ese correo. Prueba iniciar sesión.",
  limite: "Demasiados intentos. Vuelve a intentarlo más tarde.",
};

export default async function RegistroPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const sp = await searchParams;
  const next = sp.next?.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/comunidad";
  if ((await auth())?.user) redirect(next);

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <h1 className="font-display text-4xl font-bold uppercase">Crear cuenta</h1>
      <div className="mt-2 h-1 w-24 bg-gold-500" />
      <p className="mt-4 text-neutral-700">Regístrate para abrir hilos y responder en la comunidad.</p>

      {sp.error && ERRORES[sp.error] && (
        <p role="alert" className="mt-4 rounded border-l-4 border-red-700 bg-red-50 p-3 text-red-900">
          {ERRORES[sp.error]}
        </p>
      )}

      <form action={registerUser} className="mt-6 grid gap-4">
        <input type="hidden" name="next" value={next} />
        <label className="grid gap-1 font-semibold">
          Nombre público
          <input name="name" required minLength={2} maxLength={40} autoComplete="nickname" className="rounded border border-neutral-400 p-2 font-normal" />
        </label>
        <label className="grid gap-1 font-semibold">
          Correo
          <input name="email" type="email" required maxLength={254} autoComplete="email" className="rounded border border-neutral-400 p-2 font-normal" />
        </label>
        <label className="grid gap-1 font-semibold">
          Contraseña (mínimo 8 caracteres)
          <input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="rounded border border-neutral-400 p-2 font-normal" />
        </label>
        <button className="rounded bg-ink px-5 py-3 font-semibold text-gold-500 hover:bg-ink-soft">Crear cuenta</button>
      </form>

      <div className="mt-8">
        <p className="mb-3 text-sm text-neutral-700">¿Prefieres usar una red social?</p>
        <SocialButtons redirectTo={next} />
      </div>

      <p className="mt-8 text-sm">
        ¿Ya tienes cuenta?{" "}
        <Link href={`/ingresar?next=${encodeURIComponent(next)}`} className="font-semibold underline">
          Ingresar
        </Link>
      </p>
    </div>
  );
}
