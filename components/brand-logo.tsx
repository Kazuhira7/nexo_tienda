import { BRAND, COMPANY } from "@/lib/brand";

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

/** Azulia Labs' mark ("azulejo"): a blue square tile with a white inner frame, the white sacuanjoche at 80% and its yellow center. */
export function CompanyMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden>
      <rect width="512" height="512" fill={COMPANY.colors.primary} />
      <rect x="30" y="30" width="452" height="452" fill="none" stroke="#fff" strokeWidth="12" />
      <g fill="#fff" transform="translate(256 256) scale(0.8) translate(-256 -256)">
        {[0, 1, 2, 3, 4].map((k) => (
          <path key={k} d={COMPANY.petal} transform={`rotate(${k * 72} 256 256)`} />
        ))}
      </g>
      <circle cx="256" cy="256" r="30" fill={COMPANY.colors.accent} />
    </svg>
  );
}

/** "Desarrollado por [azulejo] Azulia Labs". Text color comes from the parent. */
export function CompanyCredit({ className = "", strong = "" }: { className?: string; strong?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      Desarrollado por
      <CompanyMark className="size-4 shrink-0" />
      <span className={strong}>{COMPANY.name}</span>
    </span>
  );
}
