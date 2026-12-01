import { BRAND, COMPANY } from "@/lib/brand";

/** The wordmark as text, in the brand face (Bricolage). Size and color come from className. */
export function BrandName({ className = "" }: { className?: string }) {
  return <span className={`font-display font-extrabold tracking-[-0.03em] ${className}`}>{BRAND.name}</span>;
}

/** "ventti" inside a sentence: the brand serif in italics + brand orange, so the name always stands out. */
export function BrandWord({ onDark = false, className = "" }: { onDark?: boolean; className?: string }) {
  return (
    <span className={`font-serif italic font-normal tracking-normal text-[1.12em] leading-none ${onDark ? "text-brand-highlight" : "text-primary"} ${className}`}>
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

/** The app icon: white bag with the blue smile on the brand-orange rounded square. */
export function BrandIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden>
      <rect width="512" height="512" rx="112" fill={BRAND.colors.primary} />
      <MarkShapes main="#fff" accent={BRAND.colors.accent} />
    </svg>
  );
}

/** AG Systems' mark: white sacuanjoche with a yellow center on a blue rounded square. */
export function CompanyMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden>
      <rect width="512" height="512" rx="112" fill={COMPANY.colors.primary} />
      {[0, 1, 2, 3, 4].map((k) => (
        <path key={k} d={COMPANY.petal} fill="#fff" transform={`rotate(${k * 72} 256 256)`} />
      ))}
      <circle cx="256" cy="256" r="34" fill={COMPANY.colors.accent} />
    </svg>
  );
}

/** "Desarrollado por [flor] AG Systems". Text color comes from the parent. */
export function CompanyCredit({ className = "", strong = "" }: { className?: string; strong?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      Desarrollado por
      <CompanyMark className="size-4 shrink-0" />
      <span className={strong}>{COMPANY.name}</span>
    </span>
  );
}
