// What the cashier picked as payment, checked against the sale total, ready for register_sale.
// Pure (no imports): safe on client and in node tests.

/** "credit" is fiado: the customer takes it now and pays later (needs a customer; see /creditos). */
export type PayMethod = "cash" | "pos" | "transfer" | "credit";
export type PayMode = "" | PayMethod | "split";

export interface PayPart { method: PayMethod; amount: string; account: string }

export interface PaymentChoice {
  mode:    PayMode;
  /** Account of a single transfer. */
  account: string;
  /** Parts of a split payment. */
  parts:   PayPart[];
}

export const EMPTY_CHOICE: PaymentChoice = { mode: "", account: "", parts: [] };

export const METHOD_LABEL: Record<PayMethod, string> = { cash: "Efectivo", pos: "Tarjeta", transfer: "Transferencia", credit: "Fiado" };

/** Fiado needs the business to allow it and a customer chosen for the sale. */
export interface CreditRules { enabled: boolean; hasCustomer: boolean }
const NO_CREDIT: CreditRules = { enabled: false, hasCustomer: false };

export interface ResolvedPayment {
  ok:       boolean;
  /** What's missing, in words for the cashier (null when ok). */
  message:  string | null;
  /** Sale-level method: the single one, or "mixed". */
  method:   PayMethod | "mixed";
  payments: { method: PayMethod; amount: number; account: string | null }[];
  /** Cents still to assign in a split (negative = too much). */
  leftCents: number;
}

const cents = (s: string): number | null => {
  const t = s.trim().replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
};

export function resolvePayment(
  choice: PaymentChoice, total: number, accounts: readonly string[], fmt: (n: number) => string,
  credit: CreditRules = NO_CREDIT,
): ResolvedPayment {
  const totalCents = Math.round(total * 100);
  const needsAccount = accounts.length > 0;
  const fail = (message: string, leftCents = 0): ResolvedPayment =>
    ({ ok: false, message, method: "mixed", payments: [], leftCents });

  if (!choice.mode) return fail("Elige cómo paga");
  const usesCredit = choice.mode === "credit" || (choice.mode === "split" && choice.parts.some((p) => p.method === "credit"));
  if (usesCredit && !credit.enabled) return fail("El fiado no está activado en Configuración → Cobros");
  if (usesCredit && !credit.hasCustomer) return fail("Elige el cliente para fiar");

  if (choice.mode !== "split") {
    if (choice.mode === "transfer" && needsAccount && !accounts.includes(choice.account)) {
      return fail("Elige a qué cuenta transfirió");
    }
    const account = choice.mode === "transfer" && needsAccount ? choice.account : null;
    return { ok: true, message: null, method: choice.mode, payments: [{ method: choice.mode, amount: totalCents / 100, account }], leftCents: 0 };
  }

  const parts = choice.parts;
  if (parts.length < 2) return fail("Agrega al menos dos formas de pago");
  const amounts = parts.map((p) => cents(p.amount));
  if (amounts.some((a) => Number.isNaN(a))) return fail("Revisa los montos: solo números");
  const blanks = amounts.filter((a) => a === null).length;
  const typed = amounts.reduce<number>((s, a) => s + (a ?? 0), 0);
  // One blank amount takes whatever is left
  if (blanks > 1) return fail("Escribe el monto de cada forma de pago (puedes dejar una vacía)", totalCents - typed);
  const filled = amounts.map((a) => (a === null ? totalCents - typed : a));
  const left = totalCents - filled.reduce((s, a) => s + a, 0);
  if (filled.some((a) => a <= 0)) {
    return fail(blanks ? `Los montos ya cubren ${fmt(totalCents / 100)}: quita la forma de pago vacía` : "Cada forma de pago necesita un monto mayor que cero", left);
  }
  if (left > 0) return fail(`Falta ${fmt(left / 100)}`, left);
  if (left < 0) return fail(`Sobra ${fmt(-left / 100)}`, left);
  for (const p of parts) {
    if (p.method === "transfer" && needsAccount && !accounts.includes(p.account)) {
      return fail("Elige a qué cuenta fue cada transferencia");
    }
  }
  const payments = parts.map((p, i) => ({
    method:  p.method,
    amount:  filled[i] / 100,
    account: p.method === "transfer" && needsAccount ? p.account : null,
  }));
  const methods = new Set(payments.map((p) => p.method));
  return { ok: true, message: null, method: methods.size === 1 ? payments[0].method : "mixed", payments, leftCents: 0 };
}

/** "Efectivo C$300.00 + Transferencia · Maikel C$200.00" for the confirmation and receipt. */
export function paymentSummary(payments: ResolvedPayment["payments"], fmt: (n: number) => string): string {
  const name = (p: ResolvedPayment["payments"][number]) =>
    p.method === "transfer" && p.account ? `Transferencia · ${p.account}` : METHOD_LABEL[p.method];
  if (payments.length === 1) return name(payments[0]);
  return payments.map((p) => `${name(p)} ${fmt(p.amount)}`).join(" + ");
}
