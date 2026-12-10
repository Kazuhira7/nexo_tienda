import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeftIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import DeliveryForm from "@/components/entregas/delivery-form";
import DeliveryDetail from "@/components/entregas/delivery-detail";
import WithdrawDeliveryButton from "@/components/entregas/withdraw-delivery-button";
import { getMoney } from "@/lib/get-currency";
import { getOrgContext } from "@/lib/org-context";
import { brandProducts, editableLines, getDelivery } from "@/lib/deliveries-server";

interface Props { params: Promise<{ id: string }> }

export default async function MiEntregaPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const fmt = await getMoney();
  const { timezone } = await getOrgContext();
  const supabase = await createClient();
  const { delivery: d, failed } = await getDelivery(supabase, id);
  if (!d && !failed) notFound();

  const back = (
    <Link href="/mis-entregas" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ChevronLeftIcon className="size-4" aria-hidden /> Mis entregas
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
  const editable = d.status === "pending" || d.status === "returned";
  const products = editable ? await brandProducts(supabase, d.brand_id) : [];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        {back}
        <h1 className="text-2xl font-bold">Entrega #{d.number}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {d.status === "pending" ? "La tienda la revisa cuando recibe la mercadería. Mientras tanto puedes corregirla."
            : d.status === "returned" ? "La tienda te pide corregir algo. Cámbialo y envíala de nuevo."
            : d.status === "withdrawn" ? "Retiraste esta entrega."
            : "La tienda la recibió y ya está en tu inventario."}
        </p>
      </div>

      {d.status === "returned" && d.review_note && (
        <p role="status" className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm break-words">
          <span className="font-medium">La tienda dice:</span> {d.review_note}
        </p>
      )}

      {editable ? (
        <>
          <DeliveryForm mode="edit" deliveryId={d.id} products={products} initial={editableLines(d.lines, false)}
            initialNote={d.note ?? ""} doneHref="/mis-entregas" />
          <WithdrawDeliveryButton id={d.id} number={d.number} />
        </>
      ) : (
        <DeliveryDetail d={d} fmt={fmt} timezone={timezone} />
      )}
    </div>
  );
}
