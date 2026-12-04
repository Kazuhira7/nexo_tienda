// Cierre de caja: what should be in the drawer and what was counted, in córdobas and dólares.
// Pure (no imports): shared by the form, the server action and node tests. Amounts in córdobas.

export interface DrawerIn {
  opening:      number; // fondo inicial
  cashSales:    number; // ventas en efectivo
  cashAbonos:   number; // abonos de fiado en efectivo
  cashExpenses: number; // gastos pagados con dinero de la caja
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Debe haber en caja = fondo + ventas en efectivo + abonos en efectivo − gastos pagados de la caja. */
export function expectedCash(d: DrawerIn): number {
  return r2(d.opening + d.cashSales + d.cashAbonos - d.cashExpenses);
}

/** Córdobas + dólares × tasa, in córdobas. */
export function countedTotal(nio: number, usd: number, rate: number): number {
  return r2(nio + usd * (rate > 0 ? rate : 0));
}

/** "12.50" / "" → number; null when empty; NaN when not a valid amount ≥ 0. */
export function parseAmount(s: string): number | null {
  const t = s.trim().replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

export type DrawerResult = "cuadrada" | "sobrante" | "faltante";

export function drawerResult(difference: number): DrawerResult {
  const c = Math.round(difference * 100);
  return c === 0 ? "cuadrada" : c > 0 ? "sobrante" : "faltante";
}
