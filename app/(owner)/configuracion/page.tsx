import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import OrgSettingsForm from "@/components/configuracion/org-settings-form";
import { getOrgContext } from "@/lib/org-context";

export default async function ConfiguracionPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("organization_id")
    .eq("id", user!.id)
    .single();

  if (!profile?.organization_id) redirect("/dashboard");

  const { data: org } = await supabase
    .from("organizations")
    .select("*")
    .eq("id", profile.organization_id)
    .single();

  if (!org) redirect("/dashboard");
  const { modules } = await getOrgContext();

  return (
    <div className="max-w-2xl">
      <OrgSettingsForm org={org} modules={modules} />
    </div>
  );
}
