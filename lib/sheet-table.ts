// Spreadsheets "as they come": a table of cells read from .xlsx or .csv, the row that holds the
// column titles, and which column feeds each field of the import. Generic over the fields, so the
// inventory, brand and customer importers share the detection, the mapping step and the cell rules.
// Pure module with relative imports only: it runs in the browser, on the server and under
// `node --experimental-strip-types --test` (see lib/ts-resolve.mjs).

import { parseNumber, type Delimiter, type NumberResult } from "./csv";

export type Cell = string | number | boolean | Date | null | undefined;
export type Table = Cell[][];

/** How text numbers are written: a CSV says it with its delimiter; an .xlsx cell can be either. */
export type NumberConvention = Delimiter | "auto";

export interface FieldDef<K extends string = string> {
  key:       K;
  /** As shown in the mapping step ("Precio"). */
  label:     string;
  required?: boolean;
  /** Short help under the field in the mapping step. */
  hint?:     string;
  /** Column titles that mean this field, in order of preference; accents and case don't matter. */
  synonyms:  readonly string[];
  /** If no column matched this field, take the one detected for that other field ("Descripción" as name). */
  fallbackFrom?: K;
}

/** Field key → column index (0-based), or null for "No usar". */
export type Mapping<K extends string = string> = Record<K, number | null>;

/** A row left out of an import and why. `code` names the row (product code, brand or customer name). */
export interface RowIssue {
  line:    number;
  code:    string;
  message: string;
}

export const HEADER_SEARCH_ROWS = 20;

/** Loose e-mail check, the same in the preview and in the server action. */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STOPWORDS = new Set(["de", "del", "la", "el", "los", "las", "al", "en", "por", "para", "x", "y", "a", "o", "no", "n"]);

function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** "Precio de venta (C$)" → "precio venta"; "Código_de_barras" → "codigo barras". */
export function normalizeHeader(raw: string): string {
  return stripAccents(raw.toLowerCase())
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w && !STOPWORDS.has(w))
    .join(" ");
}

/** Same name for matching: case, accents and extra spaces don't matter ("María  López" = "maria lopez"). */
export function nameKey(name: string): string {
  return stripAccents(name.trim().replace(/\s+/g, " ").toLowerCase());
}

/** 0 = not this field. Exact titles always beat a title that only contains the word. */
function matchScore(header: string, synonyms: readonly string[]): number {
  if (!header) return 0;
  let best = 0;
  synonyms.forEach((synonym, i) => {
    const syn = normalizeHeader(synonym);
    if (!syn) return;
    if (header === syn) best = Math.max(best, 1000 + (100 - i));
    // "precio venta unitario" contains "precio venta"; long titles are sentences, not column names
    else if (header.split(" ").length <= 4 && ` ${header} `.includes(` ${syn} `)) best = Math.max(best, 100 + syn.length);
  });
  return best;
}

/** Best column for each field: each column feeds at most one field, the strongest match first. */
export function autoMapping<K extends string>(headerRow: readonly Cell[], fields: readonly FieldDef<K>[]): Mapping<K> {
  const headers = headerRow.map((c) => normalizeHeader(cellText(c)));
  const pairs: { key: K; col: number; score: number }[] = [];
  for (const field of fields) {
    headers.forEach((h, col) => {
      const score = matchScore(h, field.synonyms);
      if (score > 0) pairs.push({ key: field.key, col, score });
    });
  }
  pairs.sort((a, b) => b.score - a.score || a.col - b.col);

  const mapping = Object.fromEntries(fields.map((f) => [f.key, null])) as Mapping<K>;
  const used = new Set<number>();
  for (const { key, col } of pairs) {
    if (mapping[key] !== null || used.has(col)) continue;
    mapping[key] = col;
    used.add(col);
  }
  for (const field of fields) {
    const from = field.fallbackFrom;
    if (mapping[field.key] === null && from && mapping[from] !== null) {
      mapping[field.key] = mapping[from];
      mapping[from] = null;
    }
  }
  return mapping;
}

function mappedCount(mapping: Mapping): number {
  return Object.values(mapping).filter((c) => c !== null).length;
}

export interface HeaderDetection<K extends string = string> {
  /** Index in the table of the row with the column titles. */
  headerIndex: number;
  mapping:     Mapping<K>;
}

/**
 * The title row is the one, within the first 20, whose cells name the most fields
 * (titles, logos and blank rows above it are skipped). Ties go to the higher row.
 */
export function detectHeader<K extends string>(table: Table, fields: readonly FieldDef<K>[]): HeaderDetection<K> {
  let best: HeaderDetection<K> | null = null;
  let bestCount = 0;
  const limit = Math.min(table.length, HEADER_SEARCH_ROWS);
  for (let i = 0; i < limit; i++) {
    const mapping = autoMapping(table[i] ?? [], fields);
    const count = mappedCount(mapping);
    if (count > bestCount) { best = { headerIndex: i, mapping }; bestCount = count; }
  }
  if (best) return best;
  const firstFilled = table.findIndex((row) => !isBlank(row));
  const headerIndex = Math.max(firstFilled, 0);
  return { headerIndex, mapping: autoMapping([], fields) };
}

/** Mapping for a header row the person picked by hand. */
export function mappingForRow<K extends string>(table: Table, headerIndex: number, fields: readonly FieldDef<K>[]): Mapping<K> {
  return autoMapping(table[headerIndex] ?? [], fields);
}

/** "A", "B", … "Z", "AA" — as Excel names the columns. */
export function columnLetter(index: number): string {
  let n = index + 1;
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export interface ColumnOption {
  index: number;
  /** "C · Precio venta" or "C (sin título)". */
  label: string;
}

export function columnCount(table: Table): number {
  return table.reduce((max, row) => Math.max(max, row.length), 0);
}

export function columnOptions(table: Table, headerIndex: number): ColumnOption[] {
  const header = table[headerIndex] ?? [];
  return Array.from({ length: columnCount(table) }, (_, index) => {
    const title = cellText(header[index]);
    return { index, label: title ? `${columnLetter(index)} · ${title}` : `${columnLetter(index)} (sin título)` };
  });
}

/** First values under the title row, to check the choice in the mapping step. */
export function columnExamples(table: Table, headerIndex: number, col: number, count = 3): string[] {
  const out: string[] = [];
  for (let i = headerIndex + 1; i < table.length && out.length < count; i++) {
    const text = cellText(table[i]?.[col]);
    if (text) out.push(text);
  }
  return out;
}

/** An integer as Excel shows it: no scientific notation, no ".0" (barcodes, phones). */
export function numberText(n: number): string {
  if (Number.isInteger(n) && Math.abs(n) < 1e21) return BigInt(n).toString();
  return String(n);
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Any cell as the text the person sees in Excel (dates as DD/MM/AAAA). */
export function cellText(cell: Cell): string {
  if (cell === null || cell === undefined) return "";
  if (typeof cell === "string") return cell.trim();
  if (typeof cell === "number") return Number.isFinite(cell) ? numberText(cell) : "";
  if (typeof cell === "boolean") return cell ? "Sí" : "No";
  return `${pad(cell.getUTCDate())}/${pad(cell.getUTCMonth() + 1)}/${cell.getUTCFullYear()}`;
}

function isBlank(row: readonly Cell[] | undefined): boolean {
  return !row || row.every((c) => cellText(c) === "");
}

const AMBIGUOUS_THOUSANDS = /^\d{1,3}[.,]\d{3}$/;

/** A text number in an .xlsx cell, where either convention may have been used: only what reads one way. */
function parseAuto(raw: string, opts: { maxDecimals: number }): NumberResult {
  const plain = raw.replace(/US\$|U\$S|C\$|\$|\b(NIO|USD|COR)\b/gi, "").replace(/[\s  ]/g, "");
  // "1,250" or "1.250": 1250 in one convention, 1.25 in the other. Ask instead of guessing.
  if (AMBIGUOUS_THOUSANDS.test(plain)) {
    const [int, frac] = plain.split(/[.,]/);
    return {
      ok: false,
      reason: `«${raw.trim()}» puede leerse de dos formas; escríbelo sin separador (${int}${frac})${
        opts.maxDecimals > 0 ? " o con 2 decimales" : ""
      }`,
    };
  }
  const comma = parseNumber(raw, ",", opts);
  const semi = parseNumber(raw, ";", opts);
  if (comma.ok && semi.ok && comma.value !== semi.value) {
    return { ok: false, reason: `«${raw.trim()}» puede leerse de dos formas; escríbelo sin separador de miles` };
  }
  if (comma.ok) return comma;
  if (semi.ok) return semi;
  return comma;
}

/**
 * A number from a cell. Excel numbers come typed (no comma problem); text keeps the CSV rules of
 * parseNumber. Empty → null (keep the current value). Never negative.
 */
export function cellNumber(cell: Cell, convention: NumberConvention, opts: { maxDecimals: number }): NumberResult {
  if (cell === null || cell === undefined) return { ok: true, value: null };
  if (typeof cell === "number") {
    if (!Number.isFinite(cell)) return { ok: false, reason: "no es un número" };
    if (cell < 0) return { ok: false, reason: "no puede ser negativo" };
    const factor = 10 ** opts.maxDecimals;
    const rounded = Math.round(cell * factor) / factor;
    // Floating-point noise from Excel formulas (250.50000000000003) is not a third decimal
    if (Math.abs(rounded - cell) > 1e-9 * Math.max(1, Math.abs(cell))) {
      return {
        ok: false,
        reason: opts.maxDecimals === 0 ? "debe ser un número entero" : `«${cellText(cell)}» tiene más de ${opts.maxDecimals} decimales`,
      };
    }
    return { ok: true, value: rounded };
  }
  if (typeof cell !== "string") return { ok: false, reason: `«${cellText(cell)}» no es un número` };
  if (cell.trim() === "") return { ok: true, value: null };
  return convention === "auto" ? parseAuto(cell, opts) : parseNumber(cell, convention, opts);
}

const TOTAL_LABELS = new Set([
  "total", "totales", "subtotal", "subtotales", "gran total", "total general", "suma", "suma total", "totals",
]);

function isTotalText(text: string): boolean {
  return TOTAL_LABELS.has(normalizeHeader(text)) || /^total(es)?\s*:/i.test(text);
}

export interface DataRow {
  /** Row number as Excel shows it. */
  line:  number;
  cells: Cell[];
}

export interface DataRows {
  rows:    DataRow[];
  /** Blank rows, totals and repeated title rows under the title row. */
  skipped: number;
}

/** The rows under the title row that hold data, without blanks, totals or repeated titles. */
export function dataRows(table: Table, headerIndex: number, mapping: Mapping, firstLine = 1): DataRows {
  const cols = Object.values(mapping).filter((c): c is number => c !== null);
  const header = table[headerIndex] ?? [];
  const headerTexts = cols.map((c) => normalizeHeader(cellText(header[c])));
  const rows: DataRow[] = [];
  let skipped = 0;
  for (let i = headerIndex + 1; i < table.length; i++) {
    const cells = table[i] ?? [];
    const texts = cols.map((c) => cellText(cells[c]));
    const filled = texts.filter(Boolean);
    const blank = filled.length === 0;
    const total = !blank && texts.some(isTotalText);
    const repeated = !blank && filled.length >= 2 && texts.every((t, j) => normalizeHeader(t) === headerTexts[j]);
    if (blank || total || repeated) { skipped++; continue; }
    rows.push({ line: i + firstLine, cells });
  }
  return { rows, skipped };
}

export interface SheetTable {
  name:  string;
  table: Table;
}

/** Default sheet: the first one with something written in it. */
export function firstSheetWithData(sheets: readonly SheetTable[]): number {
  const i = sheets.findIndex((s) => s.table.some((row) => !isBlank(row)));
  return Math.max(i, 0);
}

/** Fields the person must map and didn't, by label. */
export function missingRequired<K extends string>(fields: readonly FieldDef<K>[], mapping: Mapping<K>): string[] {
  return fields.filter((f) => f.required && mapping[f.key] === null).map((f) => f.label);
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
