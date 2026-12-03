"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckIcon, ReceiptTextIcon, SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import ImageUpload from "@/components/image-upload";
import Ticket, { type TicketItem } from "@/components/restaurante/ticket";
import SaleTicket, { type SaleTicketItem } from "@/components/ventas/sale-ticket";
import { ticketInfoFromOrg } from "@/lib/ticket-info";
import { updateBusinessProfile, type BusinessProfileInput } from "@/app/(owner)/configuracion/negocio-actions";
import { cn } from "@/lib/utils";
import { DEFAULT_BUSINESS_COLOR, initials, shade } from "@/lib/color";
import type { Database } from "@/types/database";

type Org = Database["public"]["Tables"]["organizations"]["Row"];

const COLORS = [
  "#C2410C", "#B91C1C", "#BE185D", "#7C3AED", "#1D4ED8",
  "#0E7490", "#047857", "#4D7C0F", "#92400E", "#111827",
];
const TIPS = [["", "No"], ["5", "5 %"], ["10", "10 %"], ["15", "15 %"]] as const;

// Store / collective receipt preview
const PREVIEW_DATE = "2026-12-02T18:30:00Z";
const SAMPLE_SALE: SaleTicketItem[] = [
  { name: "Café molido 1 lb", code: "CAF-001", brand: null, quantity: 2, unitPrice: 320, discount: 0, lineTotal: 640 },
  { name: "Taza de barro", code: "CAF-004", brand: null, quantity: 1, unitPrice: 180, discount: 0, lineTotal: 180 },
  { name: "Gorra bordada", code: "HIL-003", brand: null, quantity: 1, unitPrice: 300, discount: 0, lineTotal: 300 },
];

const SAMPLE_ITEMS: TicketItem[] = [
  { id: "1", item_name: "Churrasco", quantity: 2, line_total: 760, modifiers: [{ id: "m1", name: "Término medio", price_delta: 0 }] },
  { id: "2", item_name: "Fresco natural", quantity: 2, line_total: 100, modifiers: [] },
  { id: "3", item_name: "Tres leches", quantity: 1, line_total: 90, modifiers: [] },
];

export default function BrandTicketForm({ orgId, org, hasRestaurant }: {
  orgId: string; org: Org; hasRestaurant: boolean;
}) {
  const [pending, start] = useTransition();
  const [form, setForm] = useState({
    logo_url:           org.logo_url ?? "",
    slogan:             org.slogan ?? "",
    brand_color:        org.brand_color ?? "",
    ticket_header:      org.ticket_header ?? "",
    ticket_address:     org.ticket_address ?? "",
    ticket_phone:       org.ticket_phone ?? "",
    ticket_tax_id:      org.ticket_tax_id ?? "",
    ticket_footer:      org.ticket_footer ?? "",
    ticket_social:      org.ticket_social ?? "",
    ticket_show_logo:   org.ticket_show_logo,
    ticket_show_qr:     org.ticket_show_qr,
    ticket_paper:       org.ticket_paper === 58 ? 58 : 80,
    ticket_tip_percent: org.ticket_tip_percent ? String(Number(org.ticket_tip_percent)) : "",
  });
  const [previewKind, setPreviewKind] = useState<"precuenta" | "recibo">("precuenta");
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const ticket = useMemo(() => ticketInfoFromOrg({
    slug:               org.slug,
    logo_url:           form.logo_url || null,
    slogan:             form.slogan || null,
    menu_public:        org.menu_public,
    ticket_header:      form.ticket_header || null,
    ticket_address:     form.ticket_address || null,
    ticket_phone:       form.ticket_phone || null,
    ticket_tax_id:      form.ticket_tax_id || null,
    ticket_footer:      form.ticket_footer || null,
    ticket_social:      form.ticket_social || null,
    ticket_show_logo:   form.ticket_show_logo,
    ticket_show_qr:     form.ticket_show_qr,
    ticket_paper:       form.ticket_paper as 58 | 80,
    ticket_tip_percent: form.ticket_tip_percent ? Number(form.ticket_tip_percent) : null,
  }), [form, org.slug, org.menu_public]);

  function save() {
    const input: BusinessProfileInput = {
      ...form,
      ticket_show_logo: String(form.ticket_show_logo) as "true" | "false",
      ticket_show_qr:   String(form.ticket_show_qr) as "true" | "false",
      ticket_paper:     String(form.ticket_paper) as "58" | "80",
    };
    start(async () => {
      const r = await updateBusinessProfile(input);
      if (r.error) { toast.error(r.error); return; }
      toast.success("Cambios guardados");
    });
  }

  const accent = form.brand_color || DEFAULT_BUSINESS_COLOR;

  return (
    <div className="grid gap-6 pb-24 lg:items-start xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6 min-w-0">
        {/* ── Marca ── */}
        <Section icon={SparklesIcon} title="Tu marca" desc={`Tu sistema con tu identidad: arriba en cada pantalla, en tus tickets y en tu ${hasRestaurant ? "carta digital" : "página pública"}.`}>
          <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)]">
            <div className="space-y-1.5">
              <Label>Logo</Label>
              <ImageUpload orgId={orgId} folder="logo" shape="square" label="Subir logo"
                value={form.logo_url || null} onChange={(url) => set("logo_url", url ?? "")} />
            </div>
            <div className="space-y-4 min-w-0">
              <Field id="slogan" label="Eslogan" hint="Una frase corta que te identifique." max={80}
                placeholder="Ej. El sabor de la casa, desde 1998" value={form.slogan} onChange={(v) => set("slogan", v)} />
              <div className="space-y-1.5">
                <Label>Color de tu marca</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {COLORS.map((c) => (
                    <button key={c} type="button" onClick={() => set("brand_color", c)} aria-label={`Color ${c}`}
                      className={cn("size-8 rounded-full ring-offset-2 ring-offset-card transition-transform hover:scale-110",
                        form.brand_color.toUpperCase() === c && "ring-2 ring-foreground")}
                      style={{ backgroundColor: c }}>
                      {form.brand_color.toUpperCase() === c && <CheckIcon className="mx-auto size-4 text-white" />}
                    </button>
                  ))}
                  <label className="relative size-8 cursor-pointer overflow-hidden rounded-full border-2 border-dashed border-border"
                    title="Otro color">
                    <input type="color" value={form.brand_color || DEFAULT_BUSINESS_COLOR} onChange={(e) => set("brand_color", e.target.value.toUpperCase())}
                      className="absolute inset-0 size-full cursor-pointer opacity-0" />
                    <span className="grid size-full place-items-center text-xs font-bold text-muted-foreground">+</span>
                  </label>
                </div>
                <p className="text-xs text-muted-foreground">
                  Tu color y tu logo se usan en toda la app (botones y menú), en {hasRestaurant ? "tu carta digital y las tarjetas QR de las mesas" : "tu página pública y tu QR"}. ventti queda pequeño, abajo de tu nombre.
                </p>
              </div>
            </div>
          </div>

          {/* How the brand reads on the public menu */}
          <div className="overflow-hidden rounded-2xl border">
            <div className="flex items-center gap-3 p-4 text-white" style={{ background: `linear-gradient(135deg, ${accent}, ${shade(accent, -0.35)})` }}>
              <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-white">
                {form.logo_url
                  // eslint-disable-next-line @next/next/no-img-element -- user upload
                  ? <img src={form.logo_url} alt="" className="size-full object-contain p-1" />
                  : <span className="font-heading text-lg font-bold" style={{ color: accent }}>{initials(org.name)}</span>}
              </div>
              <div className="min-w-0">
                <p className="font-heading text-lg font-bold leading-tight break-words">{org.name}</p>
                <p className="text-sm text-white/90 break-words">{form.slogan || "Tu eslogan aparece aquí"}</p>
              </div>
            </div>
          </div>
        </Section>

        {/* ── Ticket (every business: restaurants print pre-bill and receipt; stores and collectives, the sale receipt) ── */}
        <Section icon={ReceiptTextIcon} title="Tu ticket"
          desc={hasRestaurant ? "Pre-cuenta y recibo. Todo es opcional; mira la vista previa mientras escribes." : "Recibo de venta. Todo es opcional; mira la vista previa mientras escribes."}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="ticket_header" label="Encabezado" max={120} placeholder="Ej. Bienvenidos" value={form.ticket_header} onChange={(v) => set("ticket_header", v)} />
            <Field id="ticket_phone" label="Teléfono" max={40} placeholder="Ej. 8888-0000" value={form.ticket_phone} onChange={(v) => set("ticket_phone", v)} />
            <Field id="ticket_address" label="Dirección" max={120} placeholder="Ej. Del parque central 2 c. al sur" value={form.ticket_address} onChange={(v) => set("ticket_address", v)} className="sm:col-span-2" />
            <Field id="ticket_tax_id" label="RUC" max={30} placeholder="Si tienes" value={form.ticket_tax_id} onChange={(v) => set("ticket_tax_id", v)} />
            <Field id="ticket_social" label="Redes sociales" max={60} placeholder={hasRestaurant ? "Ej. @mirestaurante" : "Ej. @mitienda"} value={form.ticket_social} onChange={(v) => set("ticket_social", v)} />
            <Field id="ticket_footer" label="Mensaje al pie" max={120} placeholder={hasRestaurant ? "Ej. Gracias por su visita" : "Ej. Gracias por su compra"} value={form.ticket_footer} onChange={(v) => set("ticket_footer", v)} className="sm:col-span-2" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Ancho del papel</Label>
              <Segmented value={String(form.ticket_paper)} onChange={(v) => set("ticket_paper", Number(v) as 58 | 80)}
                options={[["80", "80 mm"], ["58", "58 mm"]]} />
            </div>
            {hasRestaurant && (
              <div className="space-y-1.5">
                <Label>Propina sugerida en la pre-cuenta</Label>
                <Segmented value={form.ticket_tip_percent} onChange={(v) => set("ticket_tip_percent", v)} options={TIPS} />
              </div>
            )}
          </div>

          <div className="divide-y rounded-xl border">
            <Toggle label="Imprimir el logo" desc={form.logo_url ? "Sale en blanco y negro en la impresora térmica." : "Primero sube tu logo arriba."}
              checked={form.ticket_show_logo} onChange={(v) => set("ticket_show_logo", v)} />
            <Toggle label={hasRestaurant ? "Imprimir el QR de la carta" : "Imprimir el QR de tu página"}
              desc={org.menu_public
                ? (hasRestaurant ? "Tus clientes ven el menú desde su celular." : "Tus clientes ven tus productos desde su celular.")
                : `Primero publica tu ${hasRestaurant ? "carta" : "página"} en ${hasRestaurant ? "Carta digital y QR" : "Página pública y QR"}.`}
              checked={form.ticket_show_qr} onChange={(v) => set("ticket_show_qr", v)} />
          </div>
        </Section>
      </div>

      {/* ── Live ticket preview ── */}
      <aside className="space-y-3 lg:sticky lg:top-6">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Vista previa del ticket</p>
          {hasRestaurant && (
            <Segmented small value={previewKind} onChange={(v) => setPreviewKind(v as "precuenta" | "recibo")}
              options={[["precuenta", "Pre-cuenta"], ["recibo", "Recibo"]]} />
          )}
        </div>
        <div className="rounded-2xl bg-muted/60 p-4">
          {hasRestaurant ? (
            <Ticket kind={previewKind} title="Mesa 4" number={128} items={SAMPLE_ITEMS}
              subtotal={950} discount={0}
              payments={previewKind === "recibo" ? [{ payment_method: "cash", amount: 950, created_at: "" }] : []}
              business={ticket} />
          ) : (
            <SaleTicket number={128} createdAt={PREVIEW_DATE} timezone="America/Managua" items={SAMPLE_SALE}
              subtotal={1120} discount={0} total={1120} paymentLabel="Efectivo" business={ticket} />
          )}
        </div>
      </aside>

      {/* ── Save bar ── */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t bg-card/95 backdrop-blur lg:bottom-0 lg:left-56">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-3 px-4 py-3 sm:px-6">
          <p className="hidden text-xs text-muted-foreground sm:block">Los cambios se ven en tickets, encabezados y {hasRestaurant ? "carta" : "página pública"} al guardar.</p>
          <Button type="button" variant="cta" className="h-10 px-6 font-semibold" disabled={pending} onClick={save}>
            {pending ? "Guardando…" : "Guardar cambios"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Section({ icon: Icon, title, desc, children }: {
  icon: typeof SparklesIcon; title: string; desc: string; children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border bg-card p-5 sm:p-6 space-y-5">
      <div className="flex gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-4.5" /></span>
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{desc}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({ id, label, hint, max, placeholder, value, onChange, className }: {
  id: string; label: string; hint?: string; max: number; placeholder?: string;
  value: string; onChange: (v: string) => void; className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {value.length > max * 0.7 && <span className="text-[11px] text-muted-foreground tabular-nums">{value.length}/{max}</span>}
      </div>
      <Input id={id} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Toggle({ label, desc, checked, onChange, boxed }: {
  label: string; desc: string; checked: boolean; onChange: (v: boolean) => void; boxed?: boolean;
}) {
  return (
    <label className={cn("flex cursor-pointer items-center justify-between gap-4 p-3.5", boxed && "rounded-xl border")}>
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted-foreground">{desc}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

function Segmented({ value, onChange, options, small }: {
  value: string; onChange: (v: string) => void; options: readonly (readonly [string, string])[]; small?: boolean;
}) {
  return (
    <div className={cn("inline-flex rounded-xl bg-muted p-1", !small && "w-full")}>
      {options.map(([v, label]) => (
        <button key={v} type="button" onClick={() => onChange(v)}
          className={cn("flex-1 whitespace-nowrap rounded-lg font-medium transition-colors", small ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm",
            value === v ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
          {label}
        </button>
      ))}
    </div>
  );
}
