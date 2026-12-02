// Server-only helpers for settlements: org settings and sales sums that don't stop at
// PostgREST's row limit (1000 per request). Pure math lives in lib/settlement.ts.
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import type { SettlementModel, SettlementPeriod } from "@/types/database";

type Client = Awaited<ReturnType<typeof createClient>>;

export interface SettlementSettings {
  orgId:    string | null;
  orgName:  string;
  timezone: string;
  model:    SettlementModel;
  period:   SettlementPeriod;
  /** False when the org's settings couldn't be read (defaults shown; never settle with them). */
  loaded:   boolean;
}

/** The org's settlement model and period (Configuración), plus name and time zone. */
export const getSettlementSettings = cache(async (): Promise<SettlementSettings> => {
  const ctx = await getOrgContext();
  const base = { orgId: ctx.orgId, orgName: ctx.orgName, timezone: ctx.timezone };
  if (!ctx.orgId) return { ...base, model: "space_fee", period: "quincenal", loaded: false };

  const supabase = await createClient();
  const { data } = await supabase
    .from("organizations")
    .select("settlement_model, settlement_period")
    .eq("id", ctx.orgId)
    .maybeSingle();
  if (!data) return { ...base, model: "space_fee", period: "quincenal", loaded: false };
  return { ...base, model: data.settlement_model, period: data.settlement_period, loaded: true };
});

/**
 * Reads every page of a query. Stops on an empty page, so it works whatever the
 * server's max-rows is. Each call must order by a unique column for stable pages.
 */
export async function fetchAllPages<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  pageSize = 1000,
): Promise<{ rows: T[]; failed: boolean }> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + pageSize - 1);
    if (error) return { rows, failed: true };
    if (!data?.length) return { rows, failed: false };
    rows.push(...data);
  }
}

/**
 * Non-cancelled sales per brand (owner side), summed in cents.
 * `range` are UTC instants from localPeriodRange; omit it for all-time totals.
 */
export async function salesByBrand(
  supabase: Client,
  opts: { range?: { start: string; end: string }; brandId?: string } = {},
): Promise<{ totals: Record<string, number>; failed: boolean }> {
  const { rows, failed } = await fetchAllPages((from, to) => {
    let q = supabase
      .from("sale_items")
      .select("id, brand_id, line_total, sales!inner(created_at, cancelled)")
      .eq("sales.cancelled", false)
      .not("brand_id", "is", null);
    if (opts.brandId) q = q.eq("brand_id", opts.brandId);
    if (opts.range) q = q.gte("sales.created_at", opts.range.start).lt("sales.created_at", opts.range.end);
    return q.order("id").range(from, to);
  });

  const cents: Record<string, number> = {};
  for (const r of rows) {
    if (!r.brand_id) continue;
    cents[r.brand_id] = (cents[r.brand_id] ?? 0) + Math.round(Number(r.line_total) * 100);
  }
  const totals = Object.fromEntries(Object.entries(cents).map(([id, c]) => [id, c / 100]));
  return { totals, failed };
}

/** This brand's non-cancelled sale lines (brand portal: brands can't read `sales`), newest first. */
export async function brandPortalSales(supabase: Client, range?: { start: string; end: string }) {
  const args = range ? { p_from: range.start, p_to: range.end } : {};
  return fetchAllPages((from, to) =>
    supabase
      .rpc("brand_sales", args)
      .order("created_at", { ascending: false })
      .order("sale_item_id")
      .range(from, to),
  );
}
