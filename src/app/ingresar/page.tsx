import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import SocialButtons from "@/components/SocialButtons";
import { loginUser } from "../cuenta/actions";

export const metadata: Metadata = { title: "Ingresar", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function IngresarPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; restablecida?: string }>;
}) {
  const sp = await searchParams;
  const next = sp.next?.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/comunidad";
  if ((await auth())?.user) redirect(next);

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <h1 className="font-display text-4xl font-bold uppercase">Ingresar</h1>
      <div className="mt-2 h-1 w-24 bg-gold-500" />

      {sp.restablecida && (
        <p role="status" className="mt-4 rounded border-l-4 border-gold-500 bg-gold-50 p-3">
          Tu contraseña fue actualizada. Ya puedes ingresar.
        </p>
      )}

      {sp.error && (
        <p role="alert" className="mt-4 rounded border-l-4 border-red-700 bg-red-50 p-3 text-red-900">
          Correo o contraseña incorrectos, o demasiados intentos. Inténtalo de nuevo en unos minutos.
        </p>
      )}

      <form action={loginUser} className="mt-6 grid gap-4">
        <input type="hidden" name="next" value={next} />
        <label className="grid gap-1 font-semibold">
          Correo
          <input name="email" type="email" required autoComplete="email" className="rounded border border-neutral-400 p-2 font-normal" />
        </label>
        <label className="grid gap-1 font-semibold">
          Contraseña
          <input name="password" type="password" required autoComplete="current-password" className="rounded border border-neutral-400 p-2 font-normal" />
        </label>
        <button className="rounded bg-ink px-5 py-3 font-semibold text-gold-500 hover:bg-ink-soft">Ingresar</button>
        <Link href="/recuperar" className="text-sm underline">¿Olvidaste tu contraseña?</Link>
      </form>

      <div className="mt-8">
        <p className="mb-3 text-sm text-neutral-700">O continúa con:</p>
        <SocialButtons redirectTo={next} />
      </div>

      <p className="mt-8 text-sm">
        ¿No tienes cuenta?{" "}
        <Link href={`/registro?next=${encodeURIComponent(next)}`} className="font-semibold underline">
          Crear cuenta
        </Link>
      </p>
    </div>
  );
}
