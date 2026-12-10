import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import EmptyState from "@/components/empty-state";
import DeliveryList from "@/components/entregas/delivery-list";
import { getMoney } from "@/lib/get-currency";
import { getOrgContext } from "@/lib/org-context";
import { requireModule } from "@/lib/require-module";
import { listDeliveries } from "@/lib/deliveries-server";
import { pageTitle } from "@/lib/brand";
import { cn } from "@/lib/utils";

export const metadata = { title: pageTitle("Entregas") };

export default async function EntregasPage() {
  await requireModule("brands");
  const fmt = await getMoney();
  const { timezone } = await getOrgContext();
  const supabase = await createClient();
  const { rows, failed } = await listDeliveries(supabase);
  const pending = rows.filter((d) => d.status === "pending").length;

  const newButton = (label: string) => (
    <Link href="/entregas/nueva" className={cn(buttonVariants({ variant: "cta" }), "h-11 gap-1.5 px-4")}>
      <PlusIcon className="size-4" aria-hidden /> {label}
    </Link>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Entregas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {pending > 0
              ? `${pending} ${pending === 1 ? "entrega espera" : "entregas esperan"} que la revises al recibir la mercadería.`
              : "La mercadería que traen las marcas. Nada entra al inventario hasta que la confirmas."}
          </p>
        </div>
        {newButton("Anotar entrega de una marca")}
      </div>

      {failed ? (
        <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm">
          <p className="font-medium">No pudimos cargar las entregas.</p>
          <p className="mt-0.5 text-muted-foreground">Revisa tu conexión y recarga la página.</p>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon="box"
          title="Todavía no hay entregas"
          description="Las marcas anotan desde su portal lo que traen (código, precio y piezas). Tú lo revisas al recibirlo y lo confirmas. Si una marca no usa el portal, anótala tú."
          action={newButton("Anotar la primera entrega")}
        />
      ) : (
        <DeliveryList rows={rows} hrefBase="/entregas" showBrand fmt={fmt} timezone={timezone} />
      )}
    </div>
  );
}
