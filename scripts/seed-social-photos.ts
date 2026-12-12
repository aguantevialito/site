import { db } from "../src/lib/db";
import { parseSocialPhotoUrl } from "../src/lib/social";

/** Publicaciones de fotos indicadas por el administrador. Se pueden agregar mas desde /admin/fotos. */
const SEED: { url: string; caption: string }[] = [
  {
    url: "https://www.tiktok.com/@futbolretro1980/photo/7653233117758491925",
    caption: "Fútbol Retro 1980",
  },
];

async function main() {
  for (const s of SEED) {
    const p = parseSocialPhotoUrl(s.url);
    if (!p) {
      console.log(s.url, "-> enlace no válido");
      continue;
    }
    await db.socialPhoto.upsert({
      where: { url: p.url },
      update: {},
      create: { platform: p.platform, url: p.url, caption: s.caption },
    });
    console.log(p.url, "-> ok");
  }
}

main().finally(() => db.$disconnect());
