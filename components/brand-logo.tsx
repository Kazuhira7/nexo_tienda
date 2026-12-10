import { BRAND, COMPANY } from "@/lib/brand";
import { AZULIA_CENTRO, AZULIA_FLOR, AZULIA_NOMBRE_ALTO, AZULIA_NOMBRE_AZULIA, AZULIA_NOMBRE_CAJA, AZULIA_NOMBRE_LABS } from "@/lib/azulia-marca";

/** The wordmark as text, in Ventti's official face (Schibsted Grotesk, extra bold). Size and color come from className. */
export function BrandName({ className = "" }: { className?: string }) {
  return <span className={`font-display font-extrabold tracking-[-0.035em] ${className}`}>{BRAND.name}</span>;
}

/** "ventti" inside a sentence: official face, extra bold, in deep orange — or white (underlined) on brand orange. */
export function BrandWord({ onDark = false, className = "" }: { onDark?: boolean; className?: string }) {
  return (
    <span className={`font-display font-extrabold tracking-[-0.03em] ${onDark ? "text-white underline decoration-2 underline-offset-4 decoration-white/50" : "text-brand-accent"} ${className}`}>
      {BRAND.name}
    </span>
  );
}

/** Renders a sentence with every "ventti" as a <BrandWord/>. */
export function withBrand(text: string, onDark = false): React.ReactNode {
  const parts = text.split(BRAND.name);
  if (parts.length === 1) return text;
  return parts.flatMap((part, i) => (i === 0 ? [part] : [<BrandWord key={i} onDark={onDark} />, part]));
}

/** The mark's pieces, for an <svg viewBox="0 0 512 512">. Plain attributes so the OG renderer can draw it too. */
export function MarkShapes({ main, accent }: { main: string; accent: string }) {
  return (
    <>
      {BRAND.mark.map((s, i) => {
        const color = s.tone === "accent" ? accent : main;
        return (
          <path key={i} d={s.d} fill={s.fill ? color : "none"}
            stroke={s.stroke ? color : "none"} strokeWidth={s.stroke}
            strokeLinecap="round" strokeLinejoin="round" />
        );
      })}
    </>
  );
}

/** The logo mark alone, e.g. inside a circle or as an app icon. */
export function BrandMark({ className, color = "currentColor", accent = "var(--color-brand-navy)" }: {
  className?: string; color?: string; accent?: string;
}) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden>
      <MarkShapes main={color} accent={accent} />
    </svg>
  );
}

/** The app icon: white bag with the navy smile on the orange gradient square (logo 2). Size/rounding via className. */
export function BrandIcon({ className }: { className?: string }) {
  return (
    <span aria-hidden className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-[22%] ${className ?? ""}`}
      style={{
        background: `linear-gradient(150deg, ${BRAND.colors.light} 0%, ${BRAND.colors.primary} 55%, ${BRAND.colors.cta} 100%)`,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35)",
      }}>
      <svg viewBox="0 0 512 512" className="size-full">
        <MarkShapes main="#fff" accent={BRAND.colors.accent} />
      </svg>
    </span>
  );
}

/** Azulia Labs' mark (brand kit v3): the swirling sacuanjoche with its yellow center. Blue, or white on surfaces that are always dark (PIN pad). */
export function CompanyMark({ className = "", onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden>
      <path className={onDark ? "fill-white" : "fill-[#1D4ED8]"} fillRule="evenodd" d={AZULIA_FLOR} />
      <circle cx="256" cy="256" r={AZULIA_CENTRO} fill={COMPANY.colors.accent} />
    </svg>
  );
}

/**
 * "Desarrollado por [flor] Azulia Labs". The name is drawn in Fraunces (brand kit v3) and takes the text color
 * of the parent, so the credit never competes with Ventti. `strong` adds classes to the name (its color).
 */
export function CompanyCredit({ className = "", strong = "", onDark = false }: { className?: string; strong?: string; onDark?: boolean }) {
  return (
    <span className={`inline-flex items-baseline gap-[0.35em] ${className}`}>
      Desarrollado por
      <CompanyMark onDark={onDark} className="size-[1.15em] shrink-0 self-center" />
      <svg
        viewBox={AZULIA_NOMBRE_CAJA}
        role="img"
        aria-label={COMPANY.name}
        className={`w-auto shrink-0 fill-current ${strong}`}
        style={{ height: `${AZULIA_NOMBRE_ALTO}em` }}
      >
        <path d={AZULIA_NOMBRE_AZULIA} />
        <path d={AZULIA_NOMBRE_LABS} />
      </svg>
    </span>
  );
}
