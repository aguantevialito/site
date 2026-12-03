import { authorInfo } from "@/lib/community";

export default function AuthorLine({ author }: { author: { name: string; provider: string } }) {
  const a = authorInfo(author);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {a.href ? (
        <a href={a.href} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold underline">
          {a.label}
        </a>
      ) : (
        <span className="font-semibold">{a.label}</span>
      )}
      {a.via && (
        <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-700">vía {a.via}</span>
      )}
    </span>
  );
}
