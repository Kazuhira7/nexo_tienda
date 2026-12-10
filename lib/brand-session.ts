// The brand of the signed-in brand user (brand portal pages).
import { createClient } from "@/lib/supabase/server";

export async function currentBrandId(): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("brand_id").eq("id", user.id).maybeSingle();
  return data?.brand_id ?? null;
}
