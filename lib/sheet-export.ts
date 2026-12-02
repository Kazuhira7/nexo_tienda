// Excel downloads (inventory, brands, customers): the columns are the ones the importers recognize,
// so a downloaded file can be edited in Excel and uploaded again to update the same records.
// Pure module: the server action builds the rows, the browser turns them into an .xlsx.

export type ExportColumnType = "text" | "integer" | "money" | "percent" | "yesno";
export type ExportValue = string | number | boolean | null;

export interface ExportColumn {
  header: string;
  /** Excel column width, in characters. */
  width:  number;
  type:   ExportColumnType;
}

export interface SheetExport {
  fileName: string;
  sheet:    string;
  columns:  ExportColumn[];
  rows:     ExportValue[][];
}

/** "Glam Express Boutique" → "glam-express-boutique". */
export function fileSlug(name: string): string {
  return name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
}

/** "inventario-glam-express-2026-12-02.xlsx" (day as YYYY-MM-DD in the business's timezone). */
export function exportFileName(kind: string, orgName: string, day: string, extra?: string | null): string {
  const parts = [kind, fileSlug(orgName) || "negocio", extra ? fileSlug(extra) : "", day].filter(Boolean);
  return `${parts.join("-")}.xlsx`;
}

// ── Inventory ──

export interface InventoryExportProduct {
  brand:       string | null;
  code:        string;
  name:        string;
  price:       number;
  cost:        number | null;
  stock:       number;
  description: string | null;
  active:      boolean;
}

export function inventoryColumns(useBrands: boolean): ExportColumn[] {
  return [
    ...(useBrands ? [{ header: "marca", width: 22, type: "text" as const }] : []),
    { header: "codigo",      width: 18, type: "text" },
    { header: "nombre",      width: 36, type: "text" },
    { header: "precio",      width: 12, type: "money" },
    { header: "costo",       width: 12, type: "money" },
    { header: "stock",       width: 9,  type: "integer" },
    { header: "descripcion", width: 40, type: "text" },
    { header: "activo",      width: 8,  type: "yesno" },
  ];
}

export function inventoryRows(products: readonly InventoryExportProduct[], useBrands: boolean): ExportValue[][] {
  return products.map((p) => [
    ...(useBrands ? [p.brand ?? ""] : []),
    p.code, p.name, Number(p.price), p.cost === null ? null : Number(p.cost), p.stock, p.description ?? "", p.active,
  ]);
}

// ── Brands ──

export interface BrandExportRow {
  name:            string;
  contact_name:    string | null;
  phone:           string | null;
  email:           string | null;
  space_fee:       number;
  commission_rate: number;
  fee_day:         number;
  fee_mode?:       "discount" | "separate";
  active:          boolean;
}

export const BRAND_COLUMNS: ExportColumn[] = [
  { header: "marca",        width: 26, type: "text" },
  { header: "contacto",     width: 24, type: "text" },
  { header: "telefono",     width: 14, type: "text" },
  { header: "correo",       width: 28, type: "text" },
  { header: "mensualidad",  width: 13, type: "money" },
  { header: "comision",     width: 10, type: "percent" },
  { header: "dia de cobro", width: 12, type: "integer" },
  { header: "como paga la mensualidad", width: 24, type: "text" },
  { header: "activa",       width: 8,  type: "yesno" },
];

export function brandRows(brands: readonly BrandExportRow[]): ExportValue[][] {
  return brands.map((b) => [
    b.name, b.contact_name ?? "", b.phone ?? "", b.email ?? "",
    Number(b.space_fee), Number(b.commission_rate), b.fee_day, b.fee_mode === "separate" ? "aparte" : "descuento", b.active,
  ]);
}

// ── Customers ──

export interface CustomerExportRow {
  name:  string;
  phone: string | null;
  email: string | null;
  notes: string | null;
}

export const CUSTOMER_COLUMNS: ExportColumn[] = [
  { header: "nombre",   width: 30, type: "text" },
  { header: "telefono", width: 14, type: "text" },
  { header: "correo",   width: 28, type: "text" },
  { header: "notas",    width: 44, type: "text" },
];

export function customerRows(customers: readonly CustomerExportRow[]): ExportValue[][] {
  return customers.map((c) => [c.name, c.phone ?? "", c.email ?? "", c.notes ?? ""]);
}

// ── Workbook ──

/** A cell for write-excel-file: codes and phones as text (no scientific notation), amounts as numbers. */
export interface WorkbookCell {
  value?:      string | number;
  type?:       StringConstructor | NumberConstructor;
  format?:     string;
  fontWeight?: "bold";
  align?:      "left" | "center" | "right";
}

const FORMATS: Partial<Record<ExportColumnType, string>> = {
  money:   "#,##0.00",
  integer: "0",
};

/** Header in bold, then one row per record, ready for write-excel-file. */
export function workbookData(exp: Pick<SheetExport, "columns" | "rows">): (WorkbookCell | null)[][] {
  const header = exp.columns.map((c): WorkbookCell => ({ value: c.header, type: String, fontWeight: "bold" }));
  const body = exp.rows.map((row) =>
    exp.columns.map((col, i): WorkbookCell | null => {
      const v = row[i];
      if (v === null || v === undefined || v === "") return null;
      if (col.type === "yesno") return { value: v ? "sí" : "no", type: String };
      if (col.type === "text") return { value: String(v), type: String };
      return { value: Number(v), type: Number, format: FORMATS[col.type] };
    }),
  );
  return [header, ...body];
}
