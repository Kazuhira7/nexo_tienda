import CustomerImporter from "@/components/importar/customer-importer";
import { requireModule } from "@/lib/require-module";
import { createClient } from "@/lib/supabase/server";

export default async function ImportarClientesPage() {
  await requireModule("customers");
  const supabase = await createClient();
  const { count } = await supabase.from("customers").select("id", { count: "exact", head: true });
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Importar clientes desde Excel</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Carga o actualiza de una vez tu lista de clientes desde tu hoja de Excel.
        </p>
      </div>
      <CustomerImporter hasCustomers={(count ?? 0) > 0} />
    </div>
  );
}
