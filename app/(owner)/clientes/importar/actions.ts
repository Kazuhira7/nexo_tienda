"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyDbError } from "@/lib/db-errors";
import { localDateString } from "@/lib/dates";
import { chunks, fetchAll, ownerContext, type OwnerContext } from "@/lib/owner-import";
import { EMAIL_PATTERN } from "@/lib/sheet-table";
import {
  CUSTOMER_BATCH_SIZE, customerUpdate, planCustomerImport,
  type CustomerRow, type ExistingCustomer,
} from "@/lib/customer-import";
import type { ImportResult } from "@/lib/inventory-import";
import { CUSTOMER_COLUMNS, customerRows, exportFileName, type SheetExport } from "@/lib/sheet-export";

const INSERT_CHUNK = 100;
const UPDATE_PARALLEL = 8;

const Text = (max: number) => z.string().trim().min(1).max(max).nullable();

const RowSchema = z.object({
  line:  z.number().int().min(1),
  name:  z.string().trim().min(1).max(200),
  phone: Text(40),
  email: z.string().trim().regex(EMAIL_PATTERN).max(200).nullable(),
  notes: Text(2000),
});

async function existingCustomers(ctx: OwnerContext) {
  return fetchAll<ExistingCustomer>(
    (from, to) => ctx.supabase.from("customers").select("id, name, phone")
      .eq("organization_id", ctx.orgId).order("id").range(from, to),
    "importar clientes: leer clientes",
  );
}

/** Read-only: the customers the business already has, to match the file the same way the import will. */
export async function previewCustomerImport(): Promise<{ customers: ExistingCustomer[] } | { error: string }> {
  const ctx = await ownerContext("customers");
  if ("error" in ctx) return { error: ctx.error };
  const res = await existingCustomers(ctx);
  if ("error" in res) return { error: res.error };
  return { customers: res.rows };
}

/**
 * Imports one batch of customers. Same phone, or same name when one of the two has no phone,
 * updates that customer with the values the file brings; everything else is created.
 */
export async function importCustomers(rows: CustomerRow[]): Promise<ImportResult> {
  const result: ImportResult = { created: 0, updated: 0, brandsCreated: [], issues: [] };
  const parsed = z.array(RowSchema).max(CUSTOMER_BATCH_SIZE).safeParse(rows);
  if (!parsed.success) {
    return { ...result, error: "Hay datos que no se pudieron leer. Vuelve a cargar el archivo e inténtalo de nuevo." };
  }

  const ctx = await ownerContext("customers");
  if ("error" in ctx) return { ...result, error: ctx.error };
  const { supabase, orgId } = ctx;
  const existing = await existingCustomers(ctx);
  if ("error" in existing) return { ...result, error: existing.error };

  // Matched again here, against what the business has now
  const plan = planCustomerImport({ rows: parsed.data, issues: [], skipped: 0 }, existing.rows);
  result.issues.push(...plan.issues);
  const skip = (row: CustomerRow, message: string) => result.issues.push({ line: row.line, code: row.name, message });

  const toInsert = (row: CustomerRow) => ({
    organization_id: orgId, name: row.name, phone: row.phone, email: row.email, notes: row.notes,
  });
  for (const part of chunks(plan.toCreate, INSERT_CHUNK)) {
    const { error } = await supabase.from("customers").insert(part.map(toInsert));
    if (!error) { result.created += part.length; continue; }
    for (const row of part) {
      const { error: rowError } = await supabase.from("customers").insert(toInsert(row));
      if (rowError) skip(row, friendlyDbError(rowError, `importar clientes: crear ${row.name}`));
      else result.created++;
    }
  }

  for (const part of chunks(plan.toUpdate, UPDATE_PARALLEL)) {
    await Promise.all(part.map(async ({ row, id }) => {
      const { error } = await supabase
        .from("customers").update(customerUpdate(row)).eq("id", id).eq("organization_id", orgId);
      if (error) skip(row, friendlyDbError(error, `importar clientes: actualizar ${row.name}`));
      else result.updated++;
    }));
  }

  result.issues.sort((a, b) => a.line - b.line);
  revalidatePath("/clientes");
  return result;
}

/** The customers as an Excel sheet with the importer's columns. */
export async function exportCustomers(): Promise<SheetExport | { error: string }> {
  const ctx = await ownerContext("customers");
  if ("error" in ctx) return { error: ctx.error };
  const { supabase, orgId, orgName, timezone } = ctx;
  const res = await fetchAll<{ name: string; phone: string | null; email: string | null; notes: string | null }>(
    (from, to) => supabase.from("customers").select("name, phone, email, notes")
      .eq("organization_id", orgId).order("name").order("id").range(from, to),
    "descargar clientes",
  );
  if ("error" in res) return { error: res.error };
  return {
    fileName: exportFileName("clientes", orgName, localDateString(timezone)),
    sheet:    "Clientes",
    columns:  CUSTOMER_COLUMNS,
    rows:     customerRows(res.rows),
  };
}
