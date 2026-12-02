"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import Breakdown, { type MoneyFormat } from "@/components/liquidaciones/breakdown";
import { createSettlement } from "@/app/(owner)/liquidaciones/actions";
import { formatMoney } from "@/lib/money";
import type { SettlementBreakdown } from "@/lib/settlement";

interface Props {
  brandId:        string;
  brandName:      string;
  periodStart:    string;
  periodEnd:      string;
  periodLabel:    string;
  /** Preview with today's data; the server recomputes it when saving. */
  preview:        SettlementBreakdown;
  money:          MoneyFormat;
  showCommission: boolean;
  showFee:        boolean;
  /** Settling again a pending settlement whose numbers changed. */
  redo?:          boolean;
}

export default function LiquidarButton({
  brandId, brandName, periodStart, periodEnd, periodLabel, preview, money, showCommission, showFee, redo = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const fmt = (n: number) => formatMoney(n, money.currency, money.exchangeRate);

  function confirm() {
    startTransition(async () => {
      const result = await createSettlement(brandId, periodStart, periodEnd);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(`Liquidación de ${brandName} guardada`);
      setOpen(false);
    });
  }

  return (
    <>
      <Button variant={redo ? "outline" : "cta"} className="h-11 px-4" onClick={() => setOpen(true)}>
        {redo ? "Volver a liquidar" : "Liquidar"}
      </Button>
      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{redo ? "Volver a liquidar" : "Liquidar"} {brandName}</DialogTitle>
            <DialogDescription>{periodLabel}</DialogDescription>
          </DialogHeader>

          <Breakdown b={preview} money={money} showCommission={showCommission} showFee={showFee} layout="rows" />

          {preview.net < 0 && (
            <p className="text-sm text-amber-700 dark:text-amber-400">
              La mensualidad es mayor que lo que le toca por sus ventas. Al pagar, se descuenta lo que alcance
              y la marca queda debiendo {fmt(-preview.net)} de mensualidad.
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            Los montos quedan guardados así. Si cambian las ventas antes de pagarla, puedes volver a liquidar.
          </p>

          <DialogFooter>
            <Button variant="outline" className="h-11" disabled={pending} onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button variant="cta" className="h-11" disabled={pending} onClick={confirm}>
              {pending ? "Guardando…" : "Confirmar liquidación"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
