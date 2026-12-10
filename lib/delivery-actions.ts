"use server";
// Entregas de mercadería (docs/db/033). The RPCs check who may do what: a brand only touches its
// own deliveries; only the store confirms or returns them.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { friendlyDbError } from "@/lib/db-errors";
import type { Json } from "@/types/database";
import { cleanLines, deliveryProblem, type DeliveryLine } from "@/lib/deliveries";

type Result<T = true> = { success: T } | { error: string };

const Uuid = z.string().uuid();
const Note = z.string().trim().max(300, "La nota es muy larga (máximo 300 letras)");
const Line = z.object({
  id:         Uuid.optional(),
  product_id: Uuid.nullish(),
  code:       z.string(),
  name:       z.string(),
  price:      z.number().finite(),
  quantity:   z.number().int(),
});
const Lines = z.array(Line).max(200);

function revalidate(id?: string) {
  for (const p of ["/entregas", "/mis-entregas", "/inventario", "/mi-inventario", "/mi-tienda"]) revalidatePath(p);
  if (id) { revalidatePath(`/entregas/${id}`); revalidatePath(`/mis-entregas/${id}`); }
}

function parseLines(lines: DeliveryLine[]): DeliveryLine[] | string {
  const parsed = Lines.safeParse(lines);
  if (!parsed.success) return "Revisa los productos de la entrega.";
  return deliveryProblem(parsed.data) ?? cleanLines(parsed.data);
}

/** The brand (brandId null) or the store on its behalf writes down a delivery. Returns its id. */
export async function submitDelivery(brandId: string | null, note: string, lines: DeliveryLine[]): Promise<Result<string>> {
  if (brandId !== null && !Uuid.safeParse(brandId).success) return { error: "Elige la marca de la entrega." };
  const n = Note.safeParse(note);
  if (!n.success) return { error: n.error.issues[0].message };
  const clean = parseLines(lines);
  if (typeof clean === "string") return { error: clean };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_brand_delivery", { p_brand_id: brandId, p_note: n.data || null, p_items: clean as unknown as Json });
  if (error) return { error: friendlyDbError(error, "anotar entrega") };
  revalidate();
  return { success: data as string };
}

/** Changes a delivery that is still waiting for review, or that was returned (it goes back to review). */
export async function updateDelivery(id: string, note: string, lines: DeliveryLine[]): Promise<Result> {
  if (!Uuid.safeParse(id).success) return { error: "Esa entrega no existe. Recarga la página." };
  const n = Note.safeParse(note);
  if (!n.success) return { error: n.error.issues[0].message };
  const clean = parseLines(lines.map((l) => ({ product_id: l.product_id, code: l.code, name: l.name, price: l.price, quantity: l.quantity })));
  if (typeof clean === "string") return { error: clean };
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_brand_delivery", { p_delivery_id: id, p_note: n.data || null, p_items: clean as unknown as Json });
  if (error) return { error: friendlyDbError(error, "corregir entrega") };
  revalidate(id);
  return { success: true };
}

export async function withdrawDelivery(id: string): Promise<Result> {
  if (!Uuid.safeParse(id).success) return { error: "Esa entrega no existe. Recarga la página." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("withdraw_brand_delivery", { p_delivery_id: id });
  if (error) return { error: friendlyDbError(error, "retirar entrega") };
  revalidate(id);
  return { success: true };
}

/** The store sends it back to the brand with what to fix. */
export async function returnDelivery(id: string, note: string): Promise<Result> {
  if (!Uuid.safeParse(id).success) return { error: "Esa entrega no existe. Recarga la página." };
  const n = Note.safeParse(note);
  if (!n.success) return { error: n.error.issues[0].message };
  if (!n.data) return { error: "Escribe qué debe corregir la marca." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("return_brand_delivery", { p_delivery_id: id, p_note: n.data });
  if (error) return { error: friendlyDbError(error, "devolver entrega") };
  revalidate(id);
  return { success: true };
}

/** The store confirms what it received (with its corrections): products and stock are updated. */
export async function confirmDelivery(id: string, lines: DeliveryLine[], note: string): Promise<Result<number>> {
  if (!Uuid.safeParse(id).success) return { error: "Esa entrega no existe. Recarga la página." };
  const n = Note.safeParse(note);
  if (!n.success) return { error: n.error.issues[0].message };
  const clean = parseLines(lines);
  if (typeof clean === "string") return { error: clean };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("confirm_brand_delivery", { p_delivery_id: id, p_items: clean as unknown as Json, p_note: n.data || null });
  if (error) return { error: friendlyDbError(error, "confirmar entrega") };
  revalidate(id);
  return { success: Number(data) };
}
