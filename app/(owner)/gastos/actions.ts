"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { friendlyDbError } from "@/lib/db-errors";
import { localDateString, isDayString, shiftDay } from "@/lib/dates";
import { EXPENSE_CATEGORIES } from "@/lib/expenses";
import type { ExpenseCategory } from "@/types/database";

const CATEGORY_IDS = EXPENSE_CATEGORIES.map((c) => c.id) as [ExpenseCategory, ...ExpenseCategory[]];

const ExpenseSchema = z.object({
  spentOn:      z.string().refine(isDayString, "Elige la fecha del gasto"),
  category:     z.enum(CATEGORY_IDS, { message: "Elige de qué fue el gasto" }),
  description:  z.string().trim().max(120, "La descripción es muy larga (máximo 120 letras)").optional(),
  amount:       z.number().finite().positive("Escribe un monto mayor que cero").max(99_999_999, "El monto es demasiado grande"),
  paidFromCash: z.boolean(),
});

export type ExpenseInput = z.input<typeof ExpenseSchema>;

function revalidate() {
  for (const path of ["/gastos", "/caja", "/dashboard"]) revalidatePath(path);
}

/** Records an expense. A future date or one older than a year is almost always a typo, so it's refused. */
export async function createExpense(input: ExpenseInput): Promise<{ success: true } | { error: string }> {
  const parsed = ExpenseSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { timezone } = await getOrgContext();
  const today = localDateString(timezone);
  const { spentOn, category, description, amount, paidFromCash } = parsed.data;
  if (spentOn > today) return { error: "La fecha no puede ser después de hoy" };
  if (spentOn < shiftDay(today, -366)) return { error: "La fecha es de hace más de un año. Revísala." };

  const supabase = await createClient();
  const { error } = await supabase.from("expenses").insert({
    spent_on:       spentOn,
    category,
    description:    description || null,
    amount:         Math.round(amount * 100) / 100,
    // Only today's drawer can still be counted: an older expense never changes a closed day
    paid_from_cash: paidFromCash && spentOn === today,
  });
  if (error) return { error: friendlyDbError(error, "registrar gasto") };
  revalidate();
  return { success: true };
}

export async function deleteExpense(id: string): Promise<{ success: true } | { error: string }> {
  if (!z.string().uuid().safeParse(id).success) return { error: "Ese gasto no existe. Recarga la página." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("expenses").delete().eq("id", id).select("id");
  if (error) return { error: friendlyDbError(error, "borrar gasto") };
  if (!data?.length) return { error: "Ese gasto ya no existe. Recarga la página." };
  revalidate();
  return { success: true };
}
