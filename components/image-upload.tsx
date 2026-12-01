"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlusIcon, Loader2Icon, Trash2Icon, RefreshCwIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ORG_ASSETS_BUCKET, type AssetFolder } from "@/lib/org-assets";
import { cn } from "@/lib/utils";
import { useOrg } from "@/components/org-provider";

const MAX_SIDE: Record<AssetFolder, number> = { logo: 512, menu: 1200, products: 1000 };
const MAX_INPUT_BYTES = 15 * 1024 * 1024;

/** Downscale on the device (phones take 4000 px photos) and re-encode as WebP before uploading. */
async function toWebp(file: File, maxSide: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", 0.86));
  if (!blob) throw new Error("No se pudo procesar la imagen");
  return blob;
}

/**
 * Picks a photo, shrinks it and uploads it to the business's folder. The parent saves the returned URL.
 * `shape` only changes the preview: "square" for logos, "wide" for dishes and products.
 */
export default function ImageUpload({
  orgId, folder, value, onChange, shape = "wide", label = "Subir foto", className, disabled,
}: {
  orgId?:    string | null;
  folder:    AssetFolder;
  value:     string | null;
  onChange:  (url: string | null) => void;
  shape?:    "square" | "wide";
  label?:    string;
  className?: string;
  disabled?: boolean;
}) {
  const ctx = useOrg();
  const org = orgId ?? ctx.orgId;
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (!org) { toast.error("Tu sesión expiró. Vuelve a entrar."); return; }
    if (!file.type.startsWith("image/")) { toast.error("Elige una imagen (JPG, PNG o WebP)"); return; }
    if (file.size > MAX_INPUT_BYTES) { toast.error("La imagen pesa más de 15 MB"); return; }
    setBusy(true);
    try {
      const blob = await toWebp(file, MAX_SIDE[folder]);
      const path = `${org}/${folder}/${crypto.randomUUID()}.webp`;
      const storage = createClient().storage.from(ORG_ASSETS_BUCKET);
      const { error } = await storage.upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
      if (error) throw error;
      onChange(storage.getPublicUrl(path).data.publicUrl);
    } catch (e) {
      console.error(e);
      toast.error("No se pudo subir la imagen. Intenta de nuevo.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const box = shape === "square" ? "size-28" : "w-full aspect-[4/3] max-h-56";

  return (
    <div className={cn("flex items-start gap-3", shape === "wide" && "flex-col", className)}>
      <button
        type="button"
        disabled={busy || disabled}
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]); }}
        className={cn(
          box,
          "relative shrink-0 overflow-hidden rounded-2xl border-2 border-dashed border-border bg-muted/40",
          "grid place-items-center text-muted-foreground transition-colors hover:border-primary/60 hover:bg-primary/5",
          value && "border-solid border-transparent bg-transparent",
        )}
        aria-label={value ? "Cambiar imagen" : label}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- user uploads on Supabase Storage
          <img src={value} alt="" className={cn("size-full", shape === "square" ? "object-contain" : "object-cover")} />
        ) : (
          <span className="flex flex-col items-center gap-1.5 px-3 text-center text-xs font-medium">
            <ImagePlusIcon className="size-6" />
            {label}
          </span>
        )}
        {busy && (
          <span className="absolute inset-0 grid place-items-center bg-background/70">
            <Loader2Icon className="size-6 animate-spin text-primary" />
          </span>
        )}
      </button>

      <div className="flex flex-wrap gap-2">
        {value && (
          <>
            <button type="button" disabled={busy || disabled} onClick={() => input.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium hover:bg-muted">
              <RefreshCwIcon className="size-3.5" /> Cambiar
            </button>
            <button type="button" disabled={busy || disabled} onClick={() => onChange(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/5">
              <Trash2Icon className="size-3.5" /> Quitar
            </button>
          </>
        )}
        {!value && shape === "square" && (
          <p className="text-xs text-muted-foreground max-w-48">
            PNG con fondo transparente o JPG. Se ajusta solo al tamaño correcto.
          </p>
        )}
      </div>

      <input ref={input} type="file" accept="image/*" className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])} />
    </div>
  );
}
