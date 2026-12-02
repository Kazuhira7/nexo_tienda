import InventoryImporter from "@/components/importar/inventory-importer";
import { requireModule } from "@/lib/require-module";
import { getOrgContext } from "@/lib/org-context";
import { createClient } from "@/lib/supabase/server";

export default async function ImportarPage() {
  await requireModule("inventory");
  const { modules } = await getOrgContext();
  const useBrands = modules.includes("brands");
  const brands = useBrands
    ? (await (await createClient()).from("brands").select("id, name").order("name")).data ?? []
    : [];
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Importar desde Excel</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {useBrands
            ? "Carga o actualiza de una vez los productos de todas las marcas desde tu hoja de Excel."
            : "Carga o actualiza de una vez todos tus productos desde tu hoja de Excel."}
        </p>
      </div>
      <InventoryImporter useBrands={useBrands} brands={brands} />
    </div>
  );
}
