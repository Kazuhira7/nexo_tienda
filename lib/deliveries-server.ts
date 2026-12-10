// Server reads for deliveries (docs/db/033). RLS already limits a brand to its own.
import { createClient } from "@/lib/supabase/server";
import type { SavedLine } from "@/lib/deliveries";
import type { DeliveryStatus } from "@/types/database";
import type { EditableLine } from "@/components/entregas/delivery-line-card";
import type { BrandProduct } from "@/components/entregas/delivery-form";

type Client = Awaited<ReturnType<typeof createClient>>;

export interface DeliverySummary {
  id:               string;
  number:           number;
  status:           DeliveryStatus;
  brand_id:         string;
  brandName:        string;
  note:             string | null;
  review_note:      string | null;
  created_by_store: boolean;
  created_at:       string;
  reviewed_at:      string | null;
  lines:            SavedLine[];
}

const SELECT = `id, number, status, brand_id, note, review_note, created_by_store, created_at, reviewed_at, brands(name),
  brand_delivery_items(id, product_id, code, name, price, quantity, orig_code, orig_name, orig_price, orig_quantity, position, added_in_review, removed)`;

type Row = Omit<DeliverySummary, "brandName" | "lines"> & {
  brands: { name: string } | null;
  brand_delivery_items: (SavedLine & { position: number })[] | null;
};

function shape(r: Row): DeliverySummary {
  const { brands, brand_delivery_items, ...rest } = r;
  return {
    ...rest,
    brandName: brands?.name ?? "Marca",
    lines: [...(brand_delivery_items ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((l) => ({ ...l, price: Number(l.price), orig_price: l.orig_price === null ? null : Number(l.orig_price) })),
  };
}

/** Latest deliveries, the ones waiting for review first. */
export async function listDeliveries(supabase: Client, opts: { brandId?: string; limit?: number } = {}) {
  let q = supabase.from("brand_deliveries").select(SELECT).order("created_at", { ascending: false }).limit(opts.limit ?? 60);
  if (opts.brandId) q = q.eq("brand_id", opts.brandId);
  const { data, error } = await q;
  const rows = ((data ?? []) as unknown as Row[]).map(shape);
  const rank = (s: DeliveryStatus) => (s === "pending" ? 0 : s === "returned" ? 1 : 2);
  rows.sort((a, b) => rank(a.status) - rank(b.status) || b.created_at.localeCompare(a.created_at));
  return { rows, failed: !!error };
}

export async function getDelivery(supabase: Client, id: string) {
  const { data, error } = await supabase.from("brand_deliveries").select(SELECT).eq("id", id).maybeSingle();
  return { delivery: data ? shape(data as unknown as Row) : null, failed: !!error };
}

/** The brand's active products, to add more pieces of one in a delivery. */
export async function brandProducts(supabase: Client, brandId: string): Promise<BrandProduct[]> {
  const { data } = await supabase.from("products").select("id, code, name, price, stock_quantity")
    .eq("brand_id", brandId).order("name").limit(2000);
  return (data ?? []).map((p) => ({ ...p, price: Number(p.price) }));
}

/** Lines ready for the form. In review, each remembers what the brand sent. */
export function editableLines(lines: readonly SavedLine[], review: boolean): EditableLine[] {
  return lines.filter((l) => !l.removed).map((l) => ({
    key:        l.id,
    id:         l.id,
    product_id: l.product_id,
    code:       l.code,
    name:       l.name,
    price:      String(l.price),
    quantity:   String(l.quantity),
    ...(review && !l.added_in_review ? { orig: { code: l.code, name: l.name, price: l.price, quantity: l.quantity } } : {}),
  }));
}
