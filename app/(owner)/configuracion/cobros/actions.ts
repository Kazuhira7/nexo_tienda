"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";

const Schema = z.object({
  transferAccounts: z.array(z.string().trim().min(1).max(40)).max(8),
  cardFeeRate:      z.number().min(0).max(20),
  creditEnabled:    z.boolean().optional(),
  creditDays:       z.number().int().min(1).max(365).optional(),
});

/** Saves where transfers land, the card fee passed on to brands and the fiado. Only the owner (RLS + column grants). */
export async function updatePaymentSettings(input: z.input<typeof Schema>): Promise<{ success?: true; error?: string }> {
  const parsed = Schema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    if (issue.path[0] === "cardFeeRate") return { error: "La comisión del POS va de 0 a 20 %." };
    if (issue.path[0] === "creditDays") return { error: "El plazo del fiado va de 1 a 365 días." };
    if (issue.code === "too_big" && issue.path.length === 1) return { error: "Puedes tener hasta 8 cuentas." };
    return { error: "Cada cuenta necesita un nombre de hasta 40 letras." };
  }
  const accounts = [...new Map(parsed.data.transferAccounts.map((a) => [a.toLocaleLowerCase("es"), a])).values()];
  if (accounts.length !== parsed.data.transferAccounts.length) return { error: "Hay dos cuentas con el mismo nombre." };

  const { orgId, modules } = await getOrgContext();
  if (!orgId) return { error: "No pudimos leer tu negocio. Recarga la página." };
  const cardFeeRate = modules.includes("settlements") ? Math.round(parsed.data.cardFeeRate * 100) / 100 : 0;
  // Fiado is charged to a customer: only with the customers module
  const credit = modules.includes("customers") && parsed.data.creditEnabled !== undefined
    ? { credit_enabled: parsed.data.creditEnabled, credit_days: parsed.data.creditDays ?? 30 }
    : {};

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations")
    .update({ transfer_accounts: accounts, card_fee_rate: cardFeeRate, ...credit })
    .eq("id", orgId)
    .select("id");
  if (error) {
    return {
      error: error.code === "42703" || error.code === "PGRST204"
        ? "Falta preparar la base de datos para guardar cobros. Avísale a soporte."
        : "No pudimos guardar. Revisa tu conexión e intenta de nuevo.",
    };
  }
  if (!data?.length) return { error: "Solo la dueña o el dueño puede cambiar los cobros." };

  for (const path of ["/configuracion/cobros", "/ventas/nueva", "/cuadre", "/liquidaciones", "/creditos"]) revalidatePath(path);
  return { success: true };
}
