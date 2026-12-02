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
