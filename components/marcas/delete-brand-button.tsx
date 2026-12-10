"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteBrand } from "@/app/(owner)/marcas/actions";

/** «Eliminar» a brand that never sold: asks first, says what goes with it, and the server refuses if it has sales. */
export default function DeleteBrandButton({ id, name, outline }: { id: string; name: string; outline?: boolean }) {
  const [pending, start] = useTransition();

  function handleDelete() {
    start(async () => {
      const result = await deleteBrand(id);
      if (result.error) toast.error(result.error, { duration: 9000 });
      else toast.success(`Marca «${name}» eliminada`);
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button variant={outline ? "outline" : "ghost"} size="sm" disabled={pending}
          className="text-muted-foreground hover:text-destructive" />}>
        Eliminar
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar la marca {name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Se borran también sus productos, su inventario y sus movimientos. No se puede deshacer.
            Si ya vendió algo no se elimina: apágala con el interruptor «Activa».
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleDelete}>Eliminar marca</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
