"use client";

import { importCustomers, previewCustomerImport } from "@/app/(owner)/clientes/importar/actions";
import {
  CUSTOMER_BATCH_SIZE, CUSTOMER_FIELDS, parseCustomerTable, planCustomerImport,
  type CustomerField, type CustomerRow,
} from "@/lib/customer-import";
import { ExportExcelButton } from "@/components/importar/excel-actions";
import { RecordImporter, type RecordImporterConfig } from "@/components/importar/record-importer";

const CONFIG: RecordImporterConfig<CustomerField, CustomerRow> = {
  fields:        CUSTOMER_FIELDS,
  continueLabel: "Revisar clientes",
  singular:      "cliente",
  newTag:        "Nuevo",
  batchSize:     CUSTOMER_BATCH_SIZE,
  nouns: {
    plural: "clientes", created: "clientes nuevos", updated: "clientes actualizados",
    backHref: "/clientes", backLabel: "Ver clientes",
    retryNote: "Si vuelves a importar el mismo archivo, los que ya entraron se actualizan sin duplicarse.",
  },
  notes: [
    "Un cliente que ya tienes se reconoce por su teléfono, o por su nombre cuando uno de los dos no tiene teléfono.",
    "Las celdas vacías no borran nada.",
  ],
  parse: (table, headerIndex, mapping) => parseCustomerTable(table, headerIndex, mapping),
  plan: async (parsed) => {
    const data = await previewCustomerImport();
    if ("error" in data) return data;
    return planCustomerImport(parsed, data.customers);
  },
  describe: (row) => [row.phone, row.email, row.notes].filter(Boolean).join(" · "),
  importBatch: importCustomers,
};

export default function CustomerImporter({ hasCustomers }: { hasCustomers: boolean }) {
  return (
    <RecordImporter
      config={CONFIG}
      intro={
        <section className="rounded-xl border bg-card p-5 space-y-3">
          <h2 className="font-semibold">Sube tu lista de clientes tal como la tienes</h2>
          <p className="text-sm text-muted-foreground">
            Un archivo de Excel (.xlsx) o .csv con una fila de títulos y un cliente por fila. Solo el nombre es obligatorio;
            también entiende teléfono, correo, dirección y notas.
          </p>
          {hasCustomers && (
            <div className="space-y-2 border-t pt-3">
              <p className="text-sm">Para actualizar los que ya tienes, descárgalos, edítalos en Excel y súbelos aquí.</p>
              <ExportExcelButton kind="customers" label="Descargar mis clientes" />
            </div>
          )}
        </section>
      }
    />
  );
}
