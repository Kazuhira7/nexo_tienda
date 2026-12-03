// Inventory import from a spreadsheet (.xlsx or .csv, "as it comes"): fields, row rules, generated
// codes and the plan shown in the preview. Shared by the importer screen and its server actions;
// nothing here touches the database.
//
// Rules that protect existing data:
// - An empty cell (or a column marked "No usar") never overwrites: existing products keep that value.
//   New products get stock 0 and no cost/description; a new product without price is rejected.
// - The import never changes whether a product is active. New products start active.
// - Brands that don't exist are only created when the owner confirmed them in the preview.
// - Generated codes only create products: if one is taken by then, the row is skipped, never merged.

import {
  capitalize, cellNumber, cellText, dataRows, nameKey,
  type FieldDef, type Mapping, type NumberConvention, type RowIssue, type Table,
} from "./sheet-table";

export type { RowIssue };

export interface ImportRow {
  line:           number;          // row number as Excel shows it
  brand_name:     string;
  code:           string;
  name:           string;
  price:          number | null;   // null = keep the current value
  cost:           number | null;
  stock_quantity: number | null;
  description:    string | null;
  /** The code was generated here: the row may only create a product. */
  new_only?:      boolean;
}

export interface ImportColumns {
  brand:       boolean;
  code:        boolean;
  price:       boolean;
  cost:        boolean;
  stock:       boolean;
  description: boolean;
}

export interface ParsedFile {
  rows:    ImportRow[];
  issues:  RowIssue[];
  columns: ImportColumns;
  /** Blank rows, totals and repeated titles that were left out. */
  skipped: number;
}

export interface ImportPreviewData {
  existingCodes: string[];
  brands:        { name: string; active: boolean }[];
  /** Existing codes that start with a generated-code prefix ("GE-…"), to number after them. */
  prefixCodes:   string[];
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

export type InventoryField = "brand" | "code" | "name" | "variant" | "price" | "cost" | "stock" | "description";

const FIELDS: FieldDef<InventoryField>[] = [
  {
    key: "brand", label: "Marca", required: true,
    synonyms: ["marca", "brand", "brand name", "nombre marca", "proveedor", "proveedora", "vendedor", "vendedora",
      "emprendedor", "emprendedora", "emprendimiento"],
  },
  {
    key: "code", label: "Código",
    hint: "Si tu archivo no trae códigos, elige «No usar» y genéralos.",
    synonyms: ["codigo", "cod", "code", "sku", "ref", "referencia", "codigo barras", "barras", "codigo producto",
      "cod producto", "codigo articulo", "id producto"],
  },
  {
    key: "name", label: "Nombre", required: true, fallbackFrom: "description",
    synonyms: ["nombre", "producto", "nombre producto", "articulo", "nombre articulo", "name", "descripcion corta",
      "producto nombre"],
  },
  {
    key: "variant", label: "Variante",
    hint: "Tono, talla, color o sabor: se agrega al nombre, por ejemplo «Labial · Rojo 05».",
    synonyms: ["variante", "tono", "tonos", "talla", "tallas", "color", "colores", "sabor", "modelo", "presentacion",
      "tamano", "medida"],
  },
  {
    key: "price", label: "Precio",
    hint: "Obligatorio para productos nuevos; sin columna, los que ya existen conservan su precio.",
    synonyms: ["precio", "precio venta", "p venta", "pvp", "precio publico", "costo publico", "precio unitario",
      "precio unidad", "valor", "valor venta", "price"],
  },
  {
    key: "cost", label: "Costo",
    synonyms: ["costo", "precio compra", "costo unitario", "costo unidad", "p compra", "cost"],
  },
  {
    key: "stock", label: "Stock",
    hint: "Sin columna, los productos que ya existen conservan sus existencias.",
    synonyms: ["stock", "existencia", "existencias", "cantidad", "inventario", "unidades", "cant", "stock quantity",
      "disponible", "qty"],
  },
  {
    key: "description", label: "Descripción",
    synonyms: ["descripcion", "detalle", "detalles", "notas", "nota", "observaciones", "description"],
  },
];

/** Fields of the mapping step; "Marca" only where products belong to brands. */
export function inventoryFields(useBrands: boolean): FieldDef<InventoryField>[] {
  return useBrands ? FIELDS : FIELDS.filter((f) => f.key !== "brand");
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
  const target = nameKey(name).replace(/[^a-z0-9]/g, "");
  if (!target) return null;
  let best: { name: string; d: number } | null = null;
  for (const candidate of existing) {
    const other = nameKey(candidate).replace(/[^a-z0-9]/g, "");
    const d = distance(target, other);
    const limit = Math.min(target.length, other.length) <= 5 ? 1 : 2;
    if (d <= limit && (!best || d < best.d)) best = { name: candidate, d };
  }
  return best?.name ?? null;
}

/** Excel turned a long number typed as text into "7.50123E+12": the digits are already lost. */
const SCIENTIFIC = /^\d+([.,]\d+)?e\+\d+$/i;

export interface ParseOptions {
  useBrands:     boolean;
  convention:    NumberConvention;
  /** Rows without code get one generated (see assignGeneratedCodes) instead of being rejected. */
  generateCodes: boolean;
  /** Every row belongs to this brand (a file per brand); the brand column, if any, is ignored. */
  fixedBrand?:   string | null;
}

/** Max length of a product name (products.name and the import schema). */
export const MAX_NAME = 200;

/** "Labial" + "Rojo 05" → "Labial · Rojo 05"; the variant is skipped when the name already says it. */
export function nameWithVariant(name: string, variant: string): string {
  if (!variant || !name) return name;
  return nameKey(name).includes(nameKey(variant)) ? name : `${name} · ${variant}`;
}

export function parseInventoryTable(
  table: Table, headerIndex: number, mapping: Mapping<InventoryField>, opts: ParseOptions,
): ParsedFile {
  const { useBrands, convention, generateCodes } = opts;
  const fixedBrand = useBrands ? cleanBrandName(opts.fixedBrand ?? "") : "";
  const map: Mapping<InventoryField> = { ...mapping, ...(useBrands && !fixedBrand ? {} : { brand: null }) };
  const columns: ImportColumns = {
    brand: map.brand !== null || !!fixedBrand, code: map.code !== null, price: map.price !== null, cost: map.cost !== null,
    stock: map.stock !== null, description: map.description !== null,
  };
  const { rows: lines, skipped } = dataRows(table, headerIndex, map);

  const rows: ImportRow[] = [];
  const issues: RowIssue[] = [];
  const seen = new Map<string, number>();

  for (const { line, cells } of lines) {
    const at = (k: InventoryField) => (map[k] !== null ? cells[map[k]] : null);
    const code = cellText(at("code"));
    const name = nameWithVariant(cellText(at("name")), cellText(at("variant")));
    const brand = useBrands ? fixedBrand || cleanBrandName(cellText(at("brand"))) : "";
    const problems: string[] = [];

    if (!code && !generateCodes) problems.push("falta el código");
    else if (SCIENTIFIC.test(code)) {
      problems.push("Excel cambió el código a notación científica; pon esa columna como Texto, escribe el código de nuevo y guarda");
    } else if (code.length > 80) problems.push("el código es demasiado largo");
    if (!name) problems.push("falta el nombre");
    else if (name.length > MAX_NAME) problems.push("el nombre (con la variante) es demasiado largo");
    if (useBrands && !brand) problems.push("falta la marca");

    const number = (k: InventoryField, label: string, maxDecimals: number, max: number) => {
      const r = cellNumber(at(k), convention, { maxDecimals });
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
      continue;
    }
    if (code) seen.set(code, line);
    const description = cellText(at("description"));
    rows.push({
      line, brand_name: brand, code, name, price, cost,
      stock_quantity: stock,
      description: description || null,
      ...(code ? {} : { new_only: true }),
    });
  }

  return { rows, issues, columns, skipped };
}

/** Prefix of generated codes: initials of the brand ("Glam Express" → "GE", "Flor" → "FLO"), else "PRD". */
export function codePrefix(brandName: string | null | undefined): string {
  const words = nameKey(brandName ?? "").toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
  if (words.length === 0) return "PRD";
  if (words.length === 1) return words[0].slice(0, 3);
  return words.slice(0, 3).map((w) => w[0]).join("");
}

/** Prefixes the rows without code will use, to look up the codes already taken with them. */
export function prefixesNeeded(rows: readonly ImportRow[], useBrands: boolean): string[] {
  return [...new Set(rows.filter((r) => !r.code).map((r) => codePrefix(useBrands ? r.brand_name : null)))];
}

/**
 * Gives every row without code the next free "PREFIX-0001" code: after the highest number already
 * used with that prefix, skipping any code that exists or is in the file. Mutates the rows.
 */
export function assignGeneratedCodes(rows: ImportRow[], useBrands: boolean, taken: Iterable<string>): number {
  const used = new Set(taken);
  for (const r of rows) if (r.code) used.add(r.code);
  const next = new Map<string, number>();
  const start = (prefix: string) => {
    const pattern = new RegExp(`^${prefix}-(\\d+)$`);
    let max = 0;
    for (const code of used) {
      const m = code.match(pattern);
      if (m) max = Math.max(max, Number(m[1]));
    }
    return max + 1;
  };
  let assigned = 0;
  for (const row of rows) {
    if (row.code) continue;
    const prefix = codePrefix(useBrands ? row.brand_name : null);
    let n = next.get(prefix) ?? start(prefix);
    let code = `${prefix}-${String(n).padStart(4, "0")}`;
    while (used.has(code)) { n++; code = `${prefix}-${String(n).padStart(4, "0")}`; }
    row.code = code;
    row.new_only = true;
    used.add(code);
    next.set(prefix, n + 1);
    assigned++;
  }
  return assigned;
}

export interface ImportPlan {
  toCreate:       ImportRow[];
  toUpdate:       ImportRow[];
  issues:         RowIssue[];   // rows the preview already knows will be skipped
  newBrands:      { name: string; products: number; similarTo: string | null }[];
  existingBrands: { name: string; products: number; active: boolean }[];
  newWithoutStock: number;
  /** Codes generated for rows that had none. */
  generated:      number;
  /** Blank rows, totals and repeated titles left out of the file. */
  skipped:        number;
}

/** What will happen with each row, given what the business already has. */
export function planImport(parsed: ParsedFile, data: ImportPreviewData, useBrands: boolean): ImportPlan {
  const existing = new Set(data.existingCodes);
  const brandsByKey = new Map(data.brands.map((b) => [brandKey(b.name), b]));
  const toCreate: ImportRow[] = [];
  const toUpdate: ImportRow[] = [];
  const issues: RowIssue[] = [...parsed.issues];

  for (const row of parsed.rows) {
    if (existing.has(row.code) && row.new_only) {
      issues.push({ line: row.line, code: row.code, message: "El código generado ya lo usa otro producto. Vuelve a cargar el archivo." });
    } else if (existing.has(row.code)) toUpdate.push(row);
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
    generated: toCreate.filter((r) => r.new_only).length,
    skipped: parsed.skipped,
  };
}
