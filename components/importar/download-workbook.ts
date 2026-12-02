// Builds the .xlsx in the browser from what an export action returned and saves it.
import writeXlsxFile, { type SheetData } from "write-excel-file/browser";
import { workbookData, type SheetExport } from "@/lib/sheet-export";

export async function downloadWorkbook(exp: SheetExport): Promise<void> {
  const data = workbookData(exp) as SheetData;
  await writeXlsxFile(data, {
    sheet:           exp.sheet,
    columns:         exp.columns.map((c) => ({ width: c.width })),
    stickyRowsCount: 1,
  }).toFile(exp.fileName);
}
