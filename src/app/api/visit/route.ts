import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|monitor|headless|lighthouse|curl|wget/i;

/** Devuelve el total de visitas sin sumar. */
export async function GET() {
  const row = await db.siteCounter.findUnique({ where: { id: 1 } }).catch(() => null);
  return Response.json({ visits: row?.visits ?? 0 }, { headers: { "Cache-Control": "no-store" } });
}

/** Suma una visita (el navegador lo llama una vez por sesion). Los bots no cuentan. */
export async function POST(req: Request) {
  try {
    if (BOT.test(req.headers.get("user-agent") ?? "")) return GET();
    const row = await db.siteCounter.upsert({
      where: { id: 1 },
      create: { id: 1, visits: 1 },
      update: { visits: { increment: 1 } },
    });
    return Response.json({ visits: row.visits }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ visits: null }, { status: 200, headers: { "Cache-Control": "no-store" } });
  }
}