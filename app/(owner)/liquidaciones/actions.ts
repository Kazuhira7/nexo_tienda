"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { cardCentsByBrand, getSettlementSettings, periodPaidLines, salesByBrand } from "@/lib/settlement-server";
import { computeSettlement, feeDueInPeriod, feeTakenFromSales, round2, settlementPayments } from "@/lib/settlement";
import {
  dayLabel, hasPeriodEnded, isDayString, localDateString, localPeriodRange, periodKindOf, periodLabel, shiftDay,
} from "@/lib/dates";
import type { Database } from "@/types/database";

type Result = { success: true; error?: undefined } | { success?: undefined; error: string };
type PaymentInsert = Database["public"]["Tables"]["brand_payments"]["Insert"];

const GENERIC_SAVE = "No pudimos guardar la liquidación. Revisa tu conexión e intenta de nuevo.";

/** Turns a database error into a sentence the owner can act on (never the raw message). */
function friendly(error: { code?: string } | null | undefined, fallback = GENERIC_SAVE): string {
  switch (error?.code) {
    case "23505":
      return "Esta marca ya tiene una liquidación para este periodo. Recarga la página para verla.";
    case "42P10":    // ON CONFLICT without its unique index
    case "42703":    // missing column
    case "PGRST204": // column not in the API schema yet
      return "Falta preparar la base de datos para guardar liquidaciones. Avísale a soporte antes de liquidar.";
    case "42501":
      return "Tu usuario no tiene permiso para liquidar. Entra con la cuenta de la dueña.";
    default:
      return fallback;
  }
}

function revalidate(brandId: string) {
  revalidatePath("/liquidaciones");
  revalidatePath(`/marcas/${brandId}`);
  revalidatePath("/marcas");
}

const CreateSchema = z.object({
  brandId:     z.string().uuid(),
  periodStart: z.string().refine(isDayString),
  periodEnd:   z.string().refine(isDayString),
});

/**
 * Settles one brand for one period. Every amount is recomputed here from the
 * database (sales of the period, brand terms, org model); nothing comes from the client.
 * Re-settling is allowed while the settlement is pending; a paid one is fixed.
 */
export async function createSettlement(brandId: string, periodStart: string, periodEnd: string): Promise<Result> {
  const parsed = CreateSchema.safeParse({ brandId, periodStart, periodEnd });
  if (!parsed.success || periodStart > periodEnd) {
    return { error: "Ese periodo no es válido. Elige una quincena o un mes de la lista." };
  }

  const settings = await getSettlementSettings();
  if (!settings.orgId || !settings.loaded) {
    return { error: "No pudimos leer la configuración del negocio. Recarga la página e intenta de nuevo." };
  }
  const { orgId, timezone, model } = settings;

  if (!periodKindOf(periodStart, periodEnd)) {
    return { error: "Ese periodo no es válido. Elige una quincena o un mes de la lista." };
  }
  if (!hasPeriodEnded(periodEnd, timezone)) {
    return {
      error: `Este periodo cierra el ${dayLabel(periodEnd)}. Podrás liquidarlo desde el ${dayLabel(shiftDay(periodEnd, 1))}.`,
    };
  }

  const supabase = await createClient();
  const range = localPeriodRange(periodStart, periodEnd, timezone);

  const [brandRes, overlapRes, sales, paid] = await Promise.all([
    supabase.from("brands").select("id, space_fee, commission_rate, fee_day, fee_mode").eq("id", brandId).maybeSingle(),
    // Any settlement of this brand that touches these days (same period or one that overlaps it)
    supabase
      .from("settlements")
      .select("id, status, period_start, period_end")
      .eq("brand_id", brandId)
      .lte("period_start", periodEnd)
      .gte("period_end", periodStart),
    salesByBrand(supabase, { range, brandId }),
    // Payments of the period, to know how much of this brand's sales was paid by card
    periodPaidLines(supabase, range),
  ]);

  if (brandRes.error || overlapRes.error || sales.failed || paid.failed) {
    return { error: "No pudimos leer las ventas de la marca. Revisa tu conexión e intenta de nuevo." };
  }
  const brand = brandRes.data;
  if (!brand) return { error: "No encontramos esta marca. Recarga la página." };

  const samePeriod = (overlapRes.data ?? []).find((s) => s.period_start === periodStart && s.period_end === periodEnd);
  const overlapping = (overlapRes.data ?? []).find((s) => s !== samePeriod);
  if (overlapping) {
    return {
      error: `Ya hay una liquidación de esta marca del ${periodLabel(overlapping.period_start, overlapping.period_end)}, que cubre parte de este periodo.`,
    };
  }
  if (samePeriod?.status === "paid") {
    return { error: "Esta liquidación ya está pagada. Sus montos quedan fijos." };
  }

  const b = computeSettlement({
    gross:          sales.totals[brandId] ?? 0,
    model,
    commissionRate: Number(brand.commission_rate),
    spaceFee:       Number(brand.space_fee),
    feeDue:         feeTakenFromSales(periodStart, periodEnd, brand.fee_day, brand.fee_mode),
    cardSales:      (cardCentsByBrand(paid.lines)[brandId] ?? 0) / 100,
    cardFeeRate:    settings.cardFeeRate,
  });
  // The fee charged this period, whether it's discounted (b.fee) or paid apart by deposit/transfer
  const feeDue = feeDueInPeriod(periodStart, periodEnd, brand.fee_day);
  const charge = computeSettlement({ gross: 0, model, commissionRate: 0, spaceFee: Number(brand.space_fee), feeDue }).fee;
  const separate = brand.fee_mode === "separate";
  const amounts = {
    gross_sales:       b.gross,
    commission_rate:   b.rate,
    commission_amount: b.commission,
    space_fee_amount:  b.fee,
    card_sales:        b.cardSales,
    card_fee_rate:     b.cardFeeRate,
    card_fee_amount:   b.cardFee,
    net_payout:        b.net,
  };

  // Save the settlement. Updating only while 'pending' keeps a paid one untouched even in a race.
  let settlementId: string;
  let created = false;
  if (samePeriod) {
    const { data, error } = await supabase
      .from("settlements")
      .update(amounts)
      .eq("id", samePeriod.id)
      .eq("status", "pending")
      .select("id");
    if (error) return { error: friendly(error) };
    if (!data?.length) return { error: "Esta liquidación ya está pagada. Sus montos quedan fijos." };
    settlementId = samePeriod.id;
  } else {
    const { data, error } = await supabase
      .from("settlements")
      .upsert(
        { organization_id: orgId, brand_id: brandId, period_start: periodStart, period_end: periodEnd, status: "pending", ...amounts },
        { onConflict: "brand_id,period_start,period_end", ignoreDuplicates: true },
      )
      .select("id")
      .maybeSingle();
    if (error) return { error: friendly(error) };
    // ignoreDuplicates: someone else saved it a moment ago, so nothing was written
    if (!data) return { error: friendly({ code: "23505" }) };
    settlementId = data.id;
    created = true;
  }

  // Exactly one fee charge per settlement, matching its fee
  const { data: charges, error: chargesError } = await supabase
    .from("brand_payments")
    .select("id, amount")
    .eq("settlement_id", settlementId)
    .eq("type", "fee_charge");
  if (chargesError) return await undoOrRetry(created, settlementId);

  const keep = charge > 0 && charges?.length === 1 && round2(Number(charges[0].amount)) === charge;
  if (!keep) {
    if (charges?.length) {
      const { error } = await supabase.from("brand_payments").delete().in("id", charges.map((c) => c.id));
      if (error) return await undoOrRetry(created, settlementId);
    }
    if (charge > 0) {
      const { error } = await supabase.from("brand_payments").insert({
        organization_id: orgId,
        brand_id:        brandId,
        settlement_id:   settlementId,
        type:            "fee_charge",
        amount:          charge,
        method:          null,
        occurred_on:     localDateString(timezone),
        notes:           `Mensualidad del periodo ${periodLabel(periodStart, periodEnd)}${separate ? " (la paga aparte)" : ""}`,
      });
      if (error) return await undoOrRetry(created, settlementId);
    }
  }

  revalidate(brandId);
  return { success: true };

  /** A new settlement without its fee charge is removed; an updated one is fixed by settling again. */
  async function undoOrRetry(isNew: boolean, id: string): Promise<Result> {
    if (isNew) await supabase.from("settlements").delete().eq("id", id).eq("status", "pending");
    revalidate(brandId);
    return {
      error: isNew
        ? "No pudimos registrar la mensualidad de la marca, así que no guardamos la liquidación. Intenta de nuevo."
        : "Guardamos los montos pero no la mensualidad de la marca. Toca «Volver a liquidar» para completarla.",
    };
  }
}

const PaidSchema = z.object({
  id:         z.string().uuid(),
  method:     z.enum(["cash", "pos", "transfer"]).nullable(),
  occurredOn: z.string().refine(isDayString),
});

/**
 * Registers the payment of a settlement: a payout of (ventas − comisión) and, when there
 * is a fee, a fee payment for the part of it discounted from that payout. Both carry the
 * chosen method and date. The settlement is marked paid only after both are saved.
 */
export async function markSettlementPaid(
  id: string,
  method: "cash" | "pos" | "transfer" | null,
  occurredOn?: string,
): Promise<Result> {
  const settings = await getSettlementSettings();
  if (!settings.orgId) return { error: "No pudimos leer tu negocio. Recarga la página e intenta de nuevo." };
  const { orgId, timezone } = settings;
  const today = localDateString(timezone);

  const parsed = PaidSchema.safeParse({ id, method, occurredOn: occurredOn ?? today });
  if (!parsed.success) return { error: "Revisa la forma de pago y la fecha." };
  const date = parsed.data.occurredOn;
  if (date > today) return { error: "La fecha del pago no puede ser futura." };

  const supabase = await createClient();
  const { data: s, error: readError } = await supabase
    .from("settlements")
    .select("id, brand_id, status, period_start, period_end, gross_sales, commission_amount, space_fee_amount, card_fee_amount")
    .eq("id", id)
    .maybeSingle();
  if (readError) return { error: "No pudimos leer la liquidación. Revisa tu conexión e intenta de nuevo." };
  if (!s) return { error: "No encontramos esta liquidación. Recarga la página." };
  if (s.status === "paid") return { error: "Esta liquidación ya está pagada." };

  const pay = settlementPayments({
    gross:      Number(s.gross_sales),
    commission: Number(s.commission_amount),
    fee:        Number(s.space_fee_amount),
    cardFee:    Number(s.card_fee_amount ?? 0),
  });
  if (pay.payout > 0 && !parsed.data.method) {
    return { error: "Elige cómo le pagas a la marca: efectivo, POS o transferencia." };
  }

  const label = periodLabel(s.period_start, s.period_end);
  const rows: PaymentInsert[] = [];
  if (pay.payout > 0) {
    rows.push({
      organization_id: orgId, brand_id: s.brand_id, settlement_id: s.id,
      type: "payout", amount: pay.payout, method: parsed.data.method, occurred_on: date,
      notes: `Liquidación ${label}`,
    });
  }
  if (pay.feeDiscounted > 0) {
    rows.push({
      organization_id: orgId, brand_id: s.brand_id, settlement_id: s.id,
      type: "fee_payment", amount: pay.feeDiscounted, method: parsed.data.method, occurred_on: date,
      notes: `Mensualidad descontada de la liquidación ${label}`,
    });
  }

  // Payments already linked to this pending settlement (an earlier attempt that didn't finish).
  // If they are exactly these movements they are reused; otherwise nothing is touched.
  const { data: existing, error: existingError } = await supabase
    .from("brand_payments")
    .select("type, amount")
    .eq("settlement_id", s.id)
    .in("type", ["payout", "fee_payment"]);
  if (existingError) return { error: "No pudimos registrar el pago. Revisa tu conexión e intenta de nuevo." };
  const key = (r: { type: string; amount: number }) => `${r.type}:${round2(Number(r.amount))}`;
  const alreadySaved = (existing?.length ?? 0) > 0;
  if (alreadySaved && existing!.map(key).sort().join() !== rows.map(key).sort().join()) {
    return { error: "Esta liquidación ya tiene pagos registrados que no cuadran. Revísalos en el estado de cuenta de la marca." };
  }

  // One insert statement: both movements are saved together or not at all
  let insertedIds: string[] = [];
  if (rows.length && !alreadySaved) {
    const { data, error } = await supabase.from("brand_payments").insert(rows).select("id");
    if (error) return { error: friendly(error, "No pudimos registrar el pago. Revisa tu conexión e intenta de nuevo.") };
    insertedIds = (data ?? []).map((r) => r.id);
  }

  const { data: updated, error: updateError } = await supabase
    .from("settlements")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", s.id)
    .eq("status", "pending")
    .select("id");

  if (updateError || !updated?.length) {
    if (insertedIds.length) await supabase.from("brand_payments").delete().in("id", insertedIds);
    revalidate(s.brand_id);
    return {
      error: updateError
        ? "No pudimos marcar la liquidación como pagada. Intenta de nuevo."
        : "Esta liquidación ya está pagada.",
    };
  }

  revalidate(s.brand_id);
  return { success: true };
}
