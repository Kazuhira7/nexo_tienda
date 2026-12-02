// Server helpers for the Excel imports and downloads: only the business owner, with the module on,
// using her own session (RLS decides what she can read and write). Reads page through results so
// a business with more than 1,000 rows gets all of them.
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { friendlyDbError } from "@/lib/db-errors";
import type { ModuleId } from "@/types/database";

export type Supabase = Awaited<ReturnType<typeof createClient>>;

const SESSION_CLOSED = "Tu sesión se cerró. Vuelve a entrar e inténtalo de nuevo.";
const MODULE_OFF: Partial<Record<ModuleId, string>> = {
  inventory: "Tu negocio no tiene inventario activado.",
  brands:    "Tu negocio no trabaja con marcas.",
  customers: "Tu negocio no tiene clientes activado.",
};

export interface OwnerContext {
  supabase: Supabase;
  orgId:    string;
  orgName:  string;
  timezone: string;
  modules:  ModuleId[];
}

export async function ownerContext(module: ModuleId): Promise<{ error: string } | OwnerContext> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: SESSION_CLOSED };
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (me?.role !== "owner") return { error: "Solo la dueña del negocio puede hacer esto." };
  const { orgId, orgName, timezone, modules } = await getOrgContext();
  if (!orgId) return { error: SESSION_CLOSED };
  if (!modules.includes(module)) return { error: MODULE_OFF[module] ?? "Esta parte no está activada en tu negocio." };
  return { supabase, orgId, orgName, timezone, modules };
}

export function chunks<T>(list: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

const PAGE = 1000;   // PostgREST's default max rows per request

interface PageResult<T> {
  data:  T[] | null;
  error: { message: string; code?: string; details?: string; hint?: string } | null;
}

/** Every row of a query, page by page. `page(from, to)` must order by a unique key. */
export async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<PageResult<T>>, context: string,
): Promise<{ error: string } | { rows: T[] }> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) return { error: friendlyDbError(error, context) };
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return { rows };
  }
}
