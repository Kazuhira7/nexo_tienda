"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { friendlyDbError } from "@/lib/db-errors";

const Schema = z.object({
  name:              z.string().min(2, "Nombre mínimo 2 caracteres"),
  currency:          z.enum(["NIO", "USD"]),
  settlement_model:  z.enum(["commission", "space_fee", "both", "none"]),
  settlement_period: z.enum(["quincenal", "mensual"]),
  brand_sales_visibility: z.enum(["daily", "settlement"]).optional(),
  exchange_rate:     z.coerce.number().min(1, "La tasa debe ser mayor a 1"),
});

export async function updateOrgSettings(orgId: string, formData: FormData) {
  const parsed = Schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const base = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations")
    .update(base)
    .eq("id", orgId)
    .select("id");

  if (error) return { error: friendlyDbError(error, "guardar la configuración") };
  if (!data?.length) return { error: "Solo la administradora puede cambiar la configuración" };
  revalidatePath("/configuracion");
  revalidatePath("/dashboard");
  return { success: true };
}
