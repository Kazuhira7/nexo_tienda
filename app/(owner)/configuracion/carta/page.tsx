import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { pageTitle } from "@/lib/brand";
import MenuPublish from "@/components/configuracion/menu-publish";

export const metadata = { title: pageTitle("Página pública y QR") };

// Restaurants publish their menu (carta); stores and collectives publish their products (página pública).
export default async function CartaPage() {
  const { orgId, modules, identity } = await getOrgContext();
  if (!orgId) redirect("/configuracion");
  const supabase = await createClient();

  if (modules.includes("restaurant")) {
    const [{ count: tables }, { data: items }] = await Promise.all([
      supabase.from("dining_tables").select("id", { count: "exact", head: true }).eq("active", true),
      supabase.from("menu_items").select("image_url").eq("active", true),
    ]);
    return (
      <MenuPublish slug={identity.slug} initialPublic={identity.menuPublic} tableCount={tables ?? 0}
        itemCount={items?.length ?? 0} photoCount={(items ?? []).filter((i) => i.image_url).length} />
    );
  }

  const [{ data: products }, { data: brands }] = await Promise.all([
    supabase.from("products").select("image_url").eq("active", true),
    modules.includes("brands")
      ? supabase.from("brands").select("id, name").eq("active", true).order("name")
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);
  return (
    <MenuPublish kind="pagina" slug={identity.slug} initialPublic={identity.menuPublic} tableCount={0}
      itemCount={products?.length ?? 0} photoCount={(products ?? []).filter((p) => p.image_url).length}
      brands={brands ?? []} />
  );
}
