import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOpenOrg } from "@/lib/org-access";
import AppShell from "@/components/app-shell";
import type { CurrencyCode, ModuleId, VerticalType } from "@/types/database";

// Fixed device screens (print station): owner or the device account ("terminal"),
// no staff PIN and no idle lock — nobody operates orders from here. Same app chrome as the rest,
// so on a phone the bottom navigation is still there.
export default async function EstacionLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, organization_id, organizations(name, currency, exchange_rate, vertical, enabled_modules, logo_url, brand_color)")
    .eq("id", user.id)
    .single();

  if (!profile || (profile.role !== "owner" && profile.role !== "terminal")) redirect("/");
  await requireOpenOrg();
  const org = profile.organizations as {
    name: string; currency: CurrencyCode; exchange_rate: number; vertical: VerticalType;
    enabled_modules: ModuleId[]; logo_url: string | null; brand_color: string | null;
  } | null;
  const modules = org?.enabled_modules ?? [];
  if (!modules.includes("restaurant")) redirect("/");

  return (
    <AppShell
      userName={profile.full_name ?? user.email ?? org?.name ?? ""}
      orgId={profile.organization_id}
      orgName={org?.name ?? "Mi Restaurante"}
      orgLogo={org?.logo_url ?? null}
      brandColor={org?.brand_color ?? null}
      currency={org?.currency ?? "NIO"}
      exchangeRate={org?.exchange_rate ?? 36.63}
      vertical={org?.vertical ?? "restaurante"}
      modules={modules}
      role={profile.role}
    >
      {children}
    </AppShell>
  );
}
