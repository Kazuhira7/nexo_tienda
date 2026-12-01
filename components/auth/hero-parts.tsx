// Pieces of the sign-in hero: wordmark and the reveal headline (CSS motion, nx-* in globals.css).

import { BRAND } from "@/lib/brand";
import { BrandIcon } from "@/components/brand-logo";
type Style = React.CSSProperties & Record<`--${string}`, string | number>;

export function Wordmark({ className }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 nx-fade ${className ?? ""}`} style={{ "--d": "0s" } as Style}>
      <BrandIcon className="size-9 shrink-0 rounded-[10px] ring-1 ring-white/40 shadow-[0_8px_18px_-8px_rgba(0,0,0,0.55)]" />
      <span className="font-display text-3xl font-extrabold tracking-[-0.03em]">{BRAND.name}</span>
      <span className="self-end mb-1 text-xs font-medium text-white/60 tracking-wide">by {BRAND.company}</span>
    </div>
  );
}

// The brief's copy, split into words so they reveal one after another
const LEAD = ["Restaurantes,", "tiendas,", "almacenes,"];
const BODY = ["administra", "cualquier", "negocio,", "todo", "en", "un", "solo", "lugar,"];

function Words({ words, from }: { words: string[]; from: number }) {
  return (
    <>
      {words.map((w, i) => (
        <span key={i} className="nx-word" style={{ "--w": from + i } as Style}>
          {w}&nbsp;
        </span>
      ))}
    </>
  );
}

export function Headline({ className }: { className?: string }) {
  const finalAt = LEAD.length + BODY.length;
  return (
    <div className={className}>
      <h1 className="font-display font-bold leading-[1.02] tracking-[-0.03em] text-[2.1rem] sm:text-4xl lg:text-[3rem]">
        <Words words={LEAD} from={0} />
      </h1>
      <p className="mt-2 lg:mt-3 text-white/85 text-base sm:text-lg lg:text-xl leading-snug">
        <Words words={BODY} from={LEAD.length} />
      </p>
      <p className="mt-1 lg:mt-2 font-display font-bold tracking-[-0.03em] text-[2.1rem] sm:text-4xl lg:text-[3rem] leading-tight">
        <span className="nx-word" style={{ "--w": finalAt } as Style}>¡todo&nbsp;</span>
        <span className="nx-word" style={{ "--w": finalAt + 1 } as Style}>en&nbsp;</span>
        <span className="nx-word relative font-serif font-normal italic tracking-normal text-[1.12em] pr-1 text-brand-highlight" style={{ "--w": finalAt + 2 } as Style}>
          {BRAND.name}!
          {/* the spark lands here */}
          <svg aria-hidden viewBox="0 0 120 12" preserveAspectRatio="none"
            className="absolute left-0 -bottom-1.5 w-[86%] h-2.5 overflow-visible">
            <path d="M2 8 C 30 2, 70 2, 118 6" pathLength={1} fill="none" strokeWidth={4}
              strokeLinecap="round" className="nx-line" style={{ stroke: "var(--color-brand-highlight)", "--d": `${0.9 + (finalAt + 3) * 0.07}s` } as Style} />
          </svg>
        </span>
      </p>
    </div>
  );
}
