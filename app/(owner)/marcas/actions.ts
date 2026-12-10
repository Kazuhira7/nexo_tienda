"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getOrgId } from "@/lib/supabase/get-org";
import { z } from "zod";
import { friendlyDbError } from "@/lib/db-errors";

const BrandSchema = z.object({
  name:            z.string().min(1, "El nombre es requerido"),
  contact_name:    z.string().optional(),
  phone:           z.string().optional(),
  email:           z.string().email("Correo inválido").optional().or(z.literal("")),
  space_fee:       z.coerce.number().min(0),
  commission_rate: z.coerce.number().min(0).max(100),
  // Day of the month the brand's monthly fee is charged (1 or 15); defaults to 1
  fee_day:         z.coerce.number().pipe(z.union([z.literal(1), z.literal(15)])).catch(1),
  // How the brand pays its monthly fee: discounted from its sales, or deposited/transferred apart
  fee_mode:        z.enum(["discount", "separate"]).catch("discount"),
});

export async function createBrand(formData: FormData) {
  const parsed = BrandSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const orgId = await getOrgId();

  const { error } = await supabase.from("brands").insert({
    ...parsed.data,
    organization_id: orgId,
    email:        parsed.data.email || null,
    contact_name: parsed.data.contact_name || null,
    phone:        parsed.data.phone || null,
  });

  if (error) return { error: friendlyDbError(error) };
  revalidatePath("/marcas");
  return { success: true };
}

export async function updateBrand(id: string, formData: FormData) {
  const parsed = BrandSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("brands")
    .update({
      ...parsed.data,
      email:        parsed.data.email || null,
      contact_name: parsed.data.contact_name || null,
      phone:        parsed.data.phone || null,
    })
    .eq("id", id);

  if (error) return { error: friendlyDbError(error) };
  revalidatePath("/marcas");
  return { success: true };
}

export async function toggleBrandActive(id: string, active: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("brands").update({ active }).eq("id", id);
  if (error) return { error: friendlyDbError(error) };
  revalidatePath("/marcas");
  return { success: true };
}

// Delete a brand only when nothing has been sold under it: its products, movements and payments go with it,
// and a brand with sales would leave holes in the sales history. Those are deactivated instead.
export async function deleteBrand(id: string) {
  const supabase = await createClient();
  const { count: sold, error: soldErr } = await supabase
    .from("sale_items").select("id", { count: "exact", head: true }).eq("brand_id", id);
  if (soldErr) return { error: friendlyDbError(soldErr) };
  if (sold) {
    return { error: "Esta marca ya tiene ventas y borrarla dejaría el historial incompleto. Apágala con el interruptor «Activa»: deja de aparecer al vender y conservas sus reportes." };
  }
  const { count: settled } = await supabase
    .from("settlements").select("id", { count: "exact", head: true }).eq("brand_id", id);
  if (settled) {
    return { error: "Esta marca ya tiene liquidaciones guardadas. Apágala con el interruptor «Activa» para conservar su historial." };
  }
  const { error } = await supabase.from("brands").delete().eq("id", id);
  if (error) return { error: friendlyDbError(error) };
  revalidatePath("/marcas");
  revalidatePath("/inventario");
  return { success: true };
}
