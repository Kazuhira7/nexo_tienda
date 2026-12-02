"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { UploadIcon, FileIcon, DownloadIcon } from "lucide-react";
import { importProducts, previewImport } from "@/app/(owner)/importar/actions";
import {
  IMPORT_BATCH_SIZE, parseInventoryFile, planImport,
  type ImportColumns, type ImportPlan, type ImportResult,
} from "@/lib/inventory-import";
import { BRAND } from "@/lib/brand";
import { ImportOutcome, ImportPreview } from "@/components/importar/import-preview";

const EXAMPLE_BRANDS = `marca,codigo,nombre,precio,costo,stock,descripcion
Glam Express,GE-001,Perfume Jean Paul,5000,3200,10,Fragancia masculina 100ml
Glam Express,GE-002,Labial rojo,250.50,120,25,
Flor Boutique,FB-001,Blusa floreada talla S,680,350,8,"Tela algodón, manga corta"`;
const EXAMPLE_STORE = `codigo,nombre,precio,costo,stock,descripcion
7501001,Martillo de uña 16 oz,450,280,12,
7501002,Clavo 2 pulgadas (libra),45.50,28,80,
7501003,Pintura blanca galón,980,690,6,"Látex, interior"`;

const CONNECTION_LOST = "Se perdió la conexión mientras se importaba.";

type Stage =
  | { kind: "idle" }
  | { kind: "checking"; fileName: string }
  | { kind: "invalid"; fileName: string; message: string }
  | { kind: "preview"; fileName: string; plan: ImportPlan; columns: ImportColumns; id: number }
  | { kind: "done"; result: ImportResult; total: number };

function downloadTemplate(useBrands: boolean) {
  // BOM so Excel opens the accents correctly
  const blob = new Blob(["﻿" + (useBrands ? EXAMPLE_BRANDS : EXAMPLE_STORE)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `plantilla_inventario_${BRAND.name}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** "CSV UTF-8" arrives as UTF-8; plain "CSV (delimitado por comas)" from Excel on Windows is Windows-1252. */
async function readText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("windows-1252").decode(buffer);
  }
}

export default function CSVImporter({ useBrands = true }: { useBrands?: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage>({ kind: "idle" });
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const busy = stage.kind === "checking" || !!progress;

  function reset() {
    setStage({ kind: "idle" });
  }

  async function handleFile(file: File) {
    const fileName = file.name;
    if (/\.xlsx?$/i.test(fileName)) {
      setStage({
        kind: "invalid", fileName,
        message: "Ese archivo es de Excel. Ábrelo en Excel y guárdalo con Archivo → Guardar como → CSV; luego súbelo aquí.",
      });
      return;
    }
    setStage({ kind: "checking", fileName });
    try {
      const parsed = parseInventoryFile(await readText(file), useBrands);
      if (parsed.missingColumns.length > 0) {
        setStage({
          kind: "invalid", fileName,
          message: `No encontramos ${parsed.missingColumns.length === 1 ? "la columna" : "las columnas"} ${parsed.missingColumns.join(", ")}. Revisa que la primera fila tenga los títulos como en la plantilla.`,
        });
        return;
      }
      if (parsed.rows.length === 0 && parsed.issues.length === 0) {
        setStage({ kind: "invalid", fileName, message: "El archivo no tiene productos debajo de los títulos." });
        return;
      }
      const data = await previewImport({ codes: parsed.rows.map((r) => r.code) });
      if ("error" in data) {
        setStage({ kind: "invalid", fileName, message: data.error });
        return;
      }
      setStage({ kind: "preview", fileName, plan: planImport(parsed, data, useBrands), columns: parsed.columns, id: Date.now() });
    } catch {
      setStage({ kind: "invalid", fileName, message: "No pudimos revisar el archivo. Revisa tu conexión e inténtalo de nuevo." });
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
    return <ImportOutcome result={stage.result} total={stage.total} onReset={reset} />;
  }

  const fileName = stage.kind === "idle" ? null : stage.fileName;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border bg-card p-5 space-y-3">
        <h2 className="font-semibold">Columnas del archivo</h2>
        <p className="text-sm text-muted-foreground">En cualquier orden; las marcadas con * son obligatorias:</p>
        <div className="flex flex-wrap gap-2">
          {[
            ...(useBrands ? [{ col: "marca", req: true }] : []),
            { col: "codigo", req: true },
            { col: "nombre", req: true },
            { col: "precio", req: false },
            { col: "costo", req: false },
            { col: "stock", req: false },
            { col: "descripcion", req: false },
          ].map(({ col, req }) => (
            <span key={col} className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-mono ${
              req ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
            }`}>
              {col} {req && <span className="text-primary font-bold">*</span>}
            </span>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Abre la plantilla en Excel, llena tus productos y guárdala con Archivo → Guardar como → CSV.
        </p>
        <p className="text-xs text-muted-foreground">
          Si el código ya existe, se actualiza ese producto con lo que traiga el archivo; las celdas vacías no borran nada.
          Los productos nuevos necesitan precio.
        </p>
        <Button variant="outline" onClick={() => downloadTemplate(useBrands)} className="h-11 gap-1.5 sm:h-9">
          <DownloadIcon className="size-3.5" />
          Descargar plantilla para Excel
        </Button>
      </section>

      <input
        ref={fileRef}
        type="file"
        accept=".csv,.txt,text/csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";   // choosing the same file again (after fixing it in Excel) must fire again
          if (f) handleFile(f);
        }}
      />

      {stage.kind !== "preview" && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Elegir archivo CSV"
          className={`rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
            busy ? "pointer-events-none opacity-60" : "border-border hover:border-primary/50 hover:bg-muted/50"
          }`}
          onClick={() => fileRef.current?.click()}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileRef.current?.click(); } }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file) handleFile(file);
          }}
        >
          <div className="flex flex-col items-center gap-2">
            {fileName ? <FileIcon className="size-10 text-primary" /> : <UploadIcon className="size-10 text-muted-foreground/50" />}
            {fileName && <p className="font-semibold break-all">{fileName}</p>}
            <p className="font-medium">
              {stage.kind === "checking" ? "Revisando el archivo" : fileName ? "Toca para elegir otro archivo" : "Arrastra tu archivo CSV aquí"}
            </p>
            {!fileName && <p className="text-sm text-muted-foreground">o toca para elegirlo</p>}
          </div>
        </div>
      )}

      {stage.kind === "invalid" && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {stage.message}
        </p>
      )}

      {stage.kind === "preview" && (
        <>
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
            onReset={() => fileRef.current?.click()}
          />
        </>
      )}
    </div>
  );
}
