"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { FileIcon, UploadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ImportResult } from "@/lib/inventory-import";
import type { FieldDef, Mapping, NumberConvention, RowIssue, Table } from "@/lib/sheet-table";
import { ColumnMapper, type MappedSheet } from "@/components/importar/column-mapper";
import { FileDrop, chooseFile } from "@/components/importar/file-drop";
import { ImportOutcome, IssueList, skippedNote, Stat, type ImportNouns } from "@/components/importar/import-preview";
import { readSpreadsheet, type Spreadsheet } from "@/components/importar/read-spreadsheet";

const SAMPLE_ROWS = 10;
const CONNECTION_LOST = "Se perdió la conexión mientras se importaba.";
const count = new Intl.NumberFormat("en-US");

export interface RecordRow {
  line: number;
  name: string;
}

export interface RecordPlan<Row extends RecordRow> {
  toCreate: Row[];
  /** `current`: the name the record has now, when the file spells it differently. */
  toUpdate: { row: Row; current: string }[];
  issues:   RowIssue[];
  skipped:  number;
}

export interface ParsedRecords<Row extends RecordRow> {
  rows:    Row[];
  issues:  RowIssue[];
  skipped: number;
}

/** What changes between brands and customers; everything else is the same import flow. */
export interface RecordImporterConfig<K extends string, Row extends RecordRow> {
  fields:        FieldDef<K>[];
  nouns:         ImportNouns;
  /** «Revisar marcas» */
  continueLabel: string;
  /** "marca" / "cliente", for «Importar 12 marcas». */
  singular:      string;
  /** «Nueva» / «Nuevo» */
  newTag:        string;
  batchSize:     number;
  /** Fixed lines for the preview (what never changes). */
  notes:         string[];
  parse:         (table: Table, headerIndex: number, mapping: Mapping<K>, convention: NumberConvention) => ParsedRecords<Row>;
  plan:          (parsed: ParsedRecords<Row>) => Promise<RecordPlan<Row> | { error: string }>;
  /** Second line of a row in the preview: the values it brings. */
  describe:      (row: Row) => string;
  importBatch:   (rows: Row[]) => Promise<ImportResult>;
}

type Stage<Row extends RecordRow> =
  | { kind: "idle" }
  | { kind: "reading"; fileName: string }
  | { kind: "invalid"; fileName: string; message: string }
  | { kind: "mapping"; fileName: string; book: Spreadsheet; id: number }
  | { kind: "preview"; fileName: string; plan: RecordPlan<Row> }
  | { kind: "done"; result: ImportResult; total: number };

interface RecordImporterProps<K extends string, Row extends RecordRow> {
  config: RecordImporterConfig<K, Row>;
  /** What the file needs and how to download the current list, above the drop zone. */
  intro:  ReactNode;
}

/** Import of brands or customers from Excel: file → columns → preview → import in batches. */
export function RecordImporter<K extends string, Row extends RecordRow>({ config, intro }: RecordImporterProps<K, Row>) {
  const [stage, setStage] = useState<Stage<Row>>({ kind: "idle" });
  const [checking, setChecking] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  async function handleFile(file: File) {
    const fileName = file.name;
    setStage({ kind: "reading", fileName });
    setMapError(null);
    try {
      const book = await readSpreadsheet(file);
      if ("error" in book) { setStage({ kind: "invalid", fileName, message: book.error }); return; }
      setStage({ kind: "mapping", fileName, book, id: Date.now() });
    } catch {
      setStage({ kind: "invalid", fileName, message: "No pudimos abrir ese archivo. Vuelve a elegirlo." });
    }
  }

  async function handleMapped(fileName: string, book: Spreadsheet, sheet: MappedSheet<K>) {
    setChecking(true);
    setMapError(null);
    try {
      const parsed = config.parse(sheet.table, sheet.headerIndex, sheet.mapping, book.convention);
      if (parsed.rows.length === 0 && parsed.issues.length === 0) {
        setMapError(`No hay ${config.nouns.plural} debajo de la fila de títulos. Revisa la hoja y la fila elegidas.`);
        return;
      }
      const plan = await config.plan(parsed);
      if ("error" in plan) { setMapError(plan.error); return; }
      setStage({ kind: "preview", fileName, plan });
    } catch {
      setMapError("No pudimos revisar el archivo. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setChecking(false);
    }
  }

  async function handleImport(plan: RecordPlan<Row>) {
    const rows = [...plan.toCreate, ...plan.toUpdate.map((u) => u.row)].sort((a, b) => a.line - b.line);
    const total: ImportResult = { created: 0, updated: 0, brandsCreated: [], issues: [...plan.issues] };
    setProgress({ done: 0, total: rows.length });
    for (let i = 0; i < rows.length; i += config.batchSize) {
      const batch = rows.slice(i, i + config.batchSize);
      try {
        const res = await config.importBatch(batch);
        total.created += res.created;
        total.updated += res.updated;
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
    else toast.success(`Listo: ${total.created} ${config.nouns.created} y ${total.updated} ${config.nouns.updated}`);
  }

  if (stage.kind === "done") {
    return <ImportOutcome result={stage.result} total={stage.total} nouns={config.nouns} onReset={() => setStage({ kind: "idle" })} />;
  }

  if (stage.kind === "mapping") {
    return (
      <ColumnMapper
        key={stage.id}
        fileName={stage.fileName}
        sheets={stage.book.sheets}
        fields={config.fields}
        busy={checking}
        continueLabel={config.continueLabel}
        error={mapError}
        onContinue={(sheet) => handleMapped(stage.fileName, stage.book, sheet)}
        onChooseOther={() => chooseFile(handleFile)}
      />
    );
  }

  if (stage.kind === "preview") {
    return (
      <RecordPreview
        fileName={stage.fileName}
        plan={stage.plan}
        config={config}
        progress={progress}
        onImport={() => handleImport(stage.plan)}
        onReset={() => chooseFile(handleFile)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {intro}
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

interface PreviewProps<K extends string, Row extends RecordRow> {
  fileName: string;
  plan:     RecordPlan<Row>;
  config:   RecordImporterConfig<K, Row>;
  progress: { done: number; total: number } | null;
  onImport: () => void;
  onReset:  () => void;
}

function RecordPreview<K extends string, Row extends RecordRow>(props: PreviewProps<K, Row>) {
  const { fileName, plan, config, progress, onImport, onReset } = props;
  const total = plan.toCreate.length + plan.toUpdate.length;
  const updates = new Map(plan.toUpdate.map((u) => [u.row.line, u.current]));
  const rows = [...plan.toCreate, ...plan.toUpdate.map((u) => u.row)].sort((a, b) => a.line - b.line);
  const notes = [...(plan.skipped > 0 ? [skippedNote(plan.skipped)] : []), ...config.notes];
  const noun = total === 1 ? config.singular : config.nouns.plural;

  return (
    <div className="space-y-6">
      <p className="flex items-center gap-2 text-sm">
        <FileIcon className="size-4 shrink-0 text-primary" aria-hidden />
        <span className="font-medium break-all">{fileName}</span>
      </p>
      <section className="space-y-3">
        <h2 className="font-semibold">Revisa antes de importar</h2>
        <div className="grid grid-cols-3 gap-2">
          <Stat value={plan.toCreate.length} label={config.nouns.created} />
          <Stat value={plan.toUpdate.length} label="se actualizan" />
          <Stat value={plan.issues.length} label="filas con problemas" />
        </div>
        <ul className="space-y-1 text-sm text-muted-foreground">
          {notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      </section>

      <IssueList issues={plan.issues} title="Estas filas no se van a importar; corrígelas en Excel y vuelve a subir el archivo" />

      {total > 0 ? (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Así se verán</h3>
          <ul className="divide-y rounded-lg border bg-card text-sm">
            {rows.slice(0, SAMPLE_ROWS).map((row) => {
              const current = updates.get(row.line);
              const detail = config.describe(row);
              return (
                <li key={row.line} className="px-3 py-2">
                  <p className="font-medium break-words">{row.name}</p>
                  <p className="text-xs text-muted-foreground break-words">
                    {current === undefined
                      ? config.newTag
                      : current === row.name ? "Se actualiza" : `Se actualiza «${current}»`}
                    {detail && ` · ${detail}`}
                  </p>
                </li>
              );
            })}
          </ul>
          {rows.length > SAMPLE_ROWS && (
            <p className="text-xs text-muted-foreground">
              Se muestran {SAMPLE_ROWS} de {count.format(rows.length)} {config.nouns.plural}.
            </p>
          )}
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">
          Ninguna fila se puede importar todavía. Corrige las filas marcadas y vuelve a subir el archivo.
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        <Button variant="outline" className="h-11" onClick={onReset} disabled={!!progress}>
          Elegir otro archivo
        </Button>
        <Button variant="cta" className="h-11 flex-1 text-base gap-2" onClick={onImport} disabled={total === 0 || !!progress}>
          <UploadIcon className="size-4" />
          {progress
            ? `Importando ${count.format(progress.done)} de ${count.format(progress.total)}`
            : `Importar ${count.format(total)} ${noun}`}
        </Button>
      </div>
    </div>
  );
}
