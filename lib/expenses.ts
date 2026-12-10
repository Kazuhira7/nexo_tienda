// Gastos y utilidad del mes (docs/db/032). Pure module: labels, month math and the profit summary,
// shared by /gastos, /caja and node tests.
import type { ExpenseCategory } from "@/types/database";

export const EXPENSE_CATEGORIES: { id: ExpenseCategory; label: string; hint: string }[] = [
  { id: "alquiler",      label: "Alquiler",               hint: "Local, bodega" },
  { id: "servicios",     label: "Luz y agua",             hint: "Recibos de luz, agua, gas" },
  { id: "internet",      label: "Internet y teléfono",    hint: "Internet, recargas, plan" },
  { id: "sueldos",       label: "Sueldos",                hint: "Pagos al personal" },
  { id: "insumos",       label: "Insumos",                hint: "Bolsas, limpieza, papelería" },
  { id: "publicidad",    label: "Publicidad",             hint: "Anuncios, impresiones" },
  { id: "transporte",    label: "Transporte",             hint: "Gasolina, taxi, pasajes" },
  { id: "envios",        label: "Envíos a clientes",      hint: "Cargo Trans, mandaderos: lo cobraste al cliente" },
  { id: "mantenimiento", label: "Mantenimiento",          hint: "Reparaciones, equipo" },
  { id: "impuestos",     label: "Impuestos y alcaldía",   hint: "DGI, alcaldía, permisos" },
  { id: "otros",         label: "Otros",                  hint: "Lo que no cabe arriba" },
];

export const EXPENSE_LABEL = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c.id, c.label])) as Record<ExpenseCategory, string>;

export function isExpenseCategory(v: string): v is ExpenseCategory {
  return EXPENSE_CATEGORIES.some((c) => c.id === v);
}

/** "2026-12" for a YYYY-MM-DD day. */
export const monthOf = (day: string) => day.slice(0, 7);

/** First and last day of a "YYYY-MM" month. */
export function monthBounds(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, "0")}` };
}

/** "2026-11" ← "2026-12" (delta −1). */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export function isMonth(v: string | undefined | null): v is string {
  return !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
}

/** "diciembre de 2026" */
export function monthLabel(month: string): string {
  return new Date(`${month}-15T12:00:00Z`).toLocaleDateString("es-NI", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** Totals by category, largest first. */
export function byCategory(rows: readonly { category: ExpenseCategory; amount: number }[]): { category: ExpenseCategory; amount: number }[] {
  const cents = new Map<ExpenseCategory, number>();
  for (const r of rows) cents.set(r.category, (cents.get(r.category) ?? 0) + Math.round(r.amount * 100));
  return [...cents].map(([category, c]) => ({ category, amount: c / 100 })).sort((a, b) => b.amount - a.amount);
}

/**
 * How the month's profit is read for each kind of business:
 * - tienda: net sales − cost of what was sold − expenses
 * - colectivo: what the store kept in its settlements (commission, space, card fee) − expenses
 * - restaurante: net sales − expenses (dish cost isn't tracked yet)
 */
export type ProfitKind = "tienda" | "colectivo" | "restaurante";

export interface ProfitInput {
  kind:          ProfitKind;
  sales:         number; // ventas netas del mes (sin anuladas)
  costOfSales:   number; // tienda: costo de lo vendido (kardex)
  unitsNoCost:   number; // tienda: unidades vendidas sin costo registrado
  storeIncome:   number; // colectivo: lo que retuvo en liquidaciones del mes
  expenses:      number; // gastos del negocio, sin los envíos a clientes
  shippingIn?:   number; // envíos que pagaron los clientes junto con sus compras
  shippingOut?:  number; // envíos que pagó la tienda (sin los que quedaron a cuenta de una marca)
}

export interface ProfitLine { label: string; amount: number; sign: 1 | -1 | 0 }
export interface ProfitSummary { lines: ProfitLine[]; profit: number; margin: number | null; note: string | null }

export function profitSummary(p: ProfitInput): ProfitSummary {
  const c = (n: number) => Math.round(n * 100);
  let income: number, lines: ProfitLine[], note: string | null = null;
  if (p.kind === "colectivo") {
    income = c(p.storeIncome);
    lines = [{ label: "Lo que te quedó de las marcas", amount: p.storeIncome, sign: 1 }];
    note = "Cuenta solo las liquidaciones guardadas del mes (comisión, espacio y comisión del POS).";
  } else if (p.kind === "tienda") {
    income = c(p.sales) - c(p.costOfSales);
    lines = [
      { label: "Ventas", amount: p.sales, sign: 1 },
      { label: "Costo de lo vendido", amount: p.costOfSales, sign: -1 },
    ];
    if (p.unitsNoCost > 0) {
      note = `${p.unitsNoCost} ${p.unitsNoCost === 1 ? "unidad vendida no tiene" : "unidades vendidas no tienen"} costo: ponles costo en Inventario para que la utilidad sea exacta.`;
    }
  } else {
    income = c(p.sales);
    lines = [{ label: "Ventas", amount: p.sales, sign: 1 }];
    note = "Todavía no restamos el costo de los platillos: la utilidad real es menor.";
  }
  // Los envíos pasan por la tienda: lo que cobró al cliente menos lo que pagó al transportista
  const shipIn = p.shippingIn ?? 0, shipOut = p.shippingOut ?? 0;
  const shipNet = c(shipIn) - c(shipOut);
  if (shipIn > 0 || shipOut > 0) {
    lines.push({ label: "Envíos (cobrados menos pagados)", amount: Math.abs(shipNet) / 100, sign: shipNet === 0 ? 0 : shipNet > 0 ? 1 : -1 });
  }
  lines.push({ label: "Gastos", amount: p.expenses, sign: -1 });
  const profit = (income + shipNet - c(p.expenses)) / 100;
  const base = p.kind === "colectivo" ? p.storeIncome : p.sales;
  return { lines, profit, margin: base > 0 ? Math.round((profit / base) * 1000) / 10 : null, note };
}
