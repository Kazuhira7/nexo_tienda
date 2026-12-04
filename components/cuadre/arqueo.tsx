"use client";

// Arqueo: for each place the money should be (cash drawer, card terminal, each transfer account),
// what the system expects and what the person counted or sees in the bank, with the difference.
// The counted amounts stay on this device only (a convenience while squaring; nothing is saved).
import { useEffect, useState } from "react";
import { BanknoteIcon, CreditCardIcon, ArrowLeftRightIcon, ShuffleIcon, HandCoinsIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useMoney } from "@/components/org-provider";
import { cn } from "@/lib/utils";

/** expected includes `abonos`: fiado collected in the period, which lands in the same drawer or account. */
interface Item { channel: string; label: string; expected: number; abonos?: number }

const iconFor = (ch: string) =>
  ch === "cash" ? BanknoteIcon : ch === "pos" ? CreditCardIcon : ch === "mixed" ? ShuffleIcon : ch === "credit" ? HandCoinsIcon : ArrowLeftRightIcon;

const hintFor = (ch: string) =>
  ch === "cash" ? "Lo que debe haber en caja por ventas (sin el fondo)"
  : ch === "pos" ? "Lo cobrado en la terminal, antes de la comisión del banco"
  : ch === "mixed" ? "Ventas viejas sin desglose: cuádralas a mano"
  : ch === "credit" ? "Se vendió fiado: no hay dinero que contar. Se cobra en Créditos"
  : "Lo que debe haber entrado a esta cuenta";

export default function Arqueo({ items, periodKey }: { items: Item[]; periodKey: string }) {
  const fmt = useMoney();
  const storageKey = `ventti-arqueo:${periodKey}`;
  const [counted, setCounted] = useState<Record<string, string>>({});

  // Restore what was typed on this device for this period
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from the browser
      setCounted(raw ? JSON.parse(raw) : {});
    } catch { setCounted({}); }
  }, [storageKey]);

  function set(ch: string, value: string) {
    const next = { ...counted, [ch]: value };
    setCounted(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* private mode: still works on screen */ }
  }

  // Fiado is sold but not collected: it is not money anywhere yet
  const total = items.reduce((s, i) => s + (i.channel === "credit" ? 0 : i.expected), 0);

  return (
    <section aria-labelledby="arqueo-title" className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="arqueo-title" className="text-base font-semibold">Dónde debe estar el dinero</h2>
        <p className="text-sm text-muted-foreground">Total {fmt(total)}</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => {
          const Icon = iconFor(it.channel);
          const raw = counted[it.channel] ?? "";
          const n = Number(raw.replace(",", "."));
          const has = raw.trim() !== "" && Number.isFinite(n);
          const diff = has ? Math.round((n - it.expected) * 100) / 100 : 0;
          const id = `arqueo-${it.channel}`;
          return (
            <div key={it.channel} className="space-y-2 rounded-xl border bg-card p-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden /> {it.label}
              </div>
              <p className="text-2xl font-bold tabular-nums">{fmt(it.expected)}</p>
              <p className="text-xs text-muted-foreground">
                {hintFor(it.channel)}{it.abonos ? ` · incluye ${fmt(it.abonos)} de abonos de fiado` : ""}
              </p>
              {it.channel !== "mixed" && it.channel !== "credit" && (
                <div className="space-y-1">
                  <label htmlFor={id} className="text-xs font-medium">
                    {it.channel === "cash" ? "Contaste" : "Te llegó"}
                  </label>
                  <Input id={id} inputMode="decimal" value={raw} onChange={(e) => set(it.channel, e.target.value)}
                    placeholder="Escribe el monto" className="h-10 tabular-nums" aria-describedby={`${id}-diff`} />
                  <p id={`${id}-diff`} aria-live="polite" className={cn("min-h-4 text-xs font-medium",
                    !has ? "text-muted-foreground" : diff === 0 ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400")}>
                    {!has ? "" : diff === 0 ? "Cuadra" : diff < 0 ? `Faltan ${fmt(-diff)}` : `Sobran ${fmt(diff)}`}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">Lo que escribes aquí se queda en este equipo; sirve para cuadrar, no se guarda en el sistema.</p>
    </section>
  );
}
