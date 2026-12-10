import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeftIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import DeliveryForm from "@/components/entregas/delivery-form";
import DeliveryDetail from "@/components/entregas/delivery-detail";
import { getMoney } from "@/lib/get-currency";
import { getOrgContext } from "@/lib/org-context";
import { requireModule } from "@/lib/require-module";
import { brandProducts, editableLines, getDelivery } from "@/lib/deliveries-server";
import { pageTitle } from "@/lib/brand";

export const metadata = { title: pageTitle("Revisar entrega") };

interface Props { params: Promise<{ id: string }> }

/** The store checks a delivery against the merchandise: fixes code, price or pieces, then confirms or returns it. */
export default async function EntregaPage({ params }: Props) {
  await requireModule("brands");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const fmt = await getMoney();
  const { timezone } = await getOrgContext();
  const supabase = await createClient();
  const { delivery: d, failed } = await getDelivery(supabase, id);
  if (!d && !failed) notFound();

  const back = (
    <Link href="/entregas" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ChevronLeftIcon className="size-4" aria-hidden /> Entregas
    </Link>
  );
  if (!d) {
    return (
      <div className="space-y-4">{back}
        <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm">
          <p className="font-medium">No pudimos cargar la entrega.</p>
          <p className="mt-0.5 text-muted-foreground">Revisa tu conexión y recarga la página.</p>
        </div>
      </div>
    );
  }
  const reviewing = d.status === "pending";
  const products = reviewing ? await brandProducts(supabase, d.brand_id) : [];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        {back}
        <h1 className="text-2xl font-bold break-words">Entrega #{d.number} · {d.brandName}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {reviewing
            ? "Compara cada producto con lo que llegó. Corrige el código, el precio o las piezas si vienen mal, y confirma."
            : d.status === "returned"
              ? "La devolviste a la marca. Cuando la corrija, vuelve a aparecer para revisar."
              : d.status === "withdrawn" ? "La marca retiró esta entrega." : "Ya está en el inventario."}
        </p>
      </div>

      {reviewing ? (
        <>
          {d.note && <p className="rounded-xl border bg-card px-4 py-3 text-sm break-words"><span className="font-medium">Nota de la marca:</span> {d.note}</p>}
          <DeliveryForm mode="review" deliveryId={d.id} products={products} initial={editableLines(d.lines, true)} doneHref="/entregas" />
        </>
      ) : (
        <DeliveryDetail d={d} fmt={fmt} timezone={timezone} />
      )}
    </div>
  );
}
