import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PrintButton from "@/components/reporte/print-button";
import { getMoney } from "@/lib/get-currency";
import { requireModule } from "@/lib/require-module";
import { cardCentsByBrand, fetchAllPages, getSettlementSettings, periodPaidLines } from "@/lib/settlement-server";
import { chargesCommission, chargesSpaceFee, computeSettlement, feeTakenFromSales, rateLabel, sumMoney } from "@/lib/settlement";
import { localPeriodRange, periodLabel, resolvePeriod } from "@/lib/dates";

const PAYMENT_LABELS: Record<string, string> = {
  cash: "Efectivo",
  pos: "POS / Tarjeta",
  transfer: "Transferencia",
  mixed: "Mixto",
  credit: "Fiado",
};

interface Props {
  params: Promise<{ brandId: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}

type Sale = { sale_number: number; payment_method: string; created_at: string; cancelled: boolean };

export default async function ReportePage({ params, searchParams }: Props) {
  await requireModule("brands");
  const fmt = await getMoney();
  const { brandId } = await params;
  const { from, to } = await searchParams;

  const supabase = await createClient();

  const { data: brand } = await supabase
    .from("brands")
    .select("id, name, contact_name, email, phone, space_fee, commission_rate, fee_day, fee_mode")
    .eq("id", brandId)
    .maybeSingle();

  if (!brand) notFound();

  // Periodo pedido o, sin él, el último que ya cerró; en días locales del negocio
  const settings = await getSettlementSettings();
  const { timezone, model, orgName } = settings;
  const period = resolvePeriod(settings.period, timezone, from, to, "last-ended");
  const range = localPeriodRange(period.start, period.end, timezone);

  const [items, { data: settlement }, paid] = await Promise.all([
    fetchAllPages((a, b) =>
      supabase
        .from("sale_items")
        .select(
          `id, quantity, unit_price, discount, line_total,
           products(code, name),
           sales!inner(sale_number, payment_method, created_at, cancelled)`
        )
        .eq("brand_id", brandId)
        .eq("sales.cancelled", false)
        .gte("sales.created_at", range.start)
        .lt("sales.created_at", range.end)
        .order("id")
        .range(a, b),
    ),
    supabase
      .from("settlements")
      .select("status, gross_sales, commission_rate, commission_amount, space_fee_amount, card_sales, card_fee_rate, card_fee_amount, net_payout")
      .eq("brand_id", brandId)
      .eq("period_start", period.start)
      .eq("period_end", period.end)
      .maybeSingle(),
    periodPaidLines(supabase, range),
  ]);

  const rows = items.rows.sort((a, b) =>
    (a.sales as Sale).created_at.localeCompare((b.sales as Sale).created_at));

  const totalVentas = sumMoney(rows.map((i) => i.line_total));
  const totalDesc = sumMoney(rows.map((i) => i.discount));
  const totalCantidad = rows.reduce((s, i) => s + i.quantity, 0);

  // Liquidación: la guardada (foto fija) o, si aún no se liquida, el cálculo con los datos de hoy
  const b = settlement
    ? {
        gross:      Number(settlement.gross_sales),
        rate:       Number(settlement.commission_rate),
        commission: Number(settlement.commission_amount),
        fee:        Number(settlement.space_fee_amount),
        cardFee:    Number(settlement.card_fee_amount ?? 0),
        cardSales:  Number(settlement.card_sales ?? 0),
        cardFeeRate: Number(settlement.card_fee_rate ?? 0),
        net:        Number(settlement.net_payout),
      }
    : computeSettlement({
        gross: totalVentas, model, commissionRate: Number(brand.commission_rate), spaceFee: Number(brand.space_fee),
        feeDue: feeTakenFromSales(period.start, period.end, brand.fee_day, brand.fee_mode),
        cardSales: (cardCentsByBrand(paid.lines)[brandId] ?? 0) / 100,
        cardFeeRate: settings.cardFeeRate,
      });
  const showCommission = settlement ? b.commission > 0 || b.rate > 0 : chargesCommission(model);
  const showFee = settlement ? b.fee > 0 : chargesSpaceFee(model) && b.fee > 0;
  const settlementNote = settlement
    ? settlement.status === "paid" ? "Liquidación pagada" : "Liquidación guardada, pendiente de pago"
    : period.open ? "Vista previa: el periodo sigue abierto" : "Vista previa: aún no se liquida";

  const kindLabel = period.kind === "mensual" ? "Reporte mensual de ventas" : "Reporte quincenal de ventas";
  const periodoLabel = periodLabel(period.start, period.end);

  const generadoEl = new Date().toLocaleDateString("es-NI", {
    day: "numeric", month: "long", year: "numeric", timeZone: timezone,
  });

  return (
    <>
      {/* Botón imprimir — oculto al imprimir */}
      <div className="no-print flex flex-wrap gap-3 mb-6 items-center">
        <PrintButton />
        <span className="text-sm text-muted-foreground">
          El PDF se guarda desde el diálogo de impresión del navegador.
        </span>
      </div>

      {/* Contenido del reporte: hoja blanca también en modo oscuro */}
      <div className="reporte-print max-w-3xl mx-auto bg-white text-gray-900 p-4 sm:p-8 rounded-lg border print:border-0 print:p-0 print:max-w-none">
        {/* Encabezado */}
        <div className="flex flex-wrap justify-between items-start gap-2 mb-8">
          <div className="min-w-0">
            <p className="text-2xl font-bold text-brand break-words">{orgName || "Tienda"}</p>
            <p className="text-xs text-gray-500 mt-0.5">Tienda colectiva</p>
          </div>
          <p className="text-sm text-gray-500">Generado el {generadoEl}</p>
        </div>

        {/* Info de la marca */}
        <div className="mb-6 pb-6 border-b">
          <h1 className="text-xl font-bold break-words">{brand.name}</h1>
          <p className="text-sm text-gray-600 mt-1">
            {kindLabel} · {periodoLabel}
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-1 mt-2 text-sm text-gray-500">
            {brand.contact_name && <span>Contacto: {brand.contact_name}</span>}
            {brand.phone && <span>Tel: {brand.phone}</span>}
            {brand.email && <span className="break-all">{brand.email}</span>}
          </div>
        </div>

        {/* Resumen */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-8">
          <div className="rounded-lg bg-gray-50 p-4 sm:text-center">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Total vendido</p>
            <p className="text-2xl font-bold mt-1 tabular-nums">{fmt(totalVentas)}</p>
          </div>
          <div className="rounded-lg bg-gray-50 p-4 sm:text-center">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Artículos vendidos</p>
            <p className="text-2xl font-bold mt-1">{totalCantidad}</p>
          </div>
          <div className="rounded-lg bg-gray-50 p-4 sm:text-center">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Descuentos</p>
            <p className="text-2xl font-bold mt-1 tabular-nums">{fmt(totalDesc)}</p>
          </div>
        </div>

        {items.failed && (
          <p className="no-print mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            No pudimos cargar todas las ventas. Recarga la página antes de imprimir.
          </p>
        )}

        {/* Tabla de ventas: en el teléfono se desliza dentro de la hoja */}
        <div className="-mx-4 mb-8 overflow-x-auto px-4 sm:mx-0 sm:px-0 print:overflow-visible">
          <table className="w-full min-w-[36rem] text-sm tabular-nums print:min-w-0">
            <thead>
              <tr className="border-b-2 border-gray-200 text-left">
                <th className="pb-2 pr-3 font-semibold text-gray-700">Fecha</th>
                <th className="pb-2 pr-3 font-semibold text-gray-700">Producto</th>
                <th className="pb-2 font-semibold text-gray-700 text-center">Cant.</th>
                <th className="pb-2 font-semibold text-gray-700 text-right">Precio</th>
                <th className="pb-2 font-semibold text-gray-700 text-right">Descuento</th>
                <th className="pb-2 font-semibold text-gray-700 text-center">Pago</th>
                <th className="pb-2 font-semibold text-gray-700 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {!rows.length && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-500">
                    Sin ventas en este periodo.
                  </td>
                </tr>
              )}
              {rows.map((item, idx) => {
                const sale = item.sales as Sale;
                const product = item.products as { code: string; name: string } | null;
                return (
                  <tr key={item.id} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                    <td className="py-2 pr-3 text-gray-500 whitespace-nowrap">
                      {new Date(sale.created_at).toLocaleDateString("es-NI", {
                        month: "short", day: "numeric", timeZone: timezone,
                      })}
                    </td>
                    <td className="py-2 pr-3">
                      <p className="font-medium">{product?.name ?? "—"}</p>
                      <p className="text-xs text-gray-500 font-mono">{product?.code}</p>
                    </td>
                    <td className="py-2 text-center">{item.quantity}</td>
                    <td className="py-2 text-right whitespace-nowrap">{fmt(item.unit_price)}</td>
                    <td className="py-2 text-right text-gray-500 whitespace-nowrap">
                      {item.discount > 0 ? `−${fmt(item.discount)}` : "—"}
                    </td>
                    <td className="py-2 text-center text-xs text-gray-500">
                      {PAYMENT_LABELS[sale.payment_method] ?? sale.payment_method}
                    </td>
                    <td className="py-2 text-right font-semibold whitespace-nowrap">
                      {fmt(item.line_total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-gray-200 font-bold">
                <td colSpan={2} className="pt-3">Total</td>
                <td className="pt-3 text-center">{totalCantidad}</td>
                <td></td>
                <td className="pt-3 text-right text-gray-500 whitespace-nowrap">
                  {totalDesc > 0 ? `−${fmt(totalDesc)}` : ""}
                </td>
                <td></td>
                <td className="pt-3 text-right text-lg whitespace-nowrap">{fmt(totalVentas)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Liquidación */}
        <div className="rounded-lg border border-gray-200 p-4 mb-6">
          <p className="font-medium">Liquidación · {periodoLabel}</p>
          <p className="text-xs text-gray-500 mt-0.5">{settlementNote}</p>
          <dl className="mt-3 space-y-1.5 text-sm tabular-nums">
            <div className="flex justify-between gap-3">
              <dt className="text-gray-600">Ventas</dt>
              <dd>{fmt(b.gross)}</dd>
            </div>
            {showCommission && (
              <div className="flex justify-between gap-3">
                <dt className="text-gray-600">Comisión ({rateLabel(b.rate)})</dt>
                <dd>−{fmt(b.commission)}</dd>
              </div>
            )}
            {b.cardFee > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-gray-600">Comisión POS ({rateLabel(b.cardFeeRate)} de {fmt(b.cardSales)} con tarjeta)</dt>
                <dd>−{fmt(b.cardFee)}</dd>
              </div>
            )}
            {showFee && (
              <div className="flex justify-between gap-3">
                <dt className="text-gray-600">Mensualidad</dt>
                <dd>−{fmt(b.fee)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3 border-t border-gray-200 pt-2 text-base font-bold">
              <dt>{b.net < 0 ? "La marca debe a la tienda" : "Neto a entregar a la marca"}</dt>
              <dd>{fmt(Math.abs(b.net))}</dd>
            </div>
          </dl>
          {settlement && Number(settlement.gross_sales) !== totalVentas && (
            <p className="text-xs text-gray-500 mt-2">
              Las ventas cambiaron después de liquidar: ahora suman {fmt(totalVentas)}.
              {settlement.status === "paid"
                ? " La liquidación pagada no cambia."
                : " Vuelve a liquidar antes de pagar."}
            </p>
          )}
        </div>

        {/* Pie */}
        <div className="text-xs text-gray-500 text-center pt-4 border-t">
          <p>{orgName || "Tienda"} · reporte de ventas de {brand.name}</p>
        </div>
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          header, nav, footer { display: none !important; }
          body { background: white; }
        }
      `}</style>
    </>
  );
}
