"use client";

import { PrinterIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PrintButton({ label = "Imprimir" }: { label?: string }) {
  return (
    <Button type="button" variant="cta" className="h-10 gap-2 px-5 font-semibold" onClick={() => window.print()}>
      <PrinterIcon className="size-4" /> {label}
    </Button>
  );
}
