"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import type { MoneyFormat } from "@/components/liquidaciones/breakdown";
import { markSettlementPaid } from "@/app/(owner)/liquidaciones/actions";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { SettlementPayments } from "@/lib/settlement";

type Method = "cash" | "pos" | "transfer";

const METHODS: { value: Method; label: string }[] = [
  { value: "cash",     label: "Efectivo" },
  { value: "pos",      label: "POS" },
  { value: "transfer", label: "Transferencia" },
];

interface Props {
  settlementId: string;
  brandName:    string;
  periodLabel:  string;
  /** From the saved settlement (settlementPayments in lib/settlement). */
  pay:          SettlementPayments;
  fee:          number;
  /** Commission of the saved settlement; 0 when the business doesn't charge one. */
  commission?:  number;
  /** Card terminal fee passed on to the brand in the saved settlement. */
  cardFee?:     number;
  money:        MoneyFormat;
  /** Today in the business's time zone (YYYY-MM-DD). */
  today:        string;
}

export default function MarkPaidButton({ settlementId, brandName, periodLabel, pay, fee, commission = 0, cardFee = 0, money, today }: Props) {
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<Method | null>(null);
  const [date, setDate] = useState(today);
  const [pending, startTransition] = useTransition();
  const fmt = (n: number) => formatMoney(n, money.currency, money.exchangeRate);
  const needsMethod = pay.payout > 0;

  function openDialog() {
    setMethod(null);
    setDate(today);
    setOpen(true);
  }

  function confirm() {
    if (needsMethod && !method) {
      toast.error("Elige cómo le pagas a la marca.");
      return;
    }
    startTransition(async () => {
      const result = await markSettlementPaid(settlementId, needsMethod ? method : null, date);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(`Pago a ${brandName} registrado`);
      setOpen(false);
    });
  }

  return (
    <>
      <Button variant="cta" className="h-11 px-4" onClick={openDialog}>
        Marcar pagada
      </Button>
      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pagar a {brandName}</DialogTitle>
            <DialogDescription>{periodLabel}</DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border bg-muted/50 px-4 py-3">
            <p className="text-sm text-muted-foreground">Le entregas</p>
            <p className="text-3xl font-bold tabular-nums">{fmt(pay.cash)}</p>
          </div>

          <dl className="space-y-1.5 text-sm tabular-nums">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{commission > 0 && cardFee > 0 ? "Ventas menos comisiones" : commission > 0 ? "Ventas menos comisión" : cardFee > 0 ? "Ventas menos comisión POS" : "Ventas"}</dt>
              <dd className="font-medium">{fmt(pay.payout)}</dd>
            </div>
            {fee > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Mensualidad descontada</dt>
                <dd className="font-medium">−{fmt(pay.feeDiscounted)}</dd>
              </div>
            )}
          </dl>

          {pay.brandOwes > 0 && (
            <p className="text-sm text-amber-700 dark:text-amber-400">
              La mensualidad ({fmt(fee)}) es mayor que lo que le toca. Solo se descuentan {fmt(pay.feeDiscounted)} y
              la marca te queda debiendo {fmt(pay.brandOwes)}. Cuando te lo pague, regístralo en su estado de cuenta.
            </p>
          )}

          {needsMethod ? (
            <div className="space-y-1.5">
              <Label id="metodo-liquidacion">¿Cómo le pagas?</Label>
              <div role="radiogroup" aria-labelledby="metodo-liquidacion" className="grid grid-cols-3 gap-2">
                {METHODS.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    role="radio"
                    aria-checked={method === m.value}
                    onClick={() => setMethod(m.value)}
                    className={cn(
                      "min-h-11 rounded-lg border-2 px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      method === m.value ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No hay dinero que entregar en este periodo. Se cierra la liquidación y la mensualidad queda pendiente.
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="fecha-pago">Fecha del pago</Label>
            <Input
              id="fecha-pago"
              type="date"
              className="h-11"
              value={date}
              max={today}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" className="h-11" disabled={pending} onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="cta"
              className="h-11"
              disabled={pending || (needsMethod && !method) || !date}
              onClick={confirm}
            >
              {pending
                ? "Guardando…"
                : !needsMethod ? "Cerrar liquidación"
                : pay.cash > 0 ? `Registrar pago de ${fmt(pay.cash)}` : "Registrar pago"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
