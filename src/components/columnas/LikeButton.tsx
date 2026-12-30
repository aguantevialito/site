import Link from "next/link";
import { toggleLike } from "@/app/columnas/actions";

/** Sin sesion el boton lleva a login con retorno a la columna. Con sesion alterna like/unlike. */
export default function LikeButton({
  slug,
  count,
  liked,
  loggedIn,
  from,
  dark = false,
  compact = false,
}: {
  slug: string;
  count: number;
  liked: boolean;
  loggedIn: boolean;
  from?: "home";
  dark?: boolean;
  compact?: boolean;
}) {
  const cls = `inline-flex items-center gap-2 rounded-full border-2 font-semibold transition-colors ${
    compact ? "px-3 py-1 text-sm" : "px-5 py-2"
  } ${
    liked
      ? "border-gold-500 bg-gold-500 text-ink"
      : dark
        ? "border-gold-500 bg-transparent text-gold-500 hover:bg-gold-500 hover:text-ink"
        : "border-ink bg-white text-ink hover:bg-gold-50"
  }`;
  const label = `${liked ? "♥" : "♡"} ${liked ? "Te gusta" : "Me gusta"} · ${count}`;

  if (!loggedIn) {
    return (
      <Link href={`/ingresar?next=${encodeURIComponent(`/columnas/${slug}`)}`} className={cls}>
        {label}
      </Link>
    );
  }
  return (
    <form action={toggleLike}>
      <input type="hidden" name="slug" value={slug} />
      {from && <input type="hidden" name="from" value={from} />}
      <button type="submit" aria-pressed={liked} className={cls}>
        {label}
      </button>
    </form>
  );
}
