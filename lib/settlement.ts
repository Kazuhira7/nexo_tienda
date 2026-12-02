// Settlement (liquidación) money rules — pure, safe for client, server and tests.
// One place for the math so the Liquidaciones screen, the report and both statements agree.
//
//   commission = gross × rate / 100   (models "commission" and "both")
//   fee        = brand's space fee    (models "space_fee" and "both")
//   net        = gross − commission − fee   (negative: the brand owes the store)
//
// When a settlement is paid:
//   payout        = gross − commission          (what the brand earned from its sales)
//   feeDiscounted = min(fee, payout)            (fee taken out of that payout)
//   cash          = payout − feeDiscounted      (= net when net ≥ 0, else 0)
//   brandOwes     = fee − feeDiscounted         (= −net when net < 0; stays as pending fee)

export type SettlementModel = "commission" | "space_fee" | "both" | "none";

/** Rounds to cents, half away from zero, without float drift (1.005 → 1.01). */
export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const cents = Math.round(Math.abs(value) * 100 + 1e-9);
  return cents === 0 ? 0 : (Math.sign(value) * cents) / 100;
}

/** Sums amounts in cents so many lines don't accumulate float error. */
export function sumMoney(values: Iterable<number | string | null | undefined>): number {
  let cents = 0;
  for (const v of values) {
    const n = Number(v ?? 0);
    if (Number.isFinite(n)) cents += Math.round(n * 100);
  }
  return cents / 100;
}

export function chargesCommission(model: SettlementModel): boolean {
  return model === "commission" || model === "both";
}

export function chargesSpaceFee(model: SettlementModel): boolean {
  return model === "space_fee" || model === "both";
}

export interface SettlementInput {
  gross:          number;
  model:          SettlementModel;
  commissionRate: number;
  spaceFee:       number;
}

export interface SettlementBreakdown {
  gross:      number;
  /** Rate actually applied (0 when the model has no commission). */
  rate:       number;
  commission: number;
  fee:        number;
  net:        number;
}

const nonNegative = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function computeSettlement({ gross, model, commissionRate, spaceFee }: SettlementInput): SettlementBreakdown {
  const g = round2(nonNegative(gross));
  const rate = chargesCommission(model) ? Math.min(nonNegative(commissionRate), 100) : 0;
  const commission = round2((g * rate) / 100);
  const fee = chargesSpaceFee(model) ? round2(nonNegative(spaceFee)) : 0;
  return { gross: g, rate, commission, fee, net: round2(g - commission - fee) };
}

export interface SettlementPayments {
  payout:        number;
  feeDiscounted: number;
  cash:          number;
  brandOwes:     number;
}

/** What gets registered when a settlement is paid (see the header of this file). */
export function settlementPayments({ gross, commission, fee }: { gross: number; commission: number; fee: number }): SettlementPayments {
  const payout = round2(Math.max(gross - commission, 0));
  const feeDiscounted = round2(Math.min(Math.max(fee, 0), payout));
  return {
    payout,
    feeDiscounted,
    cash:      round2(payout - feeDiscounted),
    brandOwes: round2(Math.max(fee, 0) - feeDiscounted),
  };
}

/** "20 %" / "12.5 %" for a commission rate. */
export function rateLabel(rate: number): string {
  return `${Number(rate.toFixed(2))} %`;
}
