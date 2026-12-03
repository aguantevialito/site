import { facebookEnabled, googleEnabled, instagramEnabled, signIn } from "@/auth";

/** Botones de ingreso con redes. Devuelve null si ninguna esta configurada. */
export default function SocialButtons({ redirectTo }: { redirectTo: string }) {
  if (!googleEnabled && !facebookEnabled && !instagramEnabled) return null;
  return (
    <div className="flex flex-wrap items-start gap-3">
      {googleEnabled && (
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo });
          }}
        >
          <button className="rounded border border-neutral-400 bg-white px-5 py-2 font-semibold text-ink hover:bg-neutral-100">
            Continuar con Google
          </button>
        </form>
      )}
      {instagramEnabled && (
        <form
          action={async () => {
            "use server";
            await signIn("instagram", { redirectTo });
          }}
        >
          <button className="rounded bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] px-5 py-2 font-semibold text-white hover:opacity-90">
            Continuar con Instagram
          </button>
        </form>
      )}
      {facebookEnabled && (
        <form
          action={async () => {
            "use server";
            await signIn("facebook", { redirectTo });
          }}
        >
          <button className="rounded bg-[#1877f2] px-5 py-2 font-semibold text-white hover:bg-[#145dbf]">
            Continuar con Facebook
          </button>
        </form>
      )}
    </div>
  );
}
