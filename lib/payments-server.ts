// Totals by payment method for a time range, counting each part of a split payment in its own
// method (cash part of a mixed sale is cash). Sales before itemized payments keep their method;
// those marked "mixed" stay as mixed. Server-only.
import type { createClient } from "@/lib/supabase/server";
import { fetchAllPages } from "@/lib/settlement-server";
import { salePaymentCents, type PaymentRow } from "@/lib/payment-split";

type Client = Awaited<ReturnType<typeof createClient>>;

export interface MethodTotals { cash: number; pos: number; transfer: number; mixed: number }

export async function methodTotals(
  supabase: Client,
  range: { start: string; end: string },
): Promise<{ totals: MethodTotals; failed: boolean }> {
  const [sales, pays] = await Promise.all([
    fetchAllPages((from, to) =>
      supabase.from("sales").select("id, total, payment_method")
        .eq("cancelled", false).gte("created_at", range.start).lt("created_at", range.end)
        .order("id").range(from, to),
    ),
    fetchAllPages((from, to) =>
      supabase.from("sale_payments").select("id, sale_id, method, amount, account, sales!inner(created_at, cancelled)")
        .eq("sales.cancelled", false).gte("sales.created_at", range.start).lt("sales.created_at", range.end)
        .order("id").range(from, to),
    ),
  ]);
  const bySale = new Map<string, PaymentRow[]>();
  for (const p of pays.rows) {
    const list = bySale.get(p.sale_id) ?? [];
    list.push({ method: p.method, amount: p.amount, account: p.account });
    bySale.set(p.sale_id, list);
  }
  const cents: MethodTotals = { cash: 0, pos: 0, transfer: 0, mixed: 0 };
  for (const s of sales.rows) {
    for (const { channel, cents: c } of salePaymentCents(s, bySale.get(s.id))) {
      const m = channel.startsWith("transfer") ? "transfer" : (channel as keyof MethodTotals);
      if (m in cents) cents[m] += c;
    }
  }
  return {
    totals: { cash: cents.cash / 100, pos: cents.pos / 100, transfer: cents.transfer / 100, mixed: cents.mixed / 100 },
    failed: sales.failed || pays.failed,
  };
}
