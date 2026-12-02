import BrandImporter from "@/components/importar/brand-importer";
import { requireModule } from "@/lib/require-module";
import { createClient } from "@/lib/supabase/server";

export default async function ImportarMarcasPage() {
  await requireModule("brands");
  const supabase = await createClient();
  const { count } = await supabase.from("brands").select("id", { count: "exact", head: true });
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Importar marcas desde Excel</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Carga o actualiza de una vez las marcas de tu colectivo desde tu hoja de Excel.
        </p>
      </div>
      <BrandImporter hasBrands={(count ?? 0) > 0} />
    </div>
  );
}
