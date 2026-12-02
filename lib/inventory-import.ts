// Inventory import from a spreadsheet (CSV saved from Excel): shared types and pure helpers
// for the importer screen and its server actions. Nothing here touches the database.
//
// Rules that protect existing data:
// - An empty cell (or a missing column) never overwrites: existing products keep that value.
//   New products get stock 0 and no cost/description; a new product without price is rejected.
// - The import never changes whether a product is active. New products start active.
// - Brands that don't exist are only created when the owner confirmed them in the preview.

import { readCsv, parseNumber, type Delimiter } from "@/lib/csv";

export interface ImportRow {
  line:           number;          // row number as Excel shows it (header = 1)
  brand_name:     string;
  code:           string;
  name:           string;
  price:          number | null;   // null = keep the current value
  cost:           number | null;
  stock_quantity: number | null;
  description:    string | null;
}

export interface RowIssue {
  line:    number;
  code:    string;
  message: string;
}

export interface ImportColumns {
  brand:       boolean;
  price:       boolean;
  cost:        boolean;
  stock:       boolean;
  description: boolean;
}

export interface ParsedFile {
  rows:           ImportRow[];
  issues:         RowIssue[];
  delimiter:      Delimiter;
  columns:        ImportColumns;
  missingColumns: string[];
}

export interface ImportPreviewData {
  existingCodes: string[];
  brands:        { name: string; active: boolean }[];
}

export interface ImportResult {
  created:       number;
  updated:       number;
  brandsCreated: string[];
  issues:        RowIssue[];
  error?:        string;
}

/** Rows sent to the server per call: keeps each request well under the 1 MB Server Action limit. */
export const IMPORT_BATCH_SIZE = 300;
export const MAX_PRICE = 9_999_999_999;   // numeric(12,2)
export const MAX_STOCK = 1_000_000_000;

const HEADER_KEYS = {
  brand:       ["marca", "brand", "brand name"],
  code:        ["codigo", "code", "sku", "barras", "codigo de barras"],
  name:        ["nombre", "name", "producto", "nombre del producto", "descripcion corta"],
  price:       ["precio", "price", "precio venta", "precio de venta"],
  cost:        ["costo", "cost", "precio compra", "precio de compra"],
  stock:       ["stock", "stock quantity", "cantidad", "existencias", "existencia", "inventario"],
  description: ["descripcion", "description", "detalle"],
} as const;

type HeaderKey = keyof typeof HEADER_KEYS;

function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function normalizeHeader(h: string): string {
  return stripAccents(h.toLowerCase()).replace(/[^a-z0-9]+/g, " ").trim();
}

/** Same brand for the importer: case and extra spaces don't matter ("Glam  express" = "Glam Express"). */
export function brandKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export function cleanBrandName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

function distance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return prev[b.length];
}

/** Existing brand a new name probably meant to be ("Glam Expres" → "Glam Express"), if any. */
export function similarBrand(name: string, existing: readonly string[]): string | null {
  const target = stripAccents(brandKey(name)).replace(/[^a-z0-9]/g, "");
  if (!target) return null;
  let best: { name: string; d: number } | null = null;
  for (const candidate of existing) {
    const other = stripAccents(brandKey(candidate)).replace(/[^a-z0-9]/g, "");
    const d = distance(target, other);
    const limit = Math.min(target.length, other.length) <= 5 ? 1 : 2;
    if (d <= limit && (!best || d < best.d)) best = { name: candidate, d };
  }
  return best?.name ?? null;
}

const COLUMN_LABEL: Record<HeaderKey, string> = {
  brand: "marca", code: "codigo", name: "nombre", price: "precio",
  cost: "costo", stock: "stock", description: "descripcion",
};

export function parseInventoryFile(text: string, useBrands: boolean): ParsedFile {
  const { rows: table, delimiter } = readCsv(text);
  const [header = [], ...lines] = table;
  const cols = header.map(normalizeHeader);
  const idx = Object.fromEntries(
    (Object.keys(HEADER_KEYS) as HeaderKey[]).map((k) => [k, cols.findIndex((h) => (HEADER_KEYS[k] as readonly string[]).includes(h))]),
  ) as Record<HeaderKey, number>;

  const columns: ImportColumns = {
    brand: idx.brand >= 0, price: idx.price >= 0, cost: idx.cost >= 0,
    stock: idx.stock >= 0, description: idx.description >= 0,
  };
  const required: HeaderKey[] = useBrands ? ["brand", "code", "name"] : ["code", "name"];
  const missingColumns = required.filter((k) => idx[k] < 0).map((k) => COLUMN_LABEL[k]);
  if (missingColumns.length > 0) return { rows: [], issues: [], delimiter, columns, missingColumns };

  const rows: ImportRow[] = [];
  const issues: RowIssue[] = [];
  const seen = new Map<string, number>();

  lines.forEach((values, i) => {
    const line = i + 2;
    const at = (k: HeaderKey) => (idx[k] >= 0 ? values[idx[k]] ?? "" : "");
    const code = at("code").trim();
    const name = at("name").trim();
    const brand = useBrands ? cleanBrandName(at("brand")) : "";
    const problems: string[] = [];

    if (!code) problems.push("falta el código");
    else if (/^\d+([.,]\d+)?e\+\d+$/i.test(code)) {
      problems.push("Excel cambió el código a notación científica; pon esa columna como Texto y guarda de nuevo");
    }
    if (!name) problems.push("falta el nombre");
    if (useBrands && !brand) problems.push("falta la marca");

    const number = (k: HeaderKey, label: string, maxDecimals: number, max: number) => {
      const r = parseNumber(at(k), delimiter, { maxDecimals });
      if (!r.ok) { problems.push(`${label}: ${r.reason}`); return null; }
      if (r.value !== null && r.value > max) { problems.push(`${label}: el número es demasiado grande`); return null; }
      return r.value;
    };
    const price = number("price", "precio", 2, MAX_PRICE);
    const cost = number("cost", "costo", 2, MAX_PRICE);
    const stock = number("stock", "stock", 0, MAX_STOCK);

    if (code && seen.has(code)) problems.push(`el código ya aparece en la fila ${seen.get(code)}`);

    if (problems.length > 0) {
      issues.push({ line, code, message: capitalize(problems.join("; ")) + "." });
      return;
    }
    seen.set(code, line);
    const description = at("description").trim();
    rows.push({
      line, brand_name: brand, code, name, price, cost,
      stock_quantity: stock,
      description: description || null,
    });
  });

  return { rows, issues, delimiter, columns, missingColumns };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export interface ImportPlan {
  toCreate:       ImportRow[];
  toUpdate:       ImportRow[];
  issues:         RowIssue[];   // rows the preview already knows will be skipped
  newBrands:      { name: string; products: number; similarTo: string | null }[];
  existingBrands: { name: string; products: number; active: boolean }[];
  newWithoutStock: number;
}

/** What will happen with each row, given what the business already has. */
export function planImport(parsed: ParsedFile, data: ImportPreviewData, useBrands: boolean): ImportPlan {
  const existing = new Set(data.existingCodes);
  const brandsByKey = new Map(data.brands.map((b) => [brandKey(b.name), b]));
  const toCreate: ImportRow[] = [];
  const toUpdate: ImportRow[] = [];
  const issues: RowIssue[] = [...parsed.issues];

  for (const row of parsed.rows) {
    if (existing.has(row.code)) toUpdate.push(row);
    else if (row.price === null) {
      issues.push({ line: row.line, code: row.code, message: "Es un producto nuevo y no tiene precio." });
    } else toCreate.push(row);
  }
  issues.sort((a, b) => a.line - b.line);

  const newBrands = new Map<string, { name: string; products: number; similarTo: string | null }>();
  const existingBrands = new Map<string, { name: string; products: number; active: boolean }>();
  if (useBrands) {
    const known = data.brands.map((b) => b.name);
    for (const row of [...toCreate, ...toUpdate]) {
      const key = brandKey(row.brand_name);
      const match = brandsByKey.get(key);
      if (match) {
        const entry = existingBrands.get(key) ?? { name: match.name, products: 0, active: match.active };
        entry.products++;
        existingBrands.set(key, entry);
      } else {
        const entry = newBrands.get(key) ?? { name: row.brand_name, products: 0, similarTo: similarBrand(row.brand_name, known) };
        entry.products++;
        newBrands.set(key, entry);
      }
    }
  }

  // Two spellings of the same new brand in one file ("Flor Boutique" / "Flor Boutik")
  const fresh = [...newBrands.values()];
  for (const brand of fresh) {
    brand.similarTo ??= similarBrand(brand.name, fresh.filter((b) => b !== brand).map((b) => b.name));
  }

  return {
    toCreate, toUpdate, issues,
    newBrands: fresh,
    existingBrands: [...existingBrands.values()],
    newWithoutStock: toCreate.filter((r) => r.stock_quantity === null).length,
  };
}
