// Brand import for collectives, from an .xlsx or .csv "as it comes": fields, row rules and the plan
// for the preview. Shared by the screen and its server action; nothing here touches the database.
//
// - A brand is the same brand by name, without caring about case, accents or extra spaces.
// - Existing brands only get the values the file brings; an empty cell never erases.
// - The import never deletes or deactivates a brand. New brands start active.
// To add a field (for example how the monthly fee is charged), add it to BRAND_FIELDS, read it in
// parseBrandTable and send it in the server action's insert/update.

import {
  capitalize, cellNumber, cellText, dataRows, EMAIL_PATTERN, nameKey,
  type Cell, type FieldDef, type Mapping, type NumberConvention, type Table,
} from "./sheet-table";
import type { RowIssue } from "./sheet-table";

export type BrandField = "name" | "contact_name" | "phone" | "email" | "space_fee" | "commission_rate" | "fee_day" | "fee_mode";

export const BRAND_FIELDS: FieldDef<BrandField>[] = [
  {
    key: "name", label: "Nombre de la marca", required: true,
    synonyms: ["marca", "nombre marca", "nombre", "emprendimiento", "nombre emprendimiento", "tienda", "negocio",
      "emprendedora", "emprendedor", "brand"],
  },
  { key: "contact_name", label: "Contacto", synonyms: ["contacto", "nombre contacto", "persona contacto", "responsable", "duena", "dueno", "encargada", "encargado"] },
  { key: "phone", label: "Teléfono", synonyms: ["telefono", "tel", "celular", "cel", "whatsapp", "movil", "numero", "telefono contacto"] },
  { key: "email", label: "Correo", synonyms: ["correo", "email", "e mail", "correo electronico", "mail"] },
  {
    key: "space_fee", label: "Mensualidad (C$)",
    synonyms: ["mensualidad", "cuota", "cuota mensual", "renta", "alquiler", "pago mensual", "mensual", "espacio"],
  },
  { key: "commission_rate", label: "Comisión (%)", synonyms: ["comision", "porcentaje", "porcentaje comision", "comision %"] },
  {
    key: "fee_day", label: "Día de cobro", hint: "1 o 15. También entiende «primero» y «quincena».",
    synonyms: ["dia cobro", "dia pago", "fecha cobro", "dia", "cobro", "dia mensualidad"],
  },
  {
    key: "fee_mode", label: "Cómo paga la mensualidad", hint: "«descuento» (de sus ventas) o «aparte» (deposita o transfiere).",
    synonyms: ["como paga", "forma de pago mensualidad", "pago mensualidad", "forma pago", "modo cobro", "como paga mensualidad", "descuento"],
  },
];

export interface BrandRow {
  line:            number;
  name:            string;
  contact_name:    string | null;   // null = keep the current value
  phone:           string | null;
  email:           string | null;
  space_fee:       number | null;
  commission_rate: number | null;
  fee_day:         1 | 15 | null;
  fee_mode:        "discount" | "separate" | null;
}

export interface ParsedBrands {
  rows:    BrandRow[];
  issues:  RowIssue[];
  skipped: number;
}

export const BRAND_BATCH_SIZE = 300;
export const MAX_FEE = 9_999_999_999;

/** "1", "01", "1ro", "primero", "día 1" → 1; "15", "quincena", "quince", "día 15" → 15. Empty → null. */
export function parseFeeDay(cell: Cell): { ok: true; value: 1 | 15 | null } | { ok: false } {
  if (typeof cell === "number") return cell === 1 ? { ok: true, value: 1 } : cell === 15 ? { ok: true, value: 15 } : { ok: false };
  const text = nameKey(cellText(cell)).replace(/^(el\s+)?(dia|dias)\s+/, "").replace(/\s+de(l)? mes$/, "").trim();
  if (!text) return { ok: true, value: null };
  if (/^0*1(ro|ero|°|º)?$/.test(text) || ["primero", "primer", "uno", "inicio"].includes(text)) return { ok: true, value: 1 };
  if (/^15(vo|°|º)?$/.test(text) || ["quince", "quincena", "mitad"].includes(text)) return { ok: true, value: 15 };
  return { ok: false };
}

/** "descuento", "se descuenta", "de las ventas" → discount; "aparte", "deposita", "transferencia" → separate. Empty → null. */
export function parseFeeMode(cell: Cell): { ok: true; value: "discount" | "separate" | null } | { ok: false } {
  const text = nameKey(cellText(cell));
  if (!text) return { ok: true, value: null };
  if (/(aparte|deposit|transfer|efectivo|separad|directo)/.test(text)) return { ok: true, value: "separate" };
  if (/(descuent|descont|ventas|liquidacion|rebaj)/.test(text)) return { ok: true, value: "discount" };
  return { ok: false };
}

/** Commission as a number from 0 to 100; "20%" and "20 %" are 20. A cell formatted as % arrives as 0.2: asked, not guessed. */
function parseCommission(cell: Cell, convention: NumberConvention) {
  if (typeof cell === "number" && cell > 0 && cell < 1) {
    return { ok: false as const, reason: `${cellText(cell)} puede ser ${cellText(cell * 100)} % o ${cellText(cell)} %; escribe el número sin el signo %, por ejemplo 20` };
  }
  const value = typeof cell === "string" ? cell.replace(/%/g, "") : cell;
  return cellNumber(value, convention, { maxDecimals: 2 });
}

export function parseBrandTable(
  table: Table, headerIndex: number, mapping: Mapping<BrandField>, convention: NumberConvention,
): ParsedBrands {
  const { rows: lines, skipped } = dataRows(table, headerIndex, mapping);
  const rows: BrandRow[] = [];
  const issues: RowIssue[] = [];
  const seen = new Map<string, number>();

  for (const { line, cells } of lines) {
    const at = (k: BrandField) => (mapping[k] !== null ? cells[mapping[k]] : null);
    const text = (k: BrandField) => cellText(at(k)).replace(/\s+/g, " ") || null;
    const name = text("name") ?? "";
    const problems: string[] = [];

    if (!name) problems.push("falta el nombre de la marca");
    else if (name.length > 120) problems.push("el nombre es demasiado largo");
    const email = text("email");
    if (email && (!EMAIL_PATTERN.test(email) || email.length > 200)) problems.push(`el correo «${email}» no es válido`);
    if ((text("contact_name")?.length ?? 0) > 120) problems.push("el contacto es demasiado largo");
    if ((text("phone")?.length ?? 0) > 40) problems.push("el teléfono es demasiado largo");

    const fee = cellNumber(at("space_fee"), convention, { maxDecimals: 2 });
    if (!fee.ok) problems.push(`mensualidad: ${fee.reason}`);
    else if (fee.value !== null && fee.value > MAX_FEE) problems.push("mensualidad: el número es demasiado grande");
    const rate = parseCommission(at("commission_rate"), convention);
    if (!rate.ok) problems.push(`comisión: ${rate.reason}`);
    else if (rate.value !== null && rate.value > 100) problems.push("comisión: no puede pasar de 100 %");
    const day = parseFeeDay(at("fee_day"));
    if (!day.ok) problems.push(`día de cobro: «${cellText(at("fee_day"))}» no se entiende; escribe 1 o 15`);
    const mode = parseFeeMode(at("fee_mode"));
    if (!mode.ok) problems.push(`cómo paga la mensualidad: «${cellText(at("fee_mode"))}» no se entiende; escribe «descuento» o «aparte»`);

    const key = nameKey(name);
    if (name && seen.has(key)) problems.push(`la marca ya aparece en la fila ${seen.get(key)}`);

    if (problems.length > 0) {
      issues.push({ line, code: name, message: capitalize(problems.join("; ")) + "." });
      continue;
    }
    seen.set(key, line);
    rows.push({
      line, name,
      contact_name: text("contact_name"),
      phone:        text("phone"),
      email,
      space_fee:       fee.ok ? fee.value : null,
      commission_rate: rate.ok ? rate.value : null,
      fee_day:         day.ok ? day.value : null,
      fee_mode:        mode.ok ? mode.value : null,
    });
  }
  return { rows, issues, skipped };
}

export interface BrandPlan {
  toCreate: BrandRow[];
  toUpdate: { row: BrandRow; current: string }[];
  issues:   RowIssue[];
  skipped:  number;
}

/** New brands and brands that get updated, matched by name. */
export function planBrandImport(parsed: ParsedBrands, existingNames: readonly string[]): BrandPlan {
  const existing = new Map(existingNames.map((n) => [nameKey(n), n]));
  const toCreate: BrandRow[] = [];
  const toUpdate: { row: BrandRow; current: string }[] = [];
  for (const row of parsed.rows) {
    const current = existing.get(nameKey(row.name));
    if (current) toUpdate.push({ row, current });
    else toCreate.push(row);
  }
  return { toCreate, toUpdate, issues: parsed.issues, skipped: parsed.skipped };
}

/** Only what the file brings: an empty cell keeps the current value. */
export function brandUpdate(row: BrandRow) {
  return {
    ...(row.contact_name !== null ? { contact_name: row.contact_name } : {}),
    ...(row.phone !== null ? { phone: row.phone } : {}),
    ...(row.email !== null ? { email: row.email } : {}),
    ...(row.space_fee !== null ? { space_fee: row.space_fee } : {}),
    ...(row.commission_rate !== null ? { commission_rate: row.commission_rate } : {}),
    ...(row.fee_day !== null ? { fee_day: row.fee_day } : {}),
    ...(row.fee_mode !== null ? { fee_mode: row.fee_mode } : {}),
  };
}
