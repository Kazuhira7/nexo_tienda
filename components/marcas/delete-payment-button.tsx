"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Trash2Icon } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteBrandPayment } from "@/app/(owner)/marcas/[brandId]/actions";

// Deleting a manual movement asks first, in ventti's own dialog (not the browser's confirm()).
export default function DeletePaymentButton({ id, brandId }: { id: string; brandId: string }) {
  const [pending, start] = useTransition();

  function handleDelete() {
    start(async () => {
      const result = await deleteBrandPayment(id, brandId);
      if (result.error) toast.error(result.error);
      else toast.success("Movimiento eliminado");
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button variant="ghost" size="icon" disabled={pending} aria-label="Eliminar movimiento"
          className="size-11 text-muted-foreground hover:text-destructive" />}>
        <Trash2Icon className="size-4" />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar este movimiento?</AlertDialogTitle>
          <AlertDialogDescription>
            Se quita del estado de cuenta de la marca y cambia su saldo. No se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleDelete}>Eliminar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
