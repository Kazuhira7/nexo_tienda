"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMoney } from "@/components/org-provider";
import { SELECT_CLASS } from "@/components/importar/column-mapper";
import DeliveryLineCard, { type EditableLine } from "@/components/entregas/delivery-line-card";
import DeliveryReviewActions from "@/components/entregas/delivery-review-actions";
import { submitDelivery, updateDelivery } from "@/lib/delivery-actions";
import { deliveryProblem, deliveryTotals, type DeliveryLine } from "@/lib/deliveries";
import { parseAmount } from "@/lib/cash-count";

export interface BrandProduct { id: string; code: string; name: string; price: number; stock_quantity: number }

interface Props {
  /** create: a new delivery · edit: fix one still pending or returned · review: the store checks it. */
  mode:        "create" | "edit" | "review";
  /** The store writes one down for a brand (create) — null when the brand itself does. */
  brandId?:    string | null;
  deliveryId?: string;
  products:    BrandProduct[];
  initial?:    EditableLine[];
  initialNote?: string;
  /** Where to go after saving. */
  doneHref:    string;
}

let seq = 0;
const newKey = () => `n${++seq}`;
const blank = (): EditableLine => ({ key: newKey(), product_id: null, code: "", name: "", price: "", quantity: "" });

export function toDeliveryLines(lines: readonly EditableLine[]): DeliveryLine[] {
  return lines.map((l) => ({
    ...(l.id ? { id: l.id } : {}),
    product_id: l.product_id,
    code:       l.code,
    name:       l.name,
    price:      parseAmount(l.price) ?? NaN,
    quantity:   l.quantity === "" ? NaN : Number(l.quantity),
  }));
}

/** Products of a delivery, as cards that work at 390 px. The same form serves the brand and the store. */
export default function DeliveryForm({ mode, brandId = null, deliveryId, products, initial, initialNote = "", doneHref }: Props) {
  const fmt = useMoney();
  const router = useRouter();
  const [lines, setLines] = useState<EditableLine[]>(() => initial?.length ? initial : [blank()]);
  const [note, setNote] = useState(initialNote);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const byId = new Map(products.map((p) => [p.id, p]));
  const used = new Set(lines.map((l) => l.product_id).filter(Boolean));
  const asLines = toDeliveryLines(lines);
  const totals = deliveryTotals(asLines.map((l) => ({ price: Number.isFinite(l.price) ? l.price : 0, quantity: Number.isFinite(l.quantity) ? l.quantity : 0 })));

  const patch = (key: string, p: Partial<EditableLine>) => {
    setError(null);
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...p } : l)));
  };
  const addExisting = (productId: string) => {
    const p = byId.get(productId);
    if (!p) return;
    setLines((prev) => [...prev.filter((l) => l.code || l.name || l.price || l.quantity),
      { key: newKey(), product_id: p.id, code: p.code, name: p.name, price: String(p.price), quantity: "" }]);
  };

  function save() {
    const problem = deliveryProblem(asLines);
    if (problem) { setError(problem); return; }
    start(async () => {
      const res = mode === "create"
        ? await submitDelivery(brandId, note, asLines)
        : await updateDelivery(deliveryId!, note, asLines);
      if ("error" in res) { setError(res.error); return; }
      toast.success(mode === "create"
        ? brandId ? "Entrega anotada. Revísala y confírmala cuando tengas la mercadería." : "Entrega enviada. La tienda la revisa al recibir la mercadería."
        : "Entrega corregida y enviada de nuevo");
      router.push(mode === "create" && brandId && typeof res.success === "string" ? `/entregas/${res.success}` : doneHref);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {lines.map((l, i) => (
          <DeliveryLineCard key={l.key} line={l} index={i} fmt={fmt}
            stock={l.product_id ? byId.get(l.product_id)?.stock_quantity : undefined}
            onChange={(p) => patch(l.key, p)}
            onRemove={() => setLines((prev) => prev.filter((x) => x.key !== l.key))} />
        ))}
      </ul>

      {lines.length === 0 && (
        <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
          {mode === "review" ? "Quitaste todos los productos. Agrega lo que sí recibiste o devuelve la entrega." : "Agrega los productos que vas a entregar."}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <Button type="button" variant="outline" className="h-11 gap-1.5" onClick={() => setLines((p) => [...p, blank()])}>
          <PlusIcon className="size-4" aria-hidden /> Agregar producto nuevo
        </Button>
        {products.length > 0 && (
          <div className="min-w-0 flex-1 space-y-1 sm:max-w-sm">
            <Label htmlFor="add-existing">O suma piezas de uno que ya está en la tienda</Label>
            <select id="add-existing" className={SELECT_CLASS} value=""
              onChange={(e) => addExisting(e.target.value)}>
              <option value="">Elige el producto…</option>
              {products.filter((p) => !used.has(p.id)).map((p) => (
                <option key={p.id} value={p.id}>{p.code} · {p.name} (hay {p.stock_quantity})</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {mode !== "review" && (
        <div className="space-y-1">
          <Label htmlFor="delivery-note">Nota para la tienda <span className="font-normal text-muted-foreground">(opcional)</span></Label>
          <Textarea id="delivery-note" value={note} maxLength={300} rows={2} onChange={(e) => setNote(e.target.value)}
            placeholder="Ej. Llevo la mercadería el jueves en la tarde" />
        </div>
      )}

      <p className="rounded-lg bg-muted px-3 py-2 text-sm tabular-nums" aria-live="polite">
        {lines.length} {lines.length === 1 ? "producto" : "productos"} · {totals.pieces} {totals.pieces === 1 ? "pieza" : "piezas"} · valor de venta {fmt(totals.value)}
      </p>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {mode === "review" ? (
        <DeliveryReviewActions deliveryId={deliveryId!} lines={asLines} totals={totals} onError={setError} doneHref={doneHref} />
      ) : (
        <Button type="button" variant="cta" className="h-12 w-full sm:w-auto sm:px-6" disabled={pending} onClick={save}>
          {pending ? "Guardando…" : mode === "create" ? (brandId ? "Guardar entrega" : "Enviar entrega a la tienda") : "Enviar corrección"}
        </Button>
      )}
    </div>
  );
}
