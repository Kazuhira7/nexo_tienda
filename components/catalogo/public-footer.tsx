import Link from "next/link";
import { AtSignIcon, MapPinIcon, PhoneIcon } from "lucide-react";
import { BrandIcon } from "@/components/brand-logo";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";
import type { CurrencyCode } from "@/types/database";

/** Contact card + "hecho con ventti" credit at the bottom of a business's public page. */
export function PublicFooter({ address, phone, social, currency, color, madeWith, className }: {
  address: string | null;
  phone: string | null;
  social: string | null;
  currency: CurrencyCode;
  color: string;
  /** "Carta digital hecha con" / "Catálogo hecho con". */
  madeWith: string;
  /** Width of the column, matching the page body (e.g. "max-w-2xl"). */
  className?: string;
}) {
  return (
    <footer className={cn("mx-auto px-5 pb-10", className)}>
      {(address || phone || social) && (
        <div className="space-y-2.5 rounded-2xl bg-white p-5 text-sm text-neutral-700">
          {address && <p className="flex gap-2.5 break-words"><MapPinIcon className="mt-0.5 size-4 shrink-0" style={{ color }} />{address}</p>}
          {phone && (
            <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="flex min-h-11 items-center gap-2.5 hover:underline">
              <PhoneIcon className="size-4 shrink-0" style={{ color }} />{phone}
            </a>
          )}
          {social && <p className="flex gap-2.5 break-words"><AtSignIcon className="mt-0.5 size-4 shrink-0" style={{ color }} />{social}</p>}
        </div>
      )}
      <p className="mt-6 text-center text-xs text-neutral-600">
        Precios en {currency === "USD" ? "dólares" : "córdobas"}.{" "}
      </p>
      <Link href="/" className="mx-auto mt-1 flex min-h-11 w-fit items-center gap-1.5 text-xs text-neutral-600 hover:text-neutral-900">
        {madeWith} <BrandIcon className="size-4 rounded" /> <span className="font-heading font-bold">{BRAND.name}</span>
      </Link>
    </footer>
  );
}
