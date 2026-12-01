"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { isOrgAssetUrl } from "@/lib/org-assets";

const text = (max: number) =>
  z.string().trim().max(max, `Máximo ${max} caracteres`).transform((v) => v || null);
const flag = z.enum(["true", "false"]).transform((v) => v === "true");

const Schema = z.object({
  logo_url:           z.string().trim().transform((v) => v || null),
  slogan:             text(80),
  brand_color:        z.string().trim()
                        .refine((v) => v === "" || /^#[0-9A-Fa-f]{6}$/.test(v), "Color inválido")
                        .transform((v) => v || null),
  ticket_header:      text(120),
  ticket_address:     text(120),
  ticket_phone:       text(40),
  ticket_tax_id:      text(30),
  ticket_footer:      text(120),
  ticket_social:      text(60),
  ticket_show_logo:   flag,
  ticket_show_qr:     flag,
  ticket_paper:       z.enum(["58", "80"]).transform((v) => (v === "58" ? 58 : 80) as 58 | 80),
  ticket_tip_percent: z.string().trim()
                        .transform((v) => (v === "" || v === "0" ? null : Number(v)))
                        .refine((v) => v === null || (Number.isFinite(v) && v > 0 && v <= 30), "La propina va de 1 % a 30 %"),
  menu_public:        flag,
});

export type BusinessProfileInput = Partial<z.input<typeof Schema>>;

/** Saves any part of the business identity, ticket design or public-menu switch (owner only; RLS enforces it). */
export async function updateBusinessProfile(input: BusinessProfileInput) {
  const parsed = Schema.partial().safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { orgId } = await getOrgContext();
  if (!orgId) return { error: "Tu sesión expiró. Vuelve a entrar." };
  const data = parsed.data;
  if (Object.keys(data).length === 0) return { success: true };
  if (data.logo_url && !isOrgAssetUrl(data.logo_url, orgId)) return { error: "El logo no es válido. Súbelo de nuevo." };

  const supabase = await createClient();
  const { data: rows, error } = await supabase
    .from("organizations")
    .update(data)
    .eq("id", orgId)
    .select("id");

  if (error) return { error: "No se pudo guardar. Intenta de nuevo." };
  if (!rows?.length) return { error: "Solo la administradora puede cambiar estos datos" };

  // Logo and name show in every screen's header, tickets and the public menu
  revalidatePath("/", "layout");
  return { success: true };
}
