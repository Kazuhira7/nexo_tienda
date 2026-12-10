import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeftIcon, PlusIcon } from "lucide-react";
import { getMoney } from "@/lib/get-currency";
import { requireModule } from "@/lib/require-module";
import { getSettlementSettings, salesByBrand } from "@/lib/settlement-server";
import { chargesCommission, rateLabel, sumMoney } from "@/lib/settlement";
import { localDateString, periodLabel } from "@/lib/dates";
import PaymentDialog from "@/components/marcas/payment-dialog";
import DeletePaymentButton from "@/components/marcas/delete-payment-button";
import type { BrandPaymentType } from "@/types/database";

const TYPE_META: Record<BrandPaymentType, { label: string; sign: "out" | "in"; tone: string }> = {
  payout:      { label: "Pago a la marca",  sign: "out", tone: "text-foreground" },
  fee_charge:  { label: "Mensualidad cargada",    sign: "in",  tone: "text-amber-600 dark:text-amber-400" },
  fee_payment: { label: "Pago recibido de la marca", sign: "in",  tone: "text-emerald-700 dark:text-emerald-400" },
  shipping_charge: { label: "Envío pagado por la tienda", sign: "in", tone: "text-amber-600 dark:text-amber-400" },
};

const METHOD_LABEL: Record<string, string> = {
  cash: "Efectivo", pos: "POS", transfer: "Transferencia", mixed: "Mixto", credit: "Fiado",
};

interface Props {
  params: Promise<{ brandId: string }>;
}

export default async function BrandAccountPage({ params }: Props) {
  await requireModule("brands");
  const { brandId } = await params;
  const fmt = await getMoney();
  const { timezone, model } = await getSettlementSettings();
  const supabase = await createClient();

  const [{ data: brand }, sales, { data: payments, error: paymentsError }, { data: settlements, error: settlementsError }] =
    await Promise.all([
      supabase.from("brands").select("*").eq("id", brandId).maybeSingle(),
      // Ventas acumuladas, sin anuladas (todas las páginas, no solo las primeras 1000 líneas)
      salesByBrand(supabase, { brandId }),
      supabase
        .from("brand_payments")
        .select("*")
        .eq("brand_id", brandId)
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("settlements")
        .select("*")
        .eq("brand_id", brandId)
        .order("period_end", { ascending: false }),
    ]);

  if (!brand) notFound();
  const loadFailed = sales.failed || !!paymentsError || !!settlementsError;

  const ventasAcum = sales.totals[brandId] ?? 0;
  const sumType = (t: BrandPaymentType) => sumMoney((payments ?? []).filter((p) => p.type === t).map((p) => p.amount));

  const totalPayout     = sumType("payout");
  const totalFeeCharge  = sumType("fee_charge");
  const totalFeePaid    = sumType("fee_payment");
  const totalShipCharge = sumType("shipping_charge");
  // Comisiones ya liquidadas: la de la tienda y la del POS por ventas con tarjeta
  const totalCommission = sumMoney((settlements ?? []).flatMap((s) => [s.commission_amount, s.card_fee_amount ?? 0]));

  // Lo que la tienda le debe a la marca: lo vendido, menos la comisión ya liquidada, menos lo pagado
  const porPagar       = sumMoney([ventasAcum, -totalCommission, -totalPayout]);
  // Lo que la marca le debe a la tienda
  const cuotaPendiente = sumMoney([totalFeeCharge, totalShipCharge, -totalFeePaid]);
  const showCommission = chargesCommission(model) || totalCommission > 0;

  const fmtDate = (d: string) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString("es-NI", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Encabezado */}
      <div>
        <Link href="/marcas" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeftIcon className="size-4" /> Marcas
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold break-words">{brand.name}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {brand.contact_name ?? "Sin contacto"}
              {brand.phone && ` · ${brand.phone}`}
            </p>
          </div>
          <PaymentDialog
            brandId={brand.id}
            spaceFee={brand.space_fee}
            today={localDateString(timezone)}
            trigger={
              <Button variant="cta" className="h-11 gap-1.5 shrink-0">
                <PlusIcon className="size-4" /> Movimiento
              </Button>
            }
          />
        </div>
      </div>

      {loadFailed && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          No pudimos cargar todo el estado de cuenta. Los saldos pueden estar incompletos: recarga la página.
        </p>
      )}

      {/* Saldos principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="border-primary/30">
          <CardHeader className="pb-1.5">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Por pagar a la marca
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-3xl font-bold tabular-nums ${porPagar > 0 ? "text-primary" : ""}`}>
              {fmt(porPagar)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Vendido {fmt(ventasAcum)}
              {showCommission && ` − comisiones ${fmt(totalCommission)}`} − pagado {fmt(totalPayout)}
            </p>
            {showCommission && (
              <p className="text-xs text-muted-foreground mt-1">
                La comisión del periodo en curso se descuenta cuando lo liquidas.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1.5">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {totalShipCharge > 0 ? "La marca te debe" : "Mensualidad pendiente"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-3xl font-bold tabular-nums ${cuotaPendiente > 0 ? "text-amber-600 dark:text-amber-400" : ""}`}>
              {fmt(cuotaPendiente)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Mensualidades {fmt(totalFeeCharge)}
              {totalShipCharge > 0 && ` + envíos ${fmt(totalShipCharge)}`} − pagado {fmt(totalFeePaid)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Resumen secundario */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Ventas acumuladas", value: ventasAcum },
          { label: "Pagado a la marca", value: totalPayout },
          { label: "Mensualidades cargadas",   value: totalFeeCharge },
          { label: "Pagado por la marca",      value: totalFeePaid },
          ...(totalShipCharge > 0 ? [{ label: "Envíos que pagaste", value: totalShipCharge }] : []),
        ].map((s) => (
          <div key={s.label} className="rounded-xl border bg-card px-3 py-2.5">
            <p className="text-[11px] text-muted-foreground leading-tight">{s.label}</p>
            <p className="font-semibold mt-0.5 tabular-nums">{fmt(s.value)}</p>
          </div>
        ))}
      </div>

      {/* Historial de movimientos */}
      <div>
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
          Movimientos
        </p>
        {!payments?.length ? (
          <div className="rounded-xl border bg-card px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">
              Aún no hay movimientos. Se crean al liquidar y pagar, o regístralos con «Movimiento».
            </p>
          </div>
        ) : (
          <div className="rounded-xl border bg-card divide-y">
            {payments.map((p) => {
              const meta = TYPE_META[p.type];
              return (
                <div key={p.id} className="flex items-center justify-between px-4 py-3 gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-sm">{meta.label}</p>
                      {p.method && (
                        <Badge variant="outline" className="text-[10px]">
                          {METHOD_LABEL[p.method] ?? p.method}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {fmtDate(p.occurred_on)}
                      {p.notes && ` · ${p.notes}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <p className={`font-semibold tabular-nums ${meta.tone}`}>
                      {meta.sign === "out" ? "−" : "+"}{fmt(p.amount)}
                    </p>
                    {/* Movements made by a settlement belong to it, and a shipping charge to its expense (Gastos) */}
                    {!p.settlement_id && p.type !== "shipping_charge" && <DeletePaymentButton id={p.id} brandId={brand.id} />}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Liquidaciones: foto fija de cada periodo */}
      {(settlements?.length ?? 0) > 0 && (
        <div>
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
            Liquidaciones
          </p>
          <div className="rounded-xl border bg-card divide-y">
            {settlements!.map((s) => (
              <div key={s.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-sm">{periodLabel(s.period_start, s.period_end)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                    Ventas {fmt(s.gross_sales)}
                    {Number(s.commission_amount) > 0 && ` · comisión ${fmt(s.commission_amount)} (${rateLabel(Number(s.commission_rate))})`}
                    {Number(s.card_fee_amount ?? 0) > 0 && ` · comisión POS ${fmt(s.card_fee_amount)} (${rateLabel(Number(s.card_fee_rate))})`}
                    {Number(s.space_fee_amount) > 0 && ` · mensualidad ${fmt(s.space_fee_amount)}`}
                    {Number(s.net_payout) < 0
                      ? ` · la marca debe ${fmt(-s.net_payout)}`
                      : ` · neto ${fmt(s.net_payout)}`}
                  </p>
                </div>
                {s.status === "paid" ? (
                  <Badge className="shrink-0 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">Pagada</Badge>
                ) : (
                  <Badge variant="outline" className="shrink-0">Falta pagar</Badge>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
