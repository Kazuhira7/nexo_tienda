"use client";

import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface EditableLine {
  key:         string;
  id?:         string;
  product_id:  string | null;
  code:        string;
  name:        string;
  price:       string;
  quantity:    string;
  /** Review: what the brand sent, to point out what the store is changing. */
  orig?:       { code: string; name: string; price: number; quantity: number };
}

interface Props {
  line:     EditableLine;
  index:    number;
  /** Stock today, when the line adds pieces of an existing product. */
  stock?:   number;
  fmt:      (n: number) => string;
  onChange: (patch: Partial<EditableLine>) => void;
  onRemove: () => void;
}

/** One product of a delivery: code, name, price and pieces. In review, flags what differs from what the brand sent. */
export default function DeliveryLineCard({ line, index, stock, fmt, onChange, onRemove }: Props) {
  const id = `line-${line.key}`;
  const o = line.orig;
  const was = (changed: boolean, text: string) =>
    changed ? <p className="text-xs text-amber-800 dark:text-amber-300">La marca puso: {text}</p> : null;

  return (
    <li className="rounded-xl border bg-card p-3 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold">Producto {index + 1}</p>
          <p className="text-xs text-muted-foreground">
            {line.product_id
              ? `Más piezas de un producto que ya está en la tienda${stock !== undefined ? ` · hay ${stock}` : ""}`
              : "Producto nuevo"}
          </p>
        </div>
        <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0" onClick={onRemove}
          aria-label={`Quitar ${line.name.trim() || `producto ${index + 1}`}`}>
          <XIcon className="size-4" aria-hidden />
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="space-y-1">
          <Label htmlFor={`${id}-code`}>Código</Label>
          <Input id={`${id}-code`} value={line.code} maxLength={60} autoComplete="off" className="h-11 font-mono"
            onChange={(e) => onChange({ code: e.target.value })} />
          {was(!!o && o.code !== line.code.trim(), o?.code ?? "")}
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${id}-name`}>Nombre</Label>
          <Input id={`${id}-name`} value={line.name} maxLength={120} className="h-11"
            onChange={(e) => onChange({ name: e.target.value })} />
          {was(!!o && o.name !== line.name.trim(), o?.name ?? "")}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor={`${id}-price`}>Precio de venta</Label>
          <Input id={`${id}-price`} value={line.price} inputMode="decimal" placeholder="0.00" className="h-11 tabular-nums"
            onChange={(e) => onChange({ price: e.target.value })} />
          {was(!!o && o.price !== Number(line.price), fmt(o?.price ?? 0))}
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${id}-qty`}>Piezas</Label>
          <Input id={`${id}-qty`} value={line.quantity} inputMode="numeric" placeholder="0" className="h-11 tabular-nums"
            onChange={(e) => onChange({ quantity: e.target.value.replace(/\D/g, "") })} />
          {was(!!o && o.quantity !== Number(line.quantity), String(o?.quantity ?? ""))}
        </div>
      </div>
    </li>
  );
}
