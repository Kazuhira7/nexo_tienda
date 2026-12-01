"use client";

import { PrinterIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

// 80 / 58 mm thermal ticket printing from the browser (window.print + @media print).
// Only the element with [data-print-ticket] is printed, and the 80 mm @page rule
// is injected just for this print so other printable pages (A4 receipts) are unaffected.

export function printTicket() {
  // Paper width chosen in /configuracion/marca (data-paper on the ticket): 80 mm or 58 mm rolls
  const paper = document.querySelector<HTMLElement>("[data-print-ticket]")?.dataset.paper === "58" ? 58 : 80;
  const style = document.createElement("style");
  style.textContent = `@page { size: ${paper}mm auto; margin: ${paper === 58 ? 2 : 3}mm; }`;
  document.head.appendChild(style);
  document.body.classList.add("printing-ticket");
  const cleanup = () => {
    document.body.classList.remove("printing-ticket");
    style.remove();
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  window.print();
}

export function PrintTicketButton({ label = "Imprimir", className }: { label?: string; className?: string }) {
  return (
    <Button type="button" variant="outline" className={`gap-1.5 ${className ?? ""}`} onClick={printTicket}>
      <PrinterIcon className="size-4" /> {label}
    </Button>
  );
}
