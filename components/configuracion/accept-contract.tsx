"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { acceptContract } from "@/app/(owner)/configuracion/contract-actions";

export default function AcceptContract() {
  const [checked, setChecked] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <div className="space-y-3 rounded-lg border bg-card p-5">
      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-[var(--color-primary)]" />
        <span>Leí y acepto este Contrato de Prestación de Servicios, los Términos y Condiciones y la Política de Privacidad, en nombre de mi negocio.</span>
      </label>
      <Button variant="cta" className="h-10 px-5" disabled={!checked || pending}
        onClick={() => start(async () => {
          const r = await acceptContract();
          if (r.error) { toast.error(r.error); return; }
          toast.success("Contrato aceptado");
          router.push("/configuracion/suscripcion");
        })}>
        {pending ? "Registrando…" : "Aceptar contrato"}
      </Button>
      <p className="text-xs text-muted-foreground">Se guarda la fecha, la hora, la versión del contrato y tu usuario.</p>
    </div>
  );
}
