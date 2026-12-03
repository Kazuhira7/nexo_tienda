// Settlement (liquidación) money rules — pure, safe for client, server and tests.
// One place for the math so the Liquidaciones screen, the report and both statements agree.
//
//   commission = gross × rate / 100   (models "commission" and "both")
//   fee        = brand's monthly fee  (models "space_fee" and "both"), only in the period where it's due:
//                monthly settlements → every period; fortnightly → once a month, in the fortnight of the
//                brand's fee day (day 15 → 1–15; day 1 → 16–end of month). See feeDueInPeriod().
//   cardFee    = cardSales × cardFeeRate / 100  (the card terminal's fee, when the store passes it on;
//                cardSales is the part of the brand's sales paid by card — lib/payment-split.ts)
//   net        = gross − commission − cardFee − fee   (negative: the brand owes the store)
//
// When a settlement is paid:
//   payout        = gross − commission − cardFee   (what the brand earned from its sales)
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
  /** false when this period isn't the one where the brand's monthly fee is due (default true). */
  feeDue?:        boolean;
  /** Part of `gross` paid by card, and the % of it the store passes on to the brand (default 0). */
  cardSales?:     number;
  cardFeeRate?:   number;
}

export type FeeDay = 1 | 15;

/**
 * Is the brand's monthly fee charged in this settlement period?
 * A month-long period always carries it. In fortnights it's charged once: brands that pay on the 15th
 * have it taken from the 1–15 settlement; brands that pay on the 1st, from the 16–end settlement.
 */
export function feeDueInPeriod(periodStart: string, periodEnd: string, feeDay: number | null | undefined): boolean {
  const startDay = Number(periodStart.slice(8, 10));
  const endDay = Number(periodEnd.slice(8, 10));
  const fortnight = startDay === 1 && endDay === 15 ? 1 : startDay === 16 ? 2 : 0;
  if (fortnight === 0) return true;                 // monthly (or any non-fortnight period)
  return (feeDay === 15 ? 1 : 2) === fortnight;     // default (1 or unknown) → second fortnight
}

export type FeeMode = "discount" | "separate";

/**
 * Is the monthly fee taken out of this period's sales? Only when it's due in this period and the brand
 * pays it by discount. Brands that deposit or transfer it ("separate") get their full sales; the fee is
 * still charged (pending) on their statement until the owner records it as received.
 */
export function feeTakenFromSales(periodStart: string, periodEnd: string, feeDay: number | null | undefined, feeMode: string | null | undefined): boolean {
  return feeMode !== "separate" && feeDueInPeriod(periodStart, periodEnd, feeDay);
}

/** "el 1" / "el 15", for labels. */
export function feeDayLabel(feeDay: number | null | undefined): string {
  return feeDay === 15 ? "el 15" : "el 1";
}

export interface SettlementBreakdown {
  gross:      number;
  /** Rate actually applied (0 when the model has no commission). */
  rate:       number;
  commission: number;
  fee:        number;
  /** Card terminal fee passed on to the brand (0 when the store absorbs it). */
  cardFee:    number;
  cardSales:  number;
  cardFeeRate: number;
  net:        number;
}

const nonNegative = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function computeSettlement({
  gross, model, commissionRate, spaceFee, feeDue = true, cardSales = 0, cardFeeRate = 0,
}: SettlementInput): SettlementBreakdown {
  const g = round2(nonNegative(gross));
  const rate = chargesCommission(model) ? Math.min(nonNegative(commissionRate), 100) : 0;
  const commission = round2((g * rate) / 100);
  const fee = chargesSpaceFee(model) && feeDue ? round2(nonNegative(spaceFee)) : 0;
  const card = round2(Math.min(nonNegative(cardSales), g));
  const cardRate = Math.min(nonNegative(cardFeeRate), 100);
  const cardFee = cardRate > 0 ? round2((card * cardRate) / 100) : 0;
  return {
    gross: g, rate, commission, fee,
    cardFee, cardSales: card, cardFeeRate: cardFee > 0 ? cardRate : 0,
    net: round2(g - commission - cardFee - fee),
  };
}

export interface SettlementPayments {
  payout:        number;
  feeDiscounted: number;
  cash:          number;
  brandOwes:     number;
}

/** What gets registered when a settlement is paid (see the header of this file). */
export function settlementPayments({ gross, commission, fee, cardFee = 0 }: { gross: number; commission: number; fee: number; cardFee?: number }): SettlementPayments {
  const payout = round2(Math.max(gross - commission - Math.max(cardFee, 0), 0));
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
