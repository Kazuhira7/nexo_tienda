"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMoney } from "@/components/org-provider";
import { saveCashClosure } from "@/app/(owner)/caja/actions";
import { countedTotal, drawerResult, expectedCash, parseAmount } from "@/lib/cash-count";
import { cn } from "@/lib/utils";

interface Props {
  openingCash:  number; // fondo inicial del día (0 si no se abrió caja)
  cashSales:    number; // ventas en efectivo del día
  cashAbonos:   number; // abonos de fiado recibidos en efectivo
  cashExpenses: number; // gastos pagados con dinero de la caja
  /** Córdobas per dollar (Configuración → General). */
  rate:         number;
  existing: {
    counted_nio: number;
    counted_usd: number;
    notes:       string | null;
  } | null;
}

const c = (n: number) => `C$${n.toLocaleString("es-NI", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Arqueo: count córdobas and dólares, see at once if the drawer is right, short or over. */
export default function CashClosureForm({ openingCash, cashSales, cashAbonos, cashExpenses, rate, existing }: Props) {
  const fmt = useMoney();
  const [pending, start] = useTransition();
  const [nio, setNio] = useState(existing ? String(existing.counted_nio) : "");
  const [usd, setUsd] = useState(existing?.counted_usd ? String(existing.counted_usd) : "");
  const [notes, setNotes] = useState(existing?.notes ?? "");

  const expected = expectedCash({ opening: openingCash, cashSales, cashAbonos, cashExpenses });
  const nioNum = parseAmount(nio);
  const usdNum = parseAmount(usd);
  const invalid = Number.isNaN(nioNum) || Number.isNaN(usdNum);
  const hasInput = !invalid && (nioNum !== null || usdNum !== null);
  const counted = countedTotal(nioNum ?? 0, usdNum ?? 0, rate);
  const difference = Math.round((counted - expected) * 100) / 100;
  const result = drawerResult(difference);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!hasInput) { toast.error(invalid ? "Revisa los montos: solo números" : "Escribe cuánto contaste"); return; }
    start(async () => {
      const res = await saveCashClosure({ countedNio: nioNum ?? 0, countedUsd: usdNum ?? 0, notes: notes.trim() || null });
      if (res.error) toast.error(res.error);
      else toast.success(result === "cuadrada" ? "Cierre guardado: caja cuadrada" : "Cierre guardado");
    });
  }

  const rows: [string, number][] = [
    ["Fondo inicial", openingCash],
    ["+ Ventas en efectivo", cashSales],
    ...(cashAbonos > 0 ? [["+ Abonos en efectivo", cashAbonos] as [string, number]] : []),
    ...(cashExpenses > 0 ? [["− Gastos pagados de la caja", -cashExpenses] as [string, number]] : []),
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div>
          <h2 className="font-semibold">Cerrar el día</h2>
          <p className="text-sm text-muted-foreground">Cuenta el efectivo de la caja: córdobas y, si hay, dólares.</p>
        </div>

        <dl className="space-y-1 rounded-lg bg-muted/50 px-4 py-3 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="tabular-nums">{value < 0 ? `−${fmt(-value)}` : fmt(value)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-3 border-t pt-1 font-semibold">
            <dt>Debe haber en caja</dt>
            <dd className="tabular-nums">{fmt(expected)}</dd>
          </div>
        </dl>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="counted_nio">Córdobas contados</Label>
            <Input id="counted_nio" inputMode="decimal" placeholder="0.00" value={nio} autoComplete="off"
              onChange={(e) => setNio(e.target.value)} aria-invalid={Number.isNaN(nioNum)}
              className="h-12 text-lg font-semibold tabular-nums" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="counted_usd">Dólares contados <span className="font-normal text-muted-foreground">(si hay)</span></Label>
            <Input id="counted_usd" inputMode="decimal" placeholder="0.00" value={usd} autoComplete="off"
              onChange={(e) => setUsd(e.target.value)} aria-invalid={Number.isNaN(usdNum)} aria-describedby="usd-help"
              className="h-12 text-lg font-semibold tabular-nums" />
            <p id="usd-help" className="text-xs text-muted-foreground">
              A {c(rate)} por dólar{usdNum ? ` = ${c(Math.round(usdNum * rate * 100) / 100)}` : ""}. La tasa se cambia en Configuración → General.
            </p>
          </div>
        </div>
        {invalid && <p role="alert" className="text-sm text-destructive">Revisa los montos: solo números.</p>}

        {hasInput && (
          <div key={result} aria-live="polite" className={cn(
            "flex items-center justify-between gap-3 rounded-xl border-2 p-4 animate-in fade-in zoom-in-95 duration-200",
            result === "cuadrada"
              ? "border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30"
              : "border-destructive/50 bg-destructive/5",
          )}>
            <div>
              <p className={cn("font-semibold", result === "cuadrada" ? "text-emerald-700 dark:text-emerald-400" : "text-destructive")}>
                {result === "cuadrada" ? "Caja cuadrada" : result === "sobrante" ? "Sobra dinero en la caja" : "Falta dinero en la caja"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Debe haber {fmt(expected)} · Contaste {fmt(counted)}
              </p>
            </div>
            {result !== "cuadrada" && (
              <p className="text-xl font-bold tabular-nums text-destructive">
                {difference > 0 ? "+" : "−"}{fmt(Math.abs(difference))}
              </p>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="notes">
            {hasInput && result !== "cuadrada" ? "¿Por qué no cuadra?" : "Nota"}{" "}
            <span className="font-normal text-muted-foreground">(opcional)</span>
          </Label>
          <Textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500}
            placeholder="Ej. se dio mal un vuelto, se sacó para el gas" />
        </div>
      </section>

      <Button type="submit" variant="cta" className="h-11 w-full font-semibold" disabled={pending || !hasInput}>
        {pending ? "Guardando…" : existing ? "Actualizar cierre" : "Guardar cierre"}
      </Button>
    </form>
  );
}
