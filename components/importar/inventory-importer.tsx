"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FileIcon } from "lucide-react";
import { importProducts, previewImport } from "@/app/(owner)/importar/actions";
import {
  assignGeneratedCodes, IMPORT_BATCH_SIZE, inventoryFields, parseInventoryTable, planImport, prefixesNeeded,
  type ImportColumns, type ImportPlan, type ImportResult, type InventoryField,
} from "@/lib/inventory-import";
import { detectHeader, firstSheetWithData, type Mapping } from "@/lib/sheet-table";
import { ImportOutcome, ImportPreview } from "@/components/importar/import-preview";
import { ColumnMapper, SELECT_CLASS, type MappedSheet } from "@/components/importar/column-mapper";
import { FileDrop, chooseFile } from "@/components/importar/file-drop";
import { InventoryExport } from "@/components/importar/inventory-export";
import { readSpreadsheet, type Spreadsheet } from "@/components/importar/read-spreadsheet";

const CONNECTION_LOST = "Se perdió la conexión mientras se importaba.";

type Stage =
  | { kind: "idle" }
  | { kind: "reading"; fileName: string }
  | { kind: "invalid"; fileName: string; message: string }
  | { kind: "mapping"; fileName: string; book: Spreadsheet; id: number }
  | { kind: "preview"; fileName: string; plan: ImportPlan; columns: ImportColumns; id: number }
  | { kind: "done"; result: ImportResult; total: number };

interface InventoryImporterProps {
  useBrands: boolean;
  brands:    { id: string; name: string }[];
}

export default function InventoryImporter({ useBrands, brands }: InventoryImporterProps) {
  const [stage, setStage] = useState<Stage>({ kind: "idle" });
  const [checking, setChecking] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [generateCodes, setGenerateCodes] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  // Collective: a file per brand (pick it here) or a column that says each row's brand
  const [brandMode, setBrandMode] = useState<BrandMode>("column");
  const [fixedBrand, setFixedBrand] = useState("");
  const oneBrand = useBrands && brandMode === "file";
  const fields = inventoryFields(useBrands && !oneBrand);

  async function handleFile(file: File) {
    const fileName = file.name;
    setStage({ kind: "reading", fileName });
    setMapError(null);
    setGenerateCodes(false);
    try {
      const book = await readSpreadsheet(file);
      if ("error" in book) { setStage({ kind: "invalid", fileName, message: book.error }); return; }
      if (useBrands) {
        // No column that looks like a brand: most likely the file is a single brand's list
        const sheet = book.sheets[firstSheetWithData(book.sheets)]?.table ?? [];
        const hasBrandColumn = detectHeader(sheet, inventoryFields(true)).mapping.brand !== null;
        setBrandMode(hasBrandColumn || brands.length === 0 ? "column" : "file");
        setFixedBrand("");
      }
      setStage({ kind: "mapping", fileName, book, id: Date.now() });
    } catch {
      setStage({ kind: "invalid", fileName, message: "No pudimos abrir ese archivo. Vuelve a elegirlo." });
    }
  }

  async function handleMapped(fileName: string, book: Spreadsheet, sheet: MappedSheet<InventoryField>) {
    setChecking(true);
    setMapError(null);
    try {
      const parsed = parseInventoryTable(sheet.table, sheet.headerIndex, sheet.mapping, {
        useBrands, convention: book.convention, generateCodes, fixedBrand: oneBrand ? fixedBrand : null,
      });
      if (parsed.rows.length === 0 && parsed.issues.length === 0) {
        setMapError("No hay productos debajo de la fila de títulos. Revisa la hoja y la fila elegidas.");
        return;
      }
      const data = await previewImport({
        codes:    parsed.rows.filter((r) => r.code).map((r) => r.code),
        prefixes: generateCodes ? prefixesNeeded(parsed.rows, useBrands) : [],
      });
      if ("error" in data) { setMapError(data.error); return; }
      assignGeneratedCodes(parsed.rows, useBrands, data.prefixCodes);
      setStage({ kind: "preview", fileName, plan: planImport(parsed, data, useBrands), columns: parsed.columns, id: Date.now() });
    } catch {
      setMapError("No pudimos revisar el archivo. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setChecking(false);
    }
  }

  async function handleImport(plan: ImportPlan) {
    const rows = [...plan.toCreate, ...plan.toUpdate].sort((a, b) => a.line - b.line);
    const confirmedBrands = plan.newBrands.map((b) => b.name);
    const total: ImportResult = { created: 0, updated: 0, brandsCreated: [], issues: [...plan.issues] };
    setProgress({ done: 0, total: rows.length });

    for (let i = 0; i < rows.length; i += IMPORT_BATCH_SIZE) {
      const batch = rows.slice(i, i + IMPORT_BATCH_SIZE);
      try {
        const res = await importProducts(batch, confirmedBrands);
        total.created += res.created;
        total.updated += res.updated;
        total.brandsCreated.push(...res.brandsCreated);
        total.issues.push(...res.issues);
        if (res.error) { total.error = res.error; break; }
      } catch {
        total.error = CONNECTION_LOST;
        break;
      }
      setProgress({ done: Math.min(i + batch.length, rows.length), total: rows.length });
    }

    total.issues.sort((a, b) => a.line - b.line);
    setProgress(null);
    setStage({ kind: "done", result: total, total: rows.length });
    if (total.error) toast.error(total.error);
    else toast.success(`Listo: ${total.created} nuevos y ${total.updated} actualizados`);
  }

  if (stage.kind === "done") {
    return <ImportOutcome result={stage.result} total={stage.total} onReset={() => setStage({ kind: "idle" })} />;
  }

  if (stage.kind === "mapping") {
    return (
      <ColumnMapper
        key={stage.id}
        fileName={stage.fileName}
        sheets={stage.book.sheets}
        fields={fields}
        busy={checking}
        continueLabel="Revisar productos"
        error={mapError}
        intro={useBrands ? (
          <BrandScope brands={brands} mode={brandMode} brand={fixedBrand} disabled={checking}
            onMode={setBrandMode} onBrand={setFixedBrand} />
        ) : undefined}
        extra={(mapping) => <CodeOption mapping={mapping} useBrands={useBrands} checked={generateCodes} onChange={setGenerateCodes} />}
        validate={(mapping) => (oneBrand && !fixedBrand
          ? "Elige de qué marca son los productos de este archivo."
          : mapping.code === null && !generateCodes
            ? "Elige la columna del código o marca «Generar códigos automáticamente»."
            : null)}
        onContinue={(sheet) => handleMapped(stage.fileName, stage.book, sheet)}
        onChooseOther={() => chooseFile(handleFile)}
      />
    );
  }

  if (stage.kind === "preview") {
    return (
      <div className="space-y-6">
        <p className="flex items-center gap-2 text-sm">
          <FileIcon className="size-4 shrink-0 text-primary" aria-hidden />
          <span className="font-medium break-all">{stage.fileName}</span>
        </p>
        <ImportPreview
          key={stage.id}
          plan={stage.plan}
          columns={stage.columns}
          useBrands={useBrands}
          progress={progress}
          onImport={() => handleImport(stage.plan)}
          onReset={() => chooseFile(handleFile)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border bg-card p-5 space-y-3">
        <h2 className="font-semibold">Sube tu hoja tal como la tienes</h2>
        <p className="text-sm text-muted-foreground">
          Un archivo de Excel (.xlsx) o .csv con una fila de títulos y un producto por fila. No importa el orden de las
          columnas ni si arriba hay un título o un logo: en el siguiente paso eliges qué columna es cada dato.
        </p>
        <p className="text-sm text-muted-foreground">
          {useBrands
            ? "Necesita el nombre y el precio de cada producto, y de qué marca es: puedes subir un archivo por marca o uno con una columna de marca. El código, la variante, el costo, el stock y la descripción son opcionales."
            : "Necesita el nombre y el precio de cada producto; el código, el costo, el stock y la descripción son opcionales."}
          {" "}Si el código ya existe, se actualiza ese producto; las celdas vacías no borran nada.
        </p>
        <div className="space-y-2 border-t pt-3">
          <p className="text-sm">
            Para actualizar lo que ya tienes, descarga tu inventario, edítalo en Excel y súbelo aquí.
          </p>
          <InventoryExport brands={brands} useBrands={useBrands} label="Descargar mi inventario" />
        </div>
      </section>

      <FileDrop
        fileName={stage.kind === "idle" ? null : stage.fileName}
        busy={stage.kind === "reading"}
        busyText="Leyendo el archivo"
        onFile={handleFile}
      />

      {stage.kind === "invalid" && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {stage.message}
        </p>
      )}
    </div>
  );
}

function CodeOption({ mapping, useBrands, checked, onChange }: {
  mapping:   Mapping<InventoryField>;
  useBrands: boolean;
  checked:   boolean;
  onChange:  (v: boolean) => void;
}) {
  const noColumn = mapping.code === null;
  const example = useBrands ? "GE-0001, con las iniciales de la marca" : "PRD-0001";
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border bg-card p-4 text-sm">
      <input
        type="checkbox"
        className="mt-0.5 size-5 shrink-0 accent-primary"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="space-y-1">
        <span className="block font-medium">Generar códigos automáticamente</span>
        <span className="block text-muted-foreground">
          {noColumn
            ? `Tu archivo no tiene códigos: cada producto recibe uno, por ejemplo ${example}, sin repetir los que ya tienes. Todas las filas se crean como productos nuevos.`
            : `Para las filas sin código, por ejemplo ${example}. Si no lo marcas, esas filas no se importan.`}
        </span>
      </span>
    </label>
  );
}

type BrandMode = "file" | "column";

/** Whose products these are: all of one brand (a file per brand) or a column with each row's brand. */
function BrandScope({ brands, mode, brand, disabled, onMode, onBrand }: {
  brands:   { id: string; name: string }[];
  mode:     BrandMode;
  brand:    string;
  disabled: boolean;
  onMode:   (m: BrandMode) => void;
  onBrand:  (name: string) => void;
}) {
  const option = (value: BrandMode, title: string, text: string, off = false) => (
    <label className={`flex min-h-11 items-start gap-3 rounded-lg border p-3 text-sm ${off ? "opacity-50" : "cursor-pointer"} ${mode === value ? "border-primary bg-primary/5" : "bg-card"}`}>
      <input type="radio" name="brand-scope" className="mt-0.5 size-5 shrink-0 accent-primary"
        checked={mode === value} disabled={disabled || off} onChange={() => onMode(value)} />
      <span className="space-y-0.5">
        <span className="block font-medium">{title}</span>
        <span className="block text-muted-foreground">{text}</span>
      </span>
    </label>
  );
  return (
    <fieldset className="space-y-2 rounded-xl border bg-card p-4">
      <legend className="px-1 font-semibold">¿De qué marca son estos productos?</legend>
      {option("file", "Todos son de una marca", brands.length
        ? "El archivo es la lista de una sola marca."
        : "Primero crea la marca en Marcas; después podrás subir su lista aquí.", brands.length === 0)}
      {mode === "file" && brands.length > 0 && (
        <div className="space-y-1.5 pl-1">
          <label htmlFor="import-brand" className="text-sm font-medium">Marca</label>
          <select id="import-brand" className={SELECT_CLASS} value={brand} disabled={disabled}
            onChange={(e) => onBrand(e.target.value)}>
            <option value="">Elige la marca</option>
            {brands.map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}
          </select>
        </div>
      )}
      {option("column", "Cada fila dice su marca", "El archivo tiene una columna con la marca de cada producto. Las marcas nuevas se confirman antes de importar.")}
    </fieldset>
  );
}
