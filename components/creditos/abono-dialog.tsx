"use client";

import { cloneElement, isValidElement, useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMoney } from "@/components/org-provider";
import { registerAbono } from "@/app/(owner)/creditos/actions";
import { parseAmount } from "@/lib/cash-count";
import { cn } from "@/lib/utils";
import type { AbonoMethod } from "@/types/database";

interface Props {
  customerId:   string;
  customerName: string;
  balance:      number;
  /** Accounts that receive transfers (Configuración → Cobros); empty = no need to choose. */
  accounts:     readonly string[];
  trigger:      React.ReactNode;
}

const METHODS: { id: AbonoMethod; label: string }[] = [
  { id: "cash", label: "Efectivo" }, { id: "pos", label: "Tarjeta" }, { id: "transfer", label: "Transferencia" },
];

const chip = (on: boolean) => cn(
  "min-h-11 rounded-lg border-2 px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
  on ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/50",
);

/** «Registrar abono»: how much the customer paid and how. Never more than what they owe. */
export default function AbonoDialog({ customerId, customerName, balance, accounts, trigger }: Props) {
  const id = useId();
  const fmt = useMoney();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<AbonoMethod | null>(null);
  const [account, setAccount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const n = parseAmount(amount);
  const tooMuch = n !== null && !Number.isNaN(n) && Math.round(n * 100) > Math.round(balance * 100);
  const left = n !== null && !Number.isNaN(n) && !tooMuch ? Math.round((balance - n) * 100) / 100 : null;

  function reset() { setAmount(""); setMethod(null); setAccount(""); setNote(""); setError(null); }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (n === null || Number.isNaN(n) || n <= 0) { setError("Escribe cuánto abonó."); return; }
    if (tooMuch) { setError(`Debe ${fmt(balance)}: el abono no puede ser mayor.`); return; }
    if (!method) { setError("Elige cómo pagó."); return; }
    if (method === "transfer" && accounts.length > 0 && !accounts.includes(account)) { setError("Elige a qué cuenta transfirió."); return; }
    start(async () => {
      const res = await registerAbono({
        customerId, amount: n, method,
        account: method === "transfer" ? account || undefined : undefined,
        note: note.trim() || undefined,
      });
      if ("error" in res) { setError(res.error); return; }
      toast.success(res.balance > 0 ? `Abono registrado: todavía debe ${fmt(res.balance)}` : "Abono registrado: ya no debe nada");
      setOpen(false);
      reset();
    });
  }

  const triggerEl = isValidElement(trigger)
    ? cloneElement(trigger as React.ReactElement<{ onClick?: () => void }>, { onClick: () => { reset(); setOpen(true); } })
    : trigger;

  return (
    <>
      {triggerEl}
      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar abono</DialogTitle>
            <DialogDescription>
              <span className="font-medium text-foreground">{customerName}</span> debe{" "}
              <strong className="tabular-nums text-foreground">{fmt(balance)}</strong>
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-amount`}>¿Cuánto abonó? (C$)</Label>
              <div className="flex gap-2">
                <Input id={`${id}-amount`} inputMode="decimal" placeholder="0.00" value={amount} autoComplete="off" autoFocus
                  onChange={(e) => { setAmount(e.target.value); setError(null); }} aria-invalid={tooMuch}
                  className="h-11 flex-1 text-lg font-semibold tabular-nums" />
                <Button type="button" variant="outline" className="h-11" onClick={() => { setAmount(balance.toFixed(2)); setError(null); }}>
                  Todo
                </Button>
              </div>
              {left !== null && n !== null && n > 0 && (
                <p aria-live="polite" className="text-xs text-muted-foreground">
                  {left > 0 ? `Quedará debiendo ${fmt(left)}` : "Queda al corriente: ya no debe nada."}
                </p>
              )}
              {tooMuch && <p className="text-xs text-destructive">Es más de lo que debe ({fmt(balance)}).</p>}
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">¿Cómo pagó?</legend>
              <div role="radiogroup" aria-label="Cómo pagó" className="grid grid-cols-3 gap-1.5">
                {METHODS.map((m) => (
                  <button key={m.id} type="button" role="radio" aria-checked={method === m.id}
                    className={chip(method === m.id)} onClick={() => { setMethod(m.id); setError(null); }}>
                    {m.label}
                  </button>
                ))}
              </div>
              {method === "transfer" && accounts.length > 0 && (
                <div role="radiogroup" aria-label="¿A qué cuenta?" className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">¿A qué cuenta?</span>
                  {accounts.map((a) => (
                    <button key={a} type="button" role="radio" aria-checked={account === a}
                      className={cn(chip(account === a), "min-h-9 px-3")} onClick={() => { setAccount(a); setError(null); }}>
                      {a}
                    </button>
                  ))}
                </div>
              )}
              {method === "cash" && <p className="text-xs text-muted-foreground">Entra en la caja de hoy.</p>}
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor={`${id}-note`}>Nota <span className="font-normal text-muted-foreground">(opcional)</span></Label>
              <Input id={`${id}-note`} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)}
                placeholder="Ej. Pagó la mitad, el resto el viernes" className="h-11" />
            </div>

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" className="h-11" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" variant="cta" className="h-11" disabled={pending || tooMuch}>
                {pending ? "Guardando" : "Guardar abono"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
