"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangleIcon, CheckIcon, UploadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMoney, useOrg } from "@/components/org-provider";
import type { ImportColumns, ImportPlan, ImportResult, ImportRow, RowIssue } from "@/lib/inventory-import";

const WARNING_BOX =
  "rounded-lg border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100";
const SAMPLE_ROWS = 10;
const ISSUES_SHOWN = 20;
const count = new Intl.NumberFormat("en-US");

export function skippedNote(skipped: number): string {
  return skipped === 1
    ? "Se ignora 1 fila vacía o de totales."
    : `Se ignoran ${count.format(skipped)} filas vacías o de totales.`;
}

export function IssueList({ issues, title }: { issues: RowIssue[]; title: string }) {
  const [all, setAll] = useState(false);
  if (issues.length === 0) return null;
  const shown = all ? issues : issues.slice(0, ISSUES_SHOWN);
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-destructive">{title}</h3>
      <ul className="divide-y rounded-lg border bg-card text-sm">
        {shown.map((issue) => (
          <li key={`${issue.line}-${issue.code}`} className="px-3 py-2">
            <span className="font-medium tabular-nums">Fila {issue.line}</span>
            {issue.code && <span className="font-mono text-muted-foreground"> · {issue.code}</span>}
            <p className="text-muted-foreground break-words">{issue.message}</p>
          </li>
        ))}
      </ul>
      {issues.length > ISSUES_SHOWN && (
        <Button variant="ghost" size="sm" className="h-11 sm:h-8" onClick={() => setAll(!all)}>
          {all ? "Mostrar menos" : `Ver las ${count.format(issues.length)} filas`}
        </Button>
      )}
    </section>
  );
}

export function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-lg border bg-card px-3 py-2">
      <p className="text-xl font-semibold tabular-nums">{count.format(value)}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function Notes({ plan, columns }: { plan: ImportPlan; columns: ImportColumns }) {
  const { currency } = useOrg();
  const notes: string[] = [];
  if (plan.skipped > 0) notes.push(skippedNote(plan.skipped));
  if (plan.generated > 0) {
    const example = plan.toCreate.find((r) => r.new_only)?.code;
    notes.push(
      `Se generan ${count.format(plan.generated)} códigos nuevos${example ? ` (por ejemplo ${example})` : ""}. ` +
      "Para actualizar esos productos después, descarga tu inventario en Excel y edita ese archivo.",
    );
  }
  if (!columns.code) notes.push("Sin columna de código, todas las filas se crean como productos nuevos.");
  if (!columns.stock) {
    notes.push("Tu archivo no trae la columna stock: los productos que ya existen conservan sus existencias y los nuevos empiezan en 0.");
  } else if (plan.newWithoutStock > 0 || plan.toUpdate.some((r) => r.stock_quantity === null)) {
    notes.push("Donde la celda de stock está vacía, el producto conserva sus existencias; si es nuevo, empieza en 0.");
  }
  if (!columns.price) notes.push("Tu archivo no trae la columna precio: los productos que ya existen conservan su precio.");
  if (currency === "USD") notes.push("Los precios del archivo se guardan en córdobas (C$); aquí los ves convertidos a dólares con la tasa de tu negocio.");
  notes.push("Las celdas vacías no borran nada, y los productos que desactivaste siguen desactivados.");
  return (
    <ul className="space-y-1 text-sm text-muted-foreground">
      {notes.map((n) => <li key={n}>{n}</li>)}
    </ul>
  );
}

function SampleRows({ rows, useBrands, isNew }: { rows: ImportRow[]; useBrands: boolean; isNew: (r: ImportRow) => boolean }) {
  const money = useMoney();
  const sample = rows.slice(0, SAMPLE_ROWS);
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">Así se verán</h3>
      <ul className="divide-y rounded-lg border bg-card text-sm">
        {sample.map((row) => {
          const fresh = isNew(row);
          return (
            <li key={row.line} className="flex items-start justify-between gap-3 px-3 py-2">
              <div className="min-w-0">
                <p className="font-medium break-words">{row.name}</p>
                <p className="text-xs text-muted-foreground break-words">
                  <span className="font-mono">{row.code}</span>
                  {useBrands && ` · ${row.brand_name}`}
                  {` · ${fresh ? "Nuevo" : "Se actualiza"}`}
                </p>
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <p>{row.price === null ? "Precio sin cambio" : money(row.price)}</p>
                <p className="text-xs text-muted-foreground">
                  {row.stock_quantity === null ? (fresh ? "0 uds." : "Stock sin cambio") : `${count.format(row.stock_quantity)} uds.`}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length > SAMPLE_ROWS && (
        <p className="text-xs text-muted-foreground">
          Se muestran {SAMPLE_ROWS} de {count.format(rows.length)} productos.
        </p>
      )}
    </section>
  );
}

function Brands({ plan, confirmed, onConfirm }: { plan: ImportPlan; confirmed: boolean; onConfirm: (v: boolean) => void }) {
  return (
    <div className="space-y-4">
      {plan.newBrands.length > 0 && (
        <section className={`${WARNING_BOX} space-y-3`}>
          <div className="flex gap-2">
            <AlertTriangleIcon className="size-4 shrink-0 mt-0.5" aria-hidden />
            <div className="space-y-1">
              <p className="font-semibold">
                {plan.newBrands.length === 1 ? "Se va a crear 1 marca nueva" : `Se van a crear ${plan.newBrands.length} marcas nuevas`}
              </p>
              <p>
                Revisa que estén bien escritas: una letra distinta crea otra marca. Se crean sin mensualidad ni comisión;
                configúralas después en Marcas.
              </p>
            </div>
          </div>
          <ul className="space-y-1">
            {plan.newBrands.map((b) => (
              <li key={b.name} className="break-words">
                <span className="font-semibold">{b.name}</span> · {count.format(b.products)} productos
                {b.similarTo && <span> · ¿Es «{b.similarTo}»?</span>}
              </li>
            ))}
          </ul>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
            <input
              type="checkbox"
              className="size-5 accent-primary"
              checked={confirmed}
              onChange={(e) => onConfirm(e.target.checked)}
            />
            {plan.newBrands.length === 1 ? "Sí, crear esta marca" : `Sí, crear estas ${plan.newBrands.length} marcas`}
          </label>
        </section>
      )}
      {plan.existingBrands.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Marcas que ya tienes</h3>
          <ul className="flex flex-wrap gap-2 text-sm">
            {plan.existingBrands.map((b) => (
              <li key={b.name} className="rounded-md border bg-card px-2 py-1">
                {b.name} · <span className="tabular-nums">{count.format(b.products)}</span>
                {!b.active && <span className="text-muted-foreground"> · inactiva</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

interface PreviewProps {
  plan:      ImportPlan;
  columns:   ImportColumns;
  useBrands: boolean;
  progress:  { done: number; total: number } | null;
  onImport:  () => void;
  onReset:   () => void;
}

export function ImportPreview({ plan, columns, useBrands, progress, onImport, onReset }: PreviewProps) {
  const [confirmed, setConfirmed] = useState(false);
  const total = plan.toCreate.length + plan.toUpdate.length;
  const newCodes = new Set(plan.toCreate.map((r) => r.code));
  const rows = [...plan.toCreate, ...plan.toUpdate].sort((a, b) => a.line - b.line);
  const blocked = total === 0 || (plan.newBrands.length > 0 && !confirmed);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="font-semibold">Revisa antes de importar</h2>
        <div className="grid grid-cols-3 gap-2">
          <Stat value={plan.toCreate.length} label="productos nuevos" />
          <Stat value={plan.toUpdate.length} label="se actualizan" />
          <Stat value={plan.issues.length} label="filas con problemas" />
        </div>
        <Notes plan={plan} columns={columns} />
      </section>

      {useBrands && <Brands plan={plan} confirmed={confirmed} onConfirm={setConfirmed} />}

      <IssueList issues={plan.issues} title="Estas filas no se van a importar; corrígelas en Excel y vuelve a subir el archivo" />

      {total > 0 ? <SampleRows rows={rows} useBrands={useBrands} isNew={(r) => newCodes.has(r.code)} /> : (
        <p className="text-sm text-muted-foreground">
          Ninguna fila se puede importar todavía. Corrige las filas marcadas y vuelve a subir el archivo.
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        <Button variant="outline" className="h-11" onClick={onReset} disabled={!!progress}>
          Elegir otro archivo
        </Button>
        <Button variant="cta" className="h-11 flex-1 text-base gap-2" onClick={onImport} disabled={blocked || !!progress}>
          <UploadIcon className="size-4" />
          {progress
            ? `Importando ${count.format(progress.done)} de ${count.format(progress.total)}`
            : `Importar ${count.format(total)} productos`}
        </Button>
      </div>
      {plan.newBrands.length > 0 && !confirmed && total > 0 && (
        <p className="text-xs text-muted-foreground">Confirma las marcas nuevas para poder importar.</p>
      )}
    </div>
  );
}

/** What is being imported, for the result texts: products, brands or customers. */
export interface ImportNouns {
  /** "productos" */
  plural:   string;
  /** "productos nuevos" / "marcas nuevas" */
  created:  string;
  /** "productos actualizados" / "marcas actualizadas" */
  updated:  string;
  backHref:  string;
  backLabel: string;
  /** If re-importing the same file merges instead of duplicating, say it after an interrupted import. */
  retryNote: string;
}

export const PRODUCT_NOUNS: ImportNouns = {
  plural: "productos", created: "productos nuevos", updated: "productos actualizados",
  backHref: "/inventario", backLabel: "Ver inventario",
  retryNote: "Si vuelves a importar el mismo archivo, los que ya entraron se actualizan sin duplicarse.",
};

interface OutcomeProps {
  result:  ImportResult;
  total:   number;
  onReset: () => void;
  nouns?:  ImportNouns;
}

export function ImportOutcome({ result, total, onReset, nouns = PRODUCT_NOUNS }: OutcomeProps) {
  const saved = result.created + result.updated;
  return (
    <section className="rounded-xl border bg-card p-5 space-y-4">
      <h2 className="font-semibold">Resultado de la importación</h2>
      {result.error && (
        <p className="text-sm text-destructive">
          {result.error} Se guardaron {count.format(saved)} de {count.format(total)} {nouns.plural}. {nouns.retryNote}
        </p>
      )}
      <ul className="space-y-1 text-sm">
        <li className="flex items-center gap-2">
          <CheckIcon className="size-4 text-primary" aria-hidden />
          <span><strong className="tabular-nums">{count.format(result.created)}</strong> {nouns.created}</span>
        </li>
        <li className="flex items-center gap-2">
          <CheckIcon className="size-4 text-primary" aria-hidden />
          <span><strong className="tabular-nums">{count.format(result.updated)}</strong> {nouns.updated}</span>
        </li>
        {result.brandsCreated.length > 0 && (
          <li className="break-words">Marcas creadas: {result.brandsCreated.join(", ")}. Configura su mensualidad en Marcas.</li>
        )}
      </ul>
      <IssueList issues={result.issues} title={`${count.format(result.issues.length)} filas no se importaron`} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Link href={nouns.backHref} className="sm:flex-1">
          <Button variant="cta" className="h-11 w-full">{nouns.backLabel}</Button>
        </Link>
        <Button variant="outline" className="h-11" onClick={onReset}>Importar otro archivo</Button>
      </div>
    </section>
  );
}
