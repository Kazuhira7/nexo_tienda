import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import PeriodoSelector from "@/components/liquidaciones/periodo-selector";
import { getMoney } from "@/lib/get-currency";
import { brandPortalSales, getSettlementSettings } from "@/lib/settlement-server";
import { chargesCommission, chargesSpaceFee, rateLabel, sumMoney } from "@/lib/settlement";
import { dayLabel, localDateString, localDayRange, localPeriodRange, resolvePeriod } from "@/lib/dates";
import { cn } from "@/lib/utils";

interface Props {
  searchParams: Promise<{ from?: string; to?: string }>;
}

export default async function BrandDashboard({ searchParams }: Props) {
  const fmt = await getMoney();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("brand_id, brands(name, space_fee, commission_rate)")
    .eq("id", user!.id)
    .single();

  const brandId = profile?.brand_id;
  if (!brandId) return <p className="text-muted-foreground">Tu usuario no tiene una marca asignada. Pídele a la dueña que la revise.</p>;
  const brand = profile?.brands as { name: string; space_fee: number; commission_rate: number } | null;

  const { from, to } = await searchParams;
  const settings = await getSettlementSettings();
  const { timezone, model } = settings;
  const period = resolvePeriod(settings.period, timezone, from, to, "current");
  const range = localPeriodRange(period.start, period.end, timezone);
  const today = localDayRange(localDateString(timezone), timezone);

  const onlySettled = settings.brandSalesVisibility === "settlement";
  const [{ data: products }, periodSales, todaySales, { count: settledCount }] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, stock_quantity, low_stock_threshold, active")
      .eq("brand_id", brandId)
      .eq("active", true),
    // Non-cancelled sales of the brand (brands can't read sales directly)
    brandPortalSales(supabase, range),
    brandPortalSales(supabase, today),
    supabase.from("settlements").select("id", { count: "exact", head: true })
      .eq("brand_id", brandId).eq("period_start", period.start).eq("period_end", period.end),
  ]);
  // With «solo en su liquidación», an unsettled period shows no sales yet
  const hidden = onlySettled && !settledCount;

  const totalPeriodo = sumMoney(periodSales.rows.map((i) => i.line_total));
  const totalHoy = sumMoney(todaySales.rows.map((i) => i.line_total));

  // Real per-product threshold — PostgREST can't compare columns, do it in JS
  const lowStock = (products ?? []).filter(
    (p) => p.stock_quantity <= p.low_stock_threshold
  );

  const showFee = chargesSpaceFee(model) && Number(brand?.space_fee ?? 0) > 0;
  const showCommission = chargesCommission(model) && Number(brand?.commission_rate ?? 0) > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold break-words">
            {brand?.name ?? "Mi tienda"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {period.open ? `Periodo en curso: cierra el ${dayLabel(period.end)}.` : "Periodo cerrado."}
          </p>
        </div>
        <PeriodoSelector
          value={{ start: period.start, end: period.end }}
          options={period.options}
          prev={period.prev}
          next={period.next}
        />
      </div>

      {(periodSales.failed || todaySales.failed) && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          No pudimos cargar todas tus ventas. Recarga la página.
        </p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {!onlySettled && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground">Ventas hoy</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xl font-bold tabular-nums break-words">{fmt(totalHoy)}</p>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground">Ventas del periodo</CardTitle>
          </CardHeader>
          <CardContent>
            {hidden ? (
              <p className="text-sm font-medium">Salen en tu liquidación{period.open ? ` del ${dayLabel(period.end)}` : ""}</p>
            ) : (
              <p className="text-xl font-bold tabular-nums break-words">{fmt(totalPeriodo)}</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground">Productos activos</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold">{products?.length ?? 0}</p>
          </CardContent>
        </Card>
        <Card className={lowStock.length > 0 ? "border-destructive" : ""}>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground">Stock bajo</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-xl font-bold ${lowStock.length > 0 ? "text-destructive" : ""}`}>
              {lowStock.length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alertas de stock bajo — detalle */}
      {lowStock.length > 0 && (
        <Card className="border-destructive/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-destructive">
              Productos por agotarse
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {lowStock.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-2">
                  <p className="text-sm font-medium">{p.name}</p>
                  <Badge variant="destructive" className="shrink-0">{p.stock_quantity} uds.</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {(showFee || showCommission) && (
        <Card className="bg-muted/40">
          <CardContent className="py-3 space-y-1.5 text-sm">
            {showCommission && (
              <div className="flex items-center justify-between gap-3">
                <p className="text-muted-foreground">Comisión de la tienda sobre tus ventas</p>
                <p className="font-semibold">{rateLabel(Number(brand!.commission_rate))}</p>
              </div>
            )}
            {showFee && (
              <div className="flex items-center justify-between gap-3">
                <p className="text-muted-foreground">Mensualidad (una vez al mes)</p>
                <p className="font-semibold tabular-nums">{fmt(Number(brand!.space_fee))}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex gap-3 flex-wrap">
        <Link href="/mi-cuenta" className={cn(buttonVariants({ variant: "cta" }), "h-11 px-4")}>
          Mi estado de cuenta
        </Link>
        <Link
          href={`/mis-ventas?from=${period.start}&to=${period.end}`}
          className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
        >
          Ver ventas del periodo
        </Link>
        <Link href="/mi-inventario" className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}>
          Ver inventario
        </Link>
      </div>
    </div>
  );
}
