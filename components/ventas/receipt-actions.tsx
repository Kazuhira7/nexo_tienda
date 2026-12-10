"use client";

import { MessageCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrintTicketButton } from "@/components/restaurante/print-ticket";
import { useMoney, useOrg } from "@/components/org-provider";
import { saleReceiptText, type SaleTicketItem } from "@/components/ventas/sale-ticket";

// Print on the thermal printer, or send the receipt as text by WhatsApp (the person picks the contact).
export default function ReceiptActions({ number, when, items, total, paymentLabel, footer, shipping = 0 }: {
  number: number; when: string; items: SaleTicketItem[]; total: number; paymentLabel: string; footer: string | null; shipping?: number;
}) {
  const fmt = useMoney();
  const { orgName } = useOrg();
  const text = saleReceiptText({ orgName, number, when, items, total, paymentLabel, fmt, footer, shipping });
  return (
    <div className="flex flex-wrap gap-2">
      <PrintTicketButton label="Imprimir recibo" className="h-11 flex-1 sm:flex-none" />
      <Button variant="outline" className="h-11 flex-1 gap-1.5 sm:flex-none"
        render={<a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" />}
        nativeButton={false}>
        <MessageCircleIcon className="size-4" /> Enviar por WhatsApp
      </Button>
    </div>
  );
}
