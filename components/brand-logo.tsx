import { BRAND } from "@/lib/brand";

/** The wordmark as text (font-heading, bold). Size and color come from className. */
export function BrandName({ className = "" }: { className?: string }) {
  return <span className={`font-heading font-bold tracking-tight ${className}`}>{BRAND.name}</span>;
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
export function BrandMark({ className, color = "currentColor", accent = "var(--color-brand-accent)" }: {
  className?: string; color?: string; accent?: string;
}) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden>
      <MarkShapes main={color} accent={accent} />
    </svg>
  );
}
