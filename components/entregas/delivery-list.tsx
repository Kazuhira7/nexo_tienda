import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { DELIVERY_STATUS, deliveryTotals } from "@/lib/deliveries";
import type { DeliverySummary } from "@/lib/deliveries-server";
import { cn } from "@/lib/utils";

interface Props {
  rows:      DeliverySummary[];
  hrefBase:  string;           // "/entregas" or "/mis-entregas"
  showBrand: boolean;
  fmt:       (n: number) => string;
  timezone:  string;
}

/** Deliveries as tappable cards: number, brand, status, pieces and value. */
export default function DeliveryList({ rows, hrefBase, showBrand, fmt, timezone }: Props) {
  const day = (iso: string) => new Date(iso).toLocaleDateString("es-NI", { day: "numeric", month: "short", year: "numeric", timeZone: timezone });
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {rows.map((d) => {
        const t = deliveryTotals(d.lines);
        const st = DELIVERY_STATUS[d.status];
        return (
          <li key={d.id}>
            <Link href={`${hrefBase}/${d.id}`} className="flex min-h-11 items-center gap-3 px-4 py-3 hover:bg-muted/50">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">Entrega #{d.number}{showBrand && <span className="font-normal"> · {d.brandName}</span>}</p>
                  <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", st.tone)}>{st.label}</span>
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground tabular-nums break-words">
                  {day(d.created_at)} · {d.lines.filter((l) => !l.removed).length} productos · {t.pieces} piezas · {fmt(t.value)}
                  {d.created_by_store && " · anotada por la tienda"}
                </p>
              </div>
              <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
