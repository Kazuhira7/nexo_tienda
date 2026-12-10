"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMoney } from "@/components/org-provider";
import { confirmDelivery, returnDelivery } from "@/lib/delivery-actions";
import { deliveryProblem, type DeliveryLine } from "@/lib/deliveries";

interface Props {
  deliveryId: string;
  lines:      DeliveryLine[];
  totals:     { pieces: number; value: number };
  onError:    (msg: string | null) => void;
  doneHref:   string;
}

/** The store's two answers: confirm what it received (stock goes up) or send it back with what to fix. */
export default function DeliveryReviewActions({ deliveryId, lines, totals, onError, doneHref }: Props) {
  const fmt = useMoney();
  const router = useRouter();
  const [returning, setReturning] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();

  function confirm() {
    const problem = deliveryProblem(lines);
    if (problem) { onError(problem); return; }
    start(async () => {
      const res = await confirmDelivery(deliveryId, lines, "");
      if ("error" in res) { onError(res.error); return; }
      toast.success(`Entrega recibida: ${res.success} ${res.success === 1 ? "producto sumado" : "productos sumados"} al inventario`);
      router.push(doneHref);
      router.refresh();
    });
  }

  function sendBack() {
    if (!reason.trim()) { onError("Escribe qué debe corregir la marca."); return; }
    start(async () => {
      const res = await returnDelivery(deliveryId, reason);
      if ("error" in res) { onError(res.error); return; }
      toast.success("Entrega devuelta a la marca con tu nota");
      router.push(doneHref);
      router.refresh();
    });
  }

  if (returning) {
    return (
      <div className="space-y-2 rounded-xl border p-3">
        <Label htmlFor="return-reason">¿Qué debe corregir la marca?</Label>
        <Textarea id="return-reason" value={reason} maxLength={300} rows={3} autoFocus
          onChange={(e) => { setReason(e.target.value); onError(null); }}
          placeholder="Ej. Los precios de las faldas vienen cambiados con los de las blusas" />
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="outline" className="h-11" onClick={() => setReturning(false)} disabled={pending}>Volver a revisar</Button>
          <Button type="button" variant="destructive" className="h-11" onClick={sendBack} disabled={pending}>
            {pending ? "Devolviendo…" : "Devolver a la marca"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap">
      <Button type="button" variant="outline" className="h-12" onClick={() => setReturning(true)} disabled={pending}>
        Devolver a la marca
      </Button>
      <AlertDialog>
        <AlertDialogTrigger render={<Button type="button" variant="cta" className="h-12 sm:px-6" disabled={pending || !lines.length} />}>
          {pending ? "Confirmando…" : "Confirmar y sumar al inventario"}
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Recibiste todo como está en la lista?</AlertDialogTitle>
            <AlertDialogDescription>
              Se suman {totals.pieces} {totals.pieces === 1 ? "pieza" : "piezas"} ({fmt(totals.value)} a precio de venta) al
              inventario de la marca, con los códigos y precios que corregiste. La marca ve qué cambiaste.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Seguir revisando</AlertDialogCancel>
            <AlertDialogAction onClick={confirm}>Confirmar entrega</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
