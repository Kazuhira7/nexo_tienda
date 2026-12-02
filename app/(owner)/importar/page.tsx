import CSVImporter from "@/components/importar/csv-importer";
import { requireModule } from "@/lib/require-module";
import { getOrgContext } from "@/lib/org-context";

export default async function ImportarPage() {
  await requireModule("inventory");
  const { modules } = await getOrgContext();
  const useBrands = modules.includes("brands");
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Importar desde Excel (CSV)</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {useBrands
            ? "Carga de una vez los productos de todas las marcas desde una hoja de Excel."
            : "Carga de una vez todos tus productos desde una hoja de Excel."}
        </p>
      </div>
      <CSVImporter useBrands={useBrands} />
    </div>
  );
}
