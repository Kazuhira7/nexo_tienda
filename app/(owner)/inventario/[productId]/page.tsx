import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeftIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { requireModule } from "@/lib/require-module";
import { getMoney } from "@/lib/get-currency";
import { Button } from "@/components/ui/button";
import MoveDialog from "@/components/inventario/move-dialog";
import { KardexDownload } from "@/components/inventario/kardex-download";
import { KardexTable } from "@/components/inventario/kardex-table";
import type { KardexMove } from "@/lib/kardex";

interface Props {
  params: Promise<{ productId: string }>;
}

const SHOWN = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Kardex of one product: every entrada, venta, ajuste and retiro with the balance after it.
export default async function KardexPage({ params }: Props) {
  await requireModule("inventory");
  const { productId } = await params;
  if (!UUID.test(productId)) notFound();
  const { timezone, modules } = await getOrgContext();
  const useBrands = modules.includes("brands");
  const fmt = await getMoney();
  const supabase = await createClient();

  const [{ data: product }, { data: rows }] = await Promise.all([
    supabase.from("products")
      .select("id, code, name, price, cost, stock_quantity, low_stock_threshold, active, brands(name)")
      .eq("id", productId).maybeSingle(),
    supabase.from("inventory_movements")
      .select("id, kind, quantity, balance, unit_cost, note, created_at, sale_id, sales(sale_number)")
      .eq("product_id", productId)
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .limit(SHOWN + 1),
  ]);
  if (!product) notFound();

  const moves = (rows ?? []).slice(0, SHOWN).map((m) => ({
    id:          m.id,
    kind:        m.kind,
    quantity:    m.quantity,
    balance:     m.balance,
    unit_cost:   m.unit_cost === null ? null : Number(m.unit_cost),
    note:        m.note,
    created_at:  m.created_at,
    sale_id:     m.sale_id,
    sale_number: (m.sales as { sale_number: number } | null)?.sale_number ?? null,
  })) satisfies (KardexMove & { id: string; sale_id: string | null })[];
  const more = (rows?.length ?? 0) > SHOWN;

  const brand = (product.brands as { name: string } | null)?.name ?? null;
  const isLow = product.active && product.stock_quantity <= product.low_stock_threshold;
  const cost = product.cost === null ? null : Number(product.cost);
  const stats = [
    { label: "Existencias", value: String(product.stock_quantity), tone: isLow ? "text-destructive" : "" },
    { label: "Precio de venta", value: fmt(Number(product.price)) },
    ...(cost !== null && !useBrands ? [
      { label: "Costo promedio", value: fmt(cost) },
      { label: "Valor al costo", value: fmt(cost * Math.max(product.stock_quantity, 0)) },
    ] : [
      { label: "Valor a precio de venta", value: fmt(Number(product.price) * Math.max(product.stock_quantity, 0)) },
    ]),
  ];

  const move = (kind: "entrada" | "ajuste" | "retiro", label: string, variant: "cta" | "outline") => (
    <MoveDialog productId={product.id} productName={product.name} currentStock={product.stock_quantity}
      useBrands={useBrands} defaultKind={kind}
      trigger={<Button variant={variant} className="h-11 flex-1 sm:flex-none">{label}</Button>} />
  );

  return (
    <div className="space-y-6">
      <Link href="/inventario" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeftIcon className="size-4" aria-hidden /> Inventario
      </Link>

      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">
          <span className="font-mono">{product.code}</span>
          {brand && <> · {brand}</>}
          {!product.active && <> · inactivo</>}
        </p>
        <h1 className="text-2xl font-bold text-balance">{product.name}</h1>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} className={`rounded-xl border bg-card p-4 ${
            i === stats.length - 1 && stats.length % 2 === 1 ? "col-span-2 sm:col-span-1" : ""}`}>
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className={`mt-1 text-xl font-semibold tabular-nums ${s.tone ?? ""}`}>{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap gap-2">
        {move("entrada", useBrands ? "Entrada de la marca" : "Entrada", "cta")}
        {move("ajuste", "Ajuste", "outline")}
        {move("retiro", useBrands ? "Retiro de la marca" : "Retiro", "outline")}
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-semibold">Kardex</h2>
            <p className="text-sm text-muted-foreground">
              {more ? `Los últimos ${SHOWN} movimientos. El Excel trae todos.` : "Cada entrada y salida, con lo que quedó después."}
            </p>
          </div>
          {moves.length > 0 && <KardexDownload productId={product.id} />}
        </div>
        <KardexTable moves={moves} useBrands={useBrands} timezone={timezone} />
      </section>
    </div>
  );
}
