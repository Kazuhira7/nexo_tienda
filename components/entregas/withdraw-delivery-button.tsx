"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { withdrawDelivery } from "@/lib/delivery-actions";

/** The brand takes back a delivery the store hasn't confirmed yet. */
export default function WithdrawDeliveryButton({ id, number }: { id: string; number: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function withdraw() {
    start(async () => {
      const res = await withdrawDelivery(id);
      if ("error" in res) { toast.error(res.error); return; }
      toast.success(`Entrega #${number} retirada`);
      router.push("/mis-entregas");
      router.refresh();
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button type="button" variant="ghost" className="h-11 text-muted-foreground hover:text-destructive" disabled={pending} />}>
        Retirar esta entrega
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Retirar la entrega #{number}?</AlertDialogTitle>
          <AlertDialogDescription>
            La tienda ya no la verá para revisar. Si después llevas la mercadería, anota una entrega nueva.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>No retirar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={withdraw}>Retirar entrega</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
