"use client";

// Sale receipt for stores and collectives, laid out for a thermal printer (80 or 58 mm; readable on screen).
// Uses the same business settings as the restaurant ticket (/configuracion/marca): logo, header, slogan,
// address, phone, RUC, social, footer, paper width and the QR to the business's public page.
import { useSyncExternalStore } from "react";
import { useMoney, useOrg } from "@/components/org-provider";
import { QrCode } from "@/components/qr-code";
import type { TicketInfo } from "@/lib/org-context";

export interface SaleTicketItem {
  name:       string;
  code:       string | null;
  brand:      string | null;
  quantity:   number;
  unitPrice:  number;
  discount:   number;
  lineTotal:  number;
}


interface Props {
  number:        number;
  /** ISO date of the sale (shown in the business's time zone). */
  createdAt:     string;
  timezone:      string;
  items:         SaleTicketItem[];
  subtotal:      number;
  discount:      number;
  /** Envío que pagó el cliente (no es venta de ninguna marca). */
  shipping?:     number;
  total:         number;
  /** "Efectivo", or each part of a split payment ("Efectivo C$300.00 + Tarjeta C$200.00"). */
  paymentLabel:  string;
  customerName?: string | null;
  cancelled?:    boolean;
  business:      TicketInfo;
  /** Collectives print each line's brand. */
  showBrands?:   boolean;
}

export default function SaleTicket({
  number, createdAt, timezone, items, subtotal, discount, shipping = 0, total, paymentLabel, customerName, cancelled, business, showBrands,
}: Props) {
  const fmt = useMoney();
  const { orgName } = useOrg();
  const narrow = business.paper === 58;
  const when = new Date(createdAt).toLocaleString("es-NI", { dateStyle: "short", timeStyle: "short", timeZone: timezone });
  // The page's address is only known in the browser
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => null);
  const pageUrl = business.menuPath && origin ? origin + business.menuPath : null;

  return (
    <div data-print-ticket data-paper={narrow ? "58" : "80"}
      className={`rounded-xl border bg-white p-4 font-mono leading-snug text-neutral-900 ${narrow ? "mx-auto max-w-[230px] text-[11px]" : "text-[13px]"}`}>
      <div className="space-y-0.5 text-center">
        {business.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- printed as-is; grayscale for thermal paper
          <img src={business.logoUrl} alt="" className="mx-auto mb-1.5 max-h-16 max-w-[60%] object-contain grayscale contrast-125" />
        )}
        {business.header && <p className="text-xs">{business.header}</p>}
        <p className="text-base font-bold">{orgName}</p>
        {business.slogan && <p className="text-xs italic">{business.slogan}</p>}
        {business.address && <p className="text-xs">{business.address}</p>}
        {(business.phone || business.taxId) && (
          <p className="text-xs">
            {business.phone && `Tel. ${business.phone}`}
            {business.phone && business.taxId && " · "}
            {business.taxId && `RUC ${business.taxId}`}
          </p>
        )}
        <p className="pt-1">RECIBO DE VENTA</p>
        <p>No. {number}</p>
        <p className="text-neutral-600">{when}</p>
        {cancelled && <p className="mt-1 inline-block border border-neutral-900 px-2 font-bold">VENTA ANULADA</p>}
      </div>

      <div className="my-3 border-t border-dashed border-neutral-400" />

      <div className="space-y-1.5">
        {items.map((i, k) => (
          <div key={k}>
            <div className="flex justify-between gap-2">
              <span className="break-words">{i.quantity} {i.name}</span>
              <span className="shrink-0">{fmt(i.lineTotal)}</span>
            </div>
            <p className="pl-3 text-xs text-neutral-600">
              {[i.code, showBrands && i.brand, i.quantity > 1 && `${fmt(i.unitPrice)} c/u`, i.discount > 0 && `desc. ${fmt(i.discount)}`]
                .filter(Boolean).join(" · ")}
            </p>
          </div>
        ))}
      </div>

      <div className="my-3 border-t border-dashed border-neutral-400" />

      <div className="space-y-0.5">
        <Row label="Subtotal" value={fmt(subtotal)} />
        {discount > 0 && <Row label="Descuento" value={`-${fmt(discount)}`} />}
        {shipping > 0 && <Row label="Envío" value={fmt(shipping)} />}
        <Row label="TOTAL" value={fmt(total)} bold />
        <Row label="Pago" value={paymentLabel} />
        {customerName && <Row label="Cliente" value={customerName} />}
      </div>

      <div className="my-3 border-t border-dashed border-neutral-400" />
      <p className="text-center">{business.footer || "Gracias por su compra"}</p>
      {business.social && <p className="text-center text-xs">{business.social}</p>}
      {pageUrl && (
        <div className="mt-2 flex flex-col items-center gap-1">
          <QrCode value={pageUrl} className="size-24" title="Código QR del catálogo" />
          <p className="text-[10px]">Escanea para ver nuestros productos</p>
        </div>
      )}
    </div>
  );
}

const noSubscribe = () => () => {};

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-2 ${bold ? "font-bold" : ""}`}>
      <span>{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

/** Plain-text receipt for WhatsApp (no emojis). */
export function saleReceiptText(p: {
  orgName: string; number: number; when: string; items: SaleTicketItem[]; total: number; paymentLabel: string;
  fmt: (n: number) => string; footer?: string | null; shipping?: number;
}): string {
  return [
    `${p.orgName}`,
    `Recibo de venta No. ${p.number} · ${p.when}`,
    "",
    ...p.items.map((i) => `${i.quantity} ${i.name} — ${p.fmt(i.lineTotal)}`),
    ...(p.shipping && p.shipping > 0 ? [`Envío — ${p.fmt(p.shipping)}`] : []),
    "",
    `Total: ${p.fmt(p.total)}`,
    `Pago: ${p.paymentLabel}`,
    "",
    p.footer || "Gracias por su compra",
  ].join("\n");
}
