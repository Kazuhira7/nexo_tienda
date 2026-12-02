import { MessageCircleIcon } from "lucide-react";
import { initials } from "@/lib/color";
import type { PublicCatalogProduct } from "@/types/database";

/** One article of the public catalog. Colors come from the --biz-* variables set by CatalogPage. */
export function ProductCard({ product, brandName, price, whatsappHref }: {
  product: PublicCatalogProduct;
  /** Shown on collectives, where each article belongs to a brand. */
  brandName: string | null;
  price: string;
  whatsappHref: string | null;
}) {
  const { name, description, image_url, available } = product;
  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-black/5 bg-white">
      <div className="relative aspect-square bg-[var(--biz-tint)]">
        {image_url
          // eslint-disable-next-line @next/next/no-img-element -- product photo on Supabase Storage
          ? <img src={image_url} alt={name} loading="lazy" decoding="async"
              className={`size-full object-cover ${available ? "" : "grayscale"}`} />
          : (
            <span aria-hidden className="grid size-full place-items-center font-heading text-4xl font-bold text-[var(--biz-ink)]">
              {initials(name)}
            </span>
          )}
        {!available && (
          <span className="absolute left-2 top-2 rounded-full bg-neutral-900 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
            Agotado
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        {brandName && <p className="break-words text-xs font-medium text-neutral-600">{brandName}</p>}
        <h3 className="break-words font-semibold leading-snug text-neutral-900">{name}</h3>
        {description && <p className="mt-1 break-words text-sm text-neutral-600">{description}</p>}
        <p className={`mt-auto pt-2 font-heading text-[17px] font-bold ${available ? "text-[var(--biz-ink)]" : "text-neutral-700"}`}>
          {price}
        </p>
        {whatsappHref && (
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer"
            aria-label={`Preguntar por WhatsApp por ${name}`}
            className="mt-2.5 flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--biz-line)] px-2 py-1.5 text-center text-sm font-semibold leading-tight text-[var(--biz-ink)] transition-colors hover:bg-[var(--biz-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--biz-ink)]">
            <MessageCircleIcon aria-hidden className="size-4 shrink-0" />
            Preguntar por WhatsApp
          </a>
        )}
      </div>
    </li>
  );
}
