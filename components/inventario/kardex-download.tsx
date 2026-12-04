"use client";

import { useState } from "react";
import { toast } from "sonner";
import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportKardex } from "@/app/(owner)/inventario/excel-actions";
import { downloadWorkbook } from "@/components/importar/download-workbook";

/** «Descargar kardex»: every movement of the product, oldest first, as .xlsx. */
export function KardexDownload({ productId }: { productId: string }) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const res = await exportKardex(productId);
      if ("error" in res) { toast.error(res.error); return; }
      await downloadWorkbook(res);
      toast.success(`Listo: ${res.rows.length === 1 ? "1 movimiento" : `${res.rows.length} movimientos`} en ${res.fileName}`);
    } catch {
      toast.error("No pudimos preparar el archivo. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="outline" className="h-11 gap-1.5 sm:h-9" onClick={download} disabled={busy}>
      <DownloadIcon className="size-4" aria-hidden />
      {busy ? "Preparando el archivo" : "Descargar kardex"}
    </Button>
  );
}
