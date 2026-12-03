import { db } from "../src/lib/db";

const PAGES = ["Todo Por El Vial", "Aguante Vialito", "GaleriaAurinegra", "VialPosting"];

async function main() {
  if ((await db.socialPage.count()) > 0) return console.log("SocialPage ya tiene datos");
  for (const [i, name] of PAGES.entries()) {
    await db.socialPage.create({ data: { name, platform: "instagram", sortOrder: i } });
  }
  console.log("Paginas creadas:", PAGES.length);
}

main().finally(() => db.$disconnect());
