import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { getMoney } from "@/lib/get-currency";
import { localDateString } from "@/lib/dates";
import { pageTitle } from "@/lib/brand";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/empty-state";
import ExpenseDialog from "@/components/gastos/expense-dialog";
import DeleteExpense from "@/components/gastos/delete-expense";
import { EXPENSE_LABEL, byCategory, isMonth, monthLabel, monthOf, profitSummary, shiftMonth } from "@/lib/expenses";
import { monthMoney, profitKind } from "@/lib/profit-server";

export const metadata = { title: pageTitle("Gastos") };

interface Props { searchParams: Promise<{ mes?: string }> }

// Gastos del negocio y utilidad del mes: lo que entra menos lo que cuesta.
export default async function GastosPage({ searchParams }: Props) {
  const { mes } = await searchParams;
  const { timezone, modules, vertical } = await getOrgContext();
  const fmt = await getMoney();
  const today = localDateString(timezone);
  const current = monthOf(today);
  const month = isMonth(mes) && mes <= current ? mes : current;
  const kind = profitKind(modules, vertical);

  const supabase = await createClient();
  const [{ input, expenses, failed }, { data: brands }] = await Promise.all([
    monthMoney(supabase, month, timezone, kind),
    modules.includes("brands")
      ? supabase.from("brands").select("id, name").eq("active", true).order("name")
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);
  const summary = profitSummary(input);
  const categories = byCategory(expenses);
  const top = categories[0]?.amount ?? 0;

  const addButton = (label: string) => (
    <ExpenseDialog today={today} hasCash={modules.includes("cash")} hasStock={kind === "tienda" && modules.includes("inventory")} brands={brands ?? []}
      trigger={<Button variant="cta" className="h-11 gap-1.5"><PlusIcon className="size-4" aria-hidden /> {label}</Button>} />
  );
  const dayLabel = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-NI", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const monthHref = (m: string) => (m === current ? "/gastos" : `/gastos?mes=${m}`);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Gastos</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Lo que pagas para que el negocio funcione, y cuánto te queda al final del mes.</p>
        </div>
        {addButton("Registrar gasto")}
      </div>

      <nav aria-label="Mes" className="flex items-center gap-1">
        <Button variant="outline" size="icon" className="size-11" aria-label="Mes anterior"
          nativeButton={false} render={<Link href={monthHref(shiftMonth(month, -1))} />}>
          <ChevronLeftIcon className="size-4" />
        </Button>
        <p className="min-w-40 text-center font-medium first-letter:uppercase">{monthLabel(month)}</p>
        {month < current ? (
          <Button variant="outline" size="icon" className="size-11" aria-label="Mes siguiente"
            nativeButton={false} render={<Link href={monthHref(shiftMonth(month, 1))} />}>
            <ChevronRightIcon className="size-4" />
          </Button>
        ) : <span className="size-11" aria-hidden />}
      </nav>

      {failed && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          No pudimos leer todo el mes. Los números pueden estar incompletos: recarga la página.
        </p>
      )}

      {/* Utilidad del mes */}
      <section className="rounded-xl border bg-card p-5">
        <h2 className="text-sm font-medium text-muted-foreground">
          {month === current ? "Utilidad del mes hasta hoy" : "Utilidad del mes"}
        </h2>
        <p className={`mt-1 text-3xl font-bold tabular-nums ${summary.profit < 0 ? "text-destructive" : ""}`}>
          {summary.profit < 0 ? "−" : ""}{fmt(Math.abs(summary.profit))}
        </p>
        {summary.margin !== null && (
          <p className="text-sm text-muted-foreground">
            {summary.profit < 0 ? "Pérdida" : "Te quedan"} {Math.abs(summary.margin)} de cada 100 {kind === "colectivo" ? "que ganaste" : "que vendiste"}
          </p>
        )}
        <dl className="mt-4 space-y-1.5 border-t pt-3 text-sm">
          {summary.lines.map((l) => (
            <div key={l.label} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{l.sign < 0 ? "− " : ""}{l.label}</dt>
              <dd className="tabular-nums">{fmt(l.amount)}</dd>
            </div>
          ))}
        </dl>
        {summary.note && <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">{summary.note}</p>}
      </section>

      {expenses.length === 0 ? (
        <EmptyState
          icon="receipt"
          title={month === current ? "Aún no hay gastos este mes" : "No hubo gastos este mes"}
          description="Anota el alquiler, la luz, los sueldos y lo demás: así sabes cuánto te queda de verdad."
          action={month === current ? addButton("Registrar el primer gasto") : undefined}
        />
      ) : (
        <>
          {/* Por categoría */}
          <section>
            <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              {fmt(categories.reduce((t, c) => t + Math.round(c.amount * 100), 0) / 100)} en gastos, por categoría
            </h2>
            <ul className="space-y-2 rounded-xl border bg-card p-4">
              {categories.map((c) => (
                <li key={c.category} className="space-y-1">
                  <div className="flex justify-between gap-3 text-sm">
                    <span>{EXPENSE_LABEL[c.category]}</span>
                    <span className="tabular-nums">{fmt(c.amount)}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div className="h-full rounded-full bg-primary" style={{ width: `${top ? Math.max(2, (c.amount / top) * 100) : 0}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Lista */}
          <section>
            <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              {expenses.length} {expenses.length === 1 ? "gasto" : "gastos"}
            </h2>
            <ul className="divide-y rounded-xl border bg-card">
              {expenses.map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-2 pl-4 pr-1">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {EXPENSE_LABEL[e.category]}{e.description && <span className="font-normal text-muted-foreground"> · {e.description}</span>}
                    </p>
                    <p className="text-xs text-muted-foreground first-letter:uppercase">
                      {dayLabel(e.spent_on)}{e.paid_from_cash && " · salió de la caja"}
                      {e.brand_id && ` · a cuenta de ${(brands ?? []).find((b) => b.id === e.brand_id)?.name ?? "una marca"}`}
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold tabular-nums">{fmt(e.amount)}</p>
                  <DeleteExpense id={e.id} label={`${EXPENSE_LABEL[e.category]} de ${fmt(e.amount)}`} />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
