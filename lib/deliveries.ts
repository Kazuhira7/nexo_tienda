// Entregas de mercadería de las marcas (docs/db/033). Pure module: labels, validation and the
// "what changed" comparison, shared by the brand portal, the store's review and node tests.
import type { DeliveryStatus } from "@/types/database";

export interface DeliveryLine {
  /** Existing line (review keeps what the brand sent in orig_*). */
  id?:         string;
  /** Existing product: the brand adds more pieces. Empty = a new product. */
  product_id?: string | null;
  code:        string;
  name:        string;
  price:       number;
  quantity:    number;
}

export interface SavedLine extends Required<Omit<DeliveryLine, "id" | "product_id">> {
  id:              string;
  product_id:      string | null;
  orig_code:       string | null;
  orig_name:       string | null;
  orig_price:      number | null;
  orig_quantity:   number | null;
  added_in_review: boolean;
  removed:         boolean;
}

export const DELIVERY_STATUS: Record<DeliveryStatus, { label: string; tone: string }> = {
  pending:   { label: "Por revisar",  tone: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200" },
  confirmed: { label: "Recibida",     tone: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200" },
  returned:  { label: "Por corregir", tone: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200" },
  withdrawn: { label: "Retirada",     tone: "bg-muted text-muted-foreground" },
};

export const MAX_DELIVERY_LINES = 200;

/** First problem in the lines, in words the person can act on; null when they're fine. */
export function deliveryProblem(lines: readonly DeliveryLine[]): string | null {
  if (!lines.length) return "Agrega al menos un producto a la entrega.";
  if (lines.length > MAX_DELIVERY_LINES) return `Divide la entrega: máximo ${MAX_DELIVERY_LINES} productos.`;
  const seen = new Set<string>();
  for (const [i, l] of lines.entries()) {
    const n = i + 1;
    const code = l.code.trim();
    if (!code) return `Escribe el código del producto ${n}.`;
    if (code.length > 60) return `El código del producto ${n} es muy largo.`;
    if (!l.name.trim()) return `Escribe el nombre del producto ${n} (${code}).`;
    if (l.name.trim().length > 120) return `El nombre del producto ${n} es muy largo.`;
    if (!Number.isFinite(l.price) || l.price < 0 || l.price > 99_999_999) return `Revisa el precio de ${l.name.trim()}.`;
    if (!Number.isInteger(l.quantity) || l.quantity <= 0 || l.quantity > 100_000) return `Revisa la cantidad de ${l.name.trim()}.`;
    const key = code.toLowerCase();
    if (seen.has(key)) return `El código ${code} está dos veces en la entrega.`;
    seen.add(key);
  }
  return null;
}

/** Lines ready for the database: trimmed text, prices to the cent. */
export function cleanLines(lines: readonly DeliveryLine[]): DeliveryLine[] {
  return lines.map((l) => ({
    ...(l.id ? { id: l.id } : {}),
    product_id: l.product_id || null,
    code:       l.code.trim(),
    name:       l.name.trim(),
    price:      Math.round(l.price * 100) / 100,
    quantity:   l.quantity,
  }));
}

export type LineChange =
  | { kind: "added" }
  | { kind: "removed" }
  | { kind: "changed"; fields: { field: "code" | "name" | "price" | "quantity"; from: string | number; to: string | number }[] }
  | { kind: "same" };

/** What the store changed in a line when it reviewed the delivery. */
export function lineChange(l: SavedLine): LineChange {
  if (l.added_in_review) return { kind: "added" };
  if (l.removed) return { kind: "removed" };
  const fields: Extract<LineChange, { kind: "changed" }>["fields"] = [];
  if (l.orig_code !== null && l.orig_code !== l.code) fields.push({ field: "code", from: l.orig_code, to: l.code });
  if (l.orig_name !== null && l.orig_name !== l.name) fields.push({ field: "name", from: l.orig_name, to: l.name });
  if (l.orig_price !== null && Number(l.orig_price) !== Number(l.price)) fields.push({ field: "price", from: Number(l.orig_price), to: Number(l.price) });
  if (l.orig_quantity !== null && l.orig_quantity !== l.quantity) fields.push({ field: "quantity", from: l.orig_quantity, to: l.quantity });
  return fields.length ? { kind: "changed", fields } : { kind: "same" };
}

export const FIELD_LABEL = { code: "código", name: "nombre", price: "precio", quantity: "cantidad" } as const;

/** Pieces and value of the lines that count (removed ones don't). */
export function deliveryTotals(lines: readonly { price: number; quantity: number; removed?: boolean }[]) {
  let pieces = 0, cents = 0;
  for (const l of lines) {
    if (l.removed) continue;
    pieces += l.quantity;
    cents += Math.round(Number(l.price) * 100) * l.quantity;
  }
  return { pieces, value: cents / 100 };
}
