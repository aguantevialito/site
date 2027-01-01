import DonationButton from "./DonationButton";

/** Llamado discreto al final de las noticias. Dirige a /apoyanos. */
export default function DonationCallout() {
  return (
    <aside aria-labelledby="donation-callout-title" className="mt-8 rounded-2xl border-l-4 border-gold-500 bg-gold-50 p-5">
      <h2 id="donation-callout-title" className="font-display text-xl font-bold uppercase tracking-wide">
        ¿Te gustó este contenido?
      </h2>
      <p className="mt-1 text-base text-neutral-700">
        Aguante Vialito es un proyecto independiente. Si disfrutas nuestras publicaciones, puedes ayudarnos a mantener
        este espacio con un aporte voluntario.
      </p>
      <DonationButton to="page" variant="secondary" label="❤️ Apoyar este proyecto" className="mt-4" />
    </aside>
  );
}
