import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeftIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import SaleTicket, { type SaleTicketItem } from "@/components/ventas/sale-ticket";
import { SALE_METHOD_LABEL } from "@/lib/sale-labels";
import { paymentSummary, type PayMethod } from "@/lib/pos-payment";
import { getMoney } from "@/lib/get-currency";
import ReceiptActions from "@/components/ventas/receipt-actions";

interface Props {
  params: Promise<{ saleId: string }>;
}

// Receipt of a store or collective sale: the thermal ticket with the business's own settings
// (logo, header, address, RUC, footer, paper width, QR), ready to print or send by WhatsApp.
export default async function ReciboPage({ params }: Props) {
  const { saleId } = await params;
  const { timezone, ticket, modules } = await getOrgContext();
  const fmt = await getMoney();
  const supabase = await createClient();

  const { data: sale } = await supabase
    .from("sales")
    .select(`id, sale_number, created_at, subtotal, discount_total, shipping, total, payment_method, cancelled, credit_due, customers(name),
      sale_items(quantity, unit_price, discount, line_total, products(name, code), brands(name)),
      sale_payments(method, amount, account)`)
    .eq("id", saleId)
    .maybeSingle();

  if (!sale) notFound();

  type Line = {
    quantity: number; unit_price: number; discount: number; line_total: number;
    products: { name: string; code: string } | null; brands: { name: string } | null;
  };
  const items: SaleTicketItem[] = ((sale.sale_items as Line[] | null) ?? []).map((l) => ({
    name:      l.products?.name ?? "Producto",
    code:      l.products?.code ?? null,
    brand:     l.brands?.name ?? null,
    quantity:  Number(l.quantity),
    unitPrice: Number(l.unit_price),
    discount:  Number(l.discount), // already the whole line's discount (POS stores it per line)
    lineTotal: Number(l.line_total),
  }));
  const customerName = (sale.customers as { name: string } | null)?.name ?? null;
  const when = new Date(sale.created_at).toLocaleString("es-NI", { dateStyle: "short", timeStyle: "short", timeZone: timezone });
  // Split payments read "Efectivo C$300.00 + Transferencia · Maikel C$200.00"; older sales, their method
  const pays = (sale.sale_payments as { method: PayMethod; amount: number; account: string | null }[] | null) ?? [];
  const paymentLabel = pays.length
    ? paymentSummary(pays.map((p) => ({ method: p.method, amount: Number(p.amount), account: p.account })), fmt)
    : SALE_METHOD_LABEL[sale.payment_method] ?? sale.payment_method;
  // Fiado: the receipt says until when the customer has to pay
  const dueLabel = sale.credit_due
    ? new Date(`${sale.credit_due}T12:00:00Z`).toLocaleDateString("es-NI", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : null;
  const paymentText = dueLabel ? `${paymentLabel} · vence el ${dueLabel}` : paymentLabel;

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/ventas" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeftIcon className="size-4" /> Ventas
        </Link>
        {!sale.cancelled && (
          <ReceiptActions number={sale.sale_number} when={when} items={items} total={Number(sale.total)}
            paymentLabel={paymentText} footer={ticket.footer} shipping={Number(sale.shipping ?? 0)} />
        )}
      </div>

      <SaleTicket
        number={sale.sale_number}
        createdAt={sale.created_at}
        timezone={timezone}
        items={items}
        subtotal={Number(sale.subtotal)}
        discount={Number(sale.discount_total)}
        shipping={Number(sale.shipping ?? 0)}
        total={Number(sale.total)}
        paymentLabel={paymentText}
        customerName={customerName}
        cancelled={sale.cancelled}
        business={ticket}
        showBrands={modules.includes("brands")}
      />

      <p className="text-center text-xs text-muted-foreground print:hidden">
        El formato (58 u 80 mm), el logo y los datos del recibo se cambian en Configuración → Marca y ticket.
      </p>
    </div>
  );
}
