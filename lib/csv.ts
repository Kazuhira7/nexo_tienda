// Minimal CSV reader for spreadsheet exports: quoted fields (with commas, quotes and line breaks),
// "," or ";" delimiter (Excel uses ";" when the computer's list separator is ";"), BOM and CRLF.
// Pure module with no imports: it runs in the browser and under `node --experimental-strip-types --test`.

export type Delimiter = "," | ";";

/** Excel writes ";" when the computer uses comma for decimals (Spanish locales); "," otherwise. */
export function detectDelimiter(text: string): Delimiter {
  const firstLine = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  return (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
}

export function readCsv(text: string): { rows: string[][]; delimiter: Delimiter } {
  let src = text.replace(/^\uFEFF/, "");
  // Excel's own hint line: "sep=;" names the delimiter and is not data
  const hint = src.match(/^sep=([;,])\r?\n/i);
  if (hint) src = src.slice(hint[0].length);
  const delimiter = hint ? (hint[1] as Delimiter) : detectDelimiter(src);

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') {
      quoted = true;
    } else if (c === delimiter) {
      row.push(field); field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((v) => v.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += c;
    }
  }
  row.push(field);
  if (row.some((v) => v.trim() !== "")) rows.push(row);
  return { rows: rows.map((r) => r.map((v) => v.trim())), delimiter };
}

export function parseCsv(text: string): string[][] {
  return readCsv(text).rows;
}

export type NumberResult =
  | { ok: true; value: number | null }   // null: the cell is empty
  | { ok: false; reason: string };

interface NumberOptions {
  /** 2 for money, 0 for whole quantities such as stock. */
  maxDecimals: number;
}

const EXAMPLE: Record<Delimiter, string> = { ";": "1.250,50", ",": "1,250.50" };

/**
 * Reads a number the way the file's own convention writes it, and refuses to guess:
 * - ";" files (Excel in Spanish locales): comma decimals, dot thousands → "1.250,50" = 1250.5
 * - "," files: dot decimals, comma thousands → "1,250.50" = 1250.5
 * Thousands separators must group exactly 3 digits. Currency marks (C$, US$, $) and spaces are ignored.
 * Three digits after the decimal mark ("1.250" in a "," file) could be thousands or decimals: rejected.
 */
export function parseNumber(raw: string, delimiter: Delimiter, { maxDecimals }: NumberOptions): NumberResult {
  const s = raw.replace(/US\$|U\$S|C\$|\$|\b(NIO|USD|COR)\b/gi, "").replace(/[\s  ]/g, "");
  if (s === "") return { ok: true, value: null };
  if (/^-/.test(s)) return { ok: false, reason: "no puede ser negativo" };
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return { ok: false, reason: `«${raw.trim()}» no es un número` };

  const decimalMark = delimiter === ";" ? "," : ".";
  const thousandsMark = delimiter === ";" ? "." : ",";
  const hint = `escríbelo como ${EXAMPLE[delimiter]}`;

  const parts = s.split(decimalMark);
  if (parts.length > 2) return { ok: false, reason: `«${raw.trim()}» no se entiende; ${hint}` };
  const [intRaw, frac = ""] = parts;
  if (parts.length === 2 && frac === "") return { ok: false, reason: `«${raw.trim()}» no se entiende; ${hint}` };

  let intDigits = intRaw;
  if (intRaw.includes(thousandsMark)) {
    const grouped = new RegExp(`^\\d{1,3}(\\${thousandsMark}\\d{3})+$`);
    if (!grouped.test(intRaw)) return { ok: false, reason: `«${raw.trim()}» no se entiende; ${hint}` };
    intDigits = intRaw.split(thousandsMark).join("");
  }

  if (frac.length > maxDecimals) {
    // "1.250" in a "," file (or "1,250" in a ";" file): 1250 or 1.25? Ask instead of guessing.
    if (frac.length === 3 && !intRaw.includes(thousandsMark) && intRaw.length >= 1 && intRaw.length <= 3) {
      return {
        ok: false,
        reason: `«${raw.trim()}» puede leerse de dos formas; escríbelo sin separador (${intRaw}${frac})${
          maxDecimals > 0 ? ` o con ${maxDecimals} decimales` : ""
        }`,
      };
    }
    // Trailing zeros from the cell format ("10,00" units) are harmless
    if (!/^0+$/.test(frac.slice(maxDecimals))) {
      return {
        ok: false,
        reason: maxDecimals === 0 ? "debe ser un número entero" : `«${raw.trim()}» tiene más de ${maxDecimals} decimales`,
      };
    }
  }

  const value = Number(`${intDigits || "0"}.${frac || "0"}`);
  return Number.isFinite(value) ? { ok: true, value } : { ok: false, reason: `«${raw.trim()}» no es un número` };
}
