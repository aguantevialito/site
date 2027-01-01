import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tooMany } from "@/lib/ratelimit";
import { cleanAlias, ensureZones, getMapState, getVoter, mapKey, VOTER_COOKIE } from "@/lib/stadium-map";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|monitor|headless|lighthouse|curl|wget|python|httpclient/i;
const NO_STORE = { "Cache-Control": "no-store" };

const ip = (req: Request) => (req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "?").trim();
/** ?mapa=estadio | publico (por defecto estadio, el mapa original). */
const mapOf = (req: Request) => mapKey(new URL(req.url).searchParams.get("mapa"));

/** Bloquea peticiones de escritura que no vienen de una pagina del propio sitio y los clientes automatizados evidentes. */
function rejectWrite(req: Request): NextResponse | null {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let oh = "";
  try {
    oh = origin ? new URL(origin).host : "";
  } catch {}
  if (!origin || !host || oh !== host) return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  if (BOT.test(req.headers.get("user-agent") ?? "") || !req.headers.get("user-agent")) {
    return NextResponse.json({ error: "Cliente no permitido." }, { status: 403 });
  }
  if (tooMany(`mapa:ip:${ip(req)}`, 40, 60 * 60_000)) {
    return NextResponse.json({ error: "Demasiados intentos. Prueba más tarde." }, { status: 429 });
  }
  return null;
}

export async function GET(req: Request) {
  const voter = await getVoter();
  return NextResponse.json(await getMapState(voter, false, mapOf(req)), { headers: NO_STORE });
}

/** Marca o cambia el lugar del hincha. Una sola fila por identificador y mapa: repetir o cambiar no suma de mas. */
export async function POST(req: Request) {
  const bad = rejectWrite(req);
  if (bad) return bad;
  const map = mapOf(req);

  let body: { zoneId?: unknown; alias?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
  const zoneId = Number(body.zoneId);
  if (!Number.isInteger(zoneId)) return NextResponse.json({ error: "Zona inválida." }, { status: 400 });

  await ensureZones(map);
  const zone = await db.stadiumZone.findUnique({ where: { id: zoneId } });
  if (!zone || !zone.active || zone.map !== map) return NextResponse.json({ error: "Esa zona no está disponible." }, { status: 400 });

  const voter = await getVoter();
  const cookieId = voter.cookieId ?? crypto.randomUUID();
  const key = voter.userId ? `u:${voter.userId}` : `a:${cookieId}`;
  if (tooMany(`mapa:voter:${map}:${key}`, 12, 10 * 60_000)) {
    return NextResponse.json({ error: "Cambiaste de zona muchas veces. Espera unos minutos." }, { status: 429 });
  }
  const alias = cleanAlias(body.alias);

  await db.$transaction(async (tx) => {
    await tx.zoneVote.upsert({
      where: { map_voterKey: { map, voterKey: key } },
      create: { map, voterKey: key, zoneId, alias, userId: voter.userId },
      update: { zoneId, alias },
    });
    // Al iniciar sesion, el registro anonimo de este navegador se fusiona con la cuenta (una sola zona activa por mapa).
    if (voter.userId && voter.anon) await tx.zoneVote.deleteMany({ where: { map, voterKey: voter.anon } });
  });

  const state = await getMapState({ ...voter, cookieId, anon: `a:${cookieId}`, primary: key }, false, map);
  const res = NextResponse.json(state, { headers: NO_STORE });
  if (!voter.cookieId) {
    res.cookies.set(VOTER_COOKIE, cookieId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return res;
}

/** Elimina el registro del hincha en ese mapa. */
export async function DELETE(req: Request) {
  const bad = rejectWrite(req);
  if (bad) return bad;
  const map = mapOf(req);
  const voter = await getVoter();
  const keys = [voter.userId ? `u:${voter.userId}` : null, voter.anon].filter(Boolean) as string[];
  if (keys.length) await db.zoneVote.deleteMany({ where: { map, voterKey: { in: keys } } });
  return NextResponse.json(await getMapState(voter, false, map), { headers: NO_STORE });
}
