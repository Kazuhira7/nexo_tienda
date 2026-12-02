"use server";

import { z } from "zod";
import { localDateString } from "@/lib/dates";
import { fetchAll, ownerContext } from "@/lib/owner-import";
import { exportFileName, inventoryColumns, inventoryRows, type SheetExport } from "@/lib/sheet-export";

const BrandId = z.string().uuid().nullable();

/**
 * The inventory as an Excel sheet with the importer's columns (download → edit → upload updates the
 * same products). In collectives, `brandId` limits it to one brand. Read with the owner's session.
 */
export async function exportInventory(brandId: string | null): Promise<SheetExport | { error: string }> {
  const parsed = BrandId.safeParse(brandId);
  if (!parsed.success) return { error: "Esa marca no existe. Recarga la página e inténtalo de nuevo." };

  const ctx = await ownerContext("inventory");
  if ("error" in ctx) return { error: ctx.error };
  const { supabase, orgId, orgName, timezone } = ctx;
  const useBrands = ctx.modules.includes("brands");
  const onlyBrand = useBrands ? parsed.data : null;

  let brandName: string | null = null;
  if (onlyBrand) {
    const { data } = await supabase.from("brands").select("name").eq("id", onlyBrand).eq("organization_id", orgId).maybeSingle();
    if (!data) return { error: "Esa marca no existe. Recarga la página e inténtalo de nuevo." };
    brandName = data.name;
  }

  const result = await fetchAll<{
    code: string; name: string; price: number; cost: number | null; stock_quantity: number;
    description: string | null; active: boolean; brands: { name: string } | null;
  }>((from, to) => {
    let query = supabase
      .from("products")
      .select("code, name, price, cost, stock_quantity, description, active, brands(name)")
      .eq("organization_id", orgId);
    if (onlyBrand) query = query.eq("brand_id", onlyBrand);
    return query.order("name").order("id").range(from, to);
  }, "descargar inventario");
  if ("error" in result) return { error: result.error };

  const products = result.rows.map((p) => ({
    brand: p.brands?.name ?? null,
    code: p.code, name: p.name, price: p.price, cost: p.cost, stock: p.stock_quantity,
    description: p.description, active: p.active,
  }));
  if (useBrands) products.sort((a, b) => (a.brand ?? "").localeCompare(b.brand ?? "", "es") || a.name.localeCompare(b.name, "es"));

  return {
    fileName: exportFileName("inventario", orgName, localDateString(timezone), brandName),
    sheet:    "Inventario",
    columns:  inventoryColumns(useBrands),
    rows:     inventoryRows(products, useBrands),
  };
}
