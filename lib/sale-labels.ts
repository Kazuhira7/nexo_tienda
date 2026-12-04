// Payment method names for receipts and messages. Plain data (no "use client"), so server pages can read it.
export const SALE_METHOD_LABEL: Record<string, string> = {
  cash: "Efectivo", pos: "Tarjeta (POS)", transfer: "Transferencia", mixed: "Mixto", credit: "Fiado",
};
