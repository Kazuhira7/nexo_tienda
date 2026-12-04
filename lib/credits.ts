// Fiado: what each customer owes, which sales are paid, current or overdue (docs/db/032).
// Abonos are applied to the oldest fiado first, the way people settle a tab on paper.
// Pure module (no imports): safe on client, server and node tests.

export interface CreditSale {
  saleId:     string;
  saleNumber: number;
  createdAt:  string;      // ISO
  due:        string | null; // YYYY-MM-DD (local day the fiado is due)
  amount:     number;      // part of the sale left on credit
}

export interface Abono { amount: number; createdAt: string }

export type CreditStatus = "pagado" | "al_dia" | "vence_hoy" | "vencido";

export interface CreditLine extends CreditSale {
  paid:        number;
  pending:     number;
  status:      CreditStatus;
  /** Days past due (0 unless vencido). */
  daysLate:    number;
}

export interface CustomerCredit {
  lines:     CreditLine[];
  owed:      number;   // total fiado
  paid:      number;   // total abonado
  balance:   number;   // owed − paid
  overdue:   number;   // pending on overdue lines
  /** Earliest due date among lines still pending (null if nothing pending). */
  nextDue:   string | null;
  /** Most days late among overdue lines. */
  maxLate:   number;
}

const cents = (n: number) => Math.round(n * 100);

/** Whole days from `from` to `to` (both YYYY-MM-DD). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function statusOf(pendingCents: number, due: string | null, today: string): { status: CreditStatus; daysLate: number } {
  if (pendingCents <= 0) return { status: "pagado", daysLate: 0 };
  if (!due) return { status: "al_dia", daysLate: 0 };
  const late = daysBetween(due, today);
  if (late > 0) return { status: "vencido", daysLate: late };
  if (late === 0) return { status: "vence_hoy", daysLate: 0 };
  return { status: "al_dia", daysLate: 0 };
}

/** Applies the abonos to the oldest fiado first and says how each sale stands today. */
export function customerCredit(sales: readonly CreditSale[], abonos: readonly Abono[], today: string): CustomerCredit {
  const ordered = [...sales].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.saleNumber - b.saleNumber);
  let pool = abonos.reduce((s, a) => s + cents(a.amount), 0);
  const paidTotal = pool;
  let owed = 0, overdue = 0, maxLate = 0;
  let nextDue: string | null = null;

  const lines = ordered.map((s) => {
    const amount = cents(s.amount);
    owed += amount;
    const paid = Math.min(pool, amount);
    pool -= paid;
    const pending = amount - paid;
    const { status, daysLate } = statusOf(pending, s.due, today);
    if (status === "vencido") { overdue += pending; maxLate = Math.max(maxLate, daysLate); }
    if (pending > 0 && s.due && (!nextDue || s.due < nextDue)) nextDue = s.due;
    return { ...s, paid: paid / 100, pending: pending / 100, status, daysLate };
  });

  return {
    lines,
    owed:    owed / 100,
    paid:    paidTotal / 100,
    balance: (owed - paidTotal) / 100,
    overdue: overdue / 100,
    nextDue,
    maxLate,
  };
}

export const CREDIT_STATUS_LABEL: Record<CreditStatus, string> = {
  pagado:    "Pagado",
  al_dia:    "Al día",
  vence_hoy: "Vence hoy",
  vencido:   "Vencido",
};

/** «Hola Juana, tu saldo en Tienda X es C$350.00…» for a WhatsApp estado de cuenta. */
export function statementText(
  customer: string, business: string, credit: CustomerCredit, fmt: (n: number) => string, dateLabel: (d: string) => string,
): string {
  const pending = credit.lines.filter((l) => l.pending > 0);
  const lines = [
    `Hola ${customer}, este es tu estado de cuenta en ${business}:`,
    ...pending.map((l) =>
      `• Compra #${l.saleNumber}: debes ${fmt(l.pending)}${l.due ? ` (${l.status === "vencido" ? "venció" : "vence"} el ${dateLabel(l.due)})` : ""}`),
    `Total por pagar: ${fmt(credit.balance)}`,
  ];
  if (credit.paid > 0) lines.splice(lines.length - 1, 0, `Abonos recibidos: ${fmt(credit.paid)}`);
  return lines.join("\n");
}

/** wa.me link; Nicaraguan 8-digit numbers get the 505 country code. Null when there is no usable phone. */
export function whatsappLink(phone: string | null | undefined, text: string): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 8) return null;
  const full = digits.length === 8 ? `505${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}
