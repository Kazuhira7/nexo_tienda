import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import PeriodoSelector from "@/components/liquidaciones/periodo-selector";
import { getMoney } from "@/lib/get-currency";
import { brandPortalSales, getSettlementSettings } from "@/lib/settlement-server";
import { rateLabel, sumMoney } from "@/lib/settlement";
import { dayLabel, localPeriodRange, resolvePeriod } from "@/lib/dates";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

const PAYMENT_LABELS: Record<string, string> = {
  cash: "Efectivo", pos: "POS", transfer: "Transferencia", mixed: "Mixto", credit: "Fiado",
};

interface Props {
  searchParams: Promise<{ from?: string; to?: string }>;
}

export default async function MisVentasPage({ searchParams }: Props) {
  const fmt = await getMoney();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("brand_id")
    .eq("id", user!.id)
    .single();

  const brandId = profile?.brand_id;
  if (!brandId) return <p className="text-muted-foreground">Tu usuario no tiene una marca asignada. Pídele a la dueña que la revise.</p>;

  const { from, to } = await searchParams;
  const settings = await getSettlementSettings();
  const { timezone } = settings;
  const period = resolvePeriod(settings.period, timezone, from, to, "current");
  const range = localPeriodRange(period.start, period.end, timezone);

  // This period's non-cancelled sales of the brand (brands can't read sales directly)
  const [sales, { data: settlement }] = await Promise.all([
    brandPortalSales(supabase, range),
    supabase
      .from("settlements")
      .select("status, gross_sales, commission_rate, commission_amount, space_fee_amount, card_fee_rate, card_fee_amount, net_payout")
      .eq("brand_id", brandId)
      .eq("period_start", period.start)
      .eq("period_end", period.end)
      .maybeSingle(),
  ]);
  const rows = sales.rows;
  // «Solo en su liquidación»: the sales of a period appear once the store settles it
  const hidden = settings.brandSalesVisibility === "settlement" && !settlement;

  const totalPeriodo = sumMoney(rows.map((i) => i.line_total));
  const totalDesc    = sumMoney(rows.map((i) => i.discount));
  const totalCant    = rows.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mis ventas</h1>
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

      {sales.failed && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          No pudimos cargar todas tus ventas. Recarga la página.
        </p>
      )}

      {hidden ? (
        <div className="rounded-lg border bg-card px-4 py-6">
          <p className="font-medium">Tus ventas de este periodo salen en tu liquidación.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {period.open
              ? `La tienda liquida después del ${dayLabel(period.end)}. Ese día ves cada venta, lo vendido y lo que te toca.`
              : "La tienda todavía no liquida este periodo. Apenas lo haga, aquí ves cada venta y lo que te toca."}
          </p>
        </div>
      ) : (<>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[
          { label: "Total vendido",       value: `${fmt(totalPeriodo)}` },
          { label: "Artículos vendidos",  value: totalCant },
          { label: "Descuentos",          value: `${fmt(totalDesc)}` },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-lg border bg-card p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold mt-1 tabular-nums break-words">{value}</p>
          </div>
        ))}
      </div>

      {settlement && (
        <div className="rounded-lg border bg-card px-4 py-3 text-sm">
          <p className="font-medium">
            Liquidación de este periodo · {settlement.status === "paid" ? "pagada" : "por pagarte"}
          </p>
          <p className="mt-0.5 text-muted-foreground tabular-nums">
            Ventas {fmt(settlement.gross_sales)}
            {Number(settlement.commission_amount) > 0 &&
              ` · comisión ${fmt(settlement.commission_amount)} (${rateLabel(Number(settlement.commission_rate))})`}
            {Number(settlement.card_fee_amount ?? 0) > 0 &&
              ` · comisión POS ${fmt(settlement.card_fee_amount)} (${rateLabel(Number(settlement.card_fee_rate))})`}
            {Number(settlement.space_fee_amount) > 0 && ` · mensualidad ${fmt(settlement.space_fee_amount)}`}
            {Number(settlement.net_payout) < 0
              ? ` · le debes a la tienda ${fmt(-settlement.net_payout)}`
              : ` · neto ${fmt(settlement.net_payout)}`}
          </p>
        </div>
      )}

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#Venta</TableHead>
              <TableHead>Producto</TableHead>
              <TableHead className="text-right">Cant.</TableHead>
              <TableHead className="text-right">Precio</TableHead>
              <TableHead className="text-right hidden sm:table-cell">Dto.</TableHead>
              <TableHead className="text-center hidden sm:table-cell">Pago</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-10 whitespace-normal">
                  {period.open
                    ? "Aún no hay ventas en este periodo. Cada venta de tus productos aparece aquí."
                    : "No hubo ventas en este periodo."}
                </TableCell>
              </TableRow>
            )}
            {rows.map((item) => {
              return (
                <TableRow key={item.sale_item_id}>
                  <TableCell className="font-mono text-sm">
                    <div>
                      <span>#{item.sale_number}</span>
                      <p className="text-xs text-muted-foreground">
                        {new Date(item.created_at).toLocaleDateString("es-NI", { month: "short", day: "numeric", timeZone: timezone })}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{item.product_name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground font-mono">{item.product_code}</p>
                  </TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">{fmt(Number(item.unit_price))}</TableCell>
                  <TableCell className="text-right hidden sm:table-cell text-muted-foreground">
                    {Number(item.discount) > 0 ? `−${fmt(Number(item.discount))}` : "—"}
                  </TableCell>
                  <TableCell className="text-center hidden sm:table-cell">
                    <Badge variant="outline">{PAYMENT_LABELS[item.payment_method] ?? item.payment_method}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold">{fmt(Number(item.line_total))}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      </>)}
    </div>
  );
}
