"use client";

import { cloneElement, isValidElement, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createBrand, updateBrand } from "@/app/(owner)/marcas/actions";
import type { Database } from "@/types/database";

type Brand = Database["public"]["Tables"]["brands"]["Row"];

interface Props {
  brand?: Brand;
  trigger: React.ReactNode;
}

export default function BrandDialog({ brand, trigger }: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = brand
        ? await updateBrand(brand.id, formData)
        : await createBrand(formData);

      if (result.error) {
        setError(result.error);
        toast.error(result.error);
      } else {
        setOpen(false);
        toast.success(brand ? "Marca actualizada" : "Marca creada");
      }
    });
  }

  const triggerEl = isValidElement(trigger)
    ? cloneElement(trigger as React.ReactElement<{ onClick?: () => void }>, {
        onClick: () => setOpen(true),
      })
    : trigger;

  return (
    <>
      {triggerEl}
      <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {brand ? "Editar marca" : "Nueva marca"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nombre de la marca *</Label>
            <Input
              id="name"
              name="name"
              defaultValue={brand?.name}
              placeholder="Ej. Glam Express"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="contact_name">Contacto</Label>
              <Input
                id="contact_name"
                name="contact_name"
                defaultValue={brand?.contact_name ?? ""}
                placeholder="Nombre"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Teléfono</Label>
              <Input
                id="phone"
                name="phone"
                defaultValue={brand?.phone ?? ""}
                placeholder="8888-0000"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Correo</Label>
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={brand?.email ?? ""}
              placeholder="marca@correo.com"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="space_fee">Mensualidad (C$)</Label>
              <Input
                id="space_fee"
                name="space_fee"
                type="number"
                min="0"
                step="0.01"
                defaultValue={brand?.space_fee ?? 0}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="commission_rate">Comisión (%)</Label>
              <Input
                id="commission_rate"
                name="commission_rate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                defaultValue={brand?.commission_rate ?? 0}
                placeholder="0.00"
              />
            </div>
          </div>

          {/* One monthly fee per brand, charged on its own day (some on the 1st, some on the 15th) */}
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium">La mensualidad se cobra el</legend>
            <div className="grid grid-cols-2 gap-2">
              {([1, 15] as const).map((d) => (
                <label key={d}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                  <input type="radio" name="fee_day" value={d} defaultChecked={(brand?.fee_day ?? 1) === d}
                    className="size-4 accent-[var(--primary)]" />
                  <span>
                    <span className="block font-semibold">Día {d}</span>
                    <span className="block text-xs text-muted-foreground">
                      {d === 15 ? "Va en la liquidación del 1 al 15" : "Va en la liquidación del 16 al fin de mes"}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Some brands prefer to deposit or transfer their monthly fee instead of having it discounted */}
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium">¿Cómo paga su mensualidad?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {([
                ["discount", "Se descuenta de sus ventas", "Al liquidar le entregas lo vendido menos la mensualidad"],
                ["separate", "La paga aparte", "Deposita o transfiere; al liquidar le entregas todo lo vendido"],
              ] as const).map(([mode, title, hint]) => (
                <label key={mode}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                  <input type="radio" name="fee_mode" value={mode} defaultChecked={(brand?.fee_mode ?? "discount") === mode}
                    className="size-4 accent-[var(--primary)]" />
                  <span>
                    <span className="block font-semibold">{title}</span>
                    <span className="block text-xs text-muted-foreground">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={pending}
              variant="cta"
            >
              {pending ? "Guardando…" : "Guardar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
    </>
  );
}
