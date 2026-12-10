"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateOrgSettings } from "@/app/(owner)/configuracion/actions";
import type { Database } from "@/types/database";

type Org = Database["public"]["Tables"]["organizations"]["Row"];

const MODEL_INFO = {
  space_fee:  { label: "Mensualidad por marca", desc: "Cada marca paga una mensualidad fija por su espacio en la tienda" },
  commission: { label: "Comisión por venta", desc: "Se cobra un porcentaje de las ventas de cada marca" },
  both:       { label: "Mensualidad + comisión", desc: "Se cobran ambos: mensualidad fija más comisión sobre ventas" },
  none:       { label: "Sin cobro", desc: "No se aplica ningún cargo a las marcas" },
};

export default function OrgSettingsForm({ org, modules = [] }: { org: Org; modules?: readonly string[] }) {
  const hasBrands = modules.includes("brands");
  const [pending, start]        = useTransition();
  const [name, setName]         = useState(org.name);
  const [exchangeRate, setRate] = useState(String(org.exchange_rate ?? 36.63));
  const [currency, setCurrency] = useState(org.currency);
  const [model, setModel]       = useState(org.settlement_model);
  const [period, setPeriod]     = useState(org.settlement_period);
  const [visibility, setVisibility] = useState(org.brand_sales_visibility ?? "daily");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("name", name);
    fd.set("exchange_rate", exchangeRate);
    fd.set("currency", currency);
    fd.set("settlement_model", model);
    fd.set("settlement_period", period);
    if (hasBrands) fd.set("brand_sales_visibility", visibility);
    start(async () => {
      const result = await updateOrgSettings(org.id, fd);
      if (result.error) toast.error(result.error);
      else toast.success("Configuración guardada");
    });
  }

  return (
    <div className="space-y-6">
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Información básica */}
      <section className="rounded-lg border bg-card p-5 space-y-4">
        <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Información del negocio</h2>
        <div className="space-y-1.5">
          <Label htmlFor="name">Nombre del negocio</Label>
          <Input
            id="name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Identificador (slug)</Label>
          <Input value={org.slug} disabled className="font-mono opacity-60 cursor-not-allowed" />
          <p className="text-xs text-muted-foreground">El identificador no se puede cambiar.</p>
        </div>
      </section>

      {/* Moneda */}
      <section className="rounded-lg border bg-card p-5 space-y-4">
        <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Moneda</h2>
        <div className="grid grid-cols-2 gap-3">
          {(["NIO", "USD"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCurrency(c)}
              className={`p-4 rounded-xl border-2 text-left transition-all ${
                currency === c
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <p className="text-2xl font-bold">{c === "NIO" ? "C$" : "$"}</p>
              <p className="text-sm font-medium mt-1">{c === "NIO" ? "Córdoba (NIO)" : "Dólar (USD)"}</p>
            </button>
          ))}
        </div>
        {/* Tasa de cambio */}
        <div className="space-y-1.5 pt-1">
          <Label htmlFor="exchange_rate">
            Tasa de cambio (C$ por $1 USD)
          </Label>
          <Input
            id="exchange_rate"
            name="exchange_rate"
            type="number"
            step="0.01"
            min="1"
            value={exchangeRate}
            onChange={(e) => setRate(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Tasa oficial Banco Central de Nicaragua. Actualiza si cambia.
            Valor actual: <strong>C$ {parseFloat(exchangeRate || "36.63").toFixed(2)} = $1 USD</strong>
          </p>
        </div>
      </section>


      {/* Modelo de liquidación */}
      {hasBrands && (
      <section className="rounded-lg border bg-card p-5 space-y-4">
        <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Modelo de cobro a marcas</h2>
        <div className="space-y-2">
          {(Object.entries(MODEL_INFO) as [Org["settlement_model"], typeof MODEL_INFO[keyof typeof MODEL_INFO]][]).map(([key, { label, desc }]) => (
            <button
              key={key}
              type="button"
              onClick={() => setModel(key)}
              className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                model === key
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <p className="font-semibold text-sm">{label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
            </button>
          ))}
        </div>
      </section>

      )}

      {/* Periodo de liquidación */}
      {hasBrands && (
      <section className="rounded-lg border bg-card p-5 space-y-4">
        <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Periodo de liquidación</h2>
        <div className="grid grid-cols-2 gap-3">
          {([["quincenal", "Quincenal", "Cierres el 15 y fin de mes"], ["mensual", "Mensual", "Un cierre al fin de cada mes"]] as const).map(([val, label, desc]) => (
            <button
              key={val}
              type="button"
              onClick={() => setPeriod(val)}
              className={`p-4 rounded-xl border-2 text-left transition-all ${
                period === val
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <p className="font-semibold text-sm">{label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
            </button>
          ))}
        </div>
      </section>
      )}

      {/* Qué ventas ve cada marca en su portal */}
      {hasBrands && (
      <section className="rounded-lg border bg-card p-5 space-y-4">
        <div>
          <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Qué ventas ve cada marca</h2>
          <p className="mt-1 text-xs text-muted-foreground">En su portal. Sus existencias siempre las ve al día.</p>
        </div>
        <div role="radiogroup" aria-label="Qué ventas ve cada marca" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {([
            ["daily", "Al día", "Ve cada venta apenas se hace"],
            ["settlement", "Solo en su liquidación", "Ve las ventas de un periodo cuando lo liquidas"],
          ] as const).map(([val, label, desc]) => (
            <button
              key={val}
              type="button"
              role="radio"
              aria-checked={visibility === val}
              onClick={() => setVisibility(val)}
              className={`min-h-11 p-4 rounded-xl border-2 text-left transition-all ${
                visibility === val
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <p className="font-semibold text-sm">{label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
            </button>
          ))}
        </div>
      </section>
      )}

      <Button type="submit" variant="cta" className="w-full h-11 font-semibold" disabled={pending}>
        {pending ? "Guardando…" : "Guardar configuración"}
      </Button>
    </form>

    </div>
  );
}
