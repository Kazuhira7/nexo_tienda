import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import EmptyState from "@/components/empty-state";
import DeliveryList from "@/components/entregas/delivery-list";
import { getMoney } from "@/lib/get-currency";
import { getOrgContext } from "@/lib/org-context";
import { currentBrandId } from "@/lib/brand-session";
import { listDeliveries } from "@/lib/deliveries-server";
import { cn } from "@/lib/utils";

export default async function MisEntregasPage() {
  const brandId = await currentBrandId();
  if (!brandId) return <p className="text-muted-foreground">Tu usuario no tiene una marca asignada. Pídele a la tienda que la revise.</p>;
  const fmt = await getMoney();
  const { timezone } = await getOrgContext();
  const supabase = await createClient();
  const { rows, failed } = await listDeliveries(supabase, { brandId });
  const toFix = rows.filter((d) => d.status === "returned").length;

  const newButton = (label: string) => (
    <Link href="/mis-entregas/nueva" className={cn(buttonVariants({ variant: "cta" }), "h-11 gap-1.5 px-4")}>
      <PlusIcon className="size-4" aria-hidden /> {label}
    </Link>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mis entregas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {toFix > 0
              ? `La tienda te devolvió ${toFix === 1 ? "una entrega" : `${toFix} entregas`} para corregir.`
              : "Anota lo que llevas a la tienda. Al recibirlo, la tienda lo revisa y lo suma a tu inventario."}
          </p>
        </div>
        {newButton("Anotar nueva entrega")}
      </div>

      {failed ? (
        <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm">
          <p className="font-medium">No pudimos cargar tus entregas.</p>
          <p className="mt-0.5 text-muted-foreground">Revisa tu conexión y recarga la página.</p>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState icon="box" title="Aún no has anotado entregas"
          description="Antes de llevar mercadería, anota cada producto con su código, precio y piezas. Así la tienda la revisa rápido y no hay errores."
          action={newButton("Anotar mi primera entrega")} />
      ) : (
        <DeliveryList rows={rows} hrefBase="/mis-entregas" showBrand={false} fmt={fmt} timezone={timezone} />
      )}
    </div>
  );
}
