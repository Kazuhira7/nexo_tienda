"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getOrgId } from "@/lib/supabase/get-org";
import { getOrgContext } from "@/lib/org-context";
import { z } from "zod";
import { isOrgAssetUrl } from "@/lib/org-assets";
import { friendlyDbError } from "@/lib/db-errors";

const ProductSchema = z.object({
  brand_id:            z.union([z.string().uuid(), z.literal("")]).optional()
                         .transform((v) => v || null),
  code:                z.string().min(1, "El código es requerido"),
  name:                z.string().min(1, "El nombre es requerido"),
  description:         z.string().optional(),
  price:               z.coerce.number().min(0),
  cost:                z.coerce.number().min(0).optional(),
  // Only when creating: afterwards stock changes are kardex movements (entrada, ajuste, retiro)
  stock_quantity:      z.coerce.number().int().min(0, "Las existencias no pueden ser negativas").max(1_000_000).optional(),
  low_stock_threshold: z.coerce.number().int().min(0),
  image_url:           z.string().max(500).optional().transform((v) => v || null),
});

// Collectives sell other people's products: every product belongs to a brand. Stores own their stock.
async function parseProduct(formData: FormData) {
  const parsed = ProductSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message } as const;
  const { modules, orgId } = await getOrgContext();
  if (modules.includes("brands") && !parsed.data.brand_id) return { error: "Elige la marca del producto" } as const;
  if (parsed.data.image_url && (!orgId || !isOrgAssetUrl(parsed.data.image_url, orgId))) {
    return { error: "La foto no es válida. Súbela de nuevo." } as const;
  }
  return { data: parsed.data } as const;
}

export async function createProduct(formData: FormData) {
  const parsed = await parseProduct(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = await createClient();
  const orgId = await getOrgId();

  const { error } = await supabase.from("products").insert({
    ...parsed.data,
    organization_id: orgId,
    description:    parsed.data.description || null,
    cost:           parsed.data.cost ?? null,
    stock_quantity: parsed.data.stock_quantity ?? 0,
    move_kind:      "inicial",
    move_note:      "Existencias al crear el producto",
  });

  if (error) return { error: friendlyDbError(error, "crear producto") };
  revalidatePath("/inventario");
  return { success: true };
}

export async function updateProduct(id: string, formData: FormData) {
  const parsed = await parseProduct(formData);
  if ("error" in parsed) return { error: parsed.error };

  // Existencias no se editan aquí: cada cambio queda en el kardex con su motivo
  const { stock_quantity: _ignored, ...fields } = parsed.data;
  void _ignored;
  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({
      ...fields,
      description: fields.description || null,
      cost:        fields.cost ?? null,
    })
    .eq("id", id);

  if (error) return { error: friendlyDbError(error, "editar producto") };
  revalidatePath("/inventario");
  revalidatePath(`/inventario/${id}`);
  return { success: true };
}

export async function toggleProductActive(id: string, active: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("products").update({ active }).eq("id", id);
  if (error) return { error: friendlyDbError(error, "activar o desactivar producto") };
  revalidatePath("/inventario");
  return { success: true };
}
