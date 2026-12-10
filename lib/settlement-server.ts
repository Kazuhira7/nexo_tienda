// Server-only helpers for settlements: org settings and sales sums that don't stop at
// PostgREST's row limit (1000 per request). Pure math lives in lib/settlement.ts.
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { allocateSale, salePaymentCents, toCents, type Channel, type PaymentRow } from "@/lib/payment-split";
import type { SettlementModel, SettlementPeriod } from "@/types/database";

type Client = Awaited<ReturnType<typeof createClient>>;

export interface SettlementSettings {
  orgId:    string | null;
  orgName:  string;
  timezone: string;
  model:    SettlementModel;
  period:   SettlementPeriod;
  /** % of card sales passed on to each brand (0 = the store absorbs the terminal's fee). */
  cardFeeRate: number;
  /** Accounts that receive transfers (empty = one account, no need to choose). */
  transferAccounts: string[];
  /** "settlement": brands only see the sales of periods already settled (docs/db/033). */
  brandSalesVisibility: "daily" | "settlement";
  /** False when the org's settings couldn't be read (defaults shown; never settle with them). */
  loaded:   boolean;
}

/** The org's settlement model and period (Configuración), plus name and time zone. */
export const getSettlementSettings = cache(async (): Promise<SettlementSettings> => {
  const ctx = await getOrgContext();
  const base = { orgId: ctx.orgId, orgName: ctx.orgName, timezone: ctx.timezone };
  const fallback = { ...base, model: "space_fee" as const, period: "quincenal" as const, cardFeeRate: 0, transferAccounts: [], brandSalesVisibility: "daily" as const, loaded: false };
  if (!ctx.orgId) return fallback;

  const supabase = await createClient();
  const { data } = await supabase
    .from("organizations")
    .select("settlement_model, settlement_period, card_fee_rate, transfer_accounts, brand_sales_visibility")
    .eq("id", ctx.orgId)
    .maybeSingle();
  if (!data) return fallback;
  return {
    ...base,
    model:            data.settlement_model,
    period:           data.settlement_period,
    cardFeeRate:      Number(data.card_fee_rate ?? 0),
    transferAccounts: data.transfer_accounts ?? [],
    brandSalesVisibility: data.brand_sales_visibility === "settlement" ? "settlement" : "daily",
    loaded:           true,
  };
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

export interface PaidLine {
  saleId:     string;
  saleNumber: number;
  createdAt:  string;
  brandId:    string | null;
  product:    string;
  quantity:   number;
  cents:      number;
  /** The customer's shipping on a sale (belongs to no brand). */
  shipping?:  boolean;
  /** Where the money of this line went: channel → cents (sums to `cents` when the sale is fully paid). */
  channels:   Map<Channel, number>;
}

/**
 * Every non-cancelled sale of the period, line by line, with its payments split among the lines
 * (proportional, exact to the cent). Sales without lines (restaurant payments) become one line.
 * `legacyMixed` counts sales marked "Mixto" before payments were itemized (no breakdown).
 */
export async function periodPaidLines(
  supabase: Client,
  range: { start: string; end: string },
): Promise<{ lines: PaidLine[]; saleCount: number; legacyMixed: number; failed: boolean }> {
  const [salesRes, itemsRes, paysRes] = await Promise.all([
    fetchAllPages((from, to) =>
      supabase
        .from("sales")
        .select("id, sale_number, created_at, payment_method, total, shipping")
        .eq("cancelled", false)
        .gte("created_at", range.start)
        .lt("created_at", range.end)
        .order("id")
        .range(from, to),
    ),
    fetchAllPages((from, to) =>
      supabase
        .from("sale_items")
        .select("id, sale_id, brand_id, quantity, line_total, products(name, code), sales!inner(created_at, cancelled)")
        .eq("sales.cancelled", false)
        .gte("sales.created_at", range.start)
        .lt("sales.created_at", range.end)
        .order("id")
        .range(from, to),
    ),
    fetchAllPages((from, to) =>
      supabase
        .from("sale_payments")
        .select("id, sale_id, method, amount, account, sales!inner(created_at, cancelled)")
        .eq("sales.cancelled", false)
        .gte("sales.created_at", range.start)
        .lt("sales.created_at", range.end)
        .order("id")
        .range(from, to),
    ),
  ]);
  const failed = salesRes.failed || itemsRes.failed || paysRes.failed;

  const itemsBySale = new Map<string, typeof itemsRes.rows>();
  for (const it of itemsRes.rows) {
    const list = itemsBySale.get(it.sale_id) ?? [];
    list.push(it);
    itemsBySale.set(it.sale_id, list);
  }
  const paysBySale = new Map<string, PaymentRow[]>();
  for (const p of paysRes.rows) {
    const list = paysBySale.get(p.sale_id) ?? [];
    list.push({ method: p.method, amount: p.amount, account: p.account });
    paysBySale.set(p.sale_id, list);
  }

  const lines: PaidLine[] = [];
  let legacyMixed = 0;
  const sales = [...salesRes.rows].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.sale_number - b.sale_number);
  for (const sale of sales) {
    const pays = paysBySale.get(sale.id);
    if (!pays?.length && sale.payment_method === "mixed" && toCents(sale.total) > 0) legacyMixed++;
    const items = [...(itemsBySale.get(sale.id) ?? [])].sort((a, b) => a.id.localeCompare(b.id));
    const base = { saleId: sale.id, saleNumber: sale.sale_number, createdAt: sale.created_at };
    const shaped: Omit<PaidLine, "channels">[] = items.length
      ? items.map((it) => {
          const p = it.products as { name: string | null; code: string | null } | null;
          return {
            ...base,
            brandId:  it.brand_id,
            product:  [p?.code, p?.name].filter(Boolean).join(" ") || "Producto",
            quantity: it.quantity,
            cents:    toCents(it.line_total),
          };
        })
      : [{ ...base, brandId: null, product: "Cobro", quantity: 1, cents: toCents(sale.total) }];
    // The customer's shipping is paid with the sale but belongs to no brand: its own line takes its share
    const shipCents = items.length ? toCents(sale.shipping ?? 0) : 0;
    if (shipCents > 0) shaped.push({ ...base, brandId: null, product: "Envío", quantity: 1, cents: shipCents, shipping: true });
    const split = allocateSale(shaped.map((l) => l.cents), salePaymentCents(sale, pays));
    shaped.forEach((l, i) => lines.push({ ...l, channels: split[i] }));
  }
  return { lines, saleCount: sales.length, legacyMixed, failed };
}

/** Card (POS) sales per brand in cents, from periodPaidLines. */
export function cardCentsByBrand(lines: readonly PaidLine[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const l of lines) {
    if (!l.brandId) continue;
    const c = l.channels.get("pos") ?? 0;
    if (c) out[l.brandId] = (out[l.brandId] ?? 0) + c;
  }
  return out;
}
