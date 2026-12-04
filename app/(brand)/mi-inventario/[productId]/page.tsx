import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeftIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { KardexTable } from "@/components/inventario/kardex-table";

interface Props {
  params: Promise<{ productId: string }>;
}

const SHOWN = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The brand sees the kardex of its own products (read only): what it brought, what sold, what it took back.
export default async function MiKardexPage({ params }: Props) {
  const { productId } = await params;
  if (!UUID.test(productId)) notFound();
  const { timezone } = await getOrgContext();
  const supabase = await createClient();

  const [{ data: product }, { data: rows }] = await Promise.all([
    supabase.from("products").select("id, code, name, stock_quantity").eq("id", productId).maybeSingle(),
    supabase.from("inventory_movements")
      .select("id, kind, quantity, balance, unit_cost, note, created_at, sale_id, sales(sale_number)")
      .eq("product_id", productId)
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .limit(SHOWN + 1),
  ]);
  if (!product) notFound();

  const moves = (rows ?? []).slice(0, SHOWN).map((m) => ({
    id: m.id, kind: m.kind, quantity: m.quantity, balance: m.balance,
    unit_cost: m.unit_cost === null ? null : Number(m.unit_cost),
    note: m.note, created_at: m.created_at, sale_id: m.sale_id,
    sale_number: (m.sales as { sale_number: number } | null)?.sale_number ?? null,
  }));

  return (
    <div className="space-y-6">
      <Link href="/mi-inventario" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeftIcon className="size-4" aria-hidden /> Mi inventario
      </Link>
      <div className="space-y-1">
        <p className="font-mono text-sm text-muted-foreground">{product.code}</p>
        <h1 className="text-2xl font-bold text-balance">{product.name}</h1>
        <p className="text-sm text-muted-foreground">
          Hay <strong className="text-foreground tabular-nums">{product.stock_quantity}</strong> en la tienda.
          {(rows?.length ?? 0) > SHOWN && ` Mostramos los últimos ${SHOWN} movimientos.`}
        </p>
      </div>
      <KardexTable moves={moves} useBrands timezone={timezone} linkSales={false} />
    </div>
  );
}
