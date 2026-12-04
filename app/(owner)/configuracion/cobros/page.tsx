import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { requireModule } from "@/lib/require-module";
import { pageTitle } from "@/lib/brand";
import PaymentSettingsForm from "@/components/configuracion/payment-settings-form";

export const metadata = { title: pageTitle("Cobros") };

export default async function CobrosPage() {
  await requireModule("pos");
  const { orgId, modules } = await getOrgContext();
  if (!orgId) redirect("/dashboard");
  const supabase = await createClient();
  const { data: org } = await supabase
    .from("organizations")
    .select("transfer_accounts, card_fee_rate, credit_enabled, credit_days")
    .eq("id", orgId)
    .maybeSingle();

  return (
    <div className="max-w-2xl">
      <PaymentSettingsForm
        accounts={org?.transfer_accounts ?? []}
        cardFeeRate={Number(org?.card_fee_rate ?? 0)}
        hasBrands={modules.includes("settlements")}
        hasCustomers={modules.includes("customers")}
        creditEnabled={!!org?.credit_enabled}
        creditDays={org?.credit_days ?? 30}
        loaded={!!org}
      />
    </div>
  );
}
