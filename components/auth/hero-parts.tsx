// Pieces shared by the landing hero and the sign-in hero: wordmark and the headline that reveals
// word by word (CSS motion, nx-* in globals.css).

import { BRAND } from "@/lib/brand";
import { BrandIcon } from "@/components/brand-logo";
type Style = React.CSSProperties & Record<`--${string}`, string | number>;

export function Wordmark({ className }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 nx-fade ${className ?? ""}`} style={{ "--d": "0s" } as Style}>
      <BrandIcon className="size-10 shrink-0 rounded-[11px] ring-2 ring-white/60" />
      <span className="font-display text-[1.85rem] font-extrabold tracking-[-0.04em] leading-none">{BRAND.name}</span>
      <span className="hidden min-[400px]:inline self-end mb-0.5 text-xs font-medium text-white">by {BRAND.company}</span>
    </div>
  );
}

const LEAD = ["Tu", "negocio,", "cuadrado"];
const MARK = ["al", "centavo."];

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

/** "Tu negocio, cuadrado al centavo." with the last words in navy and a hand-drawn underline. */
export function Headline({ className, as: Tag = "h1" }: { className?: string; as?: "h1" | "p" }) {
  const lineAt = 0.3 + (LEAD.length + MARK.length) * 0.06 + 0.2;
  return (
    <Tag className={`font-display font-extrabold leading-[1.02] tracking-[-0.035em] text-balance ${className ?? ""}`}>
      <Words words={LEAD} from={0} />
      <span className="relative inline-block whitespace-nowrap text-brand-deep">
        <Words words={MARK} from={LEAD.length} />
        <svg aria-hidden viewBox="0 0 120 12" preserveAspectRatio="none"
          className="absolute left-0 -bottom-1 h-2.5 w-[92%] overflow-visible">
          <path d="M2 8 C 30 2, 70 2, 118 6" pathLength={1} fill="none" strokeWidth={4} strokeLinecap="round"
            className="nx-line stroke-white" style={{ "--d": `${lineAt}s` } as Style} />
        </svg>
      </span>
    </Tag>
  );
}
