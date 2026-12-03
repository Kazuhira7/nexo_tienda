"use client";

import { useId, useState, type ReactNode } from "react";
import { FileIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  cellText, columnExamples, columnOptions, detectHeader, firstSheetWithData, mappingForRow, missingRequired,
  HEADER_SEARCH_ROWS, type FieldDef, type Mapping, type SheetTable, type Table,
} from "@/lib/sheet-table";

export const SELECT_CLASS =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors " +
  "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30";

const NOT_USED = "-1";

export interface MappedSheet<K extends string> {
  table:       Table;
  headerIndex: number;
  mapping:     Mapping<K>;
}

interface ColumnMapperProps<K extends string> {
  fileName:      string;
  sheets:        SheetTable[];
  fields:        FieldDef<K>[];
  busy:          boolean;
  /** «Revisar productos» */
  continueLabel: string;
  /** Problem the parent found after continuing (no rows, connection). */
  error:         string | null;
  /** A question that comes before the columns (for example, whose products these are). */
  intro?:        ReactNode;
  /** Extra options that depend on the mapping (for example, generating codes). */
  extra?:        (mapping: Mapping<K>) => ReactNode;
  /** Extra check before continuing; returns the message to show, or null. */
  validate?:     (mapping: Mapping<K>) => string | null;
  onContinue:    (sheet: MappedSheet<K>) => void;
  onChooseOther: () => void;
}

function rowLabel(table: Table, index: number): string {
  const texts = (table[index] ?? []).map(cellText).filter(Boolean).slice(0, 3);
  return texts.length ? `Fila ${index + 1}: ${texts.join(", ")}` : `Fila ${index + 1} (vacía)`;
}

/** Second step of every import: which sheet, which row has the titles and which column is each field. */
export function ColumnMapper<K extends string>(props: ColumnMapperProps<K>) {
  const { fileName, sheets, fields, busy, continueLabel, error, intro, extra, validate, onContinue, onChooseOther } = props;
  const id = useId();
  const [initial] = useState(() => {
    const sheet = firstSheetWithData(sheets);
    return { sheet, ...detectHeader(sheets[sheet]?.table ?? [], fields) };
  });
  const [sheetIndex, setSheetIndex] = useState(initial.sheet);
  const [headerIndex, setHeaderIndex] = useState(initial.headerIndex);
  const [mapping, setMapping] = useState<Mapping<K>>(initial.mapping);
  const [problem, setProblem] = useState<string | null>(null);

  const table = sheets[sheetIndex]?.table ?? [];
  const options = columnOptions(table, headerIndex);
  const headerChoices = Math.min(table.length, HEADER_SEARCH_ROWS);

  function chooseSheet(index: number) {
    const found = detectHeader(sheets[index]?.table ?? [], fields);
    setSheetIndex(index);
    setHeaderIndex(found.headerIndex);
    setMapping(found.mapping);
    setProblem(null);
  }

  function chooseHeader(index: number) {
    setHeaderIndex(index);
    setMapping(mappingForRow(table, index, fields));
    setProblem(null);
  }

  function chooseColumn(key: K, value: string) {
    const col = value === NOT_USED ? null : Number(value);
    const next = { ...mapping };
    // One column feeds one field: whoever had it lets it go
    if (col !== null) for (const f of fields) if (next[f.key] === col) next[f.key] = null;
    next[key] = col;
    setMapping(next);
    setProblem(null);
  }

  function submit() {
    const missing = missingRequired(fields, mapping);
    if (missing.length > 0) {
      setProblem(`Elige la columna de ${missing.join(" y ")}.`);
      return;
    }
    const extraProblem = validate?.(mapping) ?? null;
    if (extraProblem) { setProblem(extraProblem); return; }
    onContinue({ table, headerIndex, mapping });
  }

  const shown = problem ?? error;

  return (
    <section className="space-y-5">
      <p className="flex items-center gap-2 text-sm">
        <FileIcon className="size-4 shrink-0 text-primary" aria-hidden />
        <span className="font-medium break-all">{fileName}</span>
      </p>

      {intro}

      <div className="space-y-1">
        <h2 className="font-semibold">Elige qué columna es cada dato</h2>
        <p className="text-sm text-muted-foreground">
          Ya escogimos las que reconocimos. Revisa los ejemplos y cambia lo que no cuadre; las columnas que no elijas no se usan.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {sheets.length > 1 && (
          <div className="space-y-1.5">
            <label htmlFor={`${id}-sheet`} className="text-sm font-medium">Hoja</label>
            <select
              id={`${id}-sheet`} className={SELECT_CLASS} value={sheetIndex} disabled={busy}
              onChange={(e) => chooseSheet(Number(e.target.value))}
            >
              {sheets.map((s, i) => <option key={`${s.name}-${i}`} value={i}>{s.name}</option>)}
            </select>
          </div>
        )}
        <div className="space-y-1.5">
          <label htmlFor={`${id}-header`} className="text-sm font-medium">Fila con los títulos</label>
          <select
            id={`${id}-header`} className={SELECT_CLASS} value={headerIndex} disabled={busy || headerChoices === 0}
            onChange={(e) => chooseHeader(Number(e.target.value))}
          >
            {Array.from({ length: headerChoices }, (_, i) => <option key={i} value={i}>{rowLabel(table, i)}</option>)}
          </select>
        </div>
      </div>

      {table.length === 0 ? (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
          Esta hoja está vacía. Elige otra hoja o sube otro archivo.
        </p>
      ) : (
      <ul className="divide-y rounded-xl border bg-card">
        {fields.map((field) => {
          const col = mapping[field.key];
          const examples = col === null ? [] : columnExamples(table, headerIndex, col);
          const selectId = `${id}-${field.key}`;
          return (
            <li key={field.key} className="grid gap-2 p-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:gap-4">
              <div className="space-y-1.5">
                <label htmlFor={selectId} className="text-sm font-medium">
                  {field.label}{field.required && <span className="text-primary"> *</span>}
                </label>
                <select
                  id={selectId} className={SELECT_CLASS} disabled={busy}
                  value={col === null ? NOT_USED : String(col)}
                  onChange={(e) => chooseColumn(field.key, e.target.value)}
                >
                  <option value={NOT_USED}>No usar</option>
                  {options.map((o) => <option key={o.index} value={o.index}>{o.label}</option>)}
                </select>
              </div>
              <div className="space-y-1 text-sm sm:pt-7">
                {col === null ? (
                  <p className="text-muted-foreground">{field.required ? "Falta elegir esta columna." : "No se usa."}</p>
                ) : examples.length > 0 ? (
                  <p className="break-words">
                    <span className="text-muted-foreground">Ejemplos: </span>
                    {examples.map((ex, i) => (
                      <span key={i}>{i > 0 && <span className="text-muted-foreground"> · </span>}{ex}</span>
                    ))}
                  </p>
                ) : (
                  <p className="text-muted-foreground">Esta columna está vacía.</p>
                )}
                {field.hint && <p className="text-xs text-muted-foreground">{field.hint}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      )}

      {extra?.(mapping)}

      {shown && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {shown}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        <Button variant="outline" className="h-11" onClick={onChooseOther} disabled={busy}>
          Elegir otro archivo
        </Button>
        <Button variant="cta" className="h-11 flex-1 text-base" onClick={submit} disabled={busy || table.length === 0}>
          {busy ? "Revisando el archivo" : continueLabel}
        </Button>
      </div>
    </section>
  );
}
