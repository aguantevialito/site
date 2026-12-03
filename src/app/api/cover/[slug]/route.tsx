import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getArticle } from "@/lib/news/queries";

export const runtime = "nodejs";

const GOLD = "#fbb82b";
const INK = "#0b0b0b";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const a = await getArticle((await params).slug);
  if (!a) return new Response("Not found", { status: 404 });

  const logo = await readFile(path.join(process.cwd(), "public", "badge.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const title = a.title ?? "";
  const size = title.length > 60 ? 54 : title.length > 40 ? 64 : 76;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: INK,
          color: "#fff",
          padding: 56,
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: -120,
            top: -80,
            width: 420,
            height: 900,
            background: GOLD,
            transform: "rotate(18deg)",
            display: "flex",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", position: "relative" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={97} height={96} alt="" />
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 22 }}>
            <span style={{ fontSize: 34, fontWeight: 700, color: "#fff", letterSpacing: 3 }}>AGUANTE VIALITO</span>
            <span style={{ fontSize: 22, color: GOLD, letterSpacing: 2 }}>HINCHAS DEL ALMIRANTE</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", position: "relative", maxWidth: 740 }}>
          {a.category && (
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                background: GOLD,
                color: INK,
                fontSize: 26,
                fontWeight: 700,
                padding: "6px 18px",
                marginBottom: 22,
                textTransform: "uppercase",
              }}
            >
              {a.category}
            </div>
          )}
          <div style={{ display: "flex", fontSize: size, fontWeight: 800, lineHeight: 1.1 }}>{title}</div>
        </div>

        <div style={{ display: "flex", height: 10, width: 240, background: GOLD, position: "relative" }} />
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable" },
    },
  );
}
