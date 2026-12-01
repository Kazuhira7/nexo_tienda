import Link from "next/link";
import { ArrowLeftIcon, CheckCircle2Icon, PrinterIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getOrgAccess } from "@/lib/org-access";
import { getOrgContext } from "@/lib/org-context";
import { CONTRACT_VERSION, LEGAL } from "@/lib/legal";
import { SALES, formatNio } from "@/lib/site";
import { pageTitle } from "@/lib/brand";
import { LegalDocument } from "@/components/legal/legal-page";
import { contractSections } from "@/components/legal/documents";
import AcceptContract from "@/components/configuracion/accept-contract";
import PrintButton from "@/components/negocio/print-button";

export const metadata = { title: pageTitle("Contrato de servicio") };

export default async function ContratoNegocioPage() {
  const [{ orgId, orgName, timezone }, access] = await Promise.all([getOrgContext(), getOrgAccess()]);
  const supabase = await createClient();
  const [{ data: org }, { data: { user } }] = await Promise.all([
    supabase.from("organizations").select("contract_accepted_at, contract_version").eq("id", orgId ?? "").single(),
    supabase.auth.getUser(),
  ]);
  const { data: me } = await supabase.from("profiles").select("full_name").eq("id", user?.id ?? "").single();

  const fee = formatNio(access?.monthly_fee ?? SALES.monthlyPriceNio);
  const accepted = org?.contract_accepted_at && org.contract_version === CONTRACT_VERSION;

  return (
    <div className="max-w-3xl space-y-6">
      <style>{`@media print { body * { visibility: hidden !important; } [data-print-area], [data-print-area] * { visibility: visible !important; } [data-print-area] { position: absolute; inset: 0; } }`}</style>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/configuracion/suscripcion" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeftIcon className="size-4" /> Suscripción
        </Link>
        <PrintButton label="Imprimir" />
      </div>

      <article data-print-area className="rounded-lg border bg-card p-6 sm:p-8">
        <p className="text-sm font-medium text-primary">Versión {LEGAL.contractVersion} · {LEGAL.updated}</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight">Contrato de Prestación de Servicios</h2>
        <div className="mt-6">
          <LegalDocument numbered={false}
            sections={contractSections({ business: orgName, owner: me?.full_name, monthlyFee: fee, planName: `${LEGAL.product} completo` })} />
        </div>
        {accepted && (
          <p className="mt-8 flex items-center gap-2 rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2Icon className="size-4 shrink-0" />
            Aceptado electrónicamente el {new Date(org!.contract_accepted_at!).toLocaleString("es-NI", { timeZone: timezone, dateStyle: "long", timeStyle: "short" })}.
          </p>
        )}
      </article>

      {!accepted && <AcceptContract />}
    </div>
  );
}
