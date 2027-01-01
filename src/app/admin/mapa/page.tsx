import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import ZoneEditor from "@/components/mapa/ZoneEditor";
import { getMapState } from "@/lib/stadium-map";

export const metadata: Metadata = { title: "Administrar mapa de la hinchada", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminMapa() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") notFound();
  const state = await getMapState(null, true);
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="font-display text-4xl font-bold uppercase">Mapa de la hinchada</h1>
      <p className="mt-2 mb-5 text-sm">
        <Link href="/comunidad/mapa" className="underline">Ver página pública</Link> ·{" "}
        <Link href="/admin/comunidad" className="underline">Administrar comunidad</Link>
      </p>
      <ZoneEditor initial={state} />
    </div>
  );
}
