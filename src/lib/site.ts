export const SITE_NAME = "Aguante Vialito";
export const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";
export const SITE_DESCRIPTION =
  "Aguante Vialito: sitio de hinchas del Club Deportivo Arturo Fernández Vial. Noticias, fotos, videos y comunidad aurinegra.";

/** Único enlace de pago de los aportes voluntarios (Mercado Pago). El monto lo ingresa el visitante en Mercado Pago. */
export const DONATION_PAYMENT_URL = "https://link.mercadopago.cl/agv";
/** Página informativa de aportes. Noticias y pie de página dirigen aquí (no está en el menú). */
export const DONATION_PAGE = "/apoyanos";

export type NavItem = { label: string; href: string; children?: NavItem[] };

export const NAV: NavItem[] = [
  { label: "Inicio", href: "/" },
  {
    label: "Club",
    href: "/club",
    children: [
      { label: "Historia", href: "/club/historia" },
      { label: "Directorio", href: "/club/directorio" },
      { label: "Palmarés", href: "/club/palmares" },
      { label: "Estadio", href: "/club/estadio" },
    ],
  },
  { label: "Plantel Profesional", href: "/plantel-profesional" },
  { label: "Fútbol Joven", href: "/futbol-joven" },
  { label: "Noticias", href: "/noticias" },
  { label: "Columna del Hincha", href: "/columnas" },
  {
    label: "Multimedia",
    href: "/multimedia",
    children: [
      { label: "Videos", href: "/multimedia/videos" },
      { label: "Galerías", href: "/multimedia/galerias" },
      { label: "Camisetas", href: "/multimedia/galerias/camisetas" },
      { label: "Colección de hinchas", href: "/multimedia/coleccion-hinchas" },
    ],
  },
  {
    label: "Comunidad",
    href: "/comunidad",
    children: [
      { label: "Foro", href: "/comunidad" },
      { label: "Nosotros", href: "/comunidad/nosotros" },
      { label: "Mapa de la hinchada", href: "/comunidad/mapa" },
      { label: "Mapa con público", href: "/comunidad/mapa-publico" },
    ],
  },
  { label: "Socios", href: "/socios" },
  { label: "Tienda", href: "/tienda" },
  { label: "Contacto", href: "/contacto" },
];

export const IMPLEMENTED = [
  "/", "/noticias", "/columnas", "/comunidad", "/comunidad/nosotros", "/comunidad/mapa", "/comunidad/mapa-publico", "/club", "/club/historia", "/club/directorio", "/club/palmares", "/club/estadio",
  "/plantel-profesional", "/futbol-joven", "/multimedia", "/multimedia/galerias", "/multimedia/galerias/camisetas", "/multimedia/coleccion-hinchas", "/multimedia/videos", "/socios", "/apoyanos", "/tienda", "/contacto",
];

/** Interruptor general de los botones de compartir en redes. En false se ocultan en todo el sitio. */
export const SHARE_ENABLED = false;
