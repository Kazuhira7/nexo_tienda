"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cancelAbono } from "@/app/(owner)/creditos/actions";

/** Anula un abono registrado por error: el cliente vuelve a deber ese monto. */
export default function CancelAbono({ paymentId, customerId, label }: { paymentId: string; customerId: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger className="inline-flex min-h-11 items-center rounded-md px-3 text-sm text-muted-foreground hover:bg-muted hover:text-destructive">
        Anular
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Anular este abono?</AlertDialogTitle>
          <AlertDialogDescription>
            {label}. El cliente vuelve a deber ese monto. Si fue en efectivo y la caja de ese día ya se cerró, el cierre no cambia.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={pending}
            onClick={() => start(async () => {
              const res = await cancelAbono(paymentId, customerId);
              if ("error" in res) toast.error(res.error);
              else toast.success("Abono anulado");
            })}>
            Anular abono
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
