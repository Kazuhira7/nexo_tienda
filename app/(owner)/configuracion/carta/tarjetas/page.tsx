import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/org-context";
import { siteOrigin } from "@/lib/site-origin";
import { pageTitle } from "@/lib/brand";
import { DEFAULT_BUSINESS_COLOR, initials, shade } from "@/lib/color";
import { QrCode } from "@/components/qr-code";
import PrintButton from "@/components/negocio/print-button";

export const metadata = { title: pageTitle("Tarjetas QR") };

// Printable table cards (letter size, 2 × 3 per sheet): one QR per table → the menu opens saying "Estás en Mesa 3".
export default async function QrCardsPage() {
  const { orgId, orgName, identity, modules } = await getOrgContext();
  if (!orgId || !modules.includes("restaurant")) redirect("/configuracion");

  const supabase = await createClient();
  const [{ data: tables }, origin] = await Promise.all([
    supabase.from("dining_tables").select("id, name, dining_areas(name)").eq("active", true).order("sort_order").order("name"),
    siteOrigin(),
  ]);

  const base = `${origin}/m/${identity.slug}`;
  const color = identity.brandColor ?? DEFAULT_BUSINESS_COLOR;
  const cards = [
    { key: "general", label: "Nuestro menú", sub: "Para la puerta, la caja o tus redes", url: base },
    ...(tables ?? []).map((t) => ({
      key: t.id,
      label: t.name,
      sub: (t.dining_areas as { name: string } | null)?.name ?? null,
      url: `${base}?mesa=${t.id}`,
    })),
  ];

  return (
    <div className="space-y-6">
      {/* Only the cards print */}
      <style>{`@media print {
        @page { size: letter; margin: 10mm; }
        body * { visibility: hidden !important; }
        [data-print-area], [data-print-area] * { visibility: visible !important; }
        [data-print-area] { position: absolute; inset: 0; }
      }`}</style>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/configuracion/carta" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="size-4" /> Carta digital y QR
          </Link>
          <h1 className="text-2xl font-bold">Tarjetas QR para tus mesas</h1>
          <p className="mt-0.5 max-w-xl text-sm text-muted-foreground">
            Imprímelas en papel grueso o en acrílico. Cada mesa tiene su propio código: tus clientes ven el menú y saben en qué mesa están.
          </p>
        </div>
        <PrintButton label="Imprimir tarjetas" />
      </div>

      {!identity.menuPublic && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          Tu carta aún no está publicada: los códigos no abrirán nada hasta que la publiques en{" "}
          <Link href="/configuracion/carta" className="font-semibold underline">Carta digital y QR</Link>.
        </p>
      )}

      <div data-print-area className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2 print:gap-[6mm]">
        {cards.map((c) => (
          <article key={c.key}
            className="break-inside-avoid overflow-hidden rounded-3xl border bg-white text-neutral-900 shadow-sm print:shadow-none"
            style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
            <div className="flex items-center gap-3 px-5 py-4 text-white"
              style={{ background: `linear-gradient(135deg, ${color}, ${shade(color, -0.4)})` }}>
              <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white">
                {identity.logoUrl
                  // eslint-disable-next-line @next/next/no-img-element -- business logo
                  ? <img src={identity.logoUrl} alt="" className="size-full object-contain p-1" />
                  : <span className="font-heading font-bold" style={{ color }}>{initials(orgName)}</span>}
              </div>
              <div className="min-w-0">
                <p className="font-heading font-bold leading-tight truncate">{orgName}</p>
                {identity.slogan && <p className="text-xs text-white/80 truncate">{identity.slogan}</p>}
              </div>
            </div>
            <div className="flex flex-col items-center px-6 pb-6 pt-5 text-center">
              <p className="text-sm font-medium text-neutral-500">Escanea y mira nuestro menú</p>
              <QrCode value={c.url} className="my-3 size-44" title={`QR ${c.label}`} />
              <p className="font-heading text-2xl font-bold" style={{ color: shade(color, -0.2) }}>{c.label}</p>
              {c.sub && <p className="text-xs text-neutral-500">{c.sub}</p>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
