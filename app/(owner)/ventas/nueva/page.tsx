import { createClient } from "@/lib/supabase/server";
import POS from "@/components/pos/pos";
import { getOrgContext } from "@/lib/org-context";
import { localDateString, shiftDay } from "@/lib/dates";

export default async function NuevaVentaPage() {
  const supabase = await createClient();
  const { orgId, timezone, modules } = await getOrgContext();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: customers }, { data: org }] = await Promise.all([
    supabase.from("customers").select("id, name, phone").order("name"),
    // Accounts that receive transfers and the fiado settings (Configuración → Cobros)
    supabase.from("organizations").select("transfer_accounts, credit_enabled, credit_days").eq("id", orgId ?? "").maybeSingle(),
  ]);

  // Fiado needs customers to charge it to
  const creditEnabled = !!org?.credit_enabled && modules.includes("customers");
  const due = shiftDay(localDateString(timezone), org?.credit_days ?? 30);
  const dueLabel = new Date(`${due}T12:00:00Z`).toLocaleDateString("es-NI", { day: "numeric", month: "long", timeZone: "UTC" });

  return (
    <POS
      soldBy={user!.id}
      customers={customers ?? []}
      transferAccounts={org?.transfer_accounts ?? []}
      credit={{ enabled: creditEnabled, dueLabel }}
    />
  );
}
