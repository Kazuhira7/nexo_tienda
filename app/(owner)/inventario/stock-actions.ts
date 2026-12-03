"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { friendlyDbError } from "@/lib/db-errors";

const MoveSchema = z.object({
  productId: z.string().uuid("Ese producto no existe. Recarga la página."),
  kind:      z.enum(["entrada", "ajuste", "retiro"]),
  quantity:  z.number().int("Escribe unidades enteras").refine((n) => n !== 0, "Escribe una cantidad distinta de 0")
               .refine((n) => Math.abs(n) <= 1_000_000, "La cantidad es demasiado grande"),
  note:      z.string().trim().max(200, "La nota es muy larga (máximo 200 caracteres)").optional(),
  unitCost:  z.number().min(0, "El costo no puede ser negativo").max(9_999_999_999).nullable().optional(),
}).superRefine((v, ctx) => {
  if (v.kind !== "ajuste" && v.quantity < 0) ctx.addIssue({ code: "custom", message: "Escribe una cantidad mayor que cero" });
  if (v.kind === "ajuste" && !v.note) ctx.addIssue({ code: "custom", message: "Escribe el motivo del ajuste" });
});

export type StockMoveInput = z.input<typeof MoveSchema>;

/**
 * Records an entrada, ajuste or retiro in the kardex. The database locks the product, checks there is
 * enough stock, updates the average cost on an entrada with cost, and writes the movement.
 */
export async function stockMove(input: StockMoveInput): Promise<{ balance: number } | { error: string }> {
  const parsed = MoveSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { productId, kind, quantity, note, unitCost } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("stock_move", {
    p_product_id: productId,
    p_kind:       kind,
    p_quantity:   quantity,
    p_note:       note || null,
    p_unit_cost:  kind === "entrada" ? unitCost ?? null : null,
  });
  if (error) return { error: friendlyDbError(error, `kardex: ${kind}`) };

  revalidatePath("/inventario");
  revalidatePath(`/inventario/${productId}`);
  return { balance: data };
}
