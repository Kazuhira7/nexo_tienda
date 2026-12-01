import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { pageTitle } from "@/lib/brand";
import MenuPublish from "@/components/configuracion/menu-publish";

export const metadata = { title: pageTitle("Carta digital y QR") };

export default async function CartaPage() {
  const { orgId, modules, identity } = await getOrgContext();
  if (!orgId || !modules.includes("restaurant")) redirect("/configuracion");
  const supabase = await createClient();
  const [{ count: tables }, { data: items }] = await Promise.all([
    supabase.from("dining_tables").select("id", { count: "exact", head: true }).eq("active", true),
    supabase.from("menu_items").select("image_url").eq("active", true),
  ]);
  return (
    <MenuPublish slug={identity.slug} initialPublic={identity.menuPublic} tableCount={tables ?? 0}
      itemCount={items?.length ?? 0} photoCount={(items ?? []).filter((i) => i.image_url).length} />
  );
}
