// Reads the file the person chose, in the browser: .xlsx with every sheet (typed numbers and dates),
// or .csv as Excel saves it. Only the rows that the importer builds from it go to the server.
import readXlsxFile, { InvalidInputError } from "read-excel-file/browser";
import { readCsv } from "@/lib/csv";
import type { NumberConvention, SheetTable, Table } from "@/lib/sheet-table";

export interface Spreadsheet {
  sheets:     SheetTable[];
  convention: NumberConvention;
}

const LEGACY_XLS =
  "Ese archivo es de un Excel antiguo (.xls). Ábrelo en Excel y guárdalo con Archivo → Guardar como → Libro de Excel (.xlsx); luego súbelo aquí.";
const NOT_A_SHEET = "Ese archivo no es una hoja de Excel. Sube un archivo .xlsx o .csv.";
const UNREADABLE =
  "No pudimos leer ese archivo de Excel. Ábrelo en Excel, guárdalo de nuevo como .xlsx y vuelve a subirlo.";

/** "CSV UTF-8" arrives as UTF-8; plain "CSV (delimitado por comas)" from Excel on Windows is Windows-1252. */
async function readText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("windows-1252").decode(buffer);
  }
}

export async function readSpreadsheet(file: File): Promise<Spreadsheet | { error: string }> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xls")) return { error: LEGACY_XLS };
  if (/\.(csv|txt)$/.test(name)) {
    const { rows, delimiter } = readCsv(await readText(file));
    return { sheets: [{ name: "Hoja 1", table: rows }], convention: delimiter };
  }
  if (!name.endsWith(".xlsx") && !name.endsWith(".xlsm")) return { error: NOT_A_SHEET };
  try {
    const sheets = await readXlsxFile(file);
    return { sheets: sheets.map((s) => ({ name: s.sheet, table: s.data as Table })), convention: "auto" };
  } catch (error) {
    if (error instanceof InvalidInputError) {
      // A legacy .xls renamed to .xlsx, or something that isn't a spreadsheet at all
      return { error: error.code === "XLS_FILE_NOT_SUPPORTED" ? LEGACY_XLS : UNREADABLE };
    }
    return { error: UNREADABLE };
  }
}
