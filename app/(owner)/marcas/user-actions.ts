"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { friendlyDbError } from "@/lib/db-errors";

const Schema = z.object({
  email:     z.string().trim().toLowerCase().email("Ese correo no es válido. Revísalo e inténtalo de nuevo."),
  password:  z.string().min(8, "La contraseña necesita al menos 8 caracteres."),
  full_name: z.string().trim().min(1, "Escribe el nombre de la persona."),
});

export async function createBrandUser(brandId: string, formData: FormData) {
  const parsed = Schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // The service role skips RLS: check here that the caller owns the business and the brand is theirs
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Tu sesión se cerró. Vuelve a entrar e inténtalo de nuevo." };
  const { data: me } = await supabase.from("profiles").select("role, organization_id").eq("id", user.id).single();
  if (me?.role !== "owner" || !me.organization_id) return { error: "Solo la dueña del negocio puede dar acceso a las marcas." };
  const { data: brand } = await supabase.from("brands").select("id").eq("id", brandId).maybeSingle();
  if (!brand) return { error: "No encontramos esa marca. Recarga la página e inténtalo de nuevo." };

  const admin = createAdminClient();
  const orgId = me.organization_id;

  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email:         parsed.data.email,
    password:      parsed.data.password,
    email_confirm: true,
  });

  if (authError) return { error: friendlyDbError(authError, "dar acceso a marca: crear usuario") };

  const { error: profileError } = await admin.from("profiles").insert({
    id:              authData.user.id,
    role:            "brand",
    brand_id:        brandId,
    organization_id: orgId,
    full_name:       parsed.data.full_name,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(authData.user.id);
    return { error: friendlyDbError(profileError, "dar acceso a marca: crear perfil") };
  }

  revalidatePath("/marcas");
  // The password is not stored nor returned: the dialog already has what the owner typed
  return { success: true, email: parsed.data.email };
}
