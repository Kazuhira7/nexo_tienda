"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportInventory } from "@/app/(owner)/inventario/excel-actions";
import { downloadWorkbook } from "@/components/importar/download-workbook";
import { SELECT_CLASS } from "@/components/importar/column-mapper";

const ALL = "";

interface InventoryExportProps {
  brands:    { id: string; name: string }[];
  useBrands: boolean;
  /** «Descargar Excel» on Inventario; «Descargar mi inventario» on Importar. */
  label?:    string;
}

/** Downloads the inventory (all of it, or one brand in collectives) as an .xlsx the importer understands. */
export function InventoryExport({ brands, useBrands, label = "Descargar Excel" }: InventoryExportProps) {
  const id = useId();
  const [brandId, setBrandId] = useState(ALL);
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const res = await exportInventory(brandId || null);
      if ("error" in res) { toast.error(res.error); return; }
      await downloadWorkbook(res);
      toast.success(`Listo: ${res.rows.length === 1 ? "1 producto" : `${res.rows.length} productos`} en ${res.fileName}`);
    } catch {
      toast.error("No pudimos preparar el archivo. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      {useBrands && brands.length > 0 && (
        <>
          <label htmlFor={`${id}-brand`} className="sr-only">Marca a descargar</label>
          <select
            id={`${id}-brand`} className={`${SELECT_CLASS} sm:h-9 sm:w-56`} value={brandId} disabled={busy}
            onChange={(e) => setBrandId(e.target.value)}
          >
            <option value={ALL}>Todas las marcas</option>
            {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </>
      )}
      <Button variant="outline" className="h-11 gap-1.5 sm:h-9" onClick={download} disabled={busy}>
        <DownloadIcon className="size-4" aria-hidden />
        {busy ? "Preparando el archivo" : label}
      </Button>
    </div>
  );
}
