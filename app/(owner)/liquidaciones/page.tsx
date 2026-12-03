import Link from "next/link";
import { CheckIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import Breakdown from "@/components/liquidaciones/breakdown";
import LiquidarButton from "@/components/liquidaciones/liquidar-button";
import MarkPaidButton from "@/components/liquidaciones/mark-paid-button";
import PeriodoSelector from "@/components/liquidaciones/periodo-selector";
import { getMoney } from "@/lib/get-currency";
import { requireModule } from "@/lib/require-module";
import { getOrgContext } from "@/lib/org-context";
import { cardCentsByBrand, getSettlementSettings, periodPaidLines, salesByBrand } from "@/lib/settlement-server";
import {
  chargesCommission, chargesSpaceFee, computeSettlement, feeDayLabel, feeDueInPeriod, feeTakenFromSales, settlementPayments, sumMoney, type SettlementBreakdown,
} from "@/lib/settlement";
import { dayLabel, localDateString, localPeriodRange, periodLabel, resolvePeriod, shiftDay } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface Props {
  searchParams: Promise<{ from?: string; to?: string }>;
}

const sameAmounts = (a: SettlementBreakdown, b: SettlementBreakdown) =>
  a.gross === b.gross && a.commission === b.commission && a.fee === b.fee && a.cardFee === b.cardFee;

export default async function LiquidacionesPage({ searchParams }: Props) {
  await requireModule("settlements");
  const fmt = await getMoney();
  const { currency, exchangeRate } = await getOrgContext();
  const money = { currency, exchangeRate };
  const { from, to } = await searchParams;
  const settings = await getSettlementSettings();
  const { timezone, model } = settings;

  // Without a choice, show the last period that already ended (the one to settle)
  const period = resolvePeriod(settings.period, timezone, from, to, "last-ended");
  const label = periodLabel(period.start, period.end);
  const range = localPeriodRange(period.start, period.end, timezone);
  const today = localDateString(timezone);

  const supabase = await createClient();
  const [brandsRes, settlementsRes, sales, paid] = await Promise.all([
    supabase.from("brands").select("id, name, space_fee, commission_rate, fee_day, fee_mode, active").order("name"),
    supabase
      .from("settlements")
      .select("*")
      .eq("period_start", period.start)
      .eq("period_end", period.end),
    salesByBrand(supabase, { range }),
    periodPaidLines(supabase, range),
  ]);
  const loadFailed = !!brandsRes.error || !!settlementsRes.error || sales.failed || paid.failed || !settings.loaded;
  const cardCents = cardCentsByBrand(paid.lines);

  const settlementByBrand = new Map((settlementsRes.data ?? []).map((s) => [s.brand_id, s]));

  // Active brands, plus inactive ones that sold or were settled in this period
  const rows = (brandsRes.data ?? [])
    .filter((b) => b.active || (sales.totals[b.id] ?? 0) > 0 || settlementByBrand.has(b.id))
    .map((brand) => {
      const live = computeSettlement({
        gross:          sales.totals[brand.id] ?? 0,
        model,
        commissionRate: Number(brand.commission_rate),
        spaceFee:       Number(brand.space_fee),
        feeDue:         feeTakenFromSales(period.start, period.end, brand.fee_day, brand.fee_mode),
        cardSales:      (cardCents[brand.id] ?? 0) / 100,
        cardFeeRate:    settings.cardFeeRate,
      });
      const s = settlementByBrand.get(brand.id);
      const saved: SettlementBreakdown | null = s
        ? {
            gross:      Number(s.gross_sales),
            rate:       Number(s.commission_rate),
            commission: Number(s.commission_amount),
            fee:        Number(s.space_fee_amount),
            cardFee:    Number(s.card_fee_amount ?? 0),
            cardSales:  Number(s.card_sales ?? 0),
            cardFeeRate: Number(s.card_fee_rate ?? 0),
            net:        Number(s.net_payout),
          }
        : null;
      // Monthly fee that falls in the other fortnight: say so instead of silently showing no fee
      const hasFee = chargesSpaceFee(model) && Number(brand.space_fee) > 0;
      const feeElsewhere = hasFee && !feeDueInPeriod(period.start, period.end, brand.fee_day);
      // Due this period but the brand deposits or transfers it: full sales are handed over
      const feeApart = hasFee && !feeElsewhere && brand.fee_mode === "separate";
      return { brand, live, settlement: s, saved, shown: saved ?? live, feeElsewhere, feeApart };
    });

  const totalVendido = sumMoney(rows.map((r) => r.live.gross));
  const paidCount = rows.filter((r) => r.settlement?.status === "paid").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Liquidaciones</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {fmt(totalVendido)} vendido
            {rows.length > 0 && ` · ${paidCount} de ${rows.length} marcas pagadas`}
          </p>
        </div>
        <PeriodoSelector
          value={{ start: period.start, end: period.end }}
          options={period.options}
          prev={period.prev}
          next={period.next}
        />
      </div>

      {period.open && (
        <p className="rounded-lg border bg-muted/50 px-4 py-3 text-sm">
          Este periodo cierra el {dayLabel(period.end)}. Puedes ver cómo va; se liquida desde el{" "}
          {dayLabel(shiftDay(period.end, 1))}.
        </p>
      )}

      {loadFailed ? (
        <Card>
          <CardContent className="py-6">
            <p className="font-medium">No pudimos cargar las liquidaciones.</p>
            <p className="mt-1 text-sm text-muted-foreground">Revisa tu conexión y recarga la página.</p>
          </CardContent>
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <CardContent className="py-6">
            <p className="font-medium">Aún no tienes marcas para liquidar.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Cuando agregues marcas y vendan, aquí ves cuánto le toca a cada una.
            </p>
            <Link href="/marcas" className={cn(buttonVariants({ variant: "outline" }), "mt-4 h-11 px-4")}>
              Ir a Marcas
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map(({ brand, live, settlement, saved, shown, feeElsewhere, feeApart }) => {
            const isPaid = settlement?.status === "paid";
            const isPending = settlement?.status === "pending";
            const changed = isPending && saved && !sameAmounts(saved, live);
            const nothingToSettle = live.gross === 0 && live.fee === 0;
            const showCommission = saved ? saved.rate > 0 || saved.commission > 0 : chargesCommission(model);
            const showFee = saved ? saved.fee > 0 : chargesSpaceFee(model) && live.fee > 0;

            return (
              <Card key={brand.id}>
                <CardContent className="space-y-4 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{brand.name}</p>
                    {!brand.active && <Badge variant="secondary">Inactiva</Badge>}
                    {isPaid && (
                      <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                        <CheckIcon /> Pagada
                      </Badge>
                    )}
                    {isPending && <Badge variant="outline">Liquidada · falta pagar</Badge>}
                    {!settlement && !period.open && !nothingToSettle && <Badge variant="outline">Sin liquidar</Badge>}
                  </div>

                  <Breakdown b={shown} money={money} showCommission={showCommission} showFee={showFee} />
                  {feeApart && (
                    <p className="text-sm text-muted-foreground">
                      Paga su mensualidad aparte ({fmt(Number(brand.space_fee))}): no se descuenta de sus ventas.
                      Al liquidar queda pendiente; cuando te la deposite, regístrala en su estado de cuenta como «Mensualidad recibida».
                    </p>
                  )}
                  {feeElsewhere && !saved?.fee && (
                    <p className="text-sm text-muted-foreground">
                      Su mensualidad se cobra {feeDayLabel(brand.fee_day)}: no se descuenta en esta quincena.
                    </p>
                  )}

                  {shown.net < 0 && (
                    <p className="text-sm text-amber-700 dark:text-amber-400">
                      Su mensualidad es mayor que lo que le toca por sus ventas: la marca te debe la diferencia.
                    </p>
                  )}
                  {changed && (
                    <p className="text-sm text-amber-700 dark:text-amber-400">
                      Las ventas o las condiciones cambiaron desde que liquidaste (ahora {fmt(live.gross)} en ventas).
                      Vuelve a liquidar antes de pagar.
                    </p>
                  )}
                  {isPaid && settlement.paid_at && (
                    <p className="text-sm text-muted-foreground">
                      Pagada el {new Date(settlement.paid_at).toLocaleDateString("es-NI", { timeZone: timezone })}
                    </p>
                  )}
                  {!settlement && period.open && (
                    <p className="text-sm text-muted-foreground">
                      Vista previa. Se liquida cuando cierre el periodo.
                    </p>
                  )}
                  {!settlement && !period.open && nothingToSettle && (
                    <p className="text-sm text-muted-foreground">Sin ventas ni mensualidad en este periodo.</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/reporte/${brand.id}?from=${period.start}&to=${period.end}`}
                      className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
                    >
                      Ver reporte
                    </Link>
                    {!period.open && (!settlement ? !nothingToSettle : changed) && (
                      <LiquidarButton
                        brandId={brand.id}
                        brandName={brand.name}
                        periodStart={period.start}
                        periodEnd={period.end}
                        periodLabel={label}
                        preview={live}
                        money={money}
                        showCommission={chargesCommission(model)}
                        showFee={chargesSpaceFee(model) && live.fee > 0}
                        redo={!!settlement}
                      />
                    )}
                    {isPending && !changed && saved && (
                      <MarkPaidButton
                        settlementId={settlement.id}
                        brandName={brand.name}
                        periodLabel={label}
                        pay={settlementPayments(saved)}
                        fee={saved.fee}
                        commission={saved.commission}
                        cardFee={saved.cardFee}
                        money={money}
                        today={today}
                      />
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
