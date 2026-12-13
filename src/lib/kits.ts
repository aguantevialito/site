export type Kit = { year: number; season: string; type: string; page: string; img: string; local: string };

const OFS_PAGE = "https://www.oldfootballshirts.com/en/teams/a/arturo-fernandez-vial/old-arturo-fernandez-vial-football-shirt-s";
const OFS_THUMB = "https://www.oldfootballshirts.com/img/shirts/2668/thumbs/football_shirt_";
const FKA = "https://www.footballkitarchive.com/";

// [año, temporada, tipo, id oldfootballshirts]
const OFS: [number, string, string, number][] = [
  [2022, "2022–2023", "Local", 90275], [2022, "2022–2023", "Visita", 92429], [2022, "2022–2023", "Tercera", 92430],
  [2021, "2021", "Local", 94882], [2021, "2021", "Arquero", 95338],
  [2020, "2020–2021", "Local", 88691], [2020, "2020–2021", "Visita", 81516], [2020, "2020–2021", "Tercera", 81517],
  [2019, "2019", "Local", 69426], [2019, "2019", "Visita", 77521], [2019, "2019", "Arquero", 81514], [2019, "2019", "Femenino", 81515],
  [2018, "2018", "Local", 62416], [2018, "2018", "Visita", 63298], [2018, "2018", "Tercera", 89768],
  [2017, "2017", "Local", 59662], [2017, "2017", "Visita", 59637], [2017, "2017", "Tercera", 59636], [2017, "2017", "Arquero", 81513],
  [2016, "2016", "Local", 59225], [2016, "2016", "Local (2)", 74960],
  [2013, "2013", "Local", 45720], [2013, "2013", "Especial", 45721],
  [2012, "2012", "Local", 30131], [2012, "2012", "Visita", 45719],
  [2011, "2011", "Local", 30121], [2011, "2011", "Visita", 77344],
  [2010, "2010", "Local", 23271],
  [2009, "2009", "Local", 23889], [2009, "2009", "Visita", 44872],
  [2008, "2008", "Local", 44816], [2008, "2008", "Visita", 44871],
  [2006, "2006", "Local", 44817], [2006, "2006", "Visita", 44818],
  [2005, "2005", "Local", 44870], [2005, "2005", "Visita", 52803],
  [2004, "2004", "Local", 44869],
  [2002, "2002–2003", "Local (2)", 28301], [2002, "2002–2003", "Visita (2)", 34948],
  [2001, "2001", "Local", 28300], [2001, "2001", "Local (2)", 44868], [2001, "2001–2002", "Local", 34947],
  [1999, "1999–2000", "Local (2)", 25418], [1999, "1999–2000", "Visita", 92426],
  [1997, "1997", "Local", 31097],
  [1995, "1995", "Local", 22775],
  [1992, "1992", "Local", 44867],
  [1991, "1991", "Local", 52690], [1991, "1991", "Réplica retro", 42572],
  [1990, "1990–1992", "Local", 24164],
  [1988, "1988", "Local", 44815],
  [1987, "1987–1988", "Local", 34946],
  [1983, "1983", "Local", 44814],
  [1982, "1982", "Local", 34944],
  [1968, "1968–1970", "Local", 45837],
];

// [año, temporada, tipo, ficha, imagen]
const FKA_KITS: [number, string, string, string, string][] = [
  [2026, "2026", "Local", "cd-arturo-fernandez-vial-2026-home-kit-476637/", "cdn/2026/04/21/SdiCFWkmfvYUjql/cd-arturo-fernandez-vial-2026-home-kit.jpg"],
  [2026, "2026", "Visita", "cd-arturo-fernandez-vial-2026-away-kit-458413/", "cdn/2026/02/22/f5RGDfx8YyKRjS2/cd-arturo-fernandez-vial-2026-away-kit.jpg"],
  [2025, "2025", "Local", "cd-arturo-fernandez-vial-2025-home-kit-377386/", "cdn/2025/06/05/EglS5SU8HznuqlG/cd-arturo-fernandez-vial-2025-home-kit.jpg"],
  [2024, "2024", "Local", "cd-arturo-fernandez-vial-2024-home-kit-233033/", "cdn/2025/02/17/tsbltyIlbzbonlM/cd-arturo-fernandez-vial-2024-home-kit.jpg"],
  [2024, "2024", "Visita", "cd-arturo-fernandez-vial-2024-away-kit-235115/", "cdn/2025/02/17/7TCAsRbpxw9vDwi/cd-arturo-fernandez-vial-2024-away-kit.jpg"],
];

const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const KITS: Kit[] = [
  ...FKA_KITS.map(([year, season, type, p, i]) => ({
    year,
    season,
    type,
    page: FKA + p,
    img: FKA + i,
    local: `${slug(`${season}-${type}`)}-${p.match(/(\d+)\/$/)![1]}.webp`,
  })),
  ...OFS.map(([year, season, type, id]) => ({
    year,
    season,
    type,
    page: `${OFS_PAGE}${id}.html`,
    img: `${OFS_THUMB}${id}_1_110x110x1.jpg`,
    local: `${slug(`${season}-${type}`)}-${id}.webp`,
  })),
];
