// Reads the fiado of the business (or one customer) and works out each customer's account. Server-only.
import type { createClient } from "@/lib/supabase/server";
import { fetchAllPages } from "@/lib/settlement-server";
import { customerCredit, type CreditSale, type CustomerCredit } from "@/lib/credits";

type Client = Awaited<ReturnType<typeof createClient>>;

export interface CreditAccounts {
  byCustomer: Map<string, CustomerCredit>;
  failed:     boolean;
}

interface CreditRow {
  id: string; amount: number;
  sales: { id: string; sale_number: number; created_at: string; credit_due: string | null; customer_id: string | null };
}

export async function creditAccounts(supabase: Client, today: string, customerId?: string): Promise<CreditAccounts> {
  const [credits, abonos] = await Promise.all([
    fetchAllPages((a, b) => {
      let q = supabase.from("sale_payments")
        .select("id, amount, sales!inner(id, sale_number, created_at, credit_due, customer_id, cancelled)")
        .eq("method", "credit").eq("sales.cancelled", false);
      if (customerId) q = q.eq("sales.customer_id", customerId);
      return q.order("id").range(a, b);
    }),
    fetchAllPages((a, b) => {
      let q = supabase.from("customer_payments").select("id, customer_id, amount, created_at").eq("cancelled", false);
      if (customerId) q = q.eq("customer_id", customerId);
      return q.order("id").range(a, b);
    }),
  ]);

  const sales = new Map<string, CreditSale[]>();
  for (const r of credits.rows as unknown as CreditRow[]) {
    const s = r.sales;
    if (!s.customer_id) continue;
    const list = sales.get(s.customer_id) ?? [];
    list.push({ saleId: s.id, saleNumber: s.sale_number, createdAt: s.created_at, due: s.credit_due, amount: Number(r.amount) });
    sales.set(s.customer_id, list);
  }
  const paid = new Map<string, { amount: number; createdAt: string }[]>();
  for (const a of abonos.rows) {
    const list = paid.get(a.customer_id) ?? [];
    list.push({ amount: Number(a.amount), createdAt: a.created_at });
    paid.set(a.customer_id, list);
  }

  const byCustomer = new Map<string, CustomerCredit>();
  for (const id of new Set([...sales.keys(), ...paid.keys()])) {
    byCustomer.set(id, customerCredit(sales.get(id) ?? [], paid.get(id) ?? [], today));
  }
  return { byCustomer, failed: credits.failed || abonos.failed };
}
