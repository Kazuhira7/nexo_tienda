"use client";

// Configuración → Cobros: where transfers land (one account per person, if the money is split)
// and, for collectives, the card terminal's fee passed on to each brand.
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMoney } from "@/components/org-provider";
import { updatePaymentSettings } from "@/app/(owner)/configuracion/cobros/actions";

interface Props {
  accounts:    string[];
  cardFeeRate: number;
  hasBrands:   boolean;
  loaded:      boolean;
}

const MAX_ACCOUNTS = 8;

export default function PaymentSettingsForm({ accounts: initial, cardFeeRate: initialRate, hasBrands, loaded }: Props) {
  const fmt = useMoney();
  const [accounts, setAccounts] = useState<string[]>(initial);
  const [rate, setRate] = useState(initialRate ? String(initialRate) : "0");
  const [pending, start] = useTransition();

  const rateNum = Number(rate.replace(",", "."));
  const rateOk = rate.trim() !== "" && Number.isFinite(rateNum) && rateNum >= 0 && rateNum <= 20;
  const exampleNet = rateOk ? 740 - Math.round(740 * rateNum) / 100 : 740;

  function save(e: React.FormEvent) {
    e.preventDefault();
    const clean = accounts.map((a) => a.trim()).filter(Boolean);
    if (hasBrands && !rateOk) { toast.error("La comisión del POS va de 0 a 20 %."); return; }
    start(async () => {
      const res = await updatePaymentSettings({ transferAccounts: clean, cardFeeRate: hasBrands ? rateNum : 0 });
      if (res.error) toast.error(res.error);
      else { setAccounts(clean); toast.success("Cobros guardados"); }
    });
  }

  if (!loaded) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        No pudimos cargar tus cobros. Recarga la página.
      </p>
    );
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="space-y-4 rounded-lg border bg-card p-5">
        <div>
          <h2 className="font-semibold">Cuentas donde te transfieren</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Si los clientes te transfieren a cuentas de distintas personas, agrégalas. Al cobrar se elige a cuál entró
            y en el Cuadre ves cuánto debe haber en cada una. Si tienes una sola cuenta, deja la lista vacía.
          </p>
        </div>

        {accounts.length > 0 && (
          <ul className="space-y-2">
            {accounts.map((a, i) => (
              <li key={i} className="flex items-center gap-2">
                <Label htmlFor={`cuenta-${i}`} className="sr-only">Cuenta {i + 1}</Label>
                <Input
                  id={`cuenta-${i}`}
                  value={a}
                  maxLength={40}
                  placeholder="Ej. BAC de Daniel"
                  className="h-11"
                  onChange={(e) => setAccounts((list) => list.map((x, k) => (k === i ? e.target.value : x)))}
                />
                <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 text-muted-foreground hover:text-destructive"
                  aria-label={`Quitar ${a || `cuenta ${i + 1}`}`}
                  onClick={() => setAccounts((list) => list.filter((_, k) => k !== i))}>
                  <Trash2Icon className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <Button type="button" variant="outline" className="h-11 gap-1.5" disabled={accounts.length >= MAX_ACCOUNTS}
          onClick={() => setAccounts((list) => [...list, ""])}>
          <PlusIcon className="size-4" /> Agregar cuenta
        </Button>
        {accounts.length >= MAX_ACCOUNTS && <p className="text-xs text-muted-foreground">Puedes tener hasta {MAX_ACCOUNTS} cuentas.</p>}
        <p className="text-xs text-muted-foreground">
          Usa un nombre que todos reconozcan, como el de la persona o el banco. Si quitas una cuenta, las ventas que ya entraron a ella la conservan.
        </p>
      </section>

      {hasBrands && (
        <section className="space-y-4 rounded-lg border bg-card p-5">
          <div>
            <h2 className="font-semibold">Comisión del POS para las marcas</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Lo que cobra el banco por cada pago con tarjeta. Si se la pasas a las marcas, en cada liquidación se descuenta
              solo sobre lo que vendieron con tarjeta. Déjala en 0 si la asume tu negocio.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="card-fee">Comisión (%)</Label>
            <Input id="card-fee" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)}
              className="h-11 w-32" aria-describedby="card-fee-help" aria-invalid={!rateOk} />
            <p id="card-fee-help" className="text-xs text-muted-foreground">
              {rateOk && rateNum > 0
                ? `Ejemplo: una venta de ${fmt(740)} con tarjeta le deja a la marca ${fmt(exampleNet)}.`
                : rateOk ? "Con 0 %, la marca recibe completo lo que vendió con tarjeta." : "Escribe un número de 0 a 20."}
            </p>
          </div>
        </section>
      )}

      <Button type="submit" variant="cta" className="h-11 w-full font-semibold" disabled={pending}>
        {pending ? "Guardando…" : "Guardar cobros"}
      </Button>
    </form>
  );
}
