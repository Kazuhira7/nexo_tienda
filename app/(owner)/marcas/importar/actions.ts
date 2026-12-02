"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyDbError } from "@/lib/db-errors";
import { localDateString } from "@/lib/dates";
import { chunks, fetchAll, ownerContext } from "@/lib/owner-import";
import { EMAIL_PATTERN, nameKey } from "@/lib/sheet-table";
import { BRAND_BATCH_SIZE, brandUpdate, MAX_FEE, type BrandRow } from "@/lib/brand-import";
import type { ImportResult } from "@/lib/inventory-import";
import { BRAND_COLUMNS, brandRows, exportFileName, type SheetExport } from "@/lib/sheet-export";

const INSERT_CHUNK = 100;
const UPDATE_PARALLEL = 8;

const Text = (max: number) => z.string().trim().min(1).max(max).nullable();

const RowSchema = z.object({
  line:            z.number().int().min(1),
  name:            z.string().trim().min(1).max(120),
  contact_name:    Text(120),
  phone:           Text(40),
  email:           z.string().trim().regex(EMAIL_PATTERN).max(200).nullable(),
  space_fee:       z.number().finite().min(0).max(MAX_FEE).nullable(),
  commission_rate: z.number().finite().min(0).max(100).nullable(),
  fee_day:         z.union([z.literal(1), z.literal(15)]).nullable(),
  fee_mode:        z.enum(["discount", "separate"]).nullable(),
});

/** Read-only: the names of the brands the business already has, to tell new from existing. */
export async function previewBrandImport(): Promise<{ names: string[] } | { error: string }> {
  const ctx = await ownerContext("brands");
  if ("error" in ctx) return { error: ctx.error };
  const { supabase, orgId } = ctx;
  const res = await fetchAll<{ name: string }>(
    (from, to) => supabase.from("brands").select("name").eq("organization_id", orgId).order("name").order("id").range(from, to),
    "importar marcas: leer marcas",
  );
  if ("error" in res) return { error: res.error };
  return { names: res.rows.map((b) => b.name) };
}

/**
 * Imports one batch of brands. Same name (case, accents and spaces aside) = same brand: it only
 * gets the values the file brings. Nothing is deleted or deactivated; new brands start active.
 */
export async function importBrands(rows: BrandRow[]): Promise<ImportResult> {
  const result: ImportResult = { created: 0, updated: 0, brandsCreated: [], issues: [] };
  const parsed = z.array(RowSchema).max(BRAND_BATCH_SIZE).safeParse(rows);
  if (!parsed.success) {
    return { ...result, error: "Hay datos que no se pudieron leer. Vuelve a cargar el archivo e inténtalo de nuevo." };
  }

  const ctx = await ownerContext("brands");
  if ("error" in ctx) return { ...result, error: ctx.error };
  const { supabase, orgId } = ctx;
  const skip = (row: BrandRow, message: string) => result.issues.push({ line: row.line, code: row.name, message });

  const existing = await fetchAll<{ id: string; name: string }>(
    (from, to) => supabase.from("brands").select("id, name").eq("organization_id", orgId).order("id").range(from, to),
    "importar marcas: leer marcas",
  );
  if ("error" in existing) return { ...result, error: existing.error };
  const ids = new Map(existing.rows.map((b) => [nameKey(b.name), b.id]));

  const creates = parsed.data.filter((r) => !ids.has(nameKey(r.name)));
  const updates = parsed.data.filter((r) => ids.has(nameKey(r.name)));

  const toInsert = (row: BrandRow) => ({
    organization_id: orgId,
    name:            row.name.replace(/\s+/g, " "),
    contact_name:    row.contact_name,
    phone:           row.phone,
    email:           row.email,
    space_fee:       row.space_fee ?? 0,
    commission_rate: row.commission_rate ?? 0,
    fee_day:         row.fee_day ?? 1,
    fee_mode:        row.fee_mode ?? "discount",
  });
  for (const part of chunks(creates, INSERT_CHUNK)) {
    const { error } = await supabase.from("brands").insert(part.map(toInsert));
    if (!error) { result.created += part.length; continue; }
    // One bad row rejects the whole batch: retry one by one to say exactly which one failed
    for (const row of part) {
      const { error: rowError } = await supabase.from("brands").insert(toInsert(row));
      if (rowError) skip(row, friendlyDbError(rowError, `importar marcas: crear ${row.name}`));
      else result.created++;
    }
  }

  for (const part of chunks(updates, UPDATE_PARALLEL)) {
    await Promise.all(part.map(async (row) => {
      const values = brandUpdate(row);
      if (Object.keys(values).length === 0) { result.updated++; return; }   // nothing new in the file
      const { error } = await supabase
        .from("brands").update(values).eq("id", ids.get(nameKey(row.name))!).eq("organization_id", orgId);
      if (error) skip(row, friendlyDbError(error, `importar marcas: actualizar ${row.name}`));
      else result.updated++;
    }));
  }

  result.issues.sort((a, b) => a.line - b.line);
  revalidatePath("/marcas");
  return result;
}

/** The brands as an Excel sheet with the importer's columns. */
export async function exportBrands(): Promise<SheetExport | { error: string }> {
  const ctx = await ownerContext("brands");
  if ("error" in ctx) return { error: ctx.error };
  const { supabase, orgId, orgName, timezone } = ctx;
  const res = await fetchAll<{
    name: string; contact_name: string | null; phone: string | null; email: string | null;
    space_fee: number; commission_rate: number; fee_day: 1 | 15; fee_mode: "discount" | "separate"; active: boolean;
  }>(
    (from, to) => supabase.from("brands")
      .select("name, contact_name, phone, email, space_fee, commission_rate, fee_day, fee_mode, active")
      .eq("organization_id", orgId).order("name").order("id").range(from, to),
    "descargar marcas",
  );
  if ("error" in res) return { error: res.error };
  return {
    fileName: exportFileName("marcas", orgName, localDateString(timezone)),
    sheet:    "Marcas",
    columns:  BRAND_COLUMNS,
    rows:     brandRows(res.rows),
  };
}
