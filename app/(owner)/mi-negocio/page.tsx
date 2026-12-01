import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext, ORG_CONTEXT_COLUMNS } from "@/lib/org-context";
import { pageTitle } from "@/lib/brand";
import BusinessProfileForm from "@/components/negocio/business-profile-form";
import type { Database } from "@/types/database";

export const metadata = { title: pageTitle("Mi negocio") };

type Org = Database["public"]["Tables"]["organizations"]["Row"];

export default async function MiNegocioPage() {
  const { orgId, modules } = await getOrgContext();
  if (!orgId) redirect("/dashboard");

  const supabase = await createClient();
  const { data: org } = await supabase
    .from("organizations")
    .select(ORG_CONTEXT_COLUMNS)
    .eq("id", orgId)
    .single();
  if (!org) redirect("/dashboard");

  const { count: tables } = modules.includes("restaurant")
    ? await supabase.from("dining_tables").select("id", { count: "exact", head: true }).eq("active", true)
    : { count: 0 };

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold">Mi negocio</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Tu logo, tus colores y cómo se ven tus tickets y tu carta digital.
        </p>
      </div>
      <BusinessProfileForm
        orgId={orgId}
        org={org as unknown as Org}
        hasRestaurant={modules.includes("restaurant")}
        tableCount={tables ?? 0}
      />
    </div>
  );
}
