"use client";

// La parte de la caja que funciona con o sin internet: buscar productos y registrar la venta.
// Con conexión todo va a la base como siempre; sin ella, busca en el catálogo guardado y deja la venta en fila.
import { useCallback, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useOffline } from "@/components/offline/offline-provider";
import {
  isMissingOfflineSupport, isNetworkError, saleRpcArgs, searchLocal,
  type LocalProduct, type PendingSale,
} from "@/lib/offline/sales";

const FIELDS = "id, code, name, price, stock_quantity, active, image_url, brands(name)";

/** Quoted PostgREST filter value: commas, parentheses or quotes in the text can't break the filter. */
function pgrstLike(pattern: string) {
  return `"${pattern.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

export type SaleDraft = Omit<PendingSale, "orgId" | "userId" | "attempts" | "clientId" | "soldAt">;
export type SaleResult =
  | { status: "saved"; saleId: string }
  | { status: "queued" }
  | { status: "rejected"; message: string };

export function useOfflineSale() {
  const offline = useOffline();
  const online = offline?.online ?? true;
  const refreshCatalog = offline?.refreshCatalog;

  // Al abrir la caja con internet se guarda el catálogo al día
  useEffect(() => { if (online) void refreshCatalog?.(); }, [online, refreshCatalog]);

  const local = useCallback((term: string, limit: number) => searchLocal(offline?.catalog ?? [], term, limit), [offline?.catalog]);

  /** Sugerencias mientras se escribe (código o nombre). */
  const suggest = useCallback(async (term: string): Promise<LocalProduct[]> => {
    if (!online) return local(term, 6);
    const { data, error } = await createClient().from("products").select(FIELDS)
      .or(`code.ilike.${pgrstLike(`%${term}%`)},name.ilike.${pgrstLike(`%${term}%`)}`)
      .eq("active", true).limit(6);
    if (error && isNetworkError(error)) { offline?.markOffline(); return local(term, 6); }
    return (data as unknown as LocalProduct[]) ?? [];
  }, [online, local, offline]);

  /** Enter o lector de barras: código exacto primero, después el primero que coincida. */
  const findOne = useCallback(async (term: string): Promise<LocalProduct | null> => {
    if (!online) return local(term, 1)[0] ?? null;
    const supabase = createClient();
    const exact = await supabase.from("products").select(FIELDS).eq("code", term).eq("active", true).limit(1).maybeSingle();
    if (exact.error && isNetworkError(exact.error)) { offline?.markOffline(); return local(term, 1)[0] ?? null; }
    if (exact.data) return exact.data as unknown as LocalProduct;
    const { data } = await supabase.from("products").select(FIELDS)
      .or(`code.ilike.${pgrstLike(`${term}%`)},name.ilike.${pgrstLike(`%${term}%`)}`)
      .eq("active", true).order("code").limit(1).maybeSingle();
    return (data as unknown as LocalProduct) ?? null;
  }, [online, local, offline]);

  /** Registra la venta; sin internet (o si se cae a mitad) la guarda en el equipo. */
  const register = useCallback(async (draft: SaleDraft, soldBy: string): Promise<SaleResult> => {
    const sale: PendingSale = {
      ...draft, clientId: crypto.randomUUID(), soldAt: new Date().toISOString(),
      orgId: "", userId: soldBy, attempts: 0,
    };
    const queue = async (): Promise<SaleResult> => {
      if (!offline) return { status: "rejected", message: "No se pudo registrar la venta. Revisa tu conexión e inténtalo de nuevo." };
      offline.markOffline();
      await offline.queueSale(sale);
      return { status: "queued" };
    };
    if (!online) return queue();

    const supabase = createClient();
    let { data, error } = await supabase.rpc("register_sale", saleRpcArgs(sale, false));
    if (error && isMissingOfflineSupport(error)) {
      // La base todavía no tiene la venta sin conexión: se registra como antes
      const args = saleRpcArgs(sale, false);
      ({ data, error } = await supabase.rpc("register_sale", {
        p_customer_id: args.p_customer_id, p_payment_method: args.p_payment_method, p_sold_by: args.p_sold_by,
        p_items: args.p_items, p_payments: args.p_payments, p_shipping: args.p_shipping,
      }));
    }
    if (!error) return { status: "saved", saleId: data as string };
    // Si se cayó a mitad, la misma venta sube después con su código: la base no la duplica
    if (isNetworkError(error)) return queue();
    return { status: "rejected", message: error.message };
  }, [online, offline]);

  return { online, suggest, findOne, register };
}
