import Link from "next/link";
import { auth, devLoginEnabled, instagramEnabled, signIn, signOut } from "@/auth";
import SocialButtons from "./SocialButtons";

/** Muestra el estado de sesion y las opciones para ingresar. Devuelve al usuario a redirectTo. */
export default async function AuthPanel({ redirectTo }: { redirectTo: string }) {
  const session = await auth();
  const next = encodeURIComponent(redirectTo.split("#")[0]);

  if (session?.user) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-neutral-300 p-4">
        <p>
          Sesión iniciada como <strong>{session.user.name}</strong>
        </p>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo });
          }}
        >
          <button className="text-sm underline">Cerrar sesión</button>
        </form>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-neutral-300 p-5">
      <p className="font-semibold">Ingresa o crea tu cuenta para abrir hilos y responder.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Link
          href={`/ingresar?next=${next}`}
          className="rounded bg-ink px-5 py-2 font-semibold text-gold-500 hover:bg-ink-soft"
        >
          Ingresar con correo
        </Link>
        <Link
          href={`/registro?next=${next}`}
          className="rounded bg-gold-500 px-5 py-2 font-semibold text-ink hover:bg-gold-300"
        >
          Crear cuenta
        </Link>
      </div>
      <div className="mt-4">
        <SocialButtons redirectTo={redirectTo} />
      </div>
      {instagramEnabled && (
        <p className="mt-3 text-sm text-neutral-700">
          Instagram solo admite cuentas profesionales (Business o Creator), que se activan gratis desde su
          configuración.
        </p>
      )}
      {devLoginEnabled && (
        <form
          action={async (fd: FormData) => {
            "use server";
            await signIn("dev", {
              name: String(fd.get("name") ?? ""),
              email: String(fd.get("email") ?? ""),
              redirectTo,
            });
          }}
          className="mt-4 flex flex-wrap items-end gap-2 rounded border border-dashed border-neutral-400 p-3"
        >
          <p className="w-full text-xs text-neutral-700">Acceso de prueba (solo en desarrollo)</p>
          <label className="text-sm">
            Nombre
            <input name="name" required className="ml-2 rounded border border-neutral-400 px-2 py-1" />
          </label>
          <label className="text-sm">
            Correo
            <input name="email" type="email" className="ml-2 rounded border border-neutral-400 px-2 py-1" />
          </label>
          <button className="rounded bg-gold-500 px-4 py-1.5 font-semibold hover:bg-gold-300">Entrar</button>
        </form>
      )}
    </div>
  );
}
