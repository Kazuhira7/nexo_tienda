// The month's numbers behind «Utilidad del mes» (/gastos). Server-only.
import type { createClient } from "@/lib/supabase/server";
import { fetchAllPages } from "@/lib/settlement-server";
import { localPeriodRange } from "@/lib/dates";
import { monthBounds, type ProfitInput, type ProfitKind } from "@/lib/expenses";
import type { ExpenseCategory } from "@/types/database";

type Client = Awaited<ReturnType<typeof createClient>>;

/** Collectives earn from their brands; restaurants sell dishes; everything else is a store. */
export function profitKind(modules: readonly string[], vertical: string): ProfitKind {
  if (modules.includes("settlements")) return "colectivo";
  if (vertical === "restaurante") return "restaurante";
  return "tienda";
}

export interface MonthMoney {
  input:    ProfitInput;
  expenses: { id: string; spent_on: string; category: ExpenseCategory; description: string | null; amount: number; paid_from_cash: boolean; brand_id: string | null }[];
  failed:   boolean;
}

const cents = (n: number | string | null) => Math.round(Number(n ?? 0) * 100);

export async function monthMoney(supabase: Client, month: string, timezone: string, kind: ProfitKind): Promise<MonthMoney> {
  const { from, to } = monthBounds(month);
  const range = localPeriodRange(from, to, timezone);

  const [expenses, sales, cost, settlements] = await Promise.all([
    fetchAllPages((a, b) =>
      supabase.from("expenses").select("id, spent_on, category, description, amount, paid_from_cash, brand_id")
        .gte("spent_on", from).lte("spent_on", to)
        .order("spent_on", { ascending: false }).order("id").range(a, b)),
    fetchAllPages((a, b) =>
      supabase.from("sales").select("id, total, shipping")
        .eq("cancelled", false).gte("created_at", range.start).lt("created_at", range.end)
        .order("id").range(a, b)),
    // Cost of what was sold: each sale's kardex movement carries the product's cost at that moment
    kind !== "tienda" ? Promise.resolve({ rows: [], failed: false }) : fetchAllPages((a, b) =>
      supabase.from("inventory_movements").select("id, quantity, unit_cost, sales!inner(created_at, cancelled)")
        .eq("kind", "venta").eq("sales.cancelled", false)
        .gte("sales.created_at", range.start).lt("sales.created_at", range.end)
        .order("id").range(a, b)),
    kind !== "colectivo" ? Promise.resolve({ rows: [], failed: false }) : fetchAllPages((a, b) =>
      supabase.from("settlements").select("id, gross_sales, net_payout")
        .gte("period_end", from).lte("period_end", to)
        .order("id").range(a, b)),
  ]);

  let costCents = 0, unitsNoCost = 0;
  for (const m of cost.rows as { quantity: number; unit_cost: number | null }[]) {
    const units = -m.quantity;
    if (m.unit_cost === null) unitsNoCost += units;
    else costCents += Math.round(units * cents(m.unit_cost));
  }

  const rows = expenses.rows.map((e) => ({ ...e, amount: Number(e.amount) }));
  return {
    input: {
      kind,
      // Ventas sin el envío, que no es del negocio
      sales:       kind === "colectivo" ? 0
        : (sales.rows as { total: number; shipping: number }[]).reduce((s, r) => s + cents(r.total) - cents(r.shipping ?? 0), 0) / 100,
      costOfSales: costCents / 100,
      unitsNoCost,
      storeIncome: (settlements.rows as { gross_sales: number; net_payout: number }[])
        .reduce((s, r) => s + cents(r.gross_sales) - cents(r.net_payout), 0) / 100,
      expenses:    rows.filter((r) => r.category !== "envios").reduce((s, r) => s + cents(r.amount), 0) / 100,
      shippingIn:  (sales.rows as { shipping: number }[]).reduce((s, r) => s + cents(r.shipping ?? 0), 0) / 100,
      // A cuenta de una marca: lo recupera de ella, no es pérdida de la tienda
      shippingOut: rows.filter((r) => r.category === "envios" && !r.brand_id).reduce((s, r) => s + cents(r.amount), 0) / 100,
    },
    expenses: rows,
    failed: expenses.failed || sales.failed || cost.failed || settlements.failed,
  };
}
