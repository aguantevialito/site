import { DONATION_PAGE, DONATION_PAYMENT_URL } from "@/lib/site";

type Variant = "primary" | "secondary" | "compact";

const STYLES: Record<Variant, string> = {
  primary: "btn btn-gold !px-8 !py-4 !text-lg text-center",
  secondary: "btn btn-ink text-center",
  compact: "font-semibold underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-500",
};

/**
 * Botón de aporte voluntario.
 * - `to="checkout"` (por defecto): abre el enlace de Mercado Pago en una pestaña nueva.
 * - `to="page"`: lleva a la página informativa /apoyanos.
 */
export default function DonationButton({
  label = "❤️ Quiero apoyar",
  variant = "primary",
  to = "checkout",
  className = "",
}: {
  label?: string;
  variant?: Variant;
  to?: "checkout" | "page";
  className?: string;
}) {
  const cls = `${STYLES[variant]} ${className}`;
  if (to === "page") {
    return (
      <a href={DONATION_PAGE} className={cls}>
        {label}
      </a>
    );
  }
  return (
    <a href={DONATION_PAYMENT_URL} target="_blank" rel="noopener noreferrer" className={cls}>
      {label}
      <span className="sr-only"> (se abre en una pestaña nueva, en Mercado Pago)</span>
    </a>
  );
}
