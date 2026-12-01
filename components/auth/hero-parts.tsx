// Pieces of the sign-in hero: wordmark and the reveal headline (CSS motion, nx-* in globals.css).

import { BRAND } from "@/lib/brand";
import { BrandIcon } from "@/components/brand-logo";
type Style = React.CSSProperties & Record<`--${string}`, string | number>;

export function Wordmark({ className }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 nx-fade ${className ?? ""}`} style={{ "--d": "0s" } as Style}>
      <BrandIcon className="size-10 shrink-0 rounded-[11px] ring-2 ring-white/60 shadow-[0_10px_20px_-10px_rgba(124,45,18,0.9)]" />
      <span className="font-display text-[1.7rem] font-semibold tracking-[-0.05em] leading-none">{BRAND.name}</span>
      <span className="hidden min-[400px]:inline self-end mb-0.5 text-[11px] font-medium text-white/85 tracking-wide">by {BRAND.company}</span>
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
      <h1 className="font-display font-semibold leading-[1.06] tracking-[-0.045em] text-[1.9rem] sm:text-4xl lg:text-[2.8rem]">
        <Words words={LEAD} from={0} />
      </h1>
      <p className="mt-2 lg:mt-3 text-white text-base sm:text-lg lg:text-xl leading-snug">
        <Words words={BODY} from={LEAD.length} />
      </p>
      <p className="mt-1 lg:mt-2 font-display font-semibold tracking-[-0.045em] text-[1.9rem] sm:text-4xl lg:text-[2.8rem] leading-tight">
        <span className="nx-word" style={{ "--w": finalAt } as Style}>¡todo&nbsp;</span>
        <span className="nx-word" style={{ "--w": finalAt + 1 } as Style}>en&nbsp;</span>
        <span className="nx-word relative text-[#0B1530]" style={{ "--w": finalAt + 2 } as Style}>
          {BRAND.name}!
          {/* the spark lands here */}
          <svg aria-hidden viewBox="0 0 120 12" preserveAspectRatio="none"
            className="absolute left-0 -bottom-1.5 w-[86%] h-2.5 overflow-visible">
            <path d="M2 8 C 30 2, 70 2, 118 6" pathLength={1} fill="none" strokeWidth={4}
              strokeLinecap="round" className="nx-line" style={{ stroke: "#fff", "--d": `${0.9 + (finalAt + 3) * 0.07}s` } as Style} />
          </svg>
        </span>
      </p>
    </div>
  );
}
