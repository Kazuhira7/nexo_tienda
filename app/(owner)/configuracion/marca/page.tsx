import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext, ORG_CONTEXT_COLUMNS } from "@/lib/org-context";
import { pageTitle } from "@/lib/brand";
import BrandTicketForm from "@/components/configuracion/brand-ticket-form";
import type { Database } from "@/types/database";

export const metadata = { title: pageTitle("Marca y ticket") };

export default async function MarcaPage() {
  const { orgId, modules } = await getOrgContext();
  if (!orgId) redirect("/dashboard");
  const supabase = await createClient();
  const { data: org } = await supabase.from("organizations").select(ORG_CONTEXT_COLUMNS).eq("id", orgId).single();
  if (!org) redirect("/dashboard");
  return (
    <BrandTicketForm orgId={orgId} org={org as unknown as Database["public"]["Tables"]["organizations"]["Row"]}
      hasRestaurant={modules.includes("restaurant")} />
  );
}
