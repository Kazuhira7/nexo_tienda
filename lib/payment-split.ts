// How each sale was paid, and how that money splits among the sale's lines (brands, days).
// Pure helpers (no imports): safe on client, server and node tests.
//
// A "channel" is where the money ended up: cash in the drawer, the card terminal (POS),
// a transfer (to one of the business's accounts, when it has several), fiado ("credit": the
// customer still owes it; see /creditos), or — for sales
// recorded before payments were itemized — "mixed" with no breakdown.
//
// Splitting is proportional to each line's total and exact to the cent both ways:
// every payment is fully assigned and every line receives exactly its total.

export type PayMethod = "cash" | "pos" | "transfer" | "credit";

/** "cash" · "pos" · "transfer" · "transfer:<account>" · "mixed" */
export type Channel = string;

export const MIXED: Channel = "mixed";

export function channelOf(method: string, account?: string | null): Channel {
  if (method === "transfer" && account) return `transfer:${account}`;
  return method;
}

export function channelLabel(channel: Channel): string {
  if (channel === "cash") return "Efectivo";
  if (channel === "pos") return "Tarjeta (POS)";
  if (channel === "transfer") return "Transferencia";
  if (channel.startsWith("transfer:")) return `Transferencia · ${channel.slice(9)}`;
  if (channel === MIXED) return "Mixto (sin desglose)";
  if (channel === "credit") return "Fiado (por cobrar)";
  return channel;
}

/** Short header for narrow tables: "Efectivo", "Tarjeta", "Transf. Maikel". */
export function channelShortLabel(channel: Channel): string {
  if (channel === "pos") return "Tarjeta";
  if (channel === "transfer") return "Transferencia";
  if (channel.startsWith("transfer:")) return `Transf. ${channel.slice(9)}`;
  if (channel === MIXED) return "Mixto";
  if (channel === "credit") return "Fiado";
  return channelLabel(channel);
}

/**
 * Display order: cash, card, plain transfers, then each account in the business's order,
 * then accounts no longer configured, then mixed.
 */
export function sortChannels(channels: Iterable<Channel>, accounts: readonly string[] = []): Channel[] {
  const rank = (c: Channel): [number, number, string] => {
    if (c === "cash") return [0, 0, c];
    if (c === "pos") return [1, 0, c];
    if (c === "transfer") return [2, 0, c];
    if (c.startsWith("transfer:")) {
      const i = accounts.indexOf(c.slice(9));
      return i >= 0 ? [3, i, c] : [4, 0, c];
    }
    if (c === MIXED) return [6, 0, c];
    if (c === "credit") return [5, 0, c];
    return [5, 1, c];
  };
  return [...new Set(channels)].sort((a, b) => {
    const ra = rank(a), rb = rank(b);
    return ra[0] - rb[0] || ra[1] - rb[1] || ra[2].localeCompare(rb[2], "es");
  });
}

export const toCents = (n: number | string | null | undefined): number => {
  const v = Number(n ?? 0);
  return Number.isFinite(v) ? Math.round(v * 100) : 0;
};

export interface PaymentRow { method: string; amount: number | string; account?: string | null }

/**
 * The payments of one sale as channels in cents. Sales without itemized payments
 * (before payments were recorded) count their whole total in their payment method.
 */
export function salePaymentCents(
  sale: { payment_method: string; total: number | string },
  rows: readonly PaymentRow[] | undefined,
): { channel: Channel; cents: number }[] {
  if (rows && rows.length) {
    return rows
      .map((r) => ({ channel: channelOf(r.method, r.account), cents: toCents(r.amount) }))
      .filter((p) => p.cents > 0);
  }
  const cents = toCents(sale.total);
  return cents > 0 ? [{ channel: sale.payment_method === "mixed" ? MIXED : sale.payment_method, cents }] : [];
}

/** Splits `total` cents in proportion to `weights` (largest remainder), exact to the cent. */
export function splitCents(total: number, weights: readonly number[]): number[] {
  const n = weights.length;
  if (n === 0) return [];
  const w = weights.map((x) => (x > 0 ? x : 0));
  const sum = w.reduce((a, b) => a + b, 0);
  if (sum === 0) return w.map((_, i) => (i === 0 ? total : 0));
  const raw = w.map((x) => (total * x) / sum);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k = (k + 1) % n, left--) out[order[k][1]] += 1;
  return out;
}

/**
 * Splits a sale's payments among its lines. Returns, per line, cents per channel.
 * Each line receives its share of every payment (proportional), rounded so each
 * payment is fully used and each line gets exactly its part of the total paid.
 */
export function allocateSale(
  lineCents: readonly number[],
  payments: readonly { channel: Channel; cents: number }[],
): Map<Channel, number>[] {
  const lines = lineCents.map(() => new Map<Channel, number>());
  if (!lines.length || !payments.length) return lines;

  const paid = payments.reduce((a, p) => a + p.cents, 0);
  const rowTarget = splitCents(paid, lineCents);       // what each line receives in total
  const colTarget = payments.map((p) => p.cents);      // what each payment gives in total
  const W = rowTarget.reduce((a, b) => a + b, 0) || 1;

  // Proportional cells, floored; then hand out the missing cents by largest fraction
  const cells: { i: number; j: number; frac: number }[] = [];
  const x = rowTarget.map((r, i) => colTarget.map((c, j) => {
    const v = (r * c) / W;
    const f = Math.floor(v);
    cells.push({ i, j, frac: v - f });
    return f;
  }));
  const rowDef = rowTarget.map((r, i) => r - x[i].reduce((a, b) => a + b, 0));
  const colDef = colTarget.map((c, j) => c - x.reduce((a, row) => a + row[j], 0));
  cells.sort((a, b) => b.frac - a.frac || a.i - b.i || a.j - b.j);
  for (const { i, j } of cells) {
    if (rowDef[i] > 0 && colDef[j] > 0) { x[i][j]++; rowDef[i]--; colDef[j]--; }
  }
  // Anything left (rare ties) goes to any line and payment that still miss cents
  for (let i = 0; i < x.length; i++) {
    for (let j = 0; j < colTarget.length && rowDef[i] > 0; j++) {
      const give = Math.min(rowDef[i], colDef[j]);
      if (give > 0) { x[i][j] += give; rowDef[i] -= give; colDef[j] -= give; }
    }
  }

  x.forEach((row, i) => row.forEach((cents, j) => {
    if (cents > 0) {
      const ch = payments[j].channel;
      lines[i].set(ch, (lines[i].get(ch) ?? 0) + cents);
    }
  }));
  return lines;
}

/** Adds cents into a nested map: key → channel → cents. */
export function addTo(target: Map<string, Map<Channel, number>>, key: string, from: Map<Channel, number>) {
  let m = target.get(key);
  if (!m) { m = new Map(); target.set(key, m); }
  for (const [ch, c] of from) m.set(ch, (m.get(ch) ?? 0) + c);
}

/** Card fee on what a brand sold by card: cardCents × rate %, rounded to the cent. */
export function cardFeeCents(cardCents: number, ratePercent: number): number {
  const r = Number.isFinite(ratePercent) && ratePercent > 0 ? Math.min(ratePercent, 100) : 0;
  return Math.round((cardCents * r) / 100);
}
