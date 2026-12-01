import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Square photo of a dish or product, with a soft placeholder when there is none. */
export function DishThumb({ url, name, className }: { url: string | null; name: string; className?: string }) {
  return (
    <span className={cn("relative size-12 shrink-0 overflow-hidden rounded-xl bg-muted grid place-items-center", className)}>
      {url
        // eslint-disable-next-line @next/next/no-img-element -- user upload on Supabase Storage
        ? <img src={url} alt={name} loading="lazy" className="size-full object-cover" />
        : <ImageIcon className="size-5 text-muted-foreground/50" aria-hidden />}
    </span>
  );
}
