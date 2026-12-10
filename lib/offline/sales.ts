// Reglas PURAS de la venta sin conexión (node las prueba sin navegador):
// búsqueda en el catálogo guardado, qué error es «sin internet» y qué error necesita revisión,
// y cómo se arma la llamada a register_sale para que la misma venta nunca quede dos veces.
import { normalizeText } from "../catalog";

type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/** Lo que la caja guarda de cada producto para vender sin internet. */
export interface LocalProduct {
  id: string;
  code: string;
  name: string;
  price: number;
  stock_quantity: number;
  image_url: string | null;
  active: boolean;
  brands: { name: string } | null;
}

export type PaymentMethodCode = "cash" | "pos" | "transfer" | "credit" | "mixed";

export interface SaleItemInput { product_id: string; quantity: number; unit_price: number; discount: number }
export interface SalePaymentInput { method: string; amount: number; account?: string | null }

/** Una venta guardada en el equipo que espera subir. */
export interface PendingSale {
  clientId: string;   // código de la caja: register_sale no la guarda dos veces
  orgId: string;      // solo sube con la sesión del mismo negocio
  userId: string;
  soldAt: string;     // ISO: la venta cuenta en esta hora
  customerId: string | null;
  paymentMethod: PaymentMethodCode;
  items: SaleItemInput[];
  payments: SalePaymentInput[];
  shipping: number;
  total: number;
  /** Mensaje para el dueño cuando la base rechazó la venta (no se borra: alguien la revisa). */
  problem?: string;
  attempts: number;
}

/** Exacto por código primero (lector de barras), después por palabras en nombre o código. */
export function searchLocal(products: LocalProduct[], term: string, limit = 6): LocalProduct[] {
  const q = normalizeText(term);
  if (!q) return [];
  const active = products.filter((p) => p.active);
  const exact = active.filter((p) => normalizeText(p.code) === q);
  const words = q.split(" ");
  const rest = active.filter((p) => {
    if (exact.includes(p)) return false;
    const hay = normalizeText(`${p.name} ${p.code}`);
    return words.every((w) => hay.includes(w));
  });
  // Los que empiezan por lo escrito van primero
  rest.sort((a, b) => Number(!normalizeText(a.code).startsWith(q)) - Number(!normalizeText(b.code).startsWith(q))
    || a.name.localeCompare(b.name, "es"));
  return [...exact, ...rest].slice(0, limit);
}

/** Resta lo vendido sin conexión a la copia local, para que la caja vea cuánto queda. */
export function applyLocalSale(products: LocalProduct[], items: SaleItemInput[]): LocalProduct[] {
  const sold = new Map<string, number>();
  for (const i of items) sold.set(i.product_id, (sold.get(i.product_id) ?? 0) + i.quantity);
  return products.map((p) => (sold.has(p.id) ? { ...p, stock_quantity: p.stock_quantity - sold.get(p.id)! } : p));
}

/**
 * ¿El error es por falta de conexión (se guarda y se reintenta) o la base respondió que no?
 * supabase-js devuelve los fallos de red como error con mensaje «Failed to fetch»/«NetworkError»
 * o sin código de Postgres; los rechazos de la base traen code (P0001, 23505…).
 */
export function isNetworkError(error: { message?: string; code?: string } | null | undefined): boolean {
  if (!error) return false;
  const msg = error.message ?? "";
  if (/failed to fetch|networkerror|network request failed|load failed|fetch failed|timeout|aborted/i.test(msg)) return true;
  return !error.code;
}

/** La base aún no tiene la versión con venta sin conexión (migración 035 pendiente). */
export function isMissingOfflineSupport(error: { message?: string; code?: string } | null | undefined): boolean {
  return error?.code === "PGRST202" || /p_client_id|p_offline|p_sold_at/.test(error?.message ?? "");
}

/** Parámetros de register_sale; offline=true cuando la venta se hizo sin conexión. */
export function saleRpcArgs(sale: PendingSale, offline: boolean) {
  return {
    p_customer_id: sale.customerId,
    p_payment_method: sale.paymentMethod,
    p_sold_by: sale.userId,
    p_items: sale.items as unknown as Json,
    p_payments: sale.payments as unknown as Json,
    p_shipping: sale.shipping,
    p_client_id: sale.clientId,
    p_sold_at: offline ? sale.soldAt : null,
    p_offline: offline,
  };
}

/** Lo que falta subir de esta sesión (otro negocio u otra persona en el mismo equipo no se mezcla). */
export function pendingFor(sales: PendingSale[], orgId: string, userId: string): PendingSale[] {
  return sales
    .filter((s) => s.orgId === orgId && s.userId === userId)
    .sort((a, b) => a.soldAt.localeCompare(b.soldAt));
}

/** Frase corta para el aviso: «3 ventas por subir». */
export function pendingLabel(count: number): string {
  return count === 1 ? "1 venta por subir" : `${count} ventas por subir`;
}
