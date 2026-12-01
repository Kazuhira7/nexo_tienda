// Public sales page at "/" for visitors (signed-in users never see it: app/page.tsx sends them home).
// Price and WhatsApp come from lib/site.ts. Mobile-first: most visits arrive from a link shared on WhatsApp.
import Link from "next/link";
import { Caveat } from "next/font/google";
import { ArrowRightIcon, CheckIcon, ChevronDownIcon, MessageCircleIcon } from "lucide-react";
import BrandBackdrop from "@/components/auth/brand-backdrop";
import NexoNetwork from "@/components/auth/nexo-network";
import { Wordmark } from "@/components/auth/hero-parts";
import Receipt from "@/components/landing/receipt";
import { CollectivePreview, RestaurantPreview, StorePreview } from "@/components/landing/product-previews";
import PwaRedirect from "@/components/landing/pwa-redirect";
import { SALES, formatNio, whatsappUrl } from "@/lib/site";
import { BRAND } from "@/lib/brand";
import { BrandName, BrandWord, CompanyCredit, withBrand } from "@/components/brand-logo";

type Style = React.CSSProperties & Record<`--${string}`, string | number>;
type Feature = { title: string; text: string };

// Handwriting for the "cuaderno" pages: the problem is written by hand, the solution comes printed
const caveat = Caveat({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-caveat" });

const PRICE = formatNio(SALES.monthlyPriceNio);
const TRIAL = `${SALES.trialDays} días gratis`;
const DEMO_MESSAGE = `Hola, quiero conocer ${BRAND.name} para mi negocio.`;
const START_MESSAGE = `Hola, quiero empezar mi prueba gratis de ${BRAND.name}.`;

const PAINS: Feature[] = [
  { title: "Todo va al cuaderno",
    text: "Cada venta anotada a mano y, al final del día, a sumar todo otra vez." },
  { title: "La caja no cuadra",
    text: "Y no sabes si fue un vuelto, un fiado o una venta que no se anotó." },
  { title: "Las cuentas te quitan horas",
    text: "Liquidar a cada marca o saber qué se vendió más es trabajo de una noche entera." },
];

const COLLECTIVE: Feature[] = [
  { title: "Vende en segundos",
    text: "Busca el producto, cobra en efectivo, POS o transferencia y entrega el recibo." },
  { title: "Inventario por marca",
    text: "Cada producto con su marca, precio y existencias. Te avisa cuando algo se está agotando." },
  { title: "Liquidaciones sin sacar cuentas",
    text: "Cada quincena ves cuánto vendió cada marca y su cuota, listo para pagarle." },
  { title: "Un acceso para cada marca",
    text: "Cada marca entra con su usuario y ve sus ventas, su inventario y su estado de cuenta. Solo lo suyo." },
  { title: "Estado de cuenta por marca",
    text: "Cuotas, pagos y saldos de cada marca en un solo lugar, sin hojas sueltas." },
  { title: "Tu inventario desde Excel",
    text: "Si ya tienes tus productos en una hoja de cálculo, se cargan todos de una vez." },
];

const RESTAURANT: Feature[] = [
  { title: "El salón de un vistazo",
    text: "Qué mesas están libres, ocupadas o pidiendo la cuenta, en todos tus dispositivos." },
  { title: "Órdenes en pocos toques",
    text: "El mesero toma la orden en el celular, con una mano, junto a la mesa." },
  { title: "Comandas a cocina",
    text: "En pantalla o impresas: la cocina recibe cada orden al momento, sin papelitos." },
  { title: "Cuentas divididas",
    text: "Divide la cuenta entre varias personas y cobra en efectivo, POS o transferencia." },
  { title: "Cada quien con su PIN",
    text: "Tu equipo entra con un PIN de 4 dígitos y solo hace lo que su puesto permite." },
  { title: "Reportes que sí usas",
    text: "Ventas del día, platillos más vendidos, ventas por mesero y por forma de pago." },
];

const STORE: Feature[] = [
  { title: "Cobra con el lector",
    text: "Escanea el código de barras o búscalo por nombre, cobra en efectivo, POS o transferencia y entrega el recibo." },
  { title: "Existencias al día",
    text: "Cada venta descuenta del inventario. Te avisa qué se está agotando para que pidas a tiempo." },
  { title: "Tu catálogo desde Excel",
    text: "Sube cientos de productos de una vez con su código, precio, costo y existencias." },
  { title: "Qué se vende más",
    text: "Ventas por día y por forma de pago, y los productos que más salen." },
];

const CORE: Feature[] = [
  { title: "Apertura y cierre de caja",
    text: "Abre con tu fondo inicial y cuadra el efectivo al final del día." },
  { title: "Córdobas o dólares",
    text: "Eliges en qué moneda ver tus montos, con tu propia tasa de cambio." },
  { title: "Celular, tablet o computadora",
    text: "Sin instalar nada. También lo puedes poner en tu pantalla de inicio como una app." },
  { title: "Tu información, protegida",
    text: "Cada negocio ve solo lo suyo; cada marca y cada empleado, solo lo que le toca." },
  { title: "Tus clientes",
    text: "Guarda a tus clientes frecuentes y sus datos de contacto." },
  { title: "Recibos",
    text: "Cada venta con su recibo, listo para imprimir." },
];

const STEPS = [
  { title: "Escríbenos",
    text: `Te mostramos ${BRAND.name} funcionando, en persona o por videollamada, con ejemplos de tu tipo de negocio.` },
  { title: "Lo dejamos listo contigo",
    text: "Creamos tu negocio, cargamos tus productos o tu menú y te enseñamos a usarlo." },
  { title: "Empiezas a vender",
    text: "Desde el primer día tienes tus ventas, tu caja y tus reportes al día." },
];

const INCLUDED = [
  "Todas las funciones de tu tipo de negocio",
  "Usuarios sin límite: tú, tus marcas y tu equipo",
  "Configuración inicial y carga de tus productos o menú",
  "Soporte por WhatsApp",
  "Mejoras y actualizaciones incluidas",
  "Contrato claro, mes a mes, sin letra pequeña",
];

const FAQS = [
  { q: "¿Necesito comprar equipo o instalar algo?",
    a: `No. ${BRAND.name} funciona en el navegador del celular, la tablet o la computadora que ya tienes. Si quieres imprimir recibos o comandas, te ayudamos a configurar tu impresora.` },
  { q: "¿Puedo probarlo antes de pagar?",
    a: `Sí. Los primeros ${SALES.trialDays} días son gratis y lo usas con tus datos reales. Si ${BRAND.name} no te sirve, no pagas nada.` },
  { q: "¿Funciona sin internet?",
    a: "Necesita conexión a internet. Funciona bien con wifi o con los datos del celular." },
  { q: "¿Mi información está segura?",
    a: "Cada negocio tiene su información separada de los demás. Dentro de tu negocio, cada marca solo ve lo suyo y cada empleado solo lo que su puesto permite." },
  { q: "¿Puedo ver mis montos en dólares?",
    a: `Sí. Eliges si ${BRAND.name} te muestra los montos en córdobas o en dólares, con tu propia tasa de cambio.` },
  { q: "Tengo otro tipo de negocio, ¿me sirve?",
    a: `Escríbenos. Si tienes una tienda, una cafetería u otro negocio, vemos juntos si ${BRAND.name} ya cubre lo que necesitas.` },
];

const CONTAINER = "mx-auto w-full max-w-6xl px-5 sm:px-8";
// On the orange: white button with deep-orange text; outline in white. On paper: deep orange / navy.
const CTA_ON_ORANGE =
  "group h-13 px-7 rounded-lg bg-white text-[#9A3412] text-base font-semibold inline-flex items-center justify-center gap-2 " +
  "shadow-[0_16px_30px_-14px_rgba(124,45,18,0.7)] hover:bg-[#FFF7ED] active:scale-[0.98] transition-all duration-150";
const CTA_GHOST_ON_ORANGE =
  "h-13 px-7 rounded-lg border-2 border-white/70 text-white text-base font-semibold inline-flex items-center justify-center gap-2 " +
  "hover:bg-white/10 active:scale-[0.98] transition-all duration-150";
const CTA_ON_PAPER =
  "group h-13 px-7 rounded-lg bg-[#C2410C] text-white text-base font-semibold inline-flex items-center justify-center gap-2 " +
  "shadow-[0_16px_30px_-16px_rgba(194,65,12,0.8)] hover:bg-[#9A3412] active:scale-[0.98] transition-all duration-150";
const PAPER = "#FFF8F2";

/** Section title in the official face, with a small typed label above (what the section is about). */
function SectionHeading({ label, dot, title, text, center, onDark }: {
  label?: string; dot?: string; title: string; text?: string; center?: boolean; onDark?: boolean;
}) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-xl"}>
      {label && (
        <p className={`mb-4 inline-flex items-center gap-2 font-receipt text-xs font-semibold uppercase tracking-[0.22em] ${onDark ? "text-white/85" : "text-[#9A3412]"}`}>
          <span className={`size-2 rounded-full ${dot ?? "bg-[#EA580C]"}`} />
          {label}
        </p>
      )}
      <h2 className={`font-display text-[1.75rem] sm:text-[2.35rem] font-semibold tracking-[-0.035em] leading-[1.1] text-balance ${onDark ? "text-white" : "text-[#0B1530]"}`}>
        {title}
      </h2>
      {text && <p className={`mt-4 text-lg text-pretty ${onDark ? "text-white/90" : "text-[#475569]"}`}>{withBrand(text, onDark)}</p>}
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

export default function LandingPage() {
  const demoHref = whatsappUrl(DEMO_MESSAGE);
  const startHref = whatsappUrl(START_MESSAGE);
  const hasWhatsapp = demoHref !== null;

  return (
    <main className={`flex-1 ${caveat.variable}`} style={{ backgroundColor: PAPER }}>
      <PwaRedirect />

      {/* ───────────── Hero: brand orange ───────────── */}
      <section className="relative overflow-hidden text-white">
        <BrandBackdrop />
        <div className={`relative z-10 ${CONTAINER}`}>
          <header className="flex items-center justify-between gap-4 pt-[max(env(safe-area-inset-top),1.25rem)] pb-2">
            <Wordmark />
            <nav className="flex items-center gap-6 text-sm font-medium">
              <a href="#restaurantes" className="hidden md:inline text-white/90 hover:text-white">Restaurantes</a>
              <a href="#tiendas" className="hidden md:inline text-white/90 hover:text-white">Tiendas</a>
              <a href="#colectivos" className="hidden lg:inline text-white/90 hover:text-white">Colectivos</a>
              <a href="#precio" className="hidden md:inline text-white/90 hover:text-white">Precio</a>
              <Link href="/login"
                className="h-10 shrink-0 whitespace-nowrap rounded-lg bg-[#0B1530] px-4 font-semibold text-white inline-flex items-center
                           shadow-[0_10px_20px_-12px_rgba(11,21,48,0.9)] hover:bg-[#111C3D] active:scale-[0.98] transition-all duration-150">
                Iniciar sesión
              </Link>
            </nav>
          </header>

          <div className="grid items-center gap-6 pt-10 pb-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10 lg:pt-16 lg:pb-20">
            <div>
              <p className="nx-fade inline-flex items-center gap-2 rounded-full bg-[#0B1530]/20 px-3 py-1.5 font-receipt text-[11px] font-semibold uppercase tracking-[0.2em] text-white"
                style={{ "--d": "0.1s" } as Style}>
                <span className="size-1.5 rounded-full bg-white" /> Punto de venta · Hecho en Nicaragua
              </p>
              <h1 className="nx-fade mt-6 font-display font-semibold tracking-[-0.045em] text-balance text-[2.15rem] leading-[1.06] sm:text-[3rem] lg:text-[3.6rem]"
                style={{ "--d": "0.2s" } as Style}>
                El sistema de tu negocio, <span className="text-[#0B1530]">sin complicaciones.</span>
              </h1>
              <p className="nx-fade mt-5 max-w-lg text-lg sm:text-xl text-white text-pretty" style={{ "--d": "0.35s" } as Style}>
                Ventas, inventario y caja en un solo lugar. En tu celular, tablet o computadora.
              </p>
              <div className="nx-fade mt-8 flex flex-col sm:flex-row gap-3" style={{ "--d": "0.5s" } as Style}>
                <Link href="/registro" className={CTA_ON_ORANGE}>
                  Probar {TRIAL}
                  <ArrowRightIcon className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
                {demoHref && (
                  <a href={demoHref} target="_blank" rel="noopener noreferrer" className={CTA_GHOST_ON_ORANGE}>
                    <MessageCircleIcon className="size-5" /> Pide una demo
                  </a>
                )}
              </div>
              <ul className="nx-fade mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-medium text-white" style={{ "--d": "0.65s" } as Style}>
                {["Sin instalar nada", "Soporte en Nicaragua", "Contrato claro"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <CheckIcon className="size-4 text-[#0B1530]" strokeWidth={3} />
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-center">
              <NexoNetwork className="h-auto w-full max-w-[560px] max-h-[44svh] lg:max-h-none" />
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── The notebook: orange melts into paper as you scroll ───────────── */}
      <section className="relative pb-16 pt-10 sm:pb-24"
        style={{ background: `linear-gradient(180deg, #9A3412 0%, #B9542A 16%, #E59966 38%, #F8D3B4 60%, ${PAPER} 82%)` }}>
        <div className={CONTAINER}>
          <SectionHeading center onDark title="¿Todavía con el cuaderno?" />
          <ul className="mx-auto mt-10 grid max-w-5xl gap-5 sm:grid-cols-3">
            {PAINS.map(({ title, text }, i) => (
              <li key={title} style={{ rotate: `${[-1.2, 0.8, -0.6][i]}deg` }}
                className="notebook-page rounded-sm py-5 pl-11 pr-5 shadow-[0_18px_30px_-18px_rgba(124,45,18,0.55)]">
                <h3 className="font-[family-name:var(--font-caveat)] text-[1.7rem] font-bold leading-7 text-[#1E3A8A]">{title}</h3>
                <p className="mt-1 font-[family-name:var(--font-caveat)] text-[1.3rem] leading-7 text-[#334155]">{text}</p>
              </li>
            ))}
          </ul>
          <p className="mx-auto mt-14 max-w-2xl text-center text-xl font-medium text-[#0B1530] text-pretty">
            Con <BrandWord /> cada venta queda registrada al momento. Las cuentas ya están hechas cuando las necesitas.
          </p>
        </div>
      </section>

      {/* ───────────── Business types: preview + printed ticket ───────────── */}
      <Vertical id="restaurantes" label="Restaurantes" dot="bg-[#EA580C]"
        title="Del pedido a la cocina, sin papelitos"
        text="Para restaurantes, cafeterías y comedores. El mesero toma la orden en el celular y la cocina la recibe al instante."
        preview={<RestaurantPreview />} ticketHeader="Ventti · Restaurante" features={RESTAURANT} />

      <div className={CONTAINER}><div className="border-t border-dashed border-[#E7C7AE]" /></div>
      <Vertical id="tiendas" label="Tiendas, almacenes y ferreterías" dot="bg-sky-500" flip
        title="Tu inventario y tu caja, siempre cuadrados"
        text="Para tiendas, almacenes, bodegas, ferreterías y todo negocio que vende productos propios."
        preview={<StorePreview />} ticketHeader="Ventti · Tienda" features={STORE} />

      <div className={CONTAINER}><div className="border-t border-dashed border-[#E7C7AE]" /></div>
      <Vertical id="colectivos" label="Tiendas colectivas" dot="bg-violet-500"
        title="Cada marca, sus ventas y sus cuentas claras"
        text={`Para tiendas donde varias marcas venden bajo un mismo techo. Tú vendes; ${BRAND.name} lleva la cuenta de cada una.`}
        preview={<CollectivePreview />} ticketHeader="Ventti · Colectivo" features={COLLECTIVE} />

      {/* ───────────── Included in every business ───────────── */}
      <section className="bg-[#0B1530] py-16 text-white sm:py-24">
        <div className={CONTAINER}>
          <SectionHeading onDark label="En todos los negocios" dot="bg-[#FB923C]" title="Lo básico, ya incluido"
            text={`Sin importar tu rubro, ${BRAND.name} trae lo que necesitas para el día a día.`} />
          <dl className="mt-12 grid gap-px overflow-hidden rounded-xl bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {CORE.map(({ title, text }) => (
              <div key={title} className="bg-[#0B1530] p-6">
                <dt className="font-display text-[15px] font-semibold tracking-[-0.02em] text-[#FDBA74]">{title}</dt>
                <dd className="mt-2 text-[15px] leading-relaxed text-white/80">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ───────────── How to start (a real sequence) ───────────── */}
      <section id="empezar" className="scroll-mt-6 py-16 sm:py-24">
        <div className={CONTAINER}>
          <SectionHeading center label="Cómo empezar" title="No lo haces solo"
            text="Te acompañamos desde el primer día." />
          <ol className="mx-auto mt-14 grid max-w-5xl gap-10 sm:grid-cols-3 sm:gap-8">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative">
                <span className="font-display text-6xl font-semibold leading-none tracking-[-0.06em] text-[#EA580C]/25">{i + 1}</span>
                <h3 className="mt-3 font-display text-lg font-semibold tracking-[-0.02em] text-[#0B1530]">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">{withBrand(s.text)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────────── Price, printed as a ticket ───────────── */}
      <section id="precio" className="scroll-mt-6 border-t border-dashed border-[#E7C7AE] py-16 sm:py-24">
        <div className={`${CONTAINER} grid items-center gap-12 lg:grid-cols-2`}>
          <div>
            <SectionHeading label="Precio" title="Un precio claro, todo incluido"
              text="Pruébalo con tus datos reales. Pagas al terminar la prueba, solo si te sirve." />
            <ul className="mt-8 space-y-3">
              {INCLUDED.map((item) => (
                <li key={item} className="flex gap-3 text-[15px] text-[#334155]">
                  <CheckIcon className="mt-0.5 size-5 shrink-0 text-[#C2410C]" strokeWidth={2.5} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Receipt header={`Ventti · Plan completo`} meta="Por negocio · precio en córdobas"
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
      <section id="preguntas" className="scroll-mt-6 border-t border-dashed border-[#E7C7AE] py-16 sm:py-24">
        <div className={`${CONTAINER} grid gap-10 lg:grid-cols-[1fr_1.4fr]`}>
          <SectionHeading label="Preguntas" title="Lo que más nos preguntan" />
          <div className="divide-y divide-[#EAD7C7] border-y border-[#EAD7C7]">
            {FAQS.map(({ q, a }) => (
              <details key={q} className="group py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[17px] font-semibold text-[#0B1530] [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDownIcon className="size-5 shrink-0 text-[#C2410C] transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <p className="pb-5 text-[15px] leading-relaxed text-[#475569]">{withBrand(a)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Closing: back to the orange ───────────── */}
      <section className="relative overflow-hidden text-white">
        <BrandBackdrop />
        <div className={`relative z-10 ${CONTAINER} py-20 sm:py-28 text-center`}>
          <h2 className="font-display text-[1.9rem] sm:text-5xl font-semibold tracking-[-0.04em] leading-[1.08] text-balance">
            ¿Lo vemos con <span className="text-[#0B1530]">tu negocio</span>?
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-white text-pretty">
            {hasWhatsapp
              ? "Te lo mostramos en una llamada corta, sin compromiso. Si te convence, empiezas tu prueba gratis ese mismo día."
              : `Crea tu negocio en un minuto y úsalo ${SALES.trialDays} días gratis, con tus datos reales.`}
          </p>
          <div className="mt-9 flex flex-col sm:flex-row justify-center gap-3">
            <Link href="/registro" className={CTA_ON_ORANGE}>
              Probar {TRIAL} <ArrowRightIcon className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            {demoHref && (
              <a href={demoHref} target="_blank" rel="noopener noreferrer" className={CTA_GHOST_ON_ORANGE}>
                <MessageCircleIcon className="size-5" /> Escríbenos por WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      <footer className="pt-8 pb-[max(env(safe-area-inset-bottom),2rem)]">
        <div className={`${CONTAINER} flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-sm text-[#64748B]`}>
          <p className="flex flex-wrap items-center justify-center gap-x-1.5">
            <BrandName className="text-[#0B1530]" />
            <span>·</span>
            <CompanyCredit strong="font-medium text-[#0B1530]" />
            <span>·</span>
            Hecho en Nicaragua
          </p>
          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            <Link href="/terminos" className="hover:text-[#0B1530]">Términos</Link>
            <Link href="/privacidad" className="hover:text-[#0B1530]">Privacidad</Link>
            <Link href="/login" className="hover:text-[#0B1530]">Iniciar sesión</Link>
            <Link href="/registro" className="hover:text-[#0B1530]">Crear mi negocio</Link>
          </nav>
        </div>
      </footer>

      {/* Floating WhatsApp shortcut: navy, visible on the orange and on the paper */}
      {demoHref && (
        <a href={demoHref} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp"
          className="fixed z-40 right-4 bottom-[max(env(safe-area-inset-bottom),1rem)] grid size-14 place-items-center rounded-full
                     bg-[#0B1530] text-white ring-2 ring-white/70 shadow-[0_14px_32px_-10px_rgba(11,21,48,0.8)] hover:bg-[#111C3D] active:scale-95 transition-all">
          <MessageCircleIcon className="size-6" />
        </a>
      )}
    </main>
  );
}
