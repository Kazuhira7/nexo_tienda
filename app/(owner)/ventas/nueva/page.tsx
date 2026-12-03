import { createClient } from "@/lib/supabase/server";
import POS from "@/components/pos/pos";
import { getOrgContext } from "@/lib/org-context";

export default async function NuevaVentaPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: customers }, { data: org }] = await Promise.all([
    supabase.from("customers").select("id, name, phone").order("name"),
    // Accounts that receive transfers (Configuración → Cobros)
    supabase.from("organizations").select("transfer_accounts").eq("id", (await getOrgContext()).orgId ?? "").maybeSingle(),
  ]);

  return (
    <POS
      soldBy={user!.id}
      customers={customers ?? []}
      transferAccounts={org?.transfer_accounts ?? []}
    />
  );
}
