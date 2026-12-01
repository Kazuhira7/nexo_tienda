// Ventti's signature on the landing: features and prices printed as a thermal ticket that comes out of
// a printer slot as you scroll (CSS scroll-driven animation in globals.css; static where unsupported).
import { cn } from "@/lib/utils";

export interface ReceiptLine {
  label: string;
  value?: string;
  note?: string;
}

export default function Receipt({ header, meta, lines, total, footer, className }: {
  header: string;
  meta?: string;
  lines: ReceiptLine[];
  total?: { label: string; value: string };
  footer?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative mx-auto w-full max-w-sm", className)}>
      {/* printer slot */}
      <div aria-hidden className="relative z-10 mx-[-10px] h-3.5 rounded-full bg-[#0B1530] shadow-[inset_0_-3px_4px_rgba(255,255,255,0.12),0_6px_14px_-6px_rgba(11,21,48,0.6)]" />
      <div className="receipt-print -mt-1.5 drop-shadow-[0_18px_24px_rgba(124,45,18,0.18)]">
        <div className="receipt-paper bg-white px-6 pb-8 pt-7 font-receipt text-[13px] text-[#1C1917]">
          <p className="text-center text-[11px] font-semibold uppercase tracking-[0.3em] text-[#9A3412]">{header}</p>
          {meta && <p className="mt-1 text-center text-[11px] text-neutral-600">{meta}</p>}
          <div className="my-4 border-t border-dashed border-neutral-300" />
          <ul className="space-y-3">
            {lines.map((l) => (
              <li key={l.label}>
                <div className="flex items-baseline gap-2">
                  <span className="font-medium">{l.label}</span>
                  <span aria-hidden className="mb-1 flex-1 border-b border-dotted border-neutral-300" />
                  <span className="shrink-0 font-semibold text-[#C2410C]">{l.value ?? "✓"}</span>
                </div>
                {l.note && <p className="mt-0.5 font-sans text-[13px] leading-snug text-neutral-600">{l.note}</p>}
              </li>
            ))}
          </ul>
          {total && (
            <>
              <div className="my-4 border-t border-dashed border-neutral-300" />
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[12px] font-semibold uppercase tracking-[0.2em]">{total.label}</span>
                <span className="font-display text-2xl font-semibold tracking-tight text-[#0B1530]">{total.value}</span>
              </div>
            </>
          )}
          {footer && <p className="mt-5 text-center text-[11px] uppercase tracking-[0.2em] text-neutral-600">{footer}</p>}
        </div>
      </div>
    </div>
  );
}
