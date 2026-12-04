import Link from "next/link";
import { ChevronRightIcon, SettingsIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { requireModule } from "@/lib/require-module";
import { getMoney } from "@/lib/get-currency";
import { localDateString } from "@/lib/dates";
import { pageTitle } from "@/lib/brand";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/empty-state";
import { creditAccounts } from "@/lib/credits-server";
import CreditStatusBadge from "@/components/creditos/credit-status-badge";
import { cn } from "@/lib/utils";

export const metadata = { title: pageTitle("Créditos") };

interface Props { searchParams: Promise<{ ver?: string }> }

// Fiado: quién te debe, cuánto, qué está vencido. Desde aquí se registran los abonos.
export default async function CreditosPage({ searchParams }: Props) {
  await requireModule("customers");
  const { ver } = await searchParams;
  const onlyOverdue = ver === "vencidos";
  const { orgId, timezone } = await getOrgContext();
  const fmt = await getMoney();
  const today = localDateString(timezone);
  const supabase = await createClient();

  const [{ byCustomer, failed }, { data: customers }, { data: org }] = await Promise.all([
    creditAccounts(supabase, today),
    supabase.from("customers").select("id, name, phone").order("name"),
    supabase.from("organizations").select("credit_enabled, credit_days").eq("id", orgId ?? "").maybeSingle(),
  ]);

  const rows = (customers ?? [])
    .map((c) => ({ ...c, credit: byCustomer.get(c.id) }))
    .filter((r): r is typeof r & { credit: NonNullable<typeof r.credit> } => !!r.credit && r.credit.balance > 0)
    .sort((a, b) =>
      b.credit.maxLate - a.credit.maxLate
      || (a.credit.nextDue ?? "9999").localeCompare(b.credit.nextDue ?? "9999")
      || a.name.localeCompare(b.name, "es"));
  const overdueRows = rows.filter((r) => r.credit.overdue > 0);
  const shown = onlyOverdue ? overdueRows : rows;

  const total = rows.reduce((s, r) => s + Math.round(r.credit.balance * 100), 0) / 100;
  const overdue = overdueRows.reduce((s, r) => s + Math.round(r.credit.overdue * 100), 0) / 100;
  const enabled = !!org?.credit_enabled;

  const stats = [
    { label: "Por cobrar", value: fmt(total), sub: `${rows.length} ${rows.length === 1 ? "cliente" : "clientes"}` },
    { label: "Vencido", value: fmt(overdue), sub: `${overdueRows.length} ${overdueRows.length === 1 ? "cliente" : "clientes"}`, tone: overdue > 0 ? "text-destructive" : "" },
    { label: "Al día", value: fmt(Math.round((total - overdue) * 100) / 100), sub: "Todavía no vence" },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Créditos</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Lo que te deben tus clientes por fiado, y sus abonos.</p>
      </div>

      {!enabled && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed bg-muted/30 px-4 py-3">
          <p className="text-sm">
            El fiado está apagado: al vender no aparece «Fiado».{rows.length > 0 && " Lo que ya te deben sigue aquí."}
          </p>
          <Button variant="outline" className="h-11 gap-1.5" nativeButton={false} render={<Link href="/configuracion/cobros" />}>
            <SettingsIcon className="size-4" aria-hidden /> Activar fiado
          </Button>
        </div>
      )}

      {failed && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          No pudimos leer todos los créditos. Recarga la página antes de cobrar.
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map((s, i) => (
          <div key={s.label} className={cn("rounded-xl border bg-card p-4", i === stats.length - 1 && "col-span-2 sm:col-span-1")}>
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className={cn("mt-1 text-xl font-semibold tabular-nums", s.tone)}>{s.value}</dd>
            <dd className="text-xs text-muted-foreground">{s.sub}</dd>
          </div>
        ))}
      </dl>

      {rows.length === 0 ? (
        <EmptyState
          icon="users"
          title="Nadie te debe"
          description={enabled
            ? `Cuando vendas con «Fiado», el cliente aparece aquí con su saldo. Plazo para pagar: ${org?.credit_days ?? 30} días.`
            : "Activa el fiado en Configuración → Cobros para vender a crédito a tus clientes de confianza."}
        />
      ) : (
        <section className="space-y-3">
          <div role="tablist" aria-label="Filtrar" className="flex gap-1.5">
            {[{ id: "", label: `Todos (${rows.length})` }, { id: "vencidos", label: `Vencidos (${overdueRows.length})` }].map((t) => {
              const on = (t.id === "vencidos") === onlyOverdue;
              return (
                <Link key={t.id} role="tab" aria-selected={on} href={t.id ? `/creditos?ver=${t.id}` : "/creditos"}
                  className={cn("inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-colors",
                    on ? "border-primary bg-primary/10 font-medium" : "bg-card hover:border-primary/50")}>
                  {t.label}
                </Link>
              );
            })}
          </div>

          {shown.length === 0 ? (
            <p className="rounded-xl border bg-card px-4 py-6 text-center text-sm text-muted-foreground">Nadie tiene saldo vencido.</p>
          ) : (
            <ul className="divide-y rounded-xl border bg-card">
              {shown.map((r) => (
                <li key={r.id}>
                  <Link href={`/creditos/${r.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{r.name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <CreditStatusBadge credit={r.credit} />
                        {r.phone && <span>{r.phone}</span>}
                      </div>
                    </div>
                    <p className="shrink-0 font-semibold tabular-nums">{fmt(r.credit.balance)}</p>
                    <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
