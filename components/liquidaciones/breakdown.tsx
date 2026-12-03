// Settlement breakdown (ventas · comisión · comisión POS · mensualidad · neto). No hooks: renders on server and client.
import { formatMoney } from "@/lib/money";
import { rateLabel, type SettlementBreakdown } from "@/lib/settlement";
import { cn } from "@/lib/utils";
import type { CurrencyCode } from "@/types/database";

export interface MoneyFormat {
  currency:     CurrencyCode;
  exchangeRate: number;
}

interface Props {
  b:              SettlementBreakdown;
  money:          MoneyFormat;
  showCommission: boolean;
  showFee:        boolean;
  /** "tiles" for brand cards, "rows" for dialogs (label left, amount right). */
  layout?:        "tiles" | "rows";
}

/** Label and amount of the last line: what the store hands over, or what the brand owes. */
export function netLine(net: number) {
  return net < 0
    ? { label: "La marca te debe", amount: -net, owes: true }
    : { label: "Neto a entregar", amount: net, owes: false };
}

export default function Breakdown({ b, money, showCommission, showFee, layout = "tiles" }: Props) {
  const fmt = (n: number) => formatMoney(n, money.currency, money.exchangeRate);
  const net = netLine(b.net);
  const lines = [
    { key: "gross", label: "Ventas", value: fmt(b.gross) },
    ...(showCommission ? [{ key: "commission", label: `Comisión (${rateLabel(b.rate)})`, value: `−${fmt(b.commission)}` }] : []),
    // Card terminal fee passed on to the brand: only on what it sold by card
    ...(b.cardFee > 0
      ? [{ key: "card", label: `Comisión POS (${rateLabel(b.cardFeeRate)} de ${fmt(b.cardSales)})`, value: `−${fmt(b.cardFee)}` }]
      : []),
    ...(showFee ? [{ key: "fee", label: "Mensualidad", value: `−${fmt(b.fee)}` }] : []),
  ];
  const netTone = net.owes ? "text-amber-700 dark:text-amber-400" : "text-foreground";

  if (layout === "rows") {
    return (
      <dl className="divide-y rounded-lg border tabular-nums">
        {lines.map((l) => (
          <div key={l.key} className="flex items-baseline justify-between gap-3 px-3 py-2.5">
            <dt className="text-muted-foreground">{l.label}</dt>
            <dd className="font-medium">{l.value}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-3 bg-muted/50 px-3 py-3">
          <dt className="font-semibold">{net.label}</dt>
          <dd className={cn("text-lg font-bold", netTone)}>{fmt(net.amount)}</dd>
        </div>
      </dl>
    );
  }

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 tabular-nums sm:grid-cols-4">
      {lines.map((l) => (
        <div key={l.key}>
          <dt className="text-xs text-muted-foreground">{l.label}</dt>
          <dd className="mt-0.5 font-semibold">{l.value}</dd>
        </div>
      ))}
      <div>
        <dt className="text-xs text-muted-foreground">{net.label}</dt>
        <dd className={cn("mt-0.5 text-lg font-bold leading-tight", netTone)}>{fmt(net.amount)}</dd>
      </div>
    </dl>
  );
}
