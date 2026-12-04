// Kardex: every change in a product's stock, with its reason and the balance after it (docs/db/031).
// Pure module: labels and the Excel rows, shared by the owner's page, the brand portal and the tests.
import type { MoveKind } from "@/types/database";
import type { ExportColumn, ExportValue } from "@/lib/sheet-export";

export interface KardexMove {
  kind:       MoveKind;
  quantity:   number;
  balance:    number;
  unit_cost:  number | null;
  note:       string | null;
  created_at: string;
  sale_number: number | null;
}

/** «Entrada», «Venta #12», «Retiro de la marca»… In collectives the stock belongs to the brands. */
export function moveLabel(kind: MoveKind, useBrands: boolean): string {
  switch (kind) {
    case "inicial":     return "Saldo inicial";
    case "entrada":     return useBrands ? "Entrada de la marca" : "Entrada";
    case "venta":       return "Venta";
    case "anulacion":   return "Venta anulada";
    case "ajuste":      return "Ajuste";
    case "retiro":      return useBrands ? "Retiro de la marca" : "Retiro";
    case "importacion": return "Importación";
  }
}

/** What the row says next to its kind: the note, or the sale it came from. */
export function moveDetail(m: Pick<KardexMove, "kind" | "note" | "sale_number">): string {
  if ((m.kind === "venta" || m.kind === "anulacion") && m.sale_number !== null) {
    return m.kind === "venta" ? `Venta #${m.sale_number}` : `Se anuló la venta #${m.sale_number}`;
  }
  return m.note ?? "";
}

const COLUMNS: ExportColumn[] = [
  { header: "Fecha",          width: 18, type: "text" },
  { header: "Movimiento",     width: 20, type: "text" },
  { header: "Detalle",        width: 36, type: "text" },
  { header: "Entra",          width: 9,  type: "integer" },
  { header: "Sale",           width: 9,  type: "integer" },
  { header: "Saldo",          width: 9,  type: "integer" },
  { header: "Costo unitario", width: 14, type: "money" },
];

/** Collectives don't track purchase cost (the stock is the brands'), so their file has no cost column. */
export function kardexColumns(useBrands: boolean): ExportColumn[] {
  return useBrands ? COLUMNS.slice(0, 6) : COLUMNS;
}

/** Oldest first, as a kardex reads on paper: each balance follows from the one above. */
export function kardexRows(
  moves: readonly KardexMove[], useBrands: boolean, when: (iso: string) => string,
): ExportValue[][] {
  return [...moves]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((m) => [
      when(m.created_at),
      moveLabel(m.kind, useBrands),
      moveDetail(m) || null,
      m.quantity > 0 ? m.quantity : null,
      m.quantity < 0 ? -m.quantity : null,
      m.balance,
      ...(useBrands ? [] : [m.unit_cost]),
    ]);
}
