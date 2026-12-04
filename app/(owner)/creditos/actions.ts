"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { friendlyDbError } from "@/lib/db-errors";

const AbonoSchema = z.object({
  customerId: z.string().uuid("Ese cliente no existe. Recarga la página."),
  amount:     z.number().finite().positive("Escribe un abono mayor que cero").max(99_999_999, "El monto es demasiado grande"),
  method:     z.enum(["cash", "pos", "transfer"], { message: "Elige cómo pagó" }),
  account:    z.string().trim().max(40).optional(),
  note:       z.string().trim().max(200, "La nota es muy larga (máximo 200 letras)").optional(),
});

export type AbonoInput = z.input<typeof AbonoSchema>;

function revalidate(customerId: string) {
  for (const path of ["/creditos", `/creditos/${customerId}`, "/caja", "/cuadre"]) revalidatePath(path);
}

/** Records an abono. The database locks the customer and refuses paying more than is owed. */
export async function registerAbono(input: AbonoInput): Promise<{ balance: number } | { error: string }> {
  const parsed = AbonoSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { customerId, amount, method, account, note } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("register_customer_payment", {
    p_customer_id: customerId,
    p_amount:      Math.round(amount * 100) / 100,
    p_method:      method,
    p_account:     account || null,
    p_note:        note || null,
  });
  if (error) {
    // «El abono es mayor que lo que debe (350.00)»: the screen already shows the balance in the business's currency
    if (/^El abono es mayor/.test(error.message)) return { error: "El abono es mayor que lo que debe. Revisa el monto." };
    return { error: friendlyDbError(error, "registrar abono") };
  }
  revalidate(customerId);
  return { balance: Number(data) };
}

export async function cancelAbono(paymentId: string, customerId: string): Promise<{ success: true } | { error: string }> {
  if (!z.string().uuid().safeParse(paymentId).success) return { error: "Ese abono no existe. Recarga la página." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_customer_payment", { p_payment_id: paymentId });
  if (error) return { error: friendlyDbError(error, "anular abono") };
  revalidate(customerId);
  return { success: true };
}
