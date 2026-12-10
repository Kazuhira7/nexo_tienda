import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import PeriodoSelector from "@/components/liquidaciones/periodo-selector";
import Arqueo from "@/components/cuadre/arqueo";
import CuadreExcelButton, { type CuadreExport } from "@/components/cuadre/cuadre-excel-button";
import { getMoney } from "@/lib/get-currency";
import { requireModule } from "@/lib/require-module";
import { getOrgContext } from "@/lib/org-context";
import { pageTitle } from "@/lib/brand";
import { getSettlementSettings, periodPaidLines } from "@/lib/settlement-server";
import { channelLabel, channelOf, channelShortLabel, sortChannels, toCents, type Channel } from "@/lib/payment-split";
import { chargesCommission, chargesSpaceFee, computeSettlement, feeTakenFromSales } from "@/lib/settlement";
import { localDateString, localPeriodRange, periodLabel, resolvePeriod } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const metadata = { title: pageTitle("Cuadre") };

/** Group of the customers' shipping in a collective's cuadre: it belongs to no brand. */
const SHIPPING_KEY = "__envios";

interface Props {
  searchParams: Promise<{ from?: string; to?: string }>;
}

interface Row {
  key:      string;
  label:    string;
  channels: number[];   // cents, aligned with `channels`
  gross:    number;     // cents
  cardFee:  number;     // money (settlement)
  commission: number;
  fee:      number;
  net:      number;
}

/**
 * Cuadre del periodo: where the money of the period's sales should be (cash, card, each transfer
 * account), per brand in a collective or per day in a store, with an arqueo against what was counted
 * and the same table in Excel with live formulas.
 */
export default async function CuadrePage({ searchParams }: Props) {
  await requireModule("pos");
  const fmt = await getMoney();
  const { modules } = await getOrgContext();
  const byBrand = modules.includes("brands");
  const settles = modules.includes("settlements");
  const settings = await getSettlementSettings();
  const { timezone, model, cardFeeRate, transferAccounts, orgName } = settings;
  const { from, to } = await searchParams;

  // A collective squares the fortnight that just closed; a store, the one in progress
  const period = resolvePeriod(settings.period, timezone, from, to, settles ? "last-ended" : "current");
  const range = localPeriodRange(period.start, period.end, timezone);

  const supabase = await createClient();
  const [paid, brandsRes, settledRes, abonosRes, shipOutRes] = await Promise.all([
    periodPaidLines(supabase, range),
    byBrand
      ? supabase.from("brands").select("id, name, active, space_fee, commission_rate, fee_day, fee_mode").order("name")
      : Promise.resolve({ data: [] as never[], error: null }),
    settles
      ? supabase.from("settlements").select("brand_id, commission_amount, card_fee_amount, space_fee_amount")
          .eq("period_start", period.start).eq("period_end", period.end)
      : Promise.resolve({ data: [] as never[], error: null }),
    modules.includes("customers")
      ? supabase.from("customer_payments").select("amount, method, account")
          .eq("cancelled", false).gte("created_at", range.start).lt("created_at", range.end).limit(5000)
      : Promise.resolve({ data: [] as { amount: number; method: string; account: string | null }[], error: null }),
    // Lo que la tienda pagó a transportistas en el periodo (Gastos → Envíos a clientes)
    supabase.from("expenses").select("amount, brand_id")
      .eq("category", "envios").gte("spent_on", period.start).lte("spent_on", period.end).limit(5000),
  ]);
  const loadFailed = paid.failed || !!brandsRes.error || !!settledRes.error || !!abonosRes.error || !!shipOutRes.error || !settings.loaded;
  // A settled brand keeps the deductions it was settled with, like in Liquidaciones
  const settledBy = new Map((settledRes.data ?? []).map((s) => [s.brand_id, s]));

  // Channels that appear, plus every configured account (so a zero column still shows)
  const seen = new Set<Channel>(["cash", "pos"]);
  for (const l of paid.lines) for (const ch of l.channels.keys()) seen.add(ch);
  for (const a of transferAccounts) seen.add(`transfer:${a}`);
  if (!transferAccounts.length) seen.add("transfer");
  const channels = sortChannels(seen, transferAccounts);
  const idx = new Map(channels.map((c, i) => [c, i]));

  // Group lines by brand (collective) or by local day (store)
  const groups = new Map<string, { label: string; channels: number[]; gross: number }>();
  const group = (key: string, label: string) => {
    let g = groups.get(key);
    if (!g) { g = { label, channels: channels.map(() => 0), gross: 0 }; groups.set(key, g); }
    return g;
  };
  const brands = brandsRes.data ?? [];
  const brandName = new Map(brands.map((b) => [b.id, b.name]));
  if (byBrand) for (const b of brands) if (b.active) group(b.id, b.name);
  const lineGroupLabel = (l: { brandId: string | null; shipping?: boolean }) =>
    l.shipping ? "Envíos de clientes" : l.brandId ? brandName.get(l.brandId) ?? "Marca eliminada" : "Sin marca";
  for (const l of paid.lines) {
    const key = byBrand ? (l.shipping ? SHIPPING_KEY : l.brandId ?? "") : localDateString(timezone, new Date(l.createdAt));
    const label = byBrand ? lineGroupLabel(l) : shortDay(key);
    const g = group(key, label);
    g.gross += l.cents;
    for (const [ch, c] of l.channels) g.channels[idx.get(ch)!] += c;
  }

  const rows: Row[] = [...groups.entries()]
    .map(([key, g]) => {
      const brand = brands.find((b) => b.id === key);
      const s = settles && brand
        ? computeSettlement({
            gross:          g.gross / 100,
            model,
            commissionRate: Number(brand.commission_rate),
            spaceFee:       Number(brand.space_fee),
            feeDue:         feeTakenFromSales(period.start, period.end, brand.fee_day, brand.fee_mode),
            cardSales:      g.channels[idx.get("pos")!] / 100,
            cardFeeRate,
          })
        : null;
      const saved = settledBy.get(key);
      const cardFee = saved ? Number(saved.card_fee_amount ?? 0) : s?.cardFee ?? 0;
      const commission = saved ? Number(saved.commission_amount) : s?.commission ?? 0;
      const fee = saved ? Number(saved.space_fee_amount) : s?.fee ?? 0;
      if (key === SHIPPING_KEY) return { key, label: g.label, channels: g.channels, gross: g.gross, cardFee: 0, commission: 0, fee: 0, net: 0 };
      const net = saved ? Math.round((g.gross / 100 - cardFee - commission - fee) * 100) / 100 : s?.net ?? g.gross / 100;
      return { key, label: g.label, channels: g.channels, gross: g.gross, cardFee, commission, fee, net };
    })
    .sort((a, b) => (byBrand ? a.label.localeCompare(b.label, "es") : a.key.localeCompare(b.key)));

  const colTotals = channels.map((_, i) => rows.reduce((s, r) => s + r.channels[i], 0));
  // Fiado collected in the period lands in the drawer or an account like a sale does
  const abonoCents = new Map<Channel, number>();
  for (const a of abonosRes.data ?? []) {
    const ch = channelOf(a.method, a.account);
    abonoCents.set(ch, (abonoCents.get(ch) ?? 0) + toCents(a.amount));
  }
  const grossTotal = rows.reduce((s, r) => s + r.gross, 0);
  const shipInCents = paid.lines.reduce((s, l) => s + (l.shipping ? l.cents : 0), 0);
  const shipOut = shipOutRes.data ?? [];
  const shipOutCents = shipOut.reduce((s, e) => s + toCents(e.amount), 0);
  const shipBrandCents = shipOut.reduce((s, e) => s + (e.brand_id ? toCents(e.amount) : 0), 0);
  const showCard = settles && rows.some((r) => r.cardFee > 0);
  const showCommission = settles && chargesCommission(model) && rows.some((r) => r.commission > 0);
  const showFee = settles && chargesSpaceFee(model) && rows.some((r) => r.fee > 0);
  const money = (cents: number) => fmt(cents / 100);
  const sum = (f: (r: Row) => number) => rows.reduce((s, r) => s + f(r), 0);

  const exportData: CuadreExport = {
    fileName: `cuadre ${period.start} a ${period.end}.xlsx`,
    title:    `${orgName} · Cuadre del ${periodLabel(period.start, period.end)}`,
    rowHeader: byBrand ? "Marca" : "Día",
    channels: channels.map(channelLabel),
    rows: rows.map((r) => ({
      label: r.label, channels: r.channels.map((c) => c / 100),
      ...(settles ? { cardFee: r.cardFee, commission: r.commission, fee: r.fee } : {}),
    })),
    deductions: { cardFee: showCard, commission: showCommission, fee: showFee },
    lines: paid.lines.map((l) => ({
      date:     localDateString(timezone, new Date(l.createdAt)),
      sale:     l.saleNumber,
      brand:    byBrand ? lineGroupLabel(l) : null,
      product:  l.product,
      quantity: l.quantity,
      total:    l.cents / 100,
      channels: channels.map((c) => (l.channels.get(c) ?? 0) / 100),
    })),
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Cuadre</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {money(grossTotal - shipInCents)} vendido en {paid.saleCount} {paid.saleCount === 1 ? "venta" : "ventas"}
            {shipInCents > 0 && ` + ${money(shipInCents)} de envíos`}
            {period.open && " · periodo en curso"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PeriodoSelector value={{ start: period.start, end: period.end }} options={period.options}
            prev={period.prev} next={period.next} />
          {!loadFailed && <CuadreExcelButton data={exportData} />}
        </div>
      </div>

      {loadFailed ? (
        <Card>
          <CardContent className="py-6">
            <p className="font-medium">No pudimos cargar el cuadre.</p>
            <p className="mt-1 text-sm text-muted-foreground">Revisa tu conexión y recarga la página.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Where the money should be, and what was counted */}
          <Arqueo
            periodKey={`${period.start}_${period.end}`}
            items={sortChannels([...channels, ...abonoCents.keys()], transferAccounts).map((c) => {
              const i = channels.indexOf(c);
              const abonos = (abonoCents.get(c) ?? 0) / 100;
              return { channel: c, label: channelLabel(c), expected: (i >= 0 ? colTotals[i] : 0) / 100 + abonos, abonos };
            })}
          />

          {(shipInCents > 0 || shipOutCents > 0) && (
            <p className="rounded-lg border bg-card px-4 py-3 text-sm">
              <span className="font-medium">Envíos:</span> los clientes pagaron {money(shipInCents)} y pagaste{" "}
              {money(shipOutCents)} a transportistas
              {shipBrandCents > 0 && ` (${money(shipBrandCents)} a cuenta de marcas)`}.{" "}
              {shipInCents + shipBrandCents - shipOutCents === 0
                ? "Cuadran."
                : shipInCents + shipBrandCents > shipOutCents
                  ? `Quedan ${money(shipInCents + shipBrandCents - shipOutCents)} por pagar a transportistas.`
                  : `Pagaste ${money(shipOutCents - shipInCents - shipBrandCents)} más de lo que cobraste: revisa que cada envío se haya cobrado.`}{" "}
              <Link href="/gastos" className="font-medium text-primary underline-offset-4 hover:underline">Anotar un envío pagado</Link>
            </p>
          )}

          {paid.legacyMixed > 0 && (
            <p className="rounded-lg border bg-muted/50 px-4 py-3 text-sm">
              {paid.legacyMixed === 1 ? "Una venta se registró" : `${paid.legacyMixed} ventas se registraron`} como «Mixto»
              antes de que se pudiera dividir el pago. Aparecen en la columna «Mixto»: revísalas y cuádralas a mano.
            </p>
          )}
          {!transferAccounts.length && (
            <p className="text-sm text-muted-foreground">
              ¿Te transfieren a cuentas de distintas personas? Agrégalas en{" "}
              <Link href="/configuracion/cobros" className="font-medium text-primary underline-offset-4 hover:underline">Configuración → Cobros</Link>{" "}
              y aquí verás cuánto entró a cada una.
            </p>
          )}

          {rows.length === 0 ? (
            <Card>
              <CardContent className="py-6">
                <p className="font-medium">Sin ventas en este periodo.</p>
                <p className="mt-1 text-sm text-muted-foreground">Cuando vendas, aquí ves cuánto entró por cada forma de pago.</p>
                <Link href="/ventas/nueva" className={cn(buttonVariants({ variant: "outline" }), "mt-4 h-11 px-4")}>Ir a vender</Link>
              </CardContent>
            </Card>
          ) : (
            <section aria-labelledby="cuadre-tabla" className="space-y-2">
              <h2 id="cuadre-tabla" className="text-base font-semibold">
                {byBrand ? "Por marca" : "Por día"}
              </h2>
              <div className="overflow-x-auto rounded-xl border bg-card">
                <table className="w-full min-w-max text-sm tabular-nums">
                  <thead className="bg-muted/60 text-xs text-muted-foreground">
                    <tr>
                      <th scope="col" className="sticky left-0 z-10 bg-muted px-3 py-2.5 text-left font-semibold">{byBrand ? "Marca" : "Día"}</th>
                      {channels.map((c) => <th key={c} scope="col" className="px-3 py-2.5 text-right font-semibold">{channelShortLabel(c)}</th>)}
                      <th scope="col" className="px-3 py-2.5 text-right font-semibold text-foreground">Total vendido</th>
                      {showCard && <th scope="col" className="px-3 py-2.5 text-right font-semibold">Comisión POS</th>}
                      {showCommission && <th scope="col" className="px-3 py-2.5 text-right font-semibold">Comisión</th>}
                      {showFee && <th scope="col" className="px-3 py-2.5 text-right font-semibold">Mensualidad</th>}
                      {settles && <th scope="col" className="sticky right-0 z-10 border-l bg-muted px-3 py-2.5 text-right font-semibold text-foreground">Le entregas</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map((r) => (
                      <tr key={r.key} className={r.gross === 0 ? "text-muted-foreground" : undefined}>
                        <th scope="row" className="sticky left-0 z-10 max-w-44 truncate bg-card px-3 py-2 text-left font-medium">
                          {byBrand && r.key && r.key !== SHIPPING_KEY ? (
                            <Link href={`/reporte/${r.key}?from=${period.start}&to=${period.end}`} className="hover:underline">{r.label}</Link>
                          ) : r.label}
                        </th>
                        {r.channels.map((c, i) => <td key={i} className="px-3 py-2 text-right">{c ? money(c) : "—"}</td>)}
                        <td className="px-3 py-2 text-right font-semibold text-foreground">{money(r.gross)}</td>
                        {showCard && <td className="px-3 py-2 text-right">{r.cardFee ? `−${fmt(r.cardFee)}` : "—"}</td>}
                        {showCommission && <td className="px-3 py-2 text-right">{r.commission ? `−${fmt(r.commission)}` : "—"}</td>}
                        {showFee && <td className="px-3 py-2 text-right">{r.fee ? `−${fmt(r.fee)}` : "—"}</td>}
                        {settles && (
                          <td className={cn("sticky right-0 z-10 border-l bg-card px-3 py-2 text-right font-semibold", r.net < 0 ? "text-amber-700 dark:text-amber-400" : "text-foreground")}>
                            {r.net < 0 ? `Debe ${fmt(-r.net)}` : fmt(r.net)}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 bg-muted/40 font-semibold">
                    <tr>
                      <th scope="row" className="sticky left-0 z-10 bg-muted px-3 py-2.5 text-left">Total</th>
                      {colTotals.map((c, i) => <td key={i} className="px-3 py-2.5 text-right">{money(c)}</td>)}
                      <td className="px-3 py-2.5 text-right">{money(grossTotal)}</td>
                      {showCard && <td className="px-3 py-2.5 text-right">−{fmt(sum((r) => r.cardFee))}</td>}
                      {showCommission && <td className="px-3 py-2.5 text-right">−{fmt(sum((r) => r.commission))}</td>}
                      {showFee && <td className="px-3 py-2.5 text-right">−{fmt(sum((r) => r.fee))}</td>}
                      {settles && <td className="sticky right-0 z-10 border-l bg-muted px-3 py-2.5 text-right">{fmt(sum((r) => Math.max(r.net, 0)))}</td>}
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p className="text-xs text-muted-foreground">
                {byBrand
                  ? "Si una venta lleva productos de varias marcas y se pagó de dos formas, cada marca recibe su parte proporcional de cada pago."
                  : "Cada día suma lo cobrado en ventas, sin el fondo de caja."}
                {settles && " «Le entregas» usa las mismas reglas que Liquidaciones."}
                {showCard && ` La comisión POS (${cardFeeRate} %) se cobra solo sobre lo vendido con tarjeta.`}
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}

/** "mié., 3 dic." for a YYYY-MM-DD day. */
function shortDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("es-NI", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}
