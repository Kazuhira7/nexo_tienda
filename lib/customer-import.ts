// Customer import from an .xlsx or .csv "as it comes": fields, row rules and how each row is matched
// with the customers the business already has. Pure: the preview and the server action use the
// same matching, so what the preview promises is what gets saved.
//
// - Same customer: same phone (only the digits count, with or without +505), or the same name
//   (case, accents and spaces don't matter) when one of the two has no phone. Two customers with
//   the same name and different phones are different people.
// - Existing customers only get the values the file brings; an empty cell never erases.

import {
  capitalize, cellText, dataRows, EMAIL_PATTERN, nameKey,
  type FieldDef, type Mapping, type Table,
} from "./sheet-table";
import type { RowIssue } from "./sheet-table";

export type CustomerField = "name" | "phone" | "email" | "address" | "notes";

export const CUSTOMER_FIELDS: FieldDef<CustomerField>[] = [
  {
    key: "name", label: "Nombre", required: true,
    synonyms: ["nombre", "cliente", "nombre cliente", "nombre completo", "razon social", "name"],
  },
  { key: "phone", label: "Teléfono", synonyms: ["telefono", "tel", "celular", "cel", "whatsapp", "movil", "numero", "contacto"] },
  { key: "email", label: "Correo", synonyms: ["correo", "email", "e mail", "correo electronico", "mail"] },
  {
    key: "address", label: "Dirección", hint: "Se guarda en las notas del cliente.",
    synonyms: ["direccion", "domicilio", "barrio", "ciudad", "ubicacion"],
  },
  { key: "notes", label: "Notas", synonyms: ["notas", "nota", "observaciones", "comentarios", "detalle"] },
];

export interface CustomerRow {
  line:  number;
  name:  string;
  phone: string | null;   // null = keep the current value
  email: string | null;
  notes: string | null;
}

export interface ParsedCustomers {
  rows:    CustomerRow[];
  issues:  RowIssue[];
  skipped: number;
}

export interface ExistingCustomer {
  id:    string;
  name:  string;
  phone: string | null;
}

export const CUSTOMER_BATCH_SIZE = 300;

/** Digits that identify a phone: "+505 8888-0000" and "88880000" are the same number. */
export function phoneKey(phone: string | null | undefined): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("505") ? digits.slice(3) : digits;
}

export function parseCustomerTable(table: Table, headerIndex: number, mapping: Mapping<CustomerField>): ParsedCustomers {
  const { rows: lines, skipped } = dataRows(table, headerIndex, mapping);
  const rows: CustomerRow[] = [];
  const issues: RowIssue[] = [];
  const seenPhone = new Map<string, number>();
  const seenName = new Map<string, number>();

  for (const { line, cells } of lines) {
    const text = (k: CustomerField) => (mapping[k] !== null ? cellText(cells[mapping[k]]).replace(/[ \t]+/g, " ") : "") || null;
    const name = text("name") ?? "";
    const phone = text("phone");
    const email = text("email");
    const address = text("address");
    const notes = [text("notes"), address ? `Dirección: ${address}` : null].filter(Boolean).join(" · ") || null;
    const problems: string[] = [];

    if (!name) problems.push("falta el nombre");
    else if (name.length > 200) problems.push("el nombre es demasiado largo");
    if (email && (!EMAIL_PATTERN.test(email) || email.length > 200)) problems.push(`el correo «${email}» no es válido`);
    if (phone && phone.length > 40) problems.push("el teléfono es demasiado largo");
    if (notes && notes.length > 2000) problems.push("las notas son demasiado largas");

    const pk = phoneKey(phone);
    const nk = nameKey(name);
    if (pk && seenPhone.has(pk)) problems.push(`el teléfono ya aparece en la fila ${seenPhone.get(pk)}`);
    else if (!pk && name && seenName.has(nk)) problems.push(`el cliente ya aparece en la fila ${seenName.get(nk)}`);

    if (problems.length > 0) {
      issues.push({ line, code: name, message: capitalize(problems.join("; ")) + "." });
      continue;
    }
    if (pk) seenPhone.set(pk, line);
    if (!seenName.has(nk)) seenName.set(nk, line);
    rows.push({ line, name, phone, email, notes });
  }
  return { rows, issues, skipped };
}

export interface CustomerPlan {
  toCreate: CustomerRow[];
  toUpdate: { row: CustomerRow; id: string; current: string }[];
  issues:   RowIssue[];
  skipped:  number;
}

/** Which rows update an existing customer (and which one) and which create a new one. */
export function planCustomerImport(parsed: ParsedCustomers, existing: readonly ExistingCustomer[]): CustomerPlan {
  const byPhone = new Map<string, ExistingCustomer>();
  const byName = new Map<string, ExistingCustomer[]>();
  for (const c of existing) {
    const pk = phoneKey(c.phone);
    if (pk && !byPhone.has(pk)) byPhone.set(pk, c);
    const list = byName.get(nameKey(c.name)) ?? [];
    list.push(c);
    byName.set(nameKey(c.name), list);
  }

  const toCreate: CustomerRow[] = [];
  const toUpdate: { row: CustomerRow; id: string; current: string }[] = [];
  const issues: RowIssue[] = [...parsed.issues];
  const taken = new Set<string>();

  for (const row of parsed.rows) {
    const pk = phoneKey(row.phone);
    let match = pk ? byPhone.get(pk) : undefined;
    if (!match) {
      // Same name: the same person only when one of the two has no phone to tell them apart
      const sameName = (byName.get(nameKey(row.name)) ?? []).filter((c) => !pk || !phoneKey(c.phone));
      if (sameName.length > 1) {
        issues.push({
          line: row.line, code: row.name,
          message: `Ya tienes ${sameName.length} clientes llamados «${row.name}». Agrega su teléfono en el archivo para saber cuál es.`,
        });
        continue;
      }
      match = sameName[0];
    }
    if (match && taken.has(match.id)) {
      issues.push({ line: row.line, code: row.name, message: `Otra fila del archivo ya actualiza a «${match.name}».` });
      continue;
    }
    if (match) {
      taken.add(match.id);
      toUpdate.push({ row, id: match.id, current: match.name });
    } else toCreate.push(row);
  }
  issues.sort((a, b) => a.line - b.line);
  return { toCreate, toUpdate, issues, skipped: parsed.skipped };
}

/** Only what the file brings: an empty cell keeps the current value. */
export function customerUpdate(row: CustomerRow) {
  return {
    name: row.name,
    ...(row.phone !== null ? { phone: row.phone } : {}),
    ...(row.email !== null ? { email: row.email } : {}),
    ...(row.notes !== null ? { notes: row.notes } : {}),
  };
}
