"use client";

import { importBrands, previewBrandImport } from "@/app/(owner)/marcas/importar/actions";
import {
  BRAND_BATCH_SIZE, BRAND_FIELDS, parseBrandTable, planBrandImport, type BrandField, type BrandRow,
} from "@/lib/brand-import";
import { useMoney } from "@/components/org-provider";
import { ExportExcelButton } from "@/components/importar/excel-actions";
import { RecordImporter, type RecordImporterConfig } from "@/components/importar/record-importer";

export default function BrandImporter({ hasBrands }: { hasBrands: boolean }) {
  const money = useMoney();

  const config: RecordImporterConfig<BrandField, BrandRow> = {
    fields:        BRAND_FIELDS,
    continueLabel: "Revisar marcas",
    singular:      "marca",
    newTag:        "Nueva",
    batchSize:     BRAND_BATCH_SIZE,
    nouns: {
      plural: "marcas", created: "marcas nuevas", updated: "marcas actualizadas",
      backHref: "/marcas", backLabel: "Ver marcas",
      retryNote: "Si vuelves a importar el mismo archivo, las que ya entraron se actualizan sin duplicarse.",
    },
    notes: [
      "Las marcas que ya tienes se reconocen por el nombre, sin importar mayúsculas ni tildes.",
      "Las celdas vacías no borran nada, y ninguna marca se borra ni se desactiva.",
      "Las marcas nuevas sin mensualidad, comisión o día de cobro quedan en 0 y día 1.",
    ],
    parse: parseBrandTable,
    plan: async (parsed) => {
      const data = await previewBrandImport();
      if ("error" in data) return data;
      return planBrandImport(parsed, data.names);
    },
    describe: (row) => [
      row.contact_name,
      row.phone,
      row.space_fee !== null ? `${money(row.space_fee)} al mes` : null,
      row.commission_rate !== null ? `${row.commission_rate} % de comisión` : null,
      row.fee_day !== null ? `cobro el día ${row.fee_day}` : null,
      row.fee_mode === "separate" ? "la paga aparte" : row.fee_mode === "discount" ? "se descuenta" : null,
    ].filter(Boolean).join(" · "),
    importBatch: importBrands,
  };

  return (
    <RecordImporter
      config={config}
      intro={
        <section className="rounded-xl border bg-card p-5 space-y-3">
          <h2 className="font-semibold">Sube tu lista de marcas tal como la tienes</h2>
          <p className="text-sm text-muted-foreground">
            Un archivo de Excel (.xlsx) o .csv con una fila de títulos y una marca por fila. Solo el nombre es obligatorio;
            también entiende contacto, teléfono, correo, mensualidad (C$), comisión (%) y día de cobro (1 o 15).
          </p>
          {hasBrands && (
            <div className="space-y-2 border-t pt-3">
              <p className="text-sm">Para actualizar las que ya tienes, descárgalas, edítalas en Excel y súbelas aquí.</p>
              <ExportExcelButton kind="brands" label="Descargar mis marcas" />
            </div>
          )}
        </section>
      }
    />
  );
}
