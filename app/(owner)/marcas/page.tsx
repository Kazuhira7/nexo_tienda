import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import BrandDialog from "@/components/marcas/brand-dialog";
import ToggleBrandActive from "@/components/marcas/toggle-active";
import UserDialog from "@/components/marcas/user-dialog";
import DeleteBrandButton from "@/components/marcas/delete-brand-button";
import EmptyState from "@/components/empty-state";
import { ExcelActions } from "@/components/importar/excel-actions";
import { getMoney } from "@/lib/get-currency";
import { requireModule } from "@/lib/require-module";

export default async function MarcasPage() {
  await requireModule("brands");
  const fmt = await getMoney();
  const supabase = await createClient();
  const { data: brands } = await supabase
    .from("brands")
    .select("*")
    .order("name");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{brands?.length ?? 0} marcas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gestiona las marcas de tu tienda</p>
        </div>
        <BrandDialog
          trigger={<Button variant="cta">+ Nueva marca</Button>}
        />
      </div>

      <ExcelActions kind="brands" canExport={!!brands?.length} />

      {!brands?.length ? (
        <EmptyState
          icon="store"
          title="No hay marcas todavía"
          description="Agrega la primera marca para empezar a registrar productos y ventas."
          action={
            <BrandDialog trigger={<Button variant="cta">Agregar primera marca</Button>} />
          }
        />
      ) : (
        <>
          {/* Desktop — tabla */}
          <div className="hidden sm:block rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Marca</TableHead>
                  <TableHead className="text-right">Mensualidad</TableHead>
                  <TableHead className="text-center">Activa</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {brands.map((brand) => (
                  <TableRow key={brand.id}>
                    <TableCell>
                      <p className="font-medium">{brand.name}</p>
                      {(brand.contact_name || brand.phone) && (
                        <p className="text-xs text-muted-foreground break-words">
                          {[brand.contact_name, brand.phone].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      {brand.email && <p className="text-xs text-muted-foreground break-all">{brand.email}</p>}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline">{fmt(brand.space_fee)}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <ToggleBrandActive id={brand.id} active={brand.active} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap justify-end gap-1">
                        <Link href={`/marcas/${brand.id}`}>
                          <Button variant="ghost" size="sm" className="text-primary">Estado de cuenta</Button>
                        </Link>
                        <UserDialog brandId={brand.id} brandName={brand.name}
                          trigger={<Button variant="ghost" size="sm" className="text-muted-foreground">Dar acceso a la marca</Button>} />
                        <BrandDialog brand={brand}
                          trigger={<Button variant="ghost" size="sm">Editar</Button>} />
                        <DeleteBrandButton id={brand.id} name={brand.name} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Móvil — cards */}
          <div className="sm:hidden space-y-3">
            {brands.map((brand) => (
              <div key={brand.id} className="rounded-xl border bg-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold break-words">{brand.name}</p>
                    {brand.email && <p className="text-xs text-muted-foreground">{brand.email}</p>}
                  </div>
                  <ToggleBrandActive id={brand.id} active={brand.active} />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  {brand.contact_name && <span>{brand.contact_name}</span>}
                  {brand.phone && <span>{brand.phone}</span>}
                  {brand.space_fee > 0 && <span className="font-medium text-foreground">{fmt(brand.space_fee)}/mes</span>}
                </div>
                <Link href={`/marcas/${brand.id}`} className="block">
                  <Button variant="outline" size="sm" className="w-full text-primary">Estado de cuenta</Button>
                </Link>
                <div className="flex flex-wrap gap-2 pt-1 border-t">
                  <UserDialog brandId={brand.id} brandName={brand.name}
                    trigger={<Button variant="outline" size="sm" className="flex-1">Dar acceso a la marca</Button>} />
                  <BrandDialog brand={brand}
                    trigger={<Button variant="outline" size="sm" className="flex-1">Editar</Button>} />
                  <DeleteBrandButton id={brand.id} name={brand.name} outline />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
