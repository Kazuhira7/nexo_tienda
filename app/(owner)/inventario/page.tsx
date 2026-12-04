import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import ProductDialog from "@/components/inventario/product-dialog";
import ToggleProductActive from "@/components/inventario/toggle-active";
import Link from "next/link";
import MoveDialog from "@/components/inventario/move-dialog";
import EmptyState from "@/components/empty-state";
import { InventoryExport } from "@/components/importar/inventory-export";
import { DishThumb } from "@/components/dish-thumb";
import { getMoney } from "@/lib/get-currency";
import { getOrgContext } from "@/lib/org-context";

export default async function InventarioPage() {
  const fmt = await getMoney();
  const supabase = await createClient();
  const { modules } = await getOrgContext();
  const useBrands = modules.includes("brands");
  const [{ data: products }, { data: brands }] = await Promise.all([
    supabase.from("products").select("*, brands(name)").order("name"),
    useBrands
      ? supabase.from("brands").select("id, name").eq("active", true).order("name")
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);

  const lowCount = products?.filter(p => p.active && p.stock_quantity <= p.low_stock_threshold).length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{products?.length ?? 0} productos</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {lowCount > 0 && <span className="text-destructive font-medium">{lowCount} con stock bajo · </span>}
            Inventario completo del negocio
          </p>
        </div>
        <ProductDialog brands={brands ?? []} useBrands={useBrands}
          trigger={<Button variant="cta">+ Nuevo producto</Button>} />
      </div>

      {!!products?.length && <InventoryExport brands={brands ?? []} useBrands={useBrands} />}

      {!products?.length ? (
        <EmptyState
          icon="box"
          title="Sin productos en inventario"
          description={useBrands
            ? "Primero agrega al menos una marca, luego agrega productos con su código y precio."
            : "Agrega tus productos con su código, precio y existencias, o súbelos todos desde Excel en Importar."}
          action={<ProductDialog brands={brands ?? []} useBrands={useBrands} trigger={<Button variant="cta">Agregar primer producto</Button>} />}
        />
      ) : (
        <>
          {/* Desktop */}
          <div className="hidden sm:block rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Producto</TableHead>
                  {useBrands && <TableHead>Marca</TableHead>}
                  <TableHead className="text-right">Precio</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead className="text-center">Activo</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => {
                  const isLow = product.active && product.stock_quantity <= product.low_stock_threshold;
                  return (
                    <TableRow key={product.id}>
                      <TableCell className="font-mono text-sm">{product.code}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <DishThumb url={product.image_url} name={product.name} className="size-10 rounded-lg" />
                          <div className="min-w-0">
                            <Link href={`/inventario/${product.id}`} className="font-medium hover:text-primary hover:underline underline-offset-2">
                              {product.name}
                            </Link>
                            {product.description && (
                              <p className="text-xs text-muted-foreground truncate max-w-[160px]">{product.description}</p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      {useBrands && <TableCell className="text-muted-foreground text-sm">
                        {(product.brands as { name: string } | null)?.name ?? "—"}
                      </TableCell>}
                      <TableCell className="text-right font-medium">{fmt(product.price)}</TableCell>
                      <TableCell className="text-right">
                        <span className={isLow ? "text-destructive font-semibold" : ""}>{product.stock_quantity}</span>
                        {isLow && <Badge variant="destructive" className="ml-2 text-xs">Bajo</Badge>}
                      </TableCell>
                      <TableCell className="text-center">
                        <ToggleProductActive id={product.id} active={product.active} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <MoveDialog productId={product.id} productName={product.name} currentStock={product.stock_quantity}
                            useBrands={useBrands}
                            trigger={<Button variant="ghost" size="sm" className="text-muted-foreground">Movimiento</Button>} />
                          <Button variant="ghost" size="sm" className="text-muted-foreground" nativeButton={false} render={<Link href={`/inventario/${product.id}`} />}>
                            Kardex
                          </Button>
                          <ProductDialog product={product} brands={brands ?? []} useBrands={useBrands}
                            trigger={<Button variant="ghost" size="sm">Editar</Button>} />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Móvil — cards */}
          <div className="sm:hidden space-y-3">
            {products.map((product) => {
              const isLow = product.active && product.stock_quantity <= product.low_stock_threshold;
              const brandName = (product.brands as { name: string } | null)?.name;
              return (
                <div key={product.id} className="rounded-xl border bg-card p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <DishThumb url={product.image_url} name={product.name} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/inventario/${product.id}`} className="block font-semibold truncate hover:text-primary">{product.name}</Link>
                      <p className="text-xs text-muted-foreground">
                        <span className="font-mono">{product.code}</span>
                        {brandName && <span className="ml-2">· {brandName}</span>}
                      </p>
                    </div>
                    <ToggleProductActive id={product.id} active={product.active} />
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-lg">{fmt(product.price)}</span>
                    <div className="flex items-center gap-2">
                      <span className={`font-medium ${isLow ? "text-destructive" : "text-muted-foreground"}`}>
                        {product.stock_quantity} en stock
                      </span>
                      {isLow && <Badge variant="destructive" className="text-xs">Bajo</Badge>}
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1 border-t">
                    <MoveDialog productId={product.id} productName={product.name} currentStock={product.stock_quantity}
                      useBrands={useBrands}
                      trigger={<Button variant="outline" size="sm" className="flex-1">Movimiento</Button>} />
                    <Button variant="outline" size="sm" className="flex-1" nativeButton={false} render={<Link href={`/inventario/${product.id}`} />}>
                      Kardex
                    </Button>
                    <ProductDialog product={product} brands={brands ?? []} useBrands={useBrands}
                      trigger={<Button variant="outline" size="sm" className="flex-1">Editar</Button>} />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
