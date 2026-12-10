import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import EmptyState from "@/components/empty-state";
import DeliveryForm from "@/components/entregas/delivery-form";
import { requireModule } from "@/lib/require-module";
import { brandProducts } from "@/lib/deliveries-server";
import { pageTitle } from "@/lib/brand";

export const metadata = { title: pageTitle("Anotar entrega") };

interface Props { searchParams: Promise<{ marca?: string }> }

/** The store writes down a delivery for a brand that doesn't use its portal. */
export default async function NuevaEntregaPage({ searchParams }: Props) {
  await requireModule("brands");
  const { marca } = await searchParams;
  const supabase = await createClient();
  const { data: brands } = await supabase.from("brands").select("id, name").eq("active", true).order("name");
  const brand = (brands ?? []).find((b) => b.id === marca);
  const products = brand ? await brandProducts(supabase, brand.id) : [];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link href={brand ? "/entregas/nueva" : "/entregas"} className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeftIcon className="size-4" aria-hidden /> {brand ? "Elegir otra marca" : "Entregas"}
        </Link>
        <h1 className="text-2xl font-bold break-words">{brand ? `Entrega de ${brand.name}` : "¿De qué marca es la entrega?"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {brand
            ? "Anota lo que trae la marca. Después la revisas y la confirmas para sumarla al inventario."
            : "Para las marcas que no usan su portal: anotas tú lo que traen."}
        </p>
      </div>

      {brand ? (
        <DeliveryForm mode="create" brandId={brand.id} products={products} doneHref="/entregas" />
      ) : !brands?.length ? (
        <EmptyState icon="store" title="Aún no tienes marcas activas"
          description="Agrega la marca en Marcas y vuelve para anotar su entrega."
          action={<Link href="/marcas" className="font-medium text-primary underline-offset-4 hover:underline">Ir a Marcas</Link>} />
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {brands.map((b) => (
            <li key={b.id}>
              <Link href={`/entregas/nueva?marca=${b.id}`} className="flex min-h-12 items-center justify-between gap-3 px-4 py-3 hover:bg-muted/50">
                <span className="font-medium break-words">{b.name}</span>
                <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
