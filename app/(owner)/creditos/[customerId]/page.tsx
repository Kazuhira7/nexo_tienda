import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeftIcon, MessageCircleIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { requireModule } from "@/lib/require-module";
import { getMoney } from "@/lib/get-currency";
import { localDateString } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { creditAccounts } from "@/lib/credits-server";
import { customerCredit, statementText, whatsappLink } from "@/lib/credits";
import CreditStatusBadge, { LineStatusBadge } from "@/components/creditos/credit-status-badge";
import AbonoDialog from "@/components/creditos/abono-dialog";
import CancelAbono from "@/components/creditos/cancel-abono";
import { cn } from "@/lib/utils";

interface Props { params: Promise<{ customerId: string }> }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const METHOD = { cash: "Efectivo", pos: "Tarjeta", transfer: "Transferencia" } as const;

// Cuenta de un cliente: cada compra fiada con lo que falta, sus abonos y el estado de cuenta para WhatsApp.
export default async function ClienteCreditoPage({ params }: Props) {
  await requireModule("customers");
  const { customerId } = await params;
  if (!UUID.test(customerId)) notFound();
  const { orgId, orgName, timezone } = await getOrgContext();
  const fmt = await getMoney();
  const today = localDateString(timezone);
  const supabase = await createClient();

  const [{ data: customer }, accounts, { data: payments }, { data: org }] = await Promise.all([
    supabase.from("customers").select("id, name, phone").eq("id", customerId).maybeSingle(),
    creditAccounts(supabase, today, customerId),
    supabase.from("customer_payments").select("id, amount, method, account, note, created_at, cancelled")
      .eq("customer_id", customerId).order("created_at", { ascending: false }).limit(100),
    supabase.from("organizations").select("transfer_accounts").eq("id", orgId ?? "").maybeSingle(),
  ]);
  if (!customer) notFound();

  const credit = accounts.byCustomer.get(customerId) ?? customerCredit([], [], today);
  const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-NI", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const when = (iso: string) => new Date(iso).toLocaleDateString("es-NI", { day: "numeric", month: "short", year: "numeric", timeZone: timezone });
  const wa = credit.balance > 0
    ? whatsappLink(customer.phone, statementText(customer.name, orgName, credit, fmt, short))
    : null;
  const lines = [...credit.lines].reverse(); // newest first on screen

  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/creditos" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeftIcon className="size-4" aria-hidden /> Créditos
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold text-balance">{customer.name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <CreditStatusBadge credit={credit} />
            {customer.phone && <span>{customer.phone}</span>}
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Debe</p>
          <p className={cn("text-3xl font-bold tabular-nums", credit.overdue > 0 && "text-destructive")}>{fmt(credit.balance)}</p>
          {credit.overdue > 0 && <p className="text-xs text-destructive">{fmt(credit.overdue)} vencido</p>}
        </div>
      </div>

      {accounts.failed && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          No pudimos leer toda la cuenta. Recarga la página antes de registrar un abono.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {credit.balance > 0 && (
          <AbonoDialog customerId={customer.id} customerName={customer.name} balance={credit.balance}
            accounts={org?.transfer_accounts ?? []}
            trigger={<Button variant="cta" className="h-11 flex-1 sm:flex-none">Registrar abono</Button>} />
        )}
        {wa ? (
          <Button variant="outline" className="h-11 flex-1 gap-1.5 sm:flex-none" nativeButton={false}
            render={<a href={wa} target="_blank" rel="noopener noreferrer" />}>
            <MessageCircleIcon className="size-4" aria-hidden /> Enviar estado de cuenta
          </Button>
        ) : credit.balance > 0 && (
          <p className="self-center text-xs text-muted-foreground">
            Agrega su teléfono en <Link href="/clientes" className="underline">Clientes</Link> para mandarle su estado de cuenta por WhatsApp.
          </p>
        )}
      </div>

      {/* Compras fiadas */}
      <section className="space-y-2">
        <h2 className="font-semibold">Compras fiadas</h2>
        {lines.length === 0 ? (
          <p className="rounded-xl border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
            No tiene compras fiadas. Al vender, elige «Fiado» y este cliente.
          </p>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {lines.map((l) => (
              <li key={l.saleId} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/ventas/${l.saleId}`} className="font-medium underline-offset-2 hover:underline">Compra #{l.saleNumber}</Link>
                  <p className="text-xs text-muted-foreground">
                    {when(l.createdAt)}{l.due && ` · ${l.status === "vencido" ? "venció" : "vence"} el ${short(l.due)}`}
                  </p>
                </div>
                <LineStatusBadge status={l.status} daysLate={l.daysLate} />
                <div className="w-28 text-right text-sm">
                  <p className="font-semibold tabular-nums">{fmt(l.pending > 0 ? l.pending : l.amount)}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {l.pending > 0 && l.paid > 0 ? `de ${fmt(l.amount)}` : l.pending > 0 ? "pendiente" : "pagado"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Abonos */}
      <section className="space-y-2">
        <h2 className="font-semibold">Abonos</h2>
        {!payments?.length ? (
          <p className="rounded-xl border bg-card px-4 py-6 text-center text-sm text-muted-foreground">Todavía no ha abonado.</p>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {payments.map((p) => (
              <li key={p.id} className={cn("flex items-center gap-3 py-2 pl-4 pr-1", p.cancelled && "opacity-60")}>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {METHOD[p.method]}{p.account && ` · ${p.account}`}
                    {p.cancelled && <span className="ml-2 text-xs font-normal text-destructive">Anulado</span>}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{when(p.created_at)}{p.note && ` · ${p.note}`}</p>
                </div>
                <p className={cn("shrink-0 font-semibold tabular-nums", p.cancelled && "line-through")}>{fmt(Number(p.amount))}</p>
                {p.cancelled ? <span className="w-[68px]" aria-hidden /> : (
                  <CancelAbono paymentId={p.id} customerId={customer.id} label={`${METHOD[p.method]} de ${fmt(Number(p.amount))} del ${when(p.created_at)}`} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
