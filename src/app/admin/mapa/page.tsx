import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import ZoneEditor from "@/components/mapa/ZoneEditor";
import { getMapState, MAPS, mapKey } from "@/lib/stadium-map";

export const metadata: Metadata = { title: "Administrar mapa de la hinchada", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const TABS = [
  { key: "estadio", label: "Mapa del estadio" },
  { key: "publico", label: "Mapa con público" },
] as const;

export default async function AdminMapa({ searchParams }: { searchParams: Promise<{ mapa?: string }> }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") notFound();
  const map = mapKey((await searchParams).mapa);
  const cfg = MAPS[map];
  const state = await getMapState(null, true, map);
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="font-display text-4xl font-bold uppercase">Mapa de la hinchada</h1>
      <p className="mt-2 text-sm">
        <Link href={cfg.path} className="underline">Ver página pública</Link> ·{" "}
        <Link href="/admin/comunidad" className="underline">Administrar comunidad</Link>
      </p>
      <nav aria-label="Mapas" className="mt-4 mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/mapa?mapa=${t.key}`}
            aria-current={t.key === map ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${t.key === map ? "bg-ink text-gold-500" : "border border-neutral-300 hover:border-ink"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      <ZoneEditor
        key={map}
        initial={state}
        map={{ key: cfg.key, src: cfg.src, w: cfg.w, h: cfg.h, heading: cfg.heading, alt: cfg.alt }}
      />
    </div>
  );
}
