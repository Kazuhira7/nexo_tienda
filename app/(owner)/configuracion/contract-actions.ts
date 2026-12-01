"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { CONTRACT_VERSION } from "@/lib/legal";

/** Owner accepts the current service contract (date, version and user are recorded). */
export async function acceptContract() {
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_contract", { p_version: CONTRACT_VERSION });
  if (error) return { error: error.message.includes("dueña") ? error.message : "No se pudo registrar la aceptación. Intenta de nuevo." };
  revalidatePath("/configuracion/suscripcion");
  return { success: true };
}
