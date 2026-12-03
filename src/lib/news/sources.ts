export const SEARCH_TERM = "Arturo Fernández Vial";

export type NewsSource = { name: string; query: string };
export type DirectFeed = { name: string; url: string; priority: number };
export type NewsSitemap = { name: string; url: string; priority: number };

/**
 * Google News devuelve las notas mas "relevantes" de la ventana pedida, no las mas nuevas.
 * Por eso se consulta con ventanas escalonadas (1, 3, 7 y 30 dias): la de 1 dia asegura que
 * las notas de hoy no queden tapadas por otras mas antiguas.
 */
const q = (term: string, extra = "", when = "14d") => encodeURIComponent(`"${term}"${extra} when:${when}`);

/** Sitios adicionales por variable de entorno, separados por coma. Ej: EXTRA_NEWS_SITES="otromedio.cl" */
const extraSites = () =>
  (process.env.EXTRA_NEWS_SITES ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => /^[a-z0-9.-]+\.[a-z]{2,}(\/[\w./-]*)?$/.test(s));

/**
 * Medios nacionales: se consultan via Google News (operador site:). Aqui la fecha la informa Google
 * y no se puede contrastar con la pagina del medio, por eso estas notas se marcan como "no verificadas".
 */
export function getSources(): NewsSource[] {
  const sites: [string, string][] = [
    ["RedGol", "redgol.cl"],
    ["TNT Sports", "tntsports.cl"],
    ["AS Chile", "as.com/chile"],
    ["Cooperativa Deportes", "cooperativa.cl"],
    ["CNN Chile Deportes", "cnnchile.com"],
    ["ANFA", "anfa.cl"],
    ["La Tercera", "latercera.com"],
    ["Emol", "emol.com"],
    ["ADN Radio", "adnradio.cl"],
    ...extraSites().map((s): [string, string] => [s, s]),
  ];
  return [
    { name: "Google News (24 h)", query: q("Fernández Vial", "", "1d") },
    { name: "Google News (3 días)", query: q("Fernández Vial", "", "3d") },
    { name: "Google News (7 días)", query: q("Fernández Vial", "", "7d") },
    { name: "Google News (30 días)", query: q(SEARCH_TERM, "", "30d") },
    ...sites.map(([name, host]) => ({ name, query: q(SEARCH_TERM, ` site:${host}`, "7d") })),
  ];
}

export const feedUrl = (s: NewsSource) =>
  `https://news.google.com/rss/search?q=${s.query}&hl=es-419&gl=CL&ceid=CL:es-419`;

/**
 * Portales de Concepcion y la Region del Biobio (VIII Region), leidos directamente.
 * La fecha viene del propio medio y se contrasta con la pagina de la nota.
 * `priority` (0 a 50) pesa al elegir cual nota mostrar cuando varias cuentan lo mismo.
 */
export function getDirectFeeds(): DirectFeed[] {
  const extra = (process.env.EXTRA_NEWS_FEEDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^https:\/\/[\w.-]+\.[a-z]{2,}\//i.test(s))
    .map((url) => ({ name: new URL(url).hostname.replace(/^www\./, ""), url, priority: 20 }));
  // Feeds de busqueda de WordPress: devuelven TODAS las notas que mencionan al club (no solo las ultimas 10)
  const q = "Fern%C3%A1ndez+Vial";
  const search = (name: string, base: string, priority: number, pages: number): DirectFeed[] =>
    Array.from({ length: pages }, (_, i) => ({ name, url: `${base}/?s=${q}&feed=rss2${i ? `&paged=${i + 1}` : ""}`, priority }));
  return [
    ...search("Tu Deporte Radio", "https://tudeporteradio.cl", 50, 3),
    ...search("El Conquistador Concepción", "https://www.elconquistadorconcepcion.cl", 40, 3),
    ...search("Primera B Chile", "https://primerabchile.cl", 35, 2),
    ...search("Radio UdeC", "https://www.radioudec.cl", 35, 1),
    ...search("El Contraste", "https://elcontraste.cl", 25, 1),
    { name: "Tu Deporte Radio", url: "https://tudeporteradio.cl/feed/", priority: 50 },
    { name: "Diario Concepción", url: "https://www.diarioconcepcion.cl/rss.xml", priority: 45 },
    { name: "El Conquistador Concepción", url: "https://www.elconquistadorconcepcion.cl/feed/", priority: 40 },
    { name: "Radio UdeC", url: "https://www.radioudec.cl/feed/", priority: 35 },
    { name: "TVU", url: "https://www.tvu.cl/rss.xml", priority: 35 },
    { name: "Primera B Chile", url: "https://primerabchile.cl/feed/", priority: 35 },
    { name: "El Contraste", url: "https://elcontraste.cl/feed/", priority: 25 },
    ...extra,
  ];
}

/** Mapas de noticias (Google News sitemaps) de medios regionales: traen enlace y fecha de publicacion. */
export function getSitemaps(): NewsSitemap[] {
  return [
    { name: "Sabes.cl", url: "https://sabes.cl/sitemap-news.xml", priority: 45 },
    { name: "BioBioChile", url: "https://www.biobiochile.cl/news-sitemap.xml", priority: 45 },
    { name: "Canal 9 Bío Bío Televisión", url: "https://www.canal9.cl/sitemap-news", priority: 40 },
    { name: "Diario Concepción", url: "https://www.diarioconcepcion.cl/sitemap_news.xml", priority: 45 },
    { name: "TVU", url: "https://www.tvu.cl/sitemap_news.xml", priority: 35 },
  ];
}

/**
 * Particularidades de fecha por dominio, comprobadas comparando su RSS con su mapa de noticias (todas las notas):
 *  - localAsUtc: su mapa y sus paginas escriben la hora local con rotulo UTC (el RSS si es correcto). Diferencia fija: 3 h.
 *  - preferSitemap: su RSS a veces trae la hora de edicion (varias notas con el mismo segundo), no la de publicacion.
 */
export const DATE_QUIRKS: Record<string, { localAsUtc?: boolean; preferSitemap?: boolean }> = {
  "diarioconcepcion.cl": { localAsUtc: true, preferSitemap: true },
  "tvu.cl": { localAsUtc: true },
  "carolina.cl": { localAsUtc: true },
};

/** Prioridad por nombre de medio, para notas que llegan por Google News. */
export const OUTLET_PRIORITY: Record<string, number> = {
  "tu deporte radio": 50,
  "diario concepción": 45,
  "sabes deportes": 45,
  "sabes.cl": 45,
  biobiochile: 45,
  "biobiochile.cl": 45,
  "canal 9 bío bío televisión": 40,
  "el conquistador concepción": 40,
  cooperativa: 15,
  redgol: 15,
  "la tercera": 15,
  emol: 15,
  "tnt sports": 15,
  "as chile": 15,
};
