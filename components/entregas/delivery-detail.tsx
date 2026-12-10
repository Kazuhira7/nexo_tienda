import { DELIVERY_STATUS, FIELD_LABEL, deliveryTotals, lineChange } from "@/lib/deliveries";
import type { DeliverySummary } from "@/lib/deliveries-server";
import { cn } from "@/lib/utils";

/** A reviewed delivery, read-only: what was received and what the store corrected. */
export default function DeliveryDetail({ d, fmt, timezone }: { d: DeliverySummary; fmt: (n: number) => string; timezone: string }) {
  const t = deliveryTotals(d.lines);
  const when = (iso: string) => new Date(iso).toLocaleString("es-NI", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: timezone });
  const st = DELIVERY_STATUS[d.status];
  const show = (field: keyof typeof FIELD_LABEL, v: string | number) => (field === "price" ? fmt(Number(v)) : String(v));

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card px-4 py-3 text-sm space-y-1">
        <p><span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", st.tone)}>{st.label}</span></p>
        <p className="text-muted-foreground">Anotada el {when(d.created_at)}{d.created_by_store ? " por la tienda" : ""}
          {d.reviewed_at && ` · revisada el ${when(d.reviewed_at)}`}</p>
        {d.note && <p className="break-words"><span className="font-medium">Nota de la marca:</span> {d.note}</p>}
        {d.review_note && <p className="break-words"><span className="font-medium">Nota de la tienda:</span> {d.review_note}</p>}
        <p className="tabular-nums">{t.pieces} piezas · valor de venta {fmt(t.value)}</p>
      </div>

      <ul className="divide-y rounded-xl border bg-card">
        {d.lines.map((l) => {
          const ch = lineChange(l);
          return (
            <li key={l.id} className={cn("px-4 py-3", ch.kind === "removed" && "text-muted-foreground")}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="min-w-0 font-medium break-words">
                  <span className="font-mono text-sm break-all">{l.code}</span> · {l.name}
                </p>
                <p className="tabular-nums">{l.quantity} × {fmt(l.price)}</p>
              </div>
              {ch.kind === "added" && <p className="mt-1 text-xs text-muted-foreground">La tienda la agregó al recibir.</p>}
              {ch.kind === "removed" && <p className="mt-1 text-xs">No se recibió: la tienda la quitó.</p>}
              {ch.kind === "changed" && (
                <p className="mt-1 text-xs text-amber-800 dark:text-amber-300 break-words">
                  La tienda corrigió {ch.fields.map((f) => `${FIELD_LABEL[f.field]}: ${show(f.field, f.from)} → ${show(f.field, f.to)}`).join("; ")}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
