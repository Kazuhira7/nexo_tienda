"use client";

import { cloneElement, isValidElement, useId, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createExpense } from "@/app/(owner)/gastos/actions";
import { EXPENSE_CATEGORIES } from "@/lib/expenses";
import { parseAmount } from "@/lib/cash-count";
import { cn } from "@/lib/utils";
import { SELECT_CLASS } from "@/components/importar/column-mapper";
import type { ExpenseCategory } from "@/types/database";

interface Props {
  trigger:   React.ReactNode;
  today:     string;  // YYYY-MM-DD, the business's local day
  /** The business uses Caja: offer «lo pagué con dinero de la caja». */
  hasCash:   boolean;
  /** The business keeps stock: remind that merchandise goes in as an Entrada, not as a gasto. */
  hasStock:  boolean;
  /** Colectivo: an envío the brand didn't pay for can be charged to it. */
  brands?:   { id: string; name: string }[];
}

const chip = (on: boolean) => cn(
  "min-h-11 rounded-lg border-2 px-2 py-1.5 text-left text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
  on ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/50",
);

/** Registers one expense: date, what it was for, how much, and whether it came out of the drawer. */
export default function ExpenseDialog({ trigger, today, hasCash, hasStock, brands = [] }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<ExpenseCategory | null>(null);
  const [amount, setAmount] = useState("");
  const [day, setDay] = useState(today);
  const [description, setDescription] = useState("");
  const [fromCash, setFromCash] = useState(false);
  const [brandId, setBrandId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const isToday = day === today;

  function reset() {
    setCategory(null); setAmount(""); setDay(today); setDescription(""); setFromCash(false); setBrandId(""); setError(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = parseAmount(amount);
    if (!category) { setError("Elige de qué fue el gasto."); return; }
    if (n === null || Number.isNaN(n) || n <= 0) { setError("Escribe el monto del gasto."); return; }
    if (!day) { setError("Elige la fecha."); return; }
    start(async () => {
      const res = await createExpense({
        spentOn: day, category, amount: n, description: description.trim() || undefined, paidFromCash: hasCash && isToday && fromCash,
        brandId: category === "envios" && brandId ? brandId : null,
      });
      if ("error" in res) { setError(res.error); return; }
      toast.success(category === "envios" ? (brandId ? "Envío registrado a cuenta de la marca" : "Envío registrado") : "Gasto registrado");
      setOpen(false);
      reset();
    });
  }

  const triggerEl = isValidElement(trigger)
    ? cloneElement(trigger as React.ReactElement<{ onClick?: () => void }>, { onClick: () => { reset(); setOpen(true); } })
    : trigger;

  return (
    <>
      {triggerEl}
      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Registrar gasto</DialogTitle>
            <DialogDescription>Lo que pagas para que el negocio funcione: alquiler, luz, sueldos…</DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">¿De qué fue?</legend>
              <div role="radiogroup" aria-label="Categoría" className="grid grid-cols-2 gap-1.5">
                {EXPENSE_CATEGORIES.map((c) => (
                  <button key={c.id} type="button" role="radio" aria-checked={category === c.id}
                    className={chip(category === c.id)} onClick={() => { setCategory(c.id); setError(null); }}>
                    <span className="block font-medium">{c.label}</span>
                    <span className="block text-xs text-muted-foreground">{c.hint}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor={`${id}-amount`}>Monto (C$)</Label>
                <Input id={`${id}-amount`} inputMode="decimal" placeholder="0.00" value={amount} autoComplete="off"
                  onChange={(e) => { setAmount(e.target.value); setError(null); }} className="h-11 tabular-nums" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${id}-day`}>Fecha</Label>
                <Input id={`${id}-day`} type="date" max={today} value={day}
                  onChange={(e) => { setDay(e.target.value); setError(null); }} className="h-11" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${id}-desc`}>Detalle <span className="font-normal text-muted-foreground">(opcional)</span></Label>
              <Input id={`${id}-desc`} maxLength={120} value={description} onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej. Recibo de luz de noviembre" className="h-11" />
            </div>

            {category === "envios" && (
              <div className="space-y-1.5">
                <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                  El envío lo pagó el cliente al comprar (campo «Envío» al cobrar). Aquí anotas lo que le pagaste al transportista o al mandadero.
                </p>
                {brands.length > 0 && (
                  <>
                    <Label htmlFor={`${id}-brand`}>¿La marca te debe este envío?</Label>
                    <select id={`${id}-brand`} value={brandId} onChange={(e) => setBrandId(e.target.value)}
                      className={SELECT_CLASS}>
                      <option value="">No, ya lo cobré al cliente</option>
                      {brands.map((b) => <option key={b.id} value={b.id}>Sí, se lo cargo a {b.name}</option>)}
                    </select>
                    {brandId && (
                      <p className="text-xs text-muted-foreground">Queda en su estado de cuenta como lo que le debe a la tienda.</p>
                    )}
                  </>
                )}
              </div>
            )}

            {hasCash && (
              <label className={cn("flex min-h-11 items-start gap-3 rounded-lg border p-3 text-sm", !isToday && "opacity-60")}>
                <input type="checkbox" className="mt-0.5 size-4 accent-[var(--primary)]" checked={isToday && fromCash}
                  disabled={!isToday} onChange={(e) => setFromCash(e.target.checked)} />
                <span>
                  <span className="block font-medium">Lo pagué con dinero de la caja</span>
                  <span className="block text-xs text-muted-foreground">
                    {isToday ? "Se descuenta de lo que debe haber al cerrar la caja de hoy." : "Solo para gastos de hoy: la caja de otros días ya se cerró."}
                  </span>
                </span>
              </label>
            )}

            {hasStock && (
              <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                ¿Compraste mercadería para vender? Regístrala como <strong>Entrada</strong> en{" "}
                <Link href="/inventario" className="underline">Inventario</Link>: así el costo cuenta cuando se vende.
              </p>
            )}

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" className="h-11" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" variant="cta" className="h-11" disabled={pending}>
                {pending ? "Guardando" : "Guardar gasto"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
