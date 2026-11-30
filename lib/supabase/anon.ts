import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/** Cookie-less client for public pages (the published menu): always runs as `anon`. */
export function createAnonClient() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
