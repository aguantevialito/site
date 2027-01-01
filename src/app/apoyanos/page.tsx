import type { Metadata } from "next";
import Image from "next/image";
import DonationButton from "@/components/DonationButton";

export const metadata: Metadata = {
  title: { absolute: "Apoya Aguante Vialito | Colabora con nuestra comunidad aurinegra" },
  description:
    "Ayúdanos a mantener Aguante Vialito, un espacio independiente dedicado a la historia, noticias y pasión por Fernández Vial. Colabora voluntariamente.",
  alternates: { canonical: "/apoyanos" },
};

const CARDS = [
  {
    icon: "☕",
    title: "Invítanos un café",
    text: "Un pequeño gesto que nos ayuda a seguir trabajando en este proyecto.",
  },
  {
    icon: "🟡",
    title: "Apoya nuestra historia",
    text: "Tu colaboración nos ayuda a mantener y desarrollar contenidos sobre nuestra historia aurinegra.",
  },
  {
    icon: "❤️",
    title: "Hincha de corazón",
    text: "Si este espacio representa tu pasión por Fernández Vial, puedes ayudarnos a seguir creciendo.",
  },
];

const USES = [
  { icon: "🌐", title: "Mantención del sitio", text: "Ayudar a cubrir los recursos necesarios para mantener el sitio disponible." },
  {
    icon: "📰",
    title: "Desarrollo de contenidos",
    text: "Continuar publicando noticias, historias y material relacionado con Fernández Vial.",
  },
  {
    icon: "⚙️",
    title: "Nuevas funcionalidades",
    text: "Desarrollar herramientas que mejoren la experiencia de los visitantes.",
  },
  {
    icon: "🟡",
    title: "Preservación de nuestra historia",
    text: "Mantener un espacio digital dedicado a la memoria y tradición aurinegra.",
  },
];

const FAQ = [
  {
    q: "¿Es obligatorio realizar un aporte?",
    a: "No. Todos nuestros contenidos son gratuitos y puedes seguir disfrutándolos sin realizar ninguna colaboración.",
  },
  {
    q: "¿Dónde se realiza el pago?",
    a: "Los aportes se realizan a través de Mercado Pago, utilizando su plataforma de pagos.",
  },
  {
    q: "¿Tengo que registrarme en Aguante Vialito?",
    a: "No. No necesitas crear una cuenta en nuestro sitio para colaborar.",
  },
  {
    q: "¿Mi aporte es una suscripción?",
    a: "No. Esta modalidad corresponde a un aporte único y voluntario. No se genera una suscripción mensual desde Aguante Vialito.",
  },
  {
    q: "¿El dinero llega directamente a Fernández Vial?",
    a: "No. Aguante Vialito es un proyecto digital independiente. Los aportes se destinan a apoyar su funcionamiento y desarrollo.",
  },
  {
    q: "¿Puedo elegir cuánto aportar?",
    a: "Las opciones de monto dependen de la configuración disponible en el enlace de Mercado Pago.",
  },
];

export default function ApoyanosPage() {
  return (
    <>
      <section className="hero-bg relative overflow-hidden text-white" aria-labelledby="apoyanos-title">
        <Image
          src="/badge.png"
          alt=""
          width={420}
          height={415}
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-1/2 hidden h-[130%] w-auto -translate-y-1/2 opacity-[0.12] md:block"
        />
        <div className="relative mx-auto max-w-4xl px-4 py-10 md:py-16">
          <p className="eyebrow">Apoya Aguante Vialito</p>
          <h1
            id="apoyanos-title"
            className="mt-3 font-display text-4xl font-bold uppercase leading-tight tracking-wide md:text-6xl"
          >
            Ayúdanos a mantener viva la pasión aurinegra
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/75 md:text-xl">
            Un pequeño aporte puede ayudarnos a seguir construyendo este espacio para toda la familia vialina.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <DonationButton />
            <p className="text-sm text-white/65">Los aportes son voluntarios. No se requiere registro.</p>
          </div>
        </div>
        <div className="h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-transparent" />
      </section>

      <div className="mx-auto max-w-4xl space-y-14 px-4 py-10 md:py-14">
        <section aria-labelledby="mensaje-title">
          <h2 id="mensaje-title" className="font-display text-2xl font-bold uppercase tracking-wide md:text-3xl">
            La pasión aurinegra también se construye entre todos
          </h2>
          <div className="mt-4 space-y-4 text-lg leading-relaxed text-neutral-800">
            <p>
              Aguante Vialito nace del cariño por nuestra historia, nuestros colores y nuestra gente.
            </p>
            <p>
              Este espacio busca mantener viva la memoria aurinegra, compartir noticias y reunir a quienes sienten esta
              pasión.
            </p>
            <p>
              Si disfrutas nuestro contenido y quieres ayudarnos a seguir creciendo, puedes realizar un aporte
              voluntario.
            </p>
            <p>
              Cada colaboración nos ayuda a mantener este proyecto funcionando y continuar desarrollando nuevas
              funcionalidades para nuestra comunidad.
            </p>
          </div>
        </section>

        <section aria-labelledby="diferencia-title">
          <h2 id="diferencia-title" className="font-display text-2xl font-bold uppercase tracking-wide md:text-3xl">
            Tu apoyo hace la diferencia
          </h2>
          <ul className="mt-6 grid gap-5 md:grid-cols-3">
            {CARDS.map((c) => (
              <li key={c.title} className="card card-hover flex flex-col p-5">
                <span aria-hidden="true" className="text-3xl">
                  {c.icon}
                </span>
                <h3 className="mt-3 font-display text-xl font-bold uppercase tracking-wide">{c.title}</h3>
                <p className="mt-2 flex-1 text-base text-neutral-700">{c.text}</p>
                <DonationButton variant="secondary" label="Quiero colaborar" className="mt-5" />
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="uso-title">
          <h2 id="uso-title" className="font-display text-2xl font-bold uppercase tracking-wide md:text-3xl">
            ¿Para qué sirve tu aporte?
          </h2>
          <p className="mt-3 text-lg text-neutral-800">
            Las contribuciones ayudan a sostener y mejorar el proyecto.
          </p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {USES.map((u) => (
              <li key={u.title} className="flex gap-4 rounded-2xl bg-neutral-50 p-5">
                <span aria-hidden="true" className="text-2xl">
                  {u.icon}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold uppercase tracking-wide">{u.title}</h3>
                  <p className="mt-1 text-base text-neutral-700">{u.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-6 rounded-xl border-l-4 border-gold-500 bg-gold-50 p-4 text-base">
            Los aportes son destinados al mantenimiento y desarrollo de Aguante Vialito, un proyecto digital
            independiente.
          </p>
        </section>

        <section aria-labelledby="faq-title">
          <h2 id="faq-title" className="font-display text-2xl font-bold uppercase tracking-wide md:text-3xl">
            Preguntas frecuentes
          </h2>
          <div className="mt-6 divide-y divide-neutral-200 rounded-2xl border border-neutral-200">
            {FAQ.map((f) => (
              <details key={f.q} className="group p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="text-gold-600 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-base text-neutral-700">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <div className="flex justify-center">
          <DonationButton />
        </div>
      </div>
    </>
  );
}
