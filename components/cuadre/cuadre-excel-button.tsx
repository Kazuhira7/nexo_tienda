"use client";

// Downloads the cuadre as Excel with live formulas: "Resumen" (one row per brand or day, a column per
// payment channel, totals that add themselves) and "Ventas" (every line of the period and where its
// money went), so the owner can check any number or keep working on it.
import { useState } from "react";
import { toast } from "sonner";
import { DownloadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface CuadreExport {
  fileName:  string;
  title:     string;
  rowHeader: string;
  channels:  string[];
  rows: { label: string; channels: number[]; cardFee?: number; commission?: number; fee?: number }[];
  deductions: { cardFee: boolean; commission: boolean; fee: boolean };
  lines: { date: string; sale: number; brand: string | null; product: string; quantity: number; total: number; channels: number[] }[];
}

const MONEY = "#,##0.00";

/** 0 → A, 25 → Z, 26 → AA */
export function colName(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

type Cell = { value?: string | number; type?: typeof String | typeof Number | "Formula"; format?: string; fontWeight?: "bold"; backgroundColor?: string; wrap?: boolean } | null;

const head = (v: string): Cell => ({ value: v, fontWeight: "bold", backgroundColor: "#F3E3D3", wrap: true });
const num = (v: number, bold = false): Cell => ({ value: v, type: Number, format: MONEY, ...(bold ? { fontWeight: "bold" as const } : {}) });
// The file stores formulas without the leading "=" (the library writes the text as given)
const formula = (f: string, bold = false): Cell => ({ value: f.replace(/^=/, ""), type: "Formula", format: MONEY, ...(bold ? { fontWeight: "bold" as const } : {}) });

export function buildCuadreSheets(d: CuadreExport) {
  // ── Resumen ──
  const n = d.channels.length;
  const ded = ([["cardFee", "Comisión POS"], ["commission", "Comisión"], ["fee", "Mensualidad"]] as const).filter(([k]) => d.deductions[k]);
  const settles = d.rows.some((r) => r.cardFee !== undefined);
  const header: Cell[] = [head(d.rowHeader), ...d.channels.map(head), head("Total vendido"), ...ded.map(([, l]) => head(l)), ...(settles ? [head("Le entregas")] : [])];
  const totalCol = 1 + n;
  const firstRow = 2;
  const lastRow = firstRow + d.rows.length - 1;
  const resumen: Cell[][] = [header];
  d.rows.forEach((r, k) => {
    const row = firstRow + k;
    const cells: Cell[] = [{ value: r.label }, ...r.channels.map((v) => num(v))];
    cells.push(n ? formula(`=SUM(${colName(1)}${row}:${colName(n)}${row})`, true) : num(0, true));
    ded.forEach(([key]) => cells.push(num(r[key] ?? 0)));
    if (settles) {
      const minus = ded.map((_, j) => `-${colName(totalCol + 1 + j)}${row}`).join("");
      cells.push(formula(`=${colName(totalCol)}${row}${minus}`, true));
    }
    resumen.push(cells);
  });
  if (d.rows.length) {
    const cols = header.length;
    const totals: Cell[] = [{ value: "TOTAL", fontWeight: "bold" }];
    for (let c = 1; c < cols; c++) totals.push(formula(`=SUM(${colName(c)}${firstRow}:${colName(c)}${lastRow})`, true));
    resumen.push(totals);
  }

  // ── Ventas ──
  const withBrand = d.lines.some((l) => l.brand !== null);
  const vHeader: Cell[] = [
    head("Fecha"), head("No. venta"), ...(withBrand ? [head("Marca")] : []), head("Producto"), head("Cantidad"), head("Total"),
    ...d.channels.map(head),
  ];
  const ventas: Cell[][] = [vHeader];
  for (const l of d.lines) {
    ventas.push([
      { value: l.date.split("-").reverse().join("/") }, { value: l.sale, type: Number },
      ...(withBrand ? [{ value: l.brand ?? "" }] : []), { value: l.product }, { value: l.quantity, type: Number },
      num(l.total), ...l.channels.map((v) => num(v)),
    ]);
  }
  if (d.lines.length) {
    const first = withBrand ? 5 : 4; // "Total" column index
    const end = ventas.length;
    const totals: Cell[] = vHeader.map((_, c) =>
      c === 0 ? { value: "TOTAL", fontWeight: "bold" } : c >= first ? formula(`=SUM(${colName(c)}2:${colName(c)}${end})`, true) : null);
    ventas.push(totals);
  }

  return [
    { data: resumen, sheet: "Resumen", columns: header.map((_, i) => ({ width: i === 0 ? 24 : 15 })), stickyRowsCount: 1, stickyColumnsCount: 1 },
    { data: ventas, sheet: "Ventas", columns: vHeader.map((h) => ({ width: h?.value === "Producto" ? 34 : h?.value === "Marca" ? 20 : 13 })), stickyRowsCount: 1 },
  ];
}

export default function CuadreExcelButton({ data }: { data: CuadreExport }) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const { default: writeXlsxFile } = await import("write-excel-file/browser");
      // The library's types don't model every cell option; the shape follows its README
      await (writeXlsxFile as unknown as (s: unknown) => { toFile: (n: string) => Promise<void> })(buildCuadreSheets(data)).toFile(data.fileName);
    } catch (e) {
      console.error("cuadre excel", e);
      toast.error("No pudimos crear el Excel. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="outline" className="h-11 gap-1.5" onClick={download} disabled={busy}>
      <DownloadIcon className="size-4" /> {busy ? "Preparando…" : "Descargar Excel"}
    </Button>
  );
}
