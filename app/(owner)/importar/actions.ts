"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyDbError } from "@/lib/db-errors";
import { chunks, fetchAll, ownerContext, type Supabase } from "@/lib/owner-import";
import {
  brandKey, cleanBrandName, IMPORT_BATCH_SIZE, MAX_PRICE, MAX_STOCK,
  type ImportPreviewData, type ImportResult, type ImportRow,
} from "@/lib/inventory-import";

const LOOKUP_CHUNK = 150;   // codes per "in (...)" query: keeps the request URL short
const INSERT_CHUNK = 100;
const UPDATE_PARALLEL = 8;

const Money = z.number().finite().min(0).max(MAX_PRICE).nullable();

const RowSchema = z.object({
  line:           z.number().int().min(1),
  brand_name:     z.string().max(120),
  code:           z.string().trim().min(1).max(80),
  name:           z.string().trim().min(1).max(200),
  price:          Money,
  cost:           Money,
  stock_quantity: z.number().int().min(0).max(MAX_STOCK).nullable(),
  description:    z.string().max(2000).nullable(),
  new_only:       z.boolean().optional(),
});

const PreviewSchema = z.object({
  codes:    z.array(z.string().max(80)).max(20_000),
  // Generated-code prefixes ("GE", "PRD"): letters and digits only, so they are safe inside LIKE
  prefixes: z.array(z.string().regex(/^[A-Z0-9]{1,6}$/)).max(500),
});

/** code → product id, for the codes of the file that already exist in this business. */
async function existingProducts(
  supabase: Supabase, orgId: string, codes: string[],
): Promise<{ error: string } | { found: Map<string, string> }> {
  const found = new Map<string, string>();
  for (const part of chunks([...new Set(codes)], LOOKUP_CHUNK)) {
    const { data, error } = await supabase
      .from("products").select("id, code").eq("organization_id", orgId).in("code", part);
    if (error) return { error: friendlyDbError(error, "importar: buscar productos") };
    for (const p of data ?? []) found.set(p.code, p.id);
  }
  return { found };
}

/** Read-only: what the file will create and update, and the codes taken by each generated-code prefix. */
export async function previewImport(input: { codes: string[]; prefixes: string[] }): Promise<ImportPreviewData | { error: string }> {
  const parsed = PreviewSchema.safeParse(input);
  if (!parsed.success) return { error: "El archivo es demasiado grande. Divídelo en partes de hasta 20,000 productos." };

  const ctx = await ownerContext("inventory");
  if ("error" in ctx) return { error: ctx.error };
  const { supabase, orgId } = ctx;
  const useBrands = ctx.modules.includes("brands");

  const products = await existingProducts(supabase, orgId, parsed.data.codes);
  if ("error" in products) return { error: products.error };

  const prefixCodes: string[] = [];
  for (const prefix of parsed.data.prefixes) {
    const taken = await fetchAll<{ code: string }>(
      (from, to) => supabase.from("products").select("code")
        .eq("organization_id", orgId).like("code", `${prefix}-%`).order("code").range(from, to),
      "importar: buscar códigos generados",
    );
    if ("error" in taken) return { error: taken.error };
    prefixCodes.push(...taken.rows.map((r) => r.code));
  }

  let brands: { name: string; active: boolean }[] = [];
  if (useBrands) {
    const { data, error } = await supabase
      .from("brands").select("name, active").eq("organization_id", orgId).order("name");
    if (error) return { error: friendlyDbError(error, "importar: leer marcas") };
    brands = data ?? [];
  }

  return { existingCodes: [...products.found.keys()], brands, prefixCodes };
}

/**
 * Imports one batch of rows (the screen sends the file in batches of IMPORT_BATCH_SIZE).
 * Empty values keep what the product already has; `active` is never changed on existing products;
 * brands missing from the business are created only if listed in `confirmedNewBrands`;
 * rows with a generated code only create products.
 */
export async function importProducts(rows: ImportRow[], confirmedNewBrands: string[]): Promise<ImportResult> {
  const result: ImportResult = { created: 0, updated: 0, brandsCreated: [], issues: [] };
  const parsedRows = z.array(RowSchema).max(IMPORT_BATCH_SIZE).safeParse(rows);
  if (!parsedRows.success) {
    return { ...result, error: "Hay datos que no se pudieron leer. Vuelve a cargar el archivo e inténtalo de nuevo." };
  }

  const ctx = await ownerContext("inventory");
  if ("error" in ctx) return { ...result, error: ctx.error };
  const { supabase, orgId } = ctx;
  const useBrands = ctx.modules.includes("brands");
  const skip = (row: ImportRow, message: string) => result.issues.push({ line: row.line, code: row.code, message });

  // 1. Brands: existing ones by name; new ones only if the owner confirmed them
  const brandIds = new Map<string, string>();
  let valid: ImportRow[] = parsedRows.data;
  if (useBrands) {
    const { data: brands, error } = await supabase.from("brands").select("id, name").eq("organization_id", orgId);
    if (error) return { ...result, error: friendlyDbError(error, "importar: leer marcas") };
    for (const b of brands ?? []) brandIds.set(brandKey(b.name), b.id);

    const confirmed = new Set(confirmedNewBrands.map(brandKey));
    const toCreate = new Map<string, string>();
    for (const row of valid) {
      const key = brandKey(row.brand_name);
      if (key && !brandIds.has(key) && confirmed.has(key)) toCreate.set(key, cleanBrandName(row.brand_name));
    }
    if (toCreate.size > 0) {
      const { data: created, error: brandError } = await supabase
        .from("brands")
        .insert([...toCreate.values()].map((name) => ({ name, organization_id: orgId })))
        .select("id, name");
      if (brandError) return { ...result, error: friendlyDbError(brandError, "importar: crear marcas") };
      for (const b of created ?? []) {
        brandIds.set(brandKey(b.name), b.id);
        result.brandsCreated.push(b.name);
      }
    }

    valid = valid.filter((row) => {
      if (!row.brand_name.trim()) { skip(row, "Falta la marca."); return false; }
      if (!brandIds.has(brandKey(row.brand_name))) {
        skip(row, `La marca «${row.brand_name}» no existe y no se confirmó en la vista previa. Vuelve a cargar el archivo.`);
        return false;
      }
      return true;
    });
  }
  const brandOf = (row: ImportRow) => (useBrands ? brandIds.get(brandKey(row.brand_name)) ?? null : null);

  // 2. Which rows are new and which update an existing product
  const lookup = await existingProducts(supabase, orgId, valid.map((r) => r.code));
  if ("error" in lookup) return { ...result, error: lookup.error };
  const creates = valid.filter((r) => !lookup.found.has(r.code));
  const updates = valid.filter((r) => {
    if (!lookup.found.has(r.code)) return false;
    // A generated code that someone took since the preview: never merge into that product
    if (r.new_only) { skip(r, `El código generado ${r.code} ya lo usa otro producto. Vuelve a cargar el archivo.`); return false; }
    return true;
  });

  // 3. New products: active, stock 0 when the file doesn't say
  const insertable = creates.filter((row) => {
    if (row.price === null) { skip(row, "Es un producto nuevo y no tiene precio."); return false; }
    return true;
  });
  const toInsert = (row: ImportRow) => ({
    organization_id: orgId,
    brand_id:        brandOf(row),
    code:            row.code.trim(),
    name:            row.name.trim(),
    price:           row.price ?? 0,
    cost:            row.cost,
    stock_quantity:  row.stock_quantity ?? 0,
    description:     row.description?.trim() || null,
    active:          true,
    // Kardex: the opening stock is recorded as an import
    move_kind:       "importacion" as const,
    move_note:       "Importado desde Excel",
  });
  for (const part of chunks(insertable, INSERT_CHUNK)) {
    const { error } = await supabase.from("products").insert(part.map(toInsert));
    if (!error) { result.created += part.length; continue; }
    // One bad row rejects the whole batch: retry one by one to say exactly which one failed
    for (const row of part) {
      const { error: rowError } = await supabase.from("products").insert(toInsert(row));
      if (rowError) skip(row, friendlyDbError(rowError, `importar: crear ${row.code}`));
      else result.created++;
    }
  }

  // 4. Existing products: only the values the file brings; never `active`, never an empty cell
  const toUpdate = (row: ImportRow) => ({
    name: row.name.trim(),
    ...(useBrands ? { brand_id: brandOf(row) } : {}),
    ...(row.price !== null ? { price: row.price } : {}),
    ...(row.cost !== null ? { cost: row.cost } : {}),
    ...(row.stock_quantity !== null
      ? { stock_quantity: row.stock_quantity, move_kind: "importacion" as const, move_note: "Existencias corregidas desde Excel" }
      : {}),
    ...(row.description?.trim() ? { description: row.description.trim() } : {}),
  });
  for (const part of chunks(updates, UPDATE_PARALLEL)) {
    await Promise.all(part.map(async (row) => {
      const { error } = await supabase
        .from("products").update(toUpdate(row))
        .eq("id", lookup.found.get(row.code)!).eq("organization_id", orgId);
      if (error) skip(row, friendlyDbError(error, `importar: actualizar ${row.code}`));
      else result.updated++;
    }));
  }

  result.issues.sort((a, b) => a.line - b.line);
  revalidatePath("/inventario");
  if (useBrands) revalidatePath("/marcas");
  return result;
}
