"use client";

// The day's closure on a thermal ticket (80 / 58 mm), printed with the same helper as receipts.
import { useMoney } from "@/components/org-provider";
import { PrintTicketButton } from "@/components/restaurante/print-ticket";

export interface ClosureTicketData {
  business:     string;
  dateLabel:    string;
  opening:      number;
  cashSales:    number;
  cashAbonos:   number;
  cashExpenses: number;
  expected:     number;
  countedNio:   number;
  countedUsd:   number;
  rate:         number | null;
  counted:      number;
  difference:   number;
  pos:          number;
  transfer:     number;
  credit:       number;
  notes:        string | null;
}

export default function ClosureTicket({ data, paper }: { data: ClosureTicketData; paper: 58 | 80 }) {
  const fmt = useMoney();
  const row = (label: string, value: string, strong = false) => (
    <div className={`flex justify-between gap-2 ${strong ? "font-bold" : ""}`}><span>{label}</span><span>{value}</span></div>
  );
  return (
    <>
      <PrintTicketButton label="Imprimir cierre" className="h-11" />
      <div data-print-ticket data-paper={paper} aria-hidden className="hidden print:block">
        <p className="text-center font-bold">{data.business}</p>
        <p className="text-center">Cierre de caja · {data.dateLabel}</p>
        <hr className="my-1 border-dashed border-black" />
        {row("Fondo inicial", fmt(data.opening))}
        {row("Ventas en efectivo", fmt(data.cashSales))}
        {data.cashAbonos > 0 && row("Abonos en efectivo", fmt(data.cashAbonos))}
        {data.cashExpenses > 0 && row("Gastos de la caja", `−${fmt(data.cashExpenses)}`)}
        {row("Debe haber", fmt(data.expected), true)}
        <hr className="my-1 border-dashed border-black" />
        {row("Córdobas contados", fmt(data.countedNio))}
        {data.countedUsd > 0 && row(`Dólares (${data.countedUsd} × ${data.rate ?? 0})`, fmt(data.counted - data.countedNio))}
        {row("Total contado", fmt(data.counted), true)}
        {row(
          data.difference === 0 ? "Caja cuadrada" : data.difference > 0 ? "Sobrante" : "Faltante",
          data.difference === 0 ? "" : fmt(Math.abs(data.difference)), true,
        )}
        <hr className="my-1 border-dashed border-black" />
        {row("Tarjeta (POS)", fmt(data.pos))}
        {row("Transferencias", fmt(data.transfer))}
        {data.credit > 0 && row("Fiado (por cobrar)", fmt(data.credit))}
        {data.notes && <p className="mt-1">Nota: {data.notes}</p>}
        <p className="mt-4 text-center">Firma: ____________________</p>
      </div>
    </>
  );
}
