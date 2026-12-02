// Public sales page at "/" for visitors (signed-in users never see it: app/page.tsx sends them home).
// Direction B (Dec 2026): warm paper, the bag as a sun connecting each business, the printed ticket right below.
// Copy lives in ./content.ts; price and WhatsApp in lib/site.ts. Mobile-first: most visits come from WhatsApp.
import Link from "next/link";
import { ArrowRightIcon, CheckIcon, ChevronDownIcon, MessageCircleIcon } from "lucide-react";
import { Wordmark } from "@/components/auth/hero-parts";
import BusinessNetwork from "@/components/landing/business-network";
import Receipt, { HeroTicket } from "@/components/landing/receipt";
import { CollectivePreview, RestaurantPreview, StorePreview } from "@/components/landing/product-previews";
import PwaRedirect from "@/components/landing/pwa-redirect";
import {
  COLLECTIVE, CORE, FAQS, INCLUDED, PAINS, RESTAURANT, STEPS, STORE, type Feature,
} from "@/components/landing/content";
import { SALES, formatNio, whatsappUrl } from "@/lib/site";
import { BRAND } from "@/lib/brand";
import { BrandName, BrandWord, CompanyCredit, withBrand } from "@/components/brand-logo";

type Style = React.CSSProperties & Record<`--${string}`, string | number>;

const PRICE = formatNio(SALES.monthlyPriceNio);
const TRIAL = `${SALES.trialDays} días gratis`;
const DEMO_MESSAGE = `Hola, quiero conocer ${BRAND.name} para mi negocio.`;
const START_MESSAGE = `Hola, quiero empezar mi prueba gratis de ${BRAND.name}.`;

const CONTAINER = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const BUTTON = "h-13 px-7 whitespace-nowrap rounded-lg text-base font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-colors duration-150";
// Solid deep orange (white text 5.2:1) on paper and on navy; navy outline on paper; white outline on navy.
const CTA_ON_PAPER = `group ${BUTTON} bg-brand-accent text-white hover:bg-brand-ember`;
const CTA_OUTLINE = `${BUTTON} border-2 border-brand-deep text-brand-deep hover:bg-brand-deep/5`;
const CTA_GHOST_ON_DARK = `${BUTTON} border-2 border-white text-white hover:bg-white/10`;
const ARROW = <ArrowRightIcon className="size-5 transition-transform duration-200 group-hover:translate-x-1" />;

/** Section title with a small typed label above (what the section is about). */
function SectionHeading({ label, dot = "bg-brand", title, text, center, onDark }: {
  label?: string; dot?: string; title: string; text?: string; center?: boolean; onDark?: boolean;
}) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-xl"}>
      {label && (
        <p className={`mb-4 inline-flex items-center gap-2 font-receipt text-xs font-semibold uppercase tracking-[0.22em] ${onDark ? "text-white" : "text-brand-ember"}`}>
          <span className={`size-2 rounded-full ${dot}`} />
          {label}
        </p>
      )}
      <h2 className={`font-display text-[2rem] sm:text-[2.6rem] font-extrabold tracking-[-0.035em] leading-[1.05] text-balance ${onDark ? "text-white" : "text-brand-deep"}`}>
        {title}
      </h2>
      {text && <p className={`mt-4 text-lg text-pretty ${onDark ? "text-white" : "text-slate-600"}`}>{withBrand(text, onDark)}</p>}
    </div>
  );
}

/** One business type: what it looks like (preview) + what it includes (printed ticket). */
function Vertical({ id, label, dot, title, text, preview, ticketHeader, features, flip }: {
  id: string; label: string; dot: string; title: string; text: string; preview: React.ReactNode;
  ticketHeader: string; features: Feature[]; flip?: boolean;
}) {
  return (
    <section id={id} className="scroll-mt-6 py-16 sm:py-24">
      <div className={`${CONTAINER} grid items-start gap-12 lg:grid-cols-2 lg:gap-x-20`}>
        <div className={flip ? "lg:order-2" : ""}>
          <SectionHeading label={label} dot={dot} title={title} text={text} />
          <div className="mt-10 max-w-md">{preview}</div>
        </div>
        <div className={`lg:pt-24 ${flip ? "lg:order-1" : ""}`}>
          <Receipt header={ticketHeader} meta="Incluido en tu plan"
            lines={features.map((f) => ({ label: f.title, note: f.text }))}
            footer="Gracias por su preferencia" />
        </div>
      </div>
    </section>
  );
}

const Rule = () => <div className={CONTAINER}><div className="border-t border-dashed border-paper-line" /></div>;

export default function LandingPage() {
  const demoHref = whatsappUrl(DEMO_MESSAGE);
  const startHref = whatsappUrl(START_MESSAGE);

  return (
    <main className="flex-1 bg-paper">
      <PwaRedirect />

      {/* ───────────── Hero (direction B): warm paper, the bag as a sun connecting each kind of business ───────────── */}
      <section className="relative overflow-hidden">
        <div className={CONTAINER}>
          <header className="flex items-center justify-between gap-4 pt-[max(env(safe-area-inset-top),1.25rem)] pb-2 text-brand-deep">
            <Wordmark />
            <nav className="flex items-center gap-6 text-sm font-semibold">
              <a href="#restaurantes" className="hidden md:inline hover:text-brand-ember">Restaurantes</a>
              <a href="#tiendas" className="hidden md:inline hover:text-brand-ember">Tiendas</a>
              <a href="#colectivos" className="hidden lg:inline hover:text-brand-ember">Colectivos</a>
              <a href="#precio" className="hidden md:inline hover:text-brand-ember">Precio</a>
              <Link href="/login"
                className="h-10 shrink-0 whitespace-nowrap rounded-lg bg-brand-deep px-4 text-white inline-flex items-center hover:bg-brand-mid active:scale-[0.98] transition-colors duration-150">
                Iniciar sesión
              </Link>
            </nav>
          </header>

          {/* Phones: text → network → buttons, all in the first screen. Desktop: text and buttons left, network right. */}
          <div className="grid items-center gap-x-16 gap-y-6 pt-6 pb-12 lg:grid-cols-[1.1fr_1fr] lg:pt-14 lg:pb-20">
            <div className="lg:col-start-1">
              <p className="nx-fade font-receipt text-xs font-semibold uppercase tracking-[0.2em] text-brand-ember" style={{ "--d": "0.05s" } as Style}>
                Restaurantes · Tiendas · Colectivos
              </p>
              <h1 className="nx-fade mt-3 font-display font-extrabold leading-[1.02] tracking-[-0.035em] text-balance text-brand-deep text-[2.45rem] sm:text-[3.3rem] lg:text-[4rem]"
                style={{ "--d": "0.1s" } as Style}>
                Del pedido a la caja, <span className="text-brand-accent">sin papelitos.</span>
              </h1>
              <p className="nx-fade mt-4 max-w-lg text-base sm:text-xl text-slate-700 text-pretty" style={{ "--d": "0.25s" } as Style}>
                Ventas, inventario y caja en tu celular, tablet o computadora. Hecho en Nicaragua.
              </p>
            </div>
            <BusinessNetwork className="lg:col-start-2 lg:row-span-2 lg:row-start-1" />
            <div className="nx-fade lg:col-start-1" style={{ "--d": "0.4s" } as Style}>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href="/registro" className={CTA_ON_PAPER}>Probar {TRIAL} {ARROW}</Link>
                {demoHref && (
                  <a href={demoHref} target="_blank" rel="noopener noreferrer" className={CTA_OUTLINE}>
                    <MessageCircleIcon className="size-5" /> Pide una demo
                  </a>
                )}
              </div>
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-semibold text-slate-700">
                {["Sin instalar nada", "Soporte en Nicaragua", "Contrato claro"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <CheckIcon className="size-4 text-brand-accent" strokeWidth={3} />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── The ticket: prints out of the hero's bottom edge as you scroll ───────────── */}
      <section className="border-t border-dashed border-paper-line bg-linear-to-b from-orange-50 to-paper pb-16 sm:pb-24">
        <div className={`${CONTAINER} grid items-center gap-10 lg:grid-cols-2 lg:gap-20`}>
          <HeroTicket print="scroll" className="max-w-[340px] lg:order-2 lg:max-w-[380px]" />
          <div className="lg:order-1">
            <SectionHeading label="Cada venta" title="Impresa y registrada al momento"
              text="La orden llega a la caja con su total exacto. Al cerrar el día, ventti ya hizo las cuentas por ti." />
          </div>
        </div>
      </section>

      {/* ───────────── The notebook (the problem) ───────────── */}
      <section className="relative bg-orange-50/70 py-16 sm:py-24">
        <div className={CONTAINER}>
          <SectionHeading center title="¿Todavía con el cuaderno?" />
          <ul className="mx-auto mt-10 grid max-w-5xl gap-5 sm:grid-cols-3">
            {PAINS.map(({ title, text }, i) => (
              <li key={title} style={{ rotate: `${[-1, 0.7, -0.5][i]}deg` }}
                className="notebook-page rounded-sm py-5 pl-11 pr-5 shadow-md">
                <h3 className="font-display text-lg font-bold leading-7 text-brand-navy">{title}</h3>
                <p className="text-[15px] leading-7 text-slate-700">{text}</p>
              </li>
            ))}
          </ul>
          <p className="mx-auto mt-14 max-w-2xl text-center text-xl font-medium text-brand-deep text-pretty">
            Con <BrandWord /> cada venta queda registrada al momento. Las cuentas ya están hechas cuando las necesitas.
          </p>
        </div>
      </section>

      {/* ───────────── Business types: preview + printed ticket ───────────── */}
      <Vertical id="restaurantes" label="Restaurantes" dot="bg-brand"
        title="Del pedido a la cocina, sin papelitos"
        text="Para restaurantes, cafeterías y comedores. El mesero toma la orden en el celular y la cocina la recibe al instante."
        preview={<RestaurantPreview />} ticketHeader="Ventti · Restaurante" features={RESTAURANT} />
      <Rule />
      <Vertical id="tiendas" label="Tiendas, almacenes y ferreterías" dot="bg-brand-navy" flip
        title="Tu inventario y tu caja, siempre cuadrados"
        text="Para tiendas, almacenes, bodegas, ferreterías y todo negocio que vende productos propios."
        preview={<StorePreview />} ticketHeader="Ventti · Tienda" features={STORE} />
      <Rule />
      <Vertical id="colectivos" label="Tiendas colectivas" dot="bg-brand-deep"
        title="Cada marca, sus ventas y sus cuentas claras"
        text={`Para tiendas donde varias marcas venden bajo un mismo techo. Tú vendes; ${BRAND.name} lleva la cuenta de cada una.`}
        preview={<CollectivePreview />} ticketHeader="Ventti · Colectivo" features={COLLECTIVE} />

      {/* ───────────── Included in every business ───────────── */}
      <section className="bg-brand-deep py-16 text-white sm:py-24">
        <div className={CONTAINER}>
          <SectionHeading onDark label="En todos los negocios" dot="bg-brand-highlight" title="Lo básico, ya incluido"
            text={`Sin importar tu rubro, ${BRAND.name} trae lo que necesitas para el día a día.`} />
          <dl className="mt-12 grid gap-px overflow-hidden rounded-lg bg-white/15 sm:grid-cols-2 lg:grid-cols-3">
            {CORE.map(({ title, text }) => (
              <div key={title} className="bg-brand-deep p-6">
                <dt className="font-display text-base font-bold text-brand-highlight">{title}</dt>
                <dd className="mt-2 text-[15px] leading-relaxed text-slate-200">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ───────────── How to start (a real sequence) ───────────── */}
      <section id="empezar" className="scroll-mt-6 py-16 sm:py-24">
        <div className={CONTAINER}>
          <SectionHeading center label="Cómo empezar" title="No lo haces solo" text="Te acompañamos desde el primer día." />
          <ol className="mx-auto mt-14 grid max-w-5xl gap-10 sm:grid-cols-3 sm:gap-8">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t-2 border-brand-deep pt-5">
                <span aria-hidden className="font-receipt text-sm font-semibold text-brand-ember">Paso {i + 1}</span>
                <h3 className="mt-2 font-display text-xl font-extrabold tracking-[-0.02em] text-brand-deep">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{withBrand(s.text)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────────── Price, printed as a ticket ───────────── */}
      <section id="precio" className="scroll-mt-6 border-t border-dashed border-paper-line py-16 sm:py-24">
        <div className={`${CONTAINER} grid items-center gap-12 lg:grid-cols-2`}>
          <div>
            <SectionHeading label="Precio" title="Un precio claro, todo incluido"
              text="Pruébalo con tus datos reales. Pagas al terminar la prueba, solo si te sirve." />
            <ul className="mt-8 space-y-3">
              {INCLUDED.map((item) => (
                <li key={item} className="flex gap-3 text-[15px] text-slate-700">
                  <CheckIcon className="mt-0.5 size-5 shrink-0 text-brand-accent" strokeWidth={2.5} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Receipt header="Ventti · Plan completo" meta="Por negocio · precio en córdobas"
              lines={[
                { label: "Mensualidad", value: PRICE },
                { label: "Prueba gratis", value: `${SALES.trialDays} días` },
                { label: "Usuarios", value: "Ilimitados" },
                { label: "Instalación", value: "C$0" },
              ]}
              total={{ label: "Hoy pagas", value: "C$0.00" }}
              footer="Contrato mes a mes" />
            <div className="mx-auto mt-8 flex max-w-sm flex-col">
              {startHref
                ? <a href={startHref} target="_blank" rel="noopener noreferrer" className={CTA_ON_PAPER}>Empezar mi prueba gratis</a>
                : <Link href="/registro" className={CTA_ON_PAPER}>Empezar mi prueba gratis</Link>}
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── FAQ ───────────── */}
      <section id="preguntas" className="scroll-mt-6 border-t border-dashed border-paper-line py-16 sm:py-24">
        <div className={`${CONTAINER} grid gap-10 lg:grid-cols-[1fr_1.4fr]`}>
          <SectionHeading label="Preguntas" title="Lo que más nos preguntan" />
          <div className="divide-y divide-paper-line border-y border-paper-line">
            {FAQS.map(({ q, a }) => (
              <details key={q} className="group py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[17px] font-semibold text-brand-deep [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDownIcon className="size-5 shrink-0 text-brand-accent transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <p className="pb-5 text-[15px] leading-relaxed text-slate-600">{withBrand(a)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Closing: navy band, the orange lives in the button and the accent ───────────── */}
      <section className="bg-brand-deep text-white">
        <div className={`${CONTAINER} py-20 sm:py-28 text-center`}>
          <h2 className="font-display text-[2.1rem] sm:text-5xl font-extrabold tracking-[-0.035em] leading-[1.05] text-balance">
            ¿Lo vemos con <span className="text-brand-highlight">tu negocio</span>?
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-slate-200 text-pretty">
            {demoHref
              ? "Te lo mostramos en una llamada corta, sin compromiso. Si te convence, empiezas tu prueba gratis ese mismo día."
              : `Crea tu negocio en un minuto y úsalo ${SALES.trialDays} días gratis, con tus datos reales.`}
          </p>
          <div className="mt-9 flex flex-col sm:flex-row justify-center gap-3">
            <Link href="/registro" className={CTA_ON_PAPER}>Probar {TRIAL} {ARROW}</Link>
            {demoHref && (
              <a href={demoHref} target="_blank" rel="noopener noreferrer" className={CTA_GHOST_ON_DARK}>
                <MessageCircleIcon className="size-5" /> Escríbenos por WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      <footer className="pt-8 pb-[max(env(safe-area-inset-bottom),2rem)]">
        <div className={`${CONTAINER} flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-sm text-slate-600`}>
          <p className="flex flex-wrap items-center justify-center gap-x-1.5">
            <BrandName className="text-brand-deep" />
            <span>·</span>
            <CompanyCredit strong="font-medium text-brand-deep" />
            <span>·</span>
            Hecho en Nicaragua
          </p>
          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            <Link href="/terminos" className="hover:text-brand-deep">Términos</Link>
            <Link href="/privacidad" className="hover:text-brand-deep">Privacidad</Link>
            <Link href="/login" className="hover:text-brand-deep">Iniciar sesión</Link>
            <Link href="/registro" className="hover:text-brand-deep">Crear mi negocio</Link>
          </nav>
        </div>
      </footer>

      {/* Floating WhatsApp shortcut: navy, visible on the orange and on the paper */}
      {demoHref && (
        <a href={demoHref} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp"
          className="fixed z-40 right-4 bottom-[max(env(safe-area-inset-bottom),1rem)] grid size-14 place-items-center rounded-full
                     bg-brand-deep text-white ring-2 ring-white shadow-lg hover:bg-brand-mid active:scale-95 transition-colors">
          <MessageCircleIcon className="size-6" />
        </a>
      )}
    </main>
  );
}
