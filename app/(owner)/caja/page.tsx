import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { BanknoteIcon, CreditCardIcon, ArrowLeftRightIcon, HandCoinsIcon } from "lucide-react";
import { getMoney } from "@/lib/get-currency";
import { requireModule } from "@/lib/require-module";
import { getOrgContext } from "@/lib/org-context";
import { localDateString, localDayRange } from "@/lib/dates";
import CashClosureForm from "@/components/caja/cash-closure-form";
import CashOpeningForm from "@/components/caja/cash-opening-form";
import ClosureTicket from "@/components/caja/closure-ticket";
import { dayMoney, methodTotals } from "@/lib/payments-server";
import { EXPENSE_LABEL } from "@/lib/expenses";

export default async function CajaPage() {
  await requireModule("cash");
  const fmt = await getMoney();
  const { timezone, exchangeRate, orgName, ticket } = await getOrgContext();
  const supabase = await createClient();
  // "Hoy" en la zona horaria del negocio (el servidor corre en UTC)
  const today = localDateString(timezone);
  const todayRange = localDayRange(today, timezone);

  const [{ totals: byMethod }, extra, { data: existing }, { data: history }, { data: opening }, { data: abonos }, { data: expenses }] =
    await Promise.all([
      // Esperado por método; una venta con pago dividido suma cada parte en su método
      methodTotals(supabase, todayRange),
      dayMoney(supabase, today, todayRange),
      supabase.from("cash_closures").select("*").eq("closure_date", today).maybeSingle(),
      supabase.from("cash_closures").select("*").order("closure_date", { ascending: false }).limit(30),
      supabase
        .from("cash_openings")
        .select("opening_cash, notes, created_at, profile:profiles(full_name), staff:staff_members(name)")
        .eq("opening_date", today)
        .maybeSingle(),
      supabase.from("customer_payments").select("id, amount, method, created_at, customers(name)")
        .eq("cancelled", false).eq("method", "cash")
        .gte("created_at", todayRange.start).lt("created_at", todayRange.end).order("created_at").limit(50),
      supabase.from("expenses").select("id, amount, category, description")
        .eq("spent_on", today).eq("paid_from_cash", true).order("created_at").limit(50),
    ]);

  const openingCash = Number(opening?.opening_cash ?? 0);
  const time = (iso: string) => new Date(iso).toLocaleTimeString("es-NI", { timeZone: timezone, hour: "2-digit", minute: "2-digit" });
  const openingView = opening
    ? {
        opening_cash: openingCash,
        notes:        opening.notes,
        openedAt:     `Abierta a las ${time(opening.created_at)}`,
        openedBy:     (opening.staff as { name: string } | null)?.name
                      ?? (opening.profile as { full_name: string | null } | null)?.full_name
                      ?? null,
      }
    : null;

  const salesTotal = byMethod.cash + byMethod.pos + byMethod.transfer + byMethod.mixed + byMethod.credit;
  const abonoTotal = extra.abonos.cash + extra.abonos.pos + extra.abonos.transfer;
  const todayLabel = new Date(`${today}T12:00:00Z`).toLocaleDateString("es-NI", {
    weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "UTC",
  });

  const methodCards = [
    { label: "Efectivo",      value: byMethod.cash,     abono: extra.abonos.cash,     icon: BanknoteIcon,       note: "Se cuenta abajo" },
    { label: "Tarjeta (POS)", value: byMethod.pos,      abono: extra.abonos.pos,      icon: CreditCardIcon,     note: "En el datáfono" },
    { label: "Transferencia", value: byMethod.transfer, abono: extra.abonos.transfer, icon: ArrowLeftRightIcon, note: "En el banco" },
  ];

  const cashMoves = [
    ...(abonos ?? []).map((a) => ({
      id: a.id, sign: 1, amount: Number(a.amount),
      label: `Abono de ${(a.customers as { name: string } | null)?.name ?? "cliente"}`, detail: time(a.created_at),
    })),
    ...(expenses ?? []).map((e) => ({
      id: e.id, sign: -1, amount: Number(e.amount),
      label: EXPENSE_LABEL[e.category], detail: e.description ?? "Gasto",
    })),
  ];

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Caja</h1>
        <p className="mt-0.5 text-sm text-muted-foreground first-letter:uppercase">{todayLabel}</p>
      </div>

      {/* Apertura del día */}
      <CashOpeningForm opening={openingView} closed={!!existing} />

      {/* Lo que entró hoy por cada forma de pago */}
      <section>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Hoy según ventas</h2>
          <Badge variant="outline" className="tabular-nums">{fmt(salesTotal)} vendido</Badge>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {methodCards.map(({ label, value, abono, icon: Icon, note }) => (
            <div key={label} className="rounded-xl border bg-card p-4">
              <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                <Icon className="size-4 text-primary" aria-hidden /> {label}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums">{fmt(value + abono)}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {abono > 0 ? `${fmt(value)} en ventas + ${fmt(abono)} en abonos` : note}
              </p>
            </div>
          ))}
        </div>

        {byMethod.credit > 0 && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-dashed bg-muted/30 px-4 py-3">
            <div className="flex items-start gap-2">
              <HandCoinsIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="text-sm font-medium">Fiado hoy</p>
                <p className="text-xs text-muted-foreground">
                  Se vendió pero no entró dinero. Lo cobras en <Link href="/creditos" className="underline">Créditos</Link>.
                </p>
              </div>
            </div>
            <p className="font-semibold tabular-nums">{fmt(byMethod.credit)}</p>
          </div>
        )}

        {byMethod.mixed > 0 && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-dashed bg-muted/30 px-4 py-3">
            <div>
              <p className="text-sm font-medium">Ventas mixtas sin desglose</p>
              <p className="text-xs text-muted-foreground">Ventas viejas con pago combinado: no entran en la cuenta del efectivo.</p>
            </div>
            <p className="font-semibold tabular-nums">{fmt(byMethod.mixed)}</p>
          </div>
        )}
      </section>

      {/* Efectivo que entró o salió fuera de las ventas */}
      {cashMoves.length > 0 && (
        <section>
          <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Otros movimientos de efectivo hoy
          </h2>
          <ul className="divide-y rounded-xl border bg-card">
            {cashMoves.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{m.label}</p>
                  <p className="truncate text-xs text-muted-foreground">{m.detail}</p>
                </div>
                <p className={`shrink-0 font-semibold tabular-nums ${m.sign < 0 ? "text-destructive" : "text-emerald-700 dark:text-emerald-400"}`}>
                  {m.sign < 0 ? "−" : "+"}{fmt(m.amount)}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Los gastos que pagas con dinero de la caja se anotan en <Link href="/gastos" className="underline">Gastos</Link>.
          </p>
        </section>
      )}

      {/* Arqueo */}
      <CashClosureForm
        openingCash={openingCash}
        cashSales={byMethod.cash}
        cashAbonos={extra.abonos.cash}
        cashExpenses={extra.cashExpenses}
        rate={exchangeRate}
        existing={existing ? {
          counted_nio: Number(existing.counted_nio ?? existing.counted_cash),
          counted_usd: Number(existing.counted_usd ?? 0),
          notes:       existing.notes,
        } : null}
      />

      {existing && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
          <p className="text-sm">
            Cierre guardado. {abonoTotal > 0 || extra.cashExpenses > 0 ? "Incluye los abonos y gastos del día." : ""}
          </p>
          <ClosureTicket paper={ticket.paper} data={{
            business:     orgName,
            dateLabel:    new Date(`${today}T12:00:00Z`).toLocaleDateString("es-NI", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
            opening:      Number(existing.opening_cash),
            cashSales:    byMethod.cash,
            cashAbonos:   Number(existing.cash_abonos ?? 0),
            cashExpenses: Number(existing.cash_expenses ?? 0),
            expected:     Number(existing.expected_cash),
            countedNio:   Number(existing.counted_nio ?? existing.counted_cash),
            countedUsd:   Number(existing.counted_usd ?? 0),
            rate:         existing.exchange_rate === null ? null : Number(existing.exchange_rate),
            counted:      Number(existing.counted_cash),
            difference:   Number(existing.difference),
            pos:          Number(existing.expected_pos),
            transfer:     Number(existing.expected_transfer),
            credit:       Number(existing.expected_credit ?? 0),
            notes:        existing.notes,
          }} />
        </div>
      )}

      {/* Historial de cierres */}
      <section>
        <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Historial de cierres</h2>
        {!history?.length ? (
          <div className="rounded-xl border bg-card px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">Aún no hay cierres. El primero aparece aquí cuando guardes el de hoy.</p>
          </div>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {history.map((c, idx) => {
              const diff = Number(c.difference);
              const cuadrado = Math.round(diff * 100) === 0;
              const dateLabel = new Date(`${c.closure_date}T12:00:00Z`).toLocaleDateString("es-NI", {
                weekday: "short", day: "numeric", month: "short", timeZone: "UTC",
              });
              const usd = Number(c.counted_usd ?? 0);
              return (
                <li key={c.id} style={{ "--i": idx } as React.CSSProperties}
                  className="animate-enter flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium first-letter:uppercase">{dateLabel}</p>
                    <p className="text-xs text-muted-foreground">
                      Debía haber {fmt(Number(c.expected_cash))} · Contado {fmt(Number(c.counted_cash))}
                      {usd > 0 && ` (incluye US$${usd.toFixed(2)})`}
                    </p>
                    {c.notes && <p className="truncate text-xs text-muted-foreground">{c.notes}</p>}
                  </div>
                  {cuadrado ? (
                    <Badge variant="outline" className="shrink-0 border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-300">
                      Cuadrado
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="shrink-0 tabular-nums">
                      {diff > 0 ? "Sobró " : "Faltó "}{fmt(Math.abs(diff))}
                    </Badge>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
