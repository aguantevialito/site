import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { cleanLabel, ensureZones, getMapState, mapKey, parsePoints } from "@/lib/stadium-map";

/** ?mapa=estadio | publico */
const mapOf = (req: Request) => mapKey(new URL(req.url).searchParams.get("mapa"));

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

async function guard(req?: Request): Promise<NextResponse | null> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  if (req) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    let oh = "";
    try {
      oh = origin ? new URL(origin).host : "";
    } catch {}
    if (!origin || !host || oh !== host) return NextResponse.json({ error: "Origen no permitido" }, { status: 403 });
  }
  return null;
}

function conflict(e: unknown): NextResponse | null {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2002") return NextResponse.json({ error: "Ya existe una zona con ese número." }, { status: 409 });
    if (e.code === "P2025") return NextResponse.json({ error: "La zona no existe." }, { status: 404 });
  }
  return null;
}

export async function GET(req: Request) {
  const bad = await guard();
  if (bad) return bad;
  return NextResponse.json(await getMapState(null, true, mapOf(req)), { headers: NO_STORE });
}

/** Crea una zona. */
export async function POST(req: Request) {
  const bad = await guard(req);
  if (bad) return bad;
  const map = mapOf(req);
  await ensureZones(map);
  const b = await req.json().catch(() => null);
  const points = parsePoints(b?.points, map);
  if (!points) return NextResponse.json({ error: "Polígono inválido (mínimo 3 puntos dentro de la foto)." }, { status: 400 });
  let number = Number(b?.number);
  if (!Number.isInteger(number) || number < 1 || number > 9999) {
    const max = await db.stadiumZone.aggregate({ where: { map }, _max: { number: true } });
    number = (max._max.number ?? 0) + 1;
  }
  try {
    const z = await db.stadiumZone.create({
      data: { map, number, label: cleanLabel(b?.label), points, active: b?.active !== false },
    });
    return NextResponse.json({ id: z.id }, { status: 201 });
  } catch (e) {
    return conflict(e) ?? NextResponse.json({ error: "No se pudo crear." }, { status: 500 });
  }
}

/** Modifica numero, etiqueta, vertices o estado de una zona. */
export async function PATCH(req: Request) {
  const bad = await guard(req);
  if (bad) return bad;
  const map = mapOf(req);
  const b = await req.json().catch(() => null);
  const id = Number(b?.id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Zona inválida." }, { status: 400 });
  const data: Prisma.StadiumZoneUpdateInput = {};
  if (b.number !== undefined) {
    const n = Number(b.number);
    if (!Number.isInteger(n) || n < 1 || n > 9999) return NextResponse.json({ error: "Número inválido." }, { status: 400 });
    data.number = n;
  }
  if (b.label !== undefined) data.label = cleanLabel(b.label);
  if (b.active !== undefined) data.active = !!b.active;
  if (b.points !== undefined) {
    const p = parsePoints(b.points, map);
    if (!p) return NextResponse.json({ error: "Polígono inválido." }, { status: 400 });
    data.points = p;
  }
  try {
    const z = await db.stadiumZone.findUnique({ where: { id } });
    if (!z || z.map !== map) return NextResponse.json({ error: "La zona no existe." }, { status: 404 });
    await db.stadiumZone.update({ where: { id }, data });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return conflict(e) ?? NextResponse.json({ error: "No se pudo guardar." }, { status: 500 });
  }
}

/** Elimina una zona sin registros. Con registros, hay que desactivarla. */
export async function DELETE(req: Request) {
  const bad = await guard(req);
  if (bad) return bad;
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Zona inválida." }, { status: 400 });
  const votes = await db.zoneVote.count({ where: { zoneId: id } });
  if (votes > 0) return NextResponse.json({ error: `Tiene ${votes} registros. Desactívala en vez de eliminarla.` }, { status: 409 });
  try {
    await db.stadiumZone.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return conflict(e) ?? NextResponse.json({ error: "No se pudo eliminar." }, { status: 500 });
  }
}
