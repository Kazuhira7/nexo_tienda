import { CalendarIcon, MessageCircleIcon, ReceiptIcon, ShieldCheckIcon } from "lucide-react";
import { getOrgAccess } from "@/lib/org-access";
import { getOrgContext } from "@/lib/org-context";
import { SALES, formatNio, whatsappUrl } from "@/lib/site";
import { pageTitle } from "@/lib/brand";
import BillingStatusBadge from "@/components/admin/billing-status";

export const metadata = { title: pageTitle("Suscripción") };

const fmtDate = (iso: string | null, tz: string) =>
  iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("es-NI", { timeZone: tz, day: "numeric", month: "long", year: "numeric" }) : "—";

export default async function SuscripcionPage() {
  const [access, { timezone, orgName }] = await Promise.all([getOrgAccess(), getOrgContext()]);
  if (!access) return null;

  const fee = access.monthly_fee ?? SALES.monthlyPriceNio;
  const nextDate = access.status === "prueba" ? access.trial_ends_at : access.paid_until;
  const pay = whatsappUrl(`Hola, quiero pagar la mensualidad de Ventti para "${orgName}".`);

  return (
    <div className="max-w-2xl space-y-5">
      <section className="rounded-lg border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b p-5">
          <div>
            <p className="text-sm text-muted-foreground">Tu plan</p>
            <p className="mt-0.5 text-xl font-semibold">Ventti completo</p>
            <p className="text-sm text-muted-foreground">Todos los módulos de tu negocio, usuarios y equipos ilimitados.</p>
          </div>
          <BillingStatusBadge status={access.status} daysLeft={access.days_left} />
        </div>
        <dl className="grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Item icon={ReceiptIcon} label="Mensualidad" value={access.status === "exento" ? "Sin cobro" : `${formatNio(fee)} al mes`} />
          <Item icon={CalendarIcon} label={access.status === "prueba" ? "Tu prueba termina" : "Pagado hasta"} value={fmtDate(nextDate, timezone)} />
          <Item icon={ShieldCheckIcon} label="Último pago"
            value={access.last_payment ? `${formatNio(access.last_payment.amount)} · ${fmtDate(access.last_payment.paid_at, timezone)}` : "—"} />
        </dl>
      </section>

      <section className="rounded-lg border bg-card p-5 space-y-3">
        <h2 className="font-semibold">Cómo pagar</h2>
        <p className="text-sm text-muted-foreground">
          Pagas por transferencia o en efectivo y te confirmamos por WhatsApp el mismo día. Sin contrato: pagas mes a mes.
          {access.support_hours && <> Atención: {access.support_hours}.</>}
        </p>
        {pay && (
          <a href={pay} target="_blank" rel="noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
            <MessageCircleIcon className="size-4" /> Pagar o pedir ayuda por WhatsApp
          </a>
        )}
      </section>
    </div>
  );
}

function Item({ icon: Icon, label, value }: { icon: typeof ReceiptIcon; label: string; value: string }) {
  return (
    <div className="p-5">
      <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="size-3.5" /> {label}
      </dt>
      <dd className="mt-1 font-semibold">{value}</dd>
    </div>
  );
}
