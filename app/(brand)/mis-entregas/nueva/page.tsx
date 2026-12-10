import Link from "next/link";
import { ChevronLeftIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import DeliveryForm from "@/components/entregas/delivery-form";
import { currentBrandId } from "@/lib/brand-session";
import { brandProducts } from "@/lib/deliveries-server";

export default async function NuevaEntregaMarcaPage() {
  const brandId = await currentBrandId();
  if (!brandId) return <p className="text-muted-foreground">Tu usuario no tiene una marca asignada. Pídele a la tienda que la revise.</p>;
  const supabase = await createClient();
  const products = await brandProducts(supabase, brandId);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link href="/mis-entregas" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeftIcon className="size-4" aria-hidden /> Mis entregas
        </Link>
        <h1 className="text-2xl font-bold">Nueva entrega</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Revisa que el código y el precio de cada producto sean los correctos: así se venden en la tienda.
        </p>
      </div>
      <DeliveryForm mode="create" products={products} doneHref="/mis-entregas" />
    </div>
  );
}
