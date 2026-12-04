"use client";

import { cloneElement, isValidElement, useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { stockMove } from "@/app/(owner)/inventario/stock-actions";
import { cn } from "@/lib/utils";

export type MoveKindChoice = "entrada" | "ajuste" | "retiro";
type AdjustMode = "sumar" | "restar" | "conteo";

interface Props {
  productId:    string;
  productName:  string;
  currentStock: number;
  /** Collectives: the stock belongs to a brand (it brings and takes back product; no purchase cost). */
  useBrands:    boolean;
  trigger:      React.ReactNode;
  defaultKind?: MoveKindChoice;
}

const chip = (on: boolean) => cn(
  "min-h-11 rounded-lg border-2 px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
  on ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card hover:border-primary/50",
);

const ADJUST_REASONS = ["Conteo físico", "Dañado", "Vencido", "Se perdió", "Muestra o regalo"];

function kinds(useBrands: boolean): { id: MoveKindChoice; label: string; help: string }[] {
  return [
    { id: "entrada", label: "Entrada", help: useBrands ? "La marca trajo producto." : "Llegó mercadería o compraste más." },
    { id: "ajuste",  label: "Ajuste",  help: "Corregir con el conteo, o sacar lo dañado o vencido." },
    { id: "retiro",  label: "Retiro",  help: useBrands ? "La marca se lleva producto." : "Devolución al proveedor u otra salida." },
  ];
}

/** Registers a stock movement in the product's kardex: entrada, ajuste or retiro, always with its reason. */
export default function MoveDialog({ productId, productName, currentStock, useBrands, trigger, defaultKind = "entrada" }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<MoveKindChoice>(defaultKind);
  const [adjust, setAdjust] = useState<AdjustMode>("conteo");
  const [qty, setQty] = useState("");
  const [cost, setCost] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const n = qty.trim() === "" ? null : Number(qty);
  const valid = n !== null && Number.isInteger(n) && n >= 0;
  // Change in stock this movement makes
  const delta = !valid ? null
    : kind === "entrada" ? n
    : kind === "retiro" ? -n
    : adjust === "sumar" ? n
    : adjust === "restar" ? -n
    : n - currentStock;
  const result = delta === null ? null : currentStock + delta;
  const noChange = delta === 0;
  const tooMany = result !== null && result < 0;
  const needsNote = kind === "ajuste" && !note.trim();
  const showCost = kind === "entrada" && !useBrands;

  function reset(next: MoveKindChoice = defaultKind) {
    setKind(next); setAdjust("conteo"); setQty(""); setCost(""); setNote(""); setError(null);
  }

  function chooseKind(next: MoveKindChoice) {
    setKind(next);
    setError(null);
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (delta === null) { setError(kind === "ajuste" && adjust === "conteo" ? "Escribe cuántas contaste." : "Escribe la cantidad."); return; }
    if (noChange) { setError(kind === "ajuste" && adjust === "conteo" ? "Contaste lo mismo que dice el sistema: no hay nada que ajustar." : "Escribe una cantidad mayor que cero."); return; }
    if (tooMany) { setError(`No alcanza: hay ${currentStock} en existencia.`); return; }
    if (needsNote) { setError("Escribe el motivo del ajuste."); return; }
    const unitCost = showCost && cost.trim() !== "" ? Number(cost) : null;
    if (unitCost !== null && (!Number.isFinite(unitCost) || unitCost < 0)) { setError("Revisa el costo por unidad."); return; }

    startTransition(async () => {
      const res = await stockMove({
        productId,
        kind,
        quantity: kind === "ajuste" ? delta : Math.abs(delta),
        note:     note.trim() || undefined,
        unitCost,
      });
      if ("error" in res) { setError(res.error); return; }
      toast.success(`Listo: quedan ${res.balance} en existencia`);
      setOpen(false);
      reset();
    });
  }

  const triggerEl = isValidElement(trigger)
    ? cloneElement(trigger as React.ReactElement<{ onClick?: () => void }>, { onClick: () => { reset(); setOpen(true); } })
    : trigger;

  const qtyLabel = kind === "ajuste" && adjust === "conteo" ? "¿Cuántas contaste?" : "Cantidad";

  return (
    <>
      {triggerEl}
      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar movimiento</DialogTitle>
            <DialogDescription>
              <span className="font-medium text-foreground">{productName}</span>
              {" · "}hay <strong className="text-foreground tabular-nums">{currentStock}</strong> en existencia
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="sr-only">Tipo de movimiento</legend>
              <div role="radiogroup" aria-label="Tipo de movimiento" className="grid grid-cols-3 gap-1.5">
                {kinds(useBrands).map((k) => (
                  <button key={k.id} type="button" role="radio" aria-checked={kind === k.id}
                    className={chip(kind === k.id)} onClick={() => chooseKind(k.id)}>
                    {k.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{kinds(useBrands).find((k) => k.id === kind)?.help}</p>
            </fieldset>

            {kind === "ajuste" && (
              <div role="radiogroup" aria-label="Cómo ajustar" className="grid grid-cols-3 gap-1.5">
                {([["conteo", "Conté"], ["sumar", "Sumar"], ["restar", "Restar"]] as const).map(([m, label]) => (
                  <button key={m} type="button" role="radio" aria-checked={adjust === m}
                    className={chip(adjust === m)} onClick={() => { setAdjust(m); setError(null); }}>
                    {label}
                  </button>
                ))}
              </div>
            )}

            <div className={cn("grid gap-3", showCost && "grid-cols-2")}>
              <div className="space-y-1.5">
                <Label htmlFor={`${id}-qty`}>{qtyLabel}</Label>
                <Input id={`${id}-qty`} type="number" inputMode="numeric" min="0" step="1" required autoFocus
                  value={qty} onChange={(e) => { setQty(e.target.value); setError(null); }} placeholder="0" />
              </div>
              {showCost && (
                <div className="space-y-1.5">
                  <Label htmlFor={`${id}-cost`}>Costo por unidad</Label>
                  <Input id={`${id}-cost`} type="number" inputMode="decimal" min="0" step="0.01"
                    value={cost} onChange={(e) => setCost(e.target.value)} placeholder="Opcional" />
                </div>
              )}
            </div>
            {showCost && (
              <p className="-mt-2 text-xs text-muted-foreground">Con el costo, calculamos el costo promedio del producto.</p>
            )}

            <div className="space-y-1.5">
              <Label htmlFor={`${id}-note`}>
                {kind === "ajuste" ? "Motivo" : "Nota"}
                {kind !== "ajuste" && <span className="font-normal text-muted-foreground"> (opcional)</span>}
              </Label>
              <Input id={`${id}-note`} maxLength={200} value={note} onChange={(e) => { setNote(e.target.value); setError(null); }}
                placeholder={kind === "entrada" ? (useBrands ? "Ej. Entrega de diciembre" : "Ej. Factura 1234") : kind === "retiro" ? "Ej. Se llevó lo que no se vendió" : "Ej. Conteo físico"} />
              {kind === "ajuste" && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {ADJUST_REASONS.map((r) => (
                    <button key={r} type="button" onClick={() => { setNote(r); setError(null); }}
                      className={cn("rounded-full border px-3 py-1.5 text-xs transition-colors hover:border-primary/50",
                        note === r ? "border-primary bg-primary/10" : "bg-card")}>
                      {r}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {delta !== null && !noChange && (
              <p aria-live="polite" className={cn("rounded-lg px-3 py-2 text-sm",
                tooMany ? "bg-destructive/10 text-destructive" : "bg-muted")}>
                {tooMany
                  ? `No alcanza: hay ${currentStock} en existencia.`
                  : <>{delta > 0 ? "Entran" : "Salen"} <strong className="tabular-nums">{Math.abs(delta)}</strong> · quedarán <strong className="tabular-nums">{result}</strong></>}
              </p>
            )}

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" className="h-11" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" variant="cta" className="h-11" disabled={pending || tooMany}>
                {pending ? "Guardando" : "Guardar movimiento"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
