"use client";

// How the customer pays: one method, or split in up to 4 parts. A transfer asks which account it
// went to when the business has several (Configuración → Cobros). Controlled; the math lives in
// lib/pos-payment.ts. «Fiado» appears only when the business allows it (Configuración → Cobros).
import { PlusIcon, XIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { METHOD_LABEL, type PayMethod, type PayMode, type PaymentChoice } from "@/lib/pos-payment";

interface Props {
  value:    PaymentChoice;
  onChange: (next: PaymentChoice) => void;
  accounts: readonly string[];
  total:    number;
  fmt:      (n: number) => string;
  /** The business allows fiado: adds «Fiado» as a way to pay (whole or part). */
  credit?:  boolean;
}

const BASE_MODES: { id: PayMode; label: string }[] = [
  { id: "cash", label: "Efectivo" },
  { id: "pos", label: "Tarjeta" },
  { id: "transfer", label: "Transferencia" },
];
const SPLIT_MODE: { id: PayMode; label: string } = { id: "split", label: "Dividir" };
const CREDIT_MODE: { id: PayMode; label: string } = { id: "credit", label: "Fiado" };
const MAX_PARTS = 4;

const chip = (on: boolean) => cn(
  "min-h-10 rounded-lg border-2 px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
  on ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card hover:border-primary/50",
);

export default function PaymentPicker({ value, onChange, accounts, total, fmt, credit = false }: Props) {
  const hasAccounts = accounts.length > 0;
  const modes = credit ? [...BASE_MODES, CREDIT_MODE, SPLIT_MODE] : [...BASE_MODES, SPLIT_MODE];
  const methods: PayMethod[] = credit ? ["cash", "pos", "transfer", "credit"] : ["cash", "pos", "transfer"];
  // The one blank amount shows what it will take (the rest); with two blanks neither can know
  const blanks = value.parts.filter((p) => !p.amount.trim()).length;
  const typedCents = value.parts.reduce((s, p) => {
    const n = Number(p.amount.trim().replace(",", "."));
    return s + (p.amount.trim() && Number.isFinite(n) ? Math.round(n * 100) : 0);
  }, 0);
  const restCents = Math.round(total * 100) - typedCents;

  function setMode(mode: PayMode) {
    if (mode === "split" && value.parts.length < 2) {
      onChange({ ...value, mode, parts: [{ method: "cash", amount: "", account: "" }, { method: "pos", amount: "", account: "" }] });
    } else {
      onChange({ ...value, mode });
    }
  }
  const setPart = (i: number, patch: Partial<PaymentChoice["parts"][number]>) =>
    onChange({ ...value, parts: value.parts.map((p, k) => (k === i ? { ...p, ...patch } : p)) });

  return (
    <div className="space-y-2">
      <p id="pay-label" className="text-xs font-medium">¿Cómo paga?</p>
      <div role="radiogroup" aria-labelledby="pay-label"
        className={cn("grid gap-1.5", credit ? "grid-cols-3 min-[440px]:grid-cols-5" : "grid-cols-2 min-[440px]:grid-cols-4")}>
        {modes.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={value.mode === m.id}
            className={chip(value.mode === m.id)} onClick={() => setMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>

      {value.mode === "transfer" && hasAccounts && (
        <AccountChips label="¿A qué cuenta?" accounts={accounts} value={value.account}
          onPick={(account) => onChange({ ...value, account })} />
      )}

      {value.mode === "split" && (
        <div className="space-y-2 rounded-lg border bg-muted/40 p-2">
          {value.parts.map((p, i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <select aria-label={`Forma de pago ${i + 1}`} value={p.method}
                  onChange={(e) => setPart(i, { method: e.target.value as PayMethod, account: "" })}
                  className="h-10 min-w-0 flex-1 rounded-md border bg-card px-2 text-sm">
                  {methods.map((m) => <option key={m} value={m}>{METHOD_LABEL[m]}</option>)}
                </select>
                <Input aria-label={`Monto ${i + 1}`} inputMode="decimal" value={p.amount}
                  placeholder={blanks === 1 && !p.amount.trim() && restCents > 0 ? fmt(restCents / 100) : "Monto"}
                  onChange={(e) => setPart(i, { amount: e.target.value })}
                  className="h-10 w-32 text-right tabular-nums" />
                <button type="button" aria-label={`Quitar forma de pago ${i + 1}`} disabled={value.parts.length <= 2}
                  onClick={() => onChange({ ...value, parts: value.parts.filter((_, k) => k !== i) })}
                  className="grid size-10 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30">
                  <XIcon className="size-4" />
                </button>
              </div>
              {p.method === "transfer" && hasAccounts && (
                <AccountChips label="Cuenta" accounts={accounts} value={p.account} onPick={(account) => setPart(i, { account })} />
              )}
            </div>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" disabled={value.parts.length >= MAX_PARTS}
              onClick={() => onChange({ ...value, parts: [...value.parts, { method: "transfer", amount: "", account: "" }] })}
              className="inline-flex min-h-10 items-center gap-1 rounded-md px-2 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-40">
              <PlusIcon className="size-4" /> Otra forma de pago
            </button>
            <p className="text-xs text-muted-foreground">Deja un monto vacío y se completa con lo que falta.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function AccountChips({ label, accounts, value, onPick }: {
  label: string; accounts: readonly string[]; value: string; onPick: (a: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={label}>
      <span className="text-xs text-muted-foreground">{label}</span>
      {accounts.map((a) => (
        <button key={a} type="button" role="radio" aria-checked={value === a} onClick={() => onPick(a)}
          className={cn(chip(value === a), "min-h-9 px-3")}>
          {a}
        </button>
      ))}
    </div>
  );
}
