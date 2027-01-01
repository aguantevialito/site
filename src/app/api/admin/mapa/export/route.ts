import { auth } from "@/auth";
import { db } from "@/lib/db";
import { ensureZones, mapKey } from "@/lib/stadium-map";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Evita que una celda se interprete como formula al abrir el CSV en una planilla. */
const cell = (v: string | number | boolean | Date | null) => {
  let s = v instanceof Date ? v.toISOString() : String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

/** ?tipo=zonas (resumen, por defecto) | registros (un registro por hincha, sin identificadores internos). */
export async function GET(req: Request) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return new Response("No autorizado", { status: 403 });
  const sp = new URL(req.url).searchParams;
  const map = mapKey(sp.get("mapa"));
  await ensureZones(map);
  const tipo = sp.get("tipo");
  let rows: (string | number | boolean | Date | null)[][];
  let name: string;

  if (tipo === "registros") {
    const votes = await db.zoneVote.findMany({ where: { map }, include: { zone: true }, orderBy: { createdAt: "asc" } });
    rows = [
      ["zona", "sector", "alias", "tipo_registro", "fecha_registro", "ultima_modificacion"],
      ...votes.map((v) => [v.zone.number, v.zone.label, v.alias ?? "", v.voterKey.startsWith("u:") ? "cuenta" : "anonimo", v.createdAt, v.updatedAt]),
    ];
    name = `mapa-${map}-registros`;
  } else {
    const [zones, groups] = await Promise.all([
      db.stadiumZone.findMany({ where: { map }, orderBy: { number: "asc" } }),
      db.zoneVote.groupBy({ by: ["zoneId"], where: { map }, _count: { _all: true } }),
    ]);
    const c = new Map(groups.map((g) => [g.zoneId, g._count._all]));
    const total = zones.filter((z) => z.active).reduce((a, z) => a + (c.get(z.id) ?? 0), 0);
    rows = [
      ["zona", "sector", "activa", "hinchas", "porcentaje"],
      ...zones.map((z) => [z.number, z.label, z.active, c.get(z.id) ?? 0, total && z.active ? (((c.get(z.id) ?? 0) / total) * 100).toFixed(1) : "0.0"]),
    ];
    name = `mapa-${map}-zonas`;
  }

  const csv = "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
