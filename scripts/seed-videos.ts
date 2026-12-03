import { db } from "../src/lib/db";
import { addVideoByUrl } from "../src/lib/videos/service";

/** Videos verificados al momento de crear el sitio. Se pueden agregar mas desde /admin/videos. */
const SEED: { url: string; title?: string }[] = [
  // TikTok de Los 90 Deportes sobre un partido del Vial (verificado leyendo la pagina publica del video)
  {
    url: "https://www.tiktok.com/@los90deportes/video/7222817873025092870",
  },
];

async function main() {
  for (const s of SEED) {
    const r = await addVideoByUrl(s.url, { title: s.title });
    console.log(s.url, "->", r);
  }
}

main().finally(() => db.$disconnect());
