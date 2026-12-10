import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getMoney } from "@/lib/get-currency";
import { brandPortalSales, getSettlementSettings } from "@/lib/settlement-server";
import { chargesCommission, rateLabel, sumMoney } from "@/lib/settlement";
import { periodLabel } from "@/lib/dates";
import type { BrandPaymentType } from "@/types/database";

const TYPE_META: Record<BrandPaymentType, { label: string; sign: "out" | "in"; tone: string }> = {
  payout:      { label: "Pago recibido de la tienda", sign: "in",  tone: "text-emerald-700 dark:text-emerald-400" },
  fee_charge:  { label: "Mensualidad cargada",              sign: "out", tone: "text-amber-600 dark:text-amber-400" },
  fee_payment: { label: "Pago a la tienda",                 sign: "out", tone: "text-foreground" },
  shipping_charge: { label: "Envío que pagó la tienda",     sign: "out", tone: "text-amber-600 dark:text-amber-400" },
};

const METHOD_LABEL: Record<string, string> = {
  cash: "Efectivo", pos: "POS", transfer: "Transferencia", mixed: "Mixto", credit: "Fiado",
};

export default async function BrandAccountPage() {
  const fmt = await getMoney();
  const { model, brandSalesVisibility } = await getSettlementSettings();
  const onlySettled = brandSalesVisibility === "settlement";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("brand_id")
    .eq("id", user!.id)
    .single();

  const brandId = profile?.brand_id;
  if (!brandId) return <p className="text-muted-foreground">Tu usuario no tiene una marca asignada. Pídele a la dueña que la revise.</p>;

  // RLS already limits every query to this brand — the eq() is defense in depth
  const [sales, { data: payments, error: paymentsError }, { data: settlements, error: settlementsError }] = await Promise.all([
    // sales isn't readable by brands; brand_sales() returns this brand's non-cancelled lines
    brandPortalSales(supabase),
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
  const loadFailed = sales.failed || !!paymentsError || !!settlementsError;

  const ventasAcum = sumMoney(sales.rows.map((i) => i.line_total));
  const sumType = (t: BrandPaymentType) => sumMoney((payments ?? []).filter((p) => p.type === t).map((p) => p.amount));

  const totalPayout     = sumType("payout");
  const totalFeeCharge  = sumType("fee_charge");
  const totalFeePaid    = sumType("fee_payment");
  const totalShipCharge = sumType("shipping_charge");
  // Comisiones ya liquidadas: la de la tienda y la del POS por ventas con tarjeta
  const totalCommission = sumMoney((settlements ?? []).flatMap((s) => [s.commission_amount, s.card_fee_amount ?? 0]));

  // What the store owes this brand: sales, minus the commission already settled, minus what it received
  const porCobrar      = sumMoney([ventasAcum, -totalCommission, -totalPayout]);
  // What this brand owes the store
  const cuotaPendiente = sumMoney([totalFeeCharge, totalShipCharge, -totalFeePaid]);
  const showCommission = chargesCommission(model) || totalCommission > 0;

  const fmtDate = (d: string) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString("es-NI", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Mi estado de cuenta</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {onlySettled
            ? "Tus ventas ya liquidadas, tus pagos y lo que le debes a la tienda."
            : "Tus ventas, pagos y mensualidades con la tienda, al día."}
        </p>
      </div>

      {loadFailed && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          No pudimos cargar todo tu estado de cuenta. Los saldos pueden estar incompletos: recarga la página.
        </p>
      )}

      {/* Saldos principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="border-primary/30">
          <CardHeader className="pb-1.5">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Por cobrar a la tienda
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-3xl font-bold tabular-nums ${porCobrar > 0 ? "text-primary" : ""}`}>
              {fmt(porCobrar)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Vendido {fmt(ventasAcum)}
              {showCommission && ` − comisiones ${fmt(totalCommission)}`} − recibido {fmt(totalPayout)}
            </p>
            {showCommission && (
              <p className="text-xs text-muted-foreground mt-1">
                La comisión del periodo en curso se descuenta cuando la tienda lo liquida.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1.5">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {totalShipCharge > 0 ? "Pendiente de pagar a la tienda" : "Mensualidad pendiente de pagar"}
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

      {/* Resumen */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Ventas acumuladas",  value: ventasAcum },
          { label: "Pagos recibidos",    value: totalPayout },
          { label: "Mensualidades cargadas",    value: totalFeeCharge },
          { label: "Pagado a la tienda",        value: totalFeePaid },
          ...(totalShipCharge > 0 ? [{ label: "Envíos que pagó la tienda", value: totalShipCharge }] : []),
        ].map((s) => (
          <div key={s.label} className="rounded-xl border bg-card px-3 py-2.5">
            <p className="text-[11px] text-muted-foreground leading-tight">{s.label}</p>
            <p className="font-semibold mt-0.5 tabular-nums">{fmt(s.value)}</p>
          </div>
        ))}
      </div>

      {/* Movimientos */}
      <div>
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
          Movimientos
        </p>
        {!payments?.length ? (
          <div className="rounded-xl border bg-card px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">
              Aún no hay movimientos. Aparecen cuando la tienda liquida un periodo o registra un pago.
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
                  <p className={`font-semibold shrink-0 tabular-nums ${meta.tone}`}>
                    {meta.sign === "in" ? "+" : "−"}{fmt(p.amount)}
                  </p>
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
                      ? ` · le debes a la tienda ${fmt(-s.net_payout)}`
                      : ` · neto ${fmt(s.net_payout)}`}
                  </p>
                </div>
                {s.status === "paid" ? (
                  <Badge className="shrink-0 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">Pagada</Badge>
                ) : (
                  <Badge variant="outline" className="shrink-0">Por pagarte</Badge>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
