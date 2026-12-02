// Ventti's signature: a thermal ticket that comes out of a printer slot. On the landing sections it
// prints as you scroll (CSS scroll-driven animation in globals.css; static where unsupported); in the
// hero it prints once on load. Colors are brand tokens.
import { cn } from "@/lib/utils";

export interface ReceiptLine {
  label: string;
  value?: string;
  note?: string;
}

export default function Receipt({ header, meta, lines, total, footer, print = "scroll", compact, className }: {
  header: string;
  meta?: string;
  lines: ReceiptLine[];
  total?: { label: string; value: string };
  footer?: string;
  /** "scroll": prints while it enters the screen · "load": prints once when the page opens */
  print?: "scroll" | "load";
  /** Tighter spacing, for the sign-in hero on small phones */
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative mx-auto w-full max-w-sm", className)}>
      {/* printer slot */}
      <div aria-hidden className="relative z-10 mx-[-10px] h-3.5 rounded-full bg-brand-deep" />
      <div className={cn("-mt-1.5 drop-shadow-[0_14px_18px_rgba(28,25,23,0.18)]", print === "load" ? "receipt-print-now" : "receipt-print")}>
        <div className={cn("receipt-paper bg-white font-receipt text-[13px] text-stone-900", compact ? "px-5 pb-6 pt-5" : "px-6 pb-8 pt-7")}>
          <p className="text-center text-[11px] font-semibold uppercase tracking-[0.25em] text-brand-ember">{header}</p>
          {meta && <p className="mt-1 text-center text-[11px] text-stone-600">{meta}</p>}
          <div className={cn("border-t border-dashed border-stone-300", compact ? "my-3" : "my-4")} />
          <ul className={compact ? "space-y-1.5" : "space-y-3"}>
            {lines.map((l) => (
              <li key={l.label}>
                <div className="flex items-baseline gap-2">
                  <span className="font-medium">{l.label}</span>
                  <span aria-hidden className="mb-1 flex-1 border-b border-dotted border-stone-300" />
                  <span className={cn("shrink-0 font-semibold", l.value ? "text-stone-900" : "text-brand-accent")}>{l.value ?? "✓"}</span>
                </div>
                {l.note && <p className="mt-0.5 font-sans text-sm leading-snug text-stone-600">{l.note}</p>}
              </li>
            ))}
          </ul>
          {total && (
            <>
              <div className={cn("border-t border-dashed border-stone-300", compact ? "my-3" : "my-4")} />
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-[0.2em]">{total.label}</span>
                <span className="font-display text-2xl font-extrabold tracking-[-0.02em] text-brand-deep">{total.value}</span>
              </div>
            </>
          )}
          {footer && <p className={cn("text-center text-[11px] uppercase tracking-[0.2em] text-stone-600", compact ? "mt-3" : "mt-5")}>{footer}</p>}
        </div>
      </div>
    </div>
  );
}

/** The hero ticket: a real order from a Nicaraguan restaurant, the first thing a visitor sees. */
export function HeroTicket({ compact, print = "load", className }: { compact?: boolean; print?: "load" | "scroll"; className?: string }) {
  return (
    <Receipt print={print} compact={compact} className={className}
      header="Restaurante El Güegüense" meta="Mesa 4 · Orden #128 · 12:42"
      lines={[
        { label: "2 Churrasco", value: "C$760.00" },
        { label: "2 Fresco de cacao", value: "C$100.00" },
        { label: "1 Tres leches", value: "C$90.00" },
      ]}
      total={{ label: "Total", value: "C$950.00" }}
      footer={compact ? undefined : "Pagado · Efectivo"} />
  );
}
