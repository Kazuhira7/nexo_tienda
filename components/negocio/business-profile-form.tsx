"use client";

import { useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CheckIcon, CopyIcon, DownloadIcon, ExternalLinkIcon, PrinterIcon, QrCodeIcon, ReceiptTextIcon, SparklesIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import ImageUpload from "@/components/image-upload";
import Ticket, { type TicketItem } from "@/components/restaurante/ticket";
import { QrCode } from "@/components/qr-code";
import { ticketInfoFromOrg } from "@/lib/ticket-info";
import { updateBusinessProfile, type BusinessProfileInput } from "@/app/(owner)/mi-negocio/actions";
import { cn } from "@/lib/utils";
import { DEFAULT_BUSINESS_COLOR, initials, shade } from "@/lib/color";
import type { Database } from "@/types/database";

type Org = Database["public"]["Tables"]["organizations"]["Row"];

const COLORS = [
  "#C2410C", "#B91C1C", "#BE185D", "#7C3AED", "#1D4ED8",
  "#0E7490", "#047857", "#4D7C0F", "#92400E", "#111827",
];
const TIPS = [["", "No"], ["5", "5 %"], ["10", "10 %"], ["15", "15 %"]] as const;

const SAMPLE_ITEMS: TicketItem[] = [
  { id: "1", item_name: "Churrasco", quantity: 2, line_total: 760, modifiers: [{ id: "m1", name: "Término medio", price_delta: 0 }] },
  { id: "2", item_name: "Fresco natural", quantity: 2, line_total: 100, modifiers: [] },
  { id: "3", item_name: "Tres leches", quantity: 1, line_total: 90, modifiers: [] },
];

const noSubscribe = () => () => {};

export default function BusinessProfileForm({ orgId, org, hasRestaurant, tableCount }: {
  orgId: string; org: Org; hasRestaurant: boolean; tableCount: number;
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
    menu_public:        org.menu_public,
  });
  const [savedPublic, setSavedPublic] = useState(org.menu_public);
  const [previewKind, setPreviewKind] = useState<"precuenta" | "recibo">("precuenta");
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");
  const menuUrl = `${origin}/m/${org.slug}`;

  const ticket = useMemo(() => ticketInfoFromOrg({
    slug:               org.slug,
    logo_url:           form.logo_url || null,
    slogan:             form.slogan || null,
    menu_public:        form.menu_public,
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
  }), [form, org.slug]);

  function save() {
    const input: BusinessProfileInput = {
      ...form,
      ticket_show_logo: String(form.ticket_show_logo) as "true" | "false",
      ticket_show_qr:   String(form.ticket_show_qr) as "true" | "false",
      menu_public:      String(form.menu_public) as "true" | "false",
      ticket_paper:     String(form.ticket_paper) as "58" | "80",
    };
    start(async () => {
      const r = await updateBusinessProfile(input);
      if (r.error) { toast.error(r.error); return; }
      setSavedPublic(form.menu_public);
      toast.success("Cambios guardados");
    });
  }

  const accent = form.brand_color || DEFAULT_BUSINESS_COLOR;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start pb-24">
      <div className="space-y-6 min-w-0">
        {/* ── Marca ── */}
        <Section icon={SparklesIcon} title="Tu marca" desc="Aparece arriba en cada pantalla, en tus tickets y en tu carta digital.">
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
                <p className="text-xs text-muted-foreground">Se usa en tu carta digital y en las tarjetas QR de las mesas.</p>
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
                <p className="font-heading text-lg font-bold leading-tight truncate">{org.name}</p>
                <p className="text-sm text-white/80 truncate">{form.slogan || "Tu eslogan aparece aquí"}</p>
              </div>
            </div>
          </div>
        </Section>

        {/* ── Ticket ── */}
        <Section icon={ReceiptTextIcon} title="Tu ticket" desc="Pre-cuenta y recibo. Todo es opcional; mira la vista previa mientras escribes.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="ticket_header" label="Encabezado" max={120} placeholder="Ej. ¡Bienvenidos!" value={form.ticket_header} onChange={(v) => set("ticket_header", v)} />
            <Field id="ticket_phone" label="Teléfono" max={40} placeholder="Ej. 8888-0000" value={form.ticket_phone} onChange={(v) => set("ticket_phone", v)} />
            <Field id="ticket_address" label="Dirección" max={120} placeholder="Ej. Del parque central 2 c. al sur" value={form.ticket_address} onChange={(v) => set("ticket_address", v)} className="sm:col-span-2" />
            <Field id="ticket_tax_id" label="RUC" max={30} placeholder="Si tienes" value={form.ticket_tax_id} onChange={(v) => set("ticket_tax_id", v)} />
            <Field id="ticket_social" label="Redes sociales" max={60} placeholder="Ej. @mirestaurante" value={form.ticket_social} onChange={(v) => set("ticket_social", v)} />
            <Field id="ticket_footer" label="Mensaje al pie" max={120} placeholder="Ej. ¡Gracias por su visita!" value={form.ticket_footer} onChange={(v) => set("ticket_footer", v)} className="sm:col-span-2" />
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
            {hasRestaurant && (
              <Toggle label="Imprimir el QR de la carta" desc={form.menu_public ? "Tus clientes ven el menú desde su celular." : "Publica tu carta digital abajo para usarlo."}
                checked={form.ticket_show_qr} onChange={(v) => set("ticket_show_qr", v)} />
            )}
          </div>
        </Section>

        {/* ── Carta digital ── */}
        {hasRestaurant && (
          <Section icon={QrCodeIcon} title="Carta digital con QR" desc="Tu menú con fotos y precios, en el celular de tus clientes. Se actualiza solo cuando cambias el menú o marcas algo agotado.">
            <Toggle label="Publicar mi carta" desc={form.menu_public ? "Cualquiera con el enlace o el QR puede verla." : "Nadie la ve hasta que la publiques."}
              checked={form.menu_public} onChange={(v) => set("menu_public", v)} boxed />

            {form.menu_public && (
              <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
                <MenuQr url={menuUrl} slug={org.slug} ready={savedPublic && Boolean(origin)} />
                <div className="space-y-3 min-w-0">
                  {!savedPublic && (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                      Guarda los cambios para que el enlace funcione.
                    </p>
                  )}
                  <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
                    <span className="truncate font-mono text-xs">{menuUrl}</span>
                    <button type="button" className="ml-auto shrink-0 text-muted-foreground hover:text-foreground" aria-label="Copiar enlace"
                      onClick={() => navigator.clipboard.writeText(menuUrl).then(() => toast.success("Enlace copiado"))}>
                      <CopyIcon className="size-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a href={menuUrl} target="_blank" rel="noreferrer"
                      className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium hover:bg-muted", !savedPublic && "pointer-events-none opacity-50")}>
                      <ExternalLinkIcon className="size-4" /> Ver mi carta
                    </a>
                    <Link href="/mi-negocio/qr"
                      className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium hover:bg-muted", !savedPublic && "pointer-events-none opacity-50")}>
                      <PrinterIcon className="size-4" /> Tarjetas QR para {tableCount === 1 ? "1 mesa" : `${tableCount} mesas`}
                    </Link>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Cada mesa tiene su propio QR: al escanearlo, el cliente ve en qué mesa está.
                  </p>
                </div>
              </div>
            )}
          </Section>
        )}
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
          <Ticket kind={previewKind} title="Mesa 4" number={128} items={SAMPLE_ITEMS}
            subtotal={950} discount={0}
            payments={previewKind === "recibo" ? [{ payment_method: "cash", amount: 950, created_at: "" }] : []}
            business={ticket} />
        </div>
      </aside>

      {/* ── Save bar ── */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t bg-card/95 backdrop-blur lg:bottom-0 lg:left-56">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-3 px-4 py-3 sm:px-6">
          <p className="hidden text-xs text-muted-foreground sm:block">Los cambios se ven en tickets, encabezados y carta al guardar.</p>
          <Button type="button" variant="cta" className="h-10 px-6 font-semibold" disabled={pending} onClick={save}>
            {pending ? "Guardando…" : "Guardar cambios"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Big QR of the business menu + PNG download (for flyers, the door, Instagram). */
function MenuQr({ url, slug, ready }: { url: string; slug: string; ready: boolean }) {
  const box = useRef<HTMLDivElement>(null);

  function download() {
    const svg = box.current?.querySelector("svg");
    if (!svg) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1024;
      canvas.getContext("2d")!.drawImage(img, 0, 0, 1024, 1024);
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `qr-carta-${slug}.png`;
      a.click();
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={box} className={cn("rounded-2xl border bg-white p-2", !ready && "opacity-40")}>
        <QrCode value={url} className="size-36" title="QR de la carta" />
      </div>
      <button type="button" onClick={download} disabled={!ready}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline disabled:opacity-50">
        <DownloadIcon className="size-3.5" /> Descargar QR
      </button>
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
