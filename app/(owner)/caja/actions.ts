"use server";

import { revalidatePath } from "next/cache";
import { dayMoney, methodTotals } from "@/lib/payments-server";
import { countedTotal, expectedCash } from "@/lib/cash-count";
import { friendlyDbError } from "@/lib/db-errors";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getOrgId } from "@/lib/supabase/get-org";
import { getOrgContext } from "@/lib/org-context";
import { localDateString, localDayRange } from "@/lib/dates";

// ── Apertura ──────────────────────────────────────────────────
const OpeningSchema = z.object({
  openingCash: z.number().finite().min(0, "El fondo no puede ser negativo").max(10_000_000),
  notes:       z.string().trim().max(200).nullable(),
});

/** Opens (or corrects) today's cash drawer with its starting float. Owner only (RLS). */
export async function openCashDrawer(input: z.input<typeof OpeningSchema>) {
  const parsed = OpeningSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const orgId = await getOrgId();
  const { timezone } = await getOrgContext();
  const { data: { user } } = await supabase.auth.getUser();
  const today = localDateString(timezone); // the business's local day, not UTC

  const { error } = await supabase.from("cash_openings").upsert(
    {
      organization_id: orgId,
      opening_date:    today,
      opening_cash:    Math.round(parsed.data.openingCash * 100) / 100,
      notes:           parsed.data.notes || null,
      opened_by:       user?.id ?? null,
      updated_at:      new Date().toISOString(),
    },
    { onConflict: "organization_id,opening_date" }
  );

  if (error) return { error: error.message };
  revalidatePath("/caja");
  revalidatePath("/salon");
  return { success: true };
}

// ── Cierre ────────────────────────────────────────────────────
const money = (msg: string) => z.number().finite().min(0, msg).max(10_000_000);
const ClosureSchema = z.object({
  countedNio: money("Los córdobas contados no pueden ser negativos"),
  countedUsd: money("Los dólares contados no pueden ser negativos").default(0),
  notes:      z.string().trim().max(500).nullable(),
});

/**
 * Closes today's drawer. Only what the person counted comes from the client: the day, the
 * starting float, the expected amounts (sales, abonos, expenses paid from the drawer) and the
 * dollar rate are recomputed here from the database, so a stale screen (or a tampered request)
 * can't save wrong figures.
 */
export async function saveCashClosure(input: z.input<typeof ClosureSchema>) {
  const parsed = ClosureSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const orgId = await getOrgId();
  const { timezone, exchangeRate } = await getOrgContext();
  const { data: { user } } = await supabase.auth.getUser();

  const today = localDateString(timezone);
  const range = localDayRange(today, timezone);
  const [{ totals, failed }, extra, { data: opening }] = await Promise.all([
    // Cada parte de un pago dividido cuenta en su método
    methodTotals(supabase, range),
    dayMoney(supabase, today, range),
    supabase.from("cash_openings").select("opening_cash").eq("opening_date", today).maybeSingle(),
  ]);
  if (failed || extra.failed) return { error: "No pudimos leer los movimientos de hoy. Revisa tu conexión e intenta de nuevo." };

  const round = (n: number) => Math.round(n * 100) / 100;
  const sum = (m: keyof typeof totals) => round(totals[m]);
  const openingCash = round(Number(opening?.opening_cash ?? 0));
  const expected = expectedCash({
    opening: openingCash, cashSales: sum("cash"), cashAbonos: extra.abonos.cash, cashExpenses: extra.cashExpenses,
  });
  const nio = round(parsed.data.countedNio);
  const usd = round(parsed.data.countedUsd);
  const counted = countedTotal(nio, usd, exchangeRate);

  const { error } = await supabase.from("cash_closures").upsert(
    {
      organization_id:   orgId,
      closure_date:      today,
      opening_cash:      openingCash,
      expected_cash:     expected,
      counted_cash:      counted,
      counted_nio:       nio,
      counted_usd:       usd,
      exchange_rate:     usd > 0 ? exchangeRate : null,
      cash_abonos:       extra.abonos.cash,
      cash_expenses:     extra.cashExpenses,
      expected_pos:      round(sum("pos") + extra.abonos.pos),
      expected_transfer: round(sum("transfer") + extra.abonos.transfer),
      expected_mixed:    sum("mixed"),
      expected_credit:   sum("credit"),
      difference:        round(counted - expected),
      notes:             parsed.data.notes || null,
      closed_by:         user?.id ?? null,
    },
    { onConflict: "organization_id,closure_date" }
  );

  if (error) return { error: friendlyDbError(error, "cierre de caja") };
  revalidatePath("/caja");
  return { success: true };
}
