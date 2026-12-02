"use client";

import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CopyIcon, DownloadIcon, ExternalLinkIcon, PrinterIcon } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { QrCode } from "@/components/qr-code";
import { updateBusinessProfile } from "@/app/(owner)/configuracion/negocio-actions";
import { cn } from "@/lib/utils";

const noSubscribe = () => () => {};

/** Publish switch (saves at once) + link, QR download and table cards (restaurant) or per-brand links (collective). */
export default function MenuPublish({ slug, initialPublic, tableCount, itemCount, photoCount, kind = "carta", brands = [] }: {
  slug: string; initialPublic: boolean; tableCount: number; itemCount: number; photoCount: number;
  /** "carta": restaurant menu · "pagina": store / collective catalog */
  kind?: "carta" | "pagina";
  /** Collectives: each brand gets its own link (?marca=id) to share. */
  brands?: { id: string; name: string }[];
}) {
  const carta = kind === "carta";
  const noun = carta ? "carta" : "página";
  const [published, setPublished] = useState(initialPublic);
  const [pending, start] = useTransition();
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");
  const url = `${origin}/m/${slug}`;

  function toggle(on: boolean) {
    setPublished(on);
    start(async () => {
      const r = await updateBusinessProfile({ menu_public: on ? "true" : "false" });
      if (r.error) { setPublished(!on); toast.error(r.error); return; }
      toast.success(on ? `Tu ${noun} está publicada` : `Tu ${noun} ya no es pública`);
    });
  }

  return (
    <div className="space-y-5">
      <section className="rounded-lg border bg-card">
        <label className="flex cursor-pointer items-center justify-between gap-4 p-5">
          <span>
            <span className="block font-semibold">Publicar mi {noun}</span>
            <span className="block text-sm text-muted-foreground">
              {published ? "Cualquiera con el enlace o el QR puede verla." : "Nadie la ve hasta que la publiques."}
            </span>
          </span>
          <Switch checked={published} disabled={pending} onCheckedChange={toggle} />
        </label>
        <div className={cn("grid divide-x border-t text-center", carta || brands.length ? "grid-cols-3" : "grid-cols-2")}>
          <Stat value={itemCount} label={carta ? "platillos activos" : "productos activos"} />
          <Stat value={photoCount} label={`con foto${itemCount ? ` (${Math.round((photoCount / itemCount) * 100)} %)` : ""}`} />
          {carta ? <Stat value={tableCount} label="mesas con QR" /> : brands.length > 0 && <Stat value={brands.length} label="marcas" />}
        </div>
      </section>

      {itemCount > 0 && photoCount < itemCount && (
        <p className="rounded-lg border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100">
          {carta
            ? <>Los platillos con foto se piden más. Agrégalas en <Link href="/menu" className="font-semibold underline">Menú</Link>.</>
            : <>Los productos con foto se venden más. Agrégalas en <Link href="/inventario" className="font-semibold underline">Inventario</Link>, al editar cada producto.</>}
        </p>
      )}

      <section className={cn("grid gap-6 rounded-lg border bg-card p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center", !published && "opacity-50")}>
        <MenuQr url={url} slug={slug} ready={published && Boolean(origin)} noun={noun} />
        <div className="min-w-0 space-y-3">
          <p className="text-sm font-semibold">Enlace de tu {noun}</p>
          <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2">
            <span className="min-w-0 break-all font-mono text-xs">{url}</span>
            <button type="button" disabled={!published} className="ml-auto shrink-0 text-muted-foreground hover:text-foreground" aria-label="Copiar enlace"
              onClick={() => navigator.clipboard.writeText(url).then(() => toast.success("Enlace copiado"))}>
              <CopyIcon className="size-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={url} target="_blank" rel="noreferrer"
              className={cn("inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-medium hover:bg-muted", !published && "pointer-events-none")}>
              <ExternalLinkIcon className="size-4" /> Ver mi {noun}
            </a>
            {carta && (
              <Link href="/configuracion/carta/tarjetas"
                className={cn("inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90", !published && "pointer-events-none")}>
                <PrinterIcon className="size-4" /> Imprimir tarjetas QR
              </Link>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {carta
              ? "Cada mesa tiene su propio QR: al escanearlo, el cliente ve en qué mesa está."
              : "Compártelo por WhatsApp, Instagram o Facebook, o imprime el QR para tu puerta y tu mostrador."}
          </p>
        </div>
      </section>

      {!carta && brands.length > 0 && (
        <section className={cn("space-y-3 rounded-lg border bg-card p-5", !published && "opacity-50")}>
          <div>
            <p className="text-sm font-semibold">Enlace de cada marca</p>
            <p className="text-sm text-muted-foreground">Muestra solo los productos de esa marca. Mándaselo para que lo comparta con sus clientes.</p>
          </div>
          <ul className="divide-y rounded-md border">
            {brands.map((b) => {
              const brandUrl = `${url}?marca=${b.id}`;
              return (
                <li key={b.id} className="flex items-center gap-3 px-3 py-2">
                  <span className="min-w-0 flex-1 break-words text-sm font-medium">{b.name}</span>
                  <button type="button" disabled={!published}
                    className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground hover:text-foreground"
                    onClick={() => navigator.clipboard.writeText(brandUrl).then(() => toast.success(`Enlace de ${b.name} copiado`))}>
                    <CopyIcon className="size-4" /> Copiar enlace
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="px-3 py-3">
      <p className="text-xl font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

/** Big QR of the business menu + PNG download (for flyers, the door, Instagram). */
function MenuQr({ url, slug, ready, noun }: { url: string; slug: string; ready: boolean; noun: string }) {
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
      a.download = `qr-${noun === "carta" ? "carta" : "pagina"}-${slug}.png`;
      a.click();
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={box} className={cn("rounded-lg border bg-white p-2", !ready && "opacity-40")}>
        <QrCode value={url} className="size-36" title={`QR de la ${noun}`} />
      </div>
      <button type="button" onClick={download} disabled={!ready}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline disabled:opacity-50">
        <DownloadIcon className="size-3.5" /> Descargar QR
      </button>
    </div>
  );
}

