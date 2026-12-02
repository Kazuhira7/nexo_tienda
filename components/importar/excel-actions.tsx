"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { DownloadIcon, UploadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportBrands } from "@/app/(owner)/marcas/importar/actions";
import { exportCustomers } from "@/app/(owner)/clientes/importar/actions";
import { downloadWorkbook } from "@/components/importar/download-workbook";

type Kind = "brands" | "customers";

const EXPORTS = { brands: exportBrands, customers: exportCustomers } as const;
const IMPORT_HREF: Record<Kind, string> = { brands: "/marcas/importar", customers: "/clientes/importar" };
const NOUN: Record<Kind, [string, string]> = { brands: ["marca", "marcas"], customers: ["cliente", "clientes"] };

/** Downloads the brands or the customers as an .xlsx the importer understands. */
export function ExportExcelButton({ kind, label = "Descargar Excel" }: { kind: Kind; label?: string }) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const res = await EXPORTS[kind]();
      if ("error" in res) { toast.error(res.error); return; }
      await downloadWorkbook(res);
      const [one, many] = NOUN[kind];
      toast.success(`Listo: ${res.rows.length === 1 ? `1 ${one}` : `${res.rows.length} ${many}`} en ${res.fileName}`);
    } catch {
      toast.error("No pudimos preparar el archivo. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="outline" className="h-11 gap-1.5 sm:h-9" onClick={download} disabled={busy}>
      <DownloadIcon className="size-4" aria-hidden />
      {busy ? "Preparando el archivo" : label}
    </Button>
  );
}

/** «Importar desde Excel» and «Descargar Excel», side by side under a list's title. */
export function ExcelActions({ kind, canExport }: { kind: Kind; canExport: boolean }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Link href={IMPORT_HREF[kind]} className="sm:w-auto">
        <Button variant="outline" className="h-11 w-full gap-1.5 sm:h-9">
          <UploadIcon className="size-4" aria-hidden />
          Importar desde Excel
        </Button>
      </Link>
      {canExport && <ExportExcelButton kind={kind} />}
    </div>
  );
}
