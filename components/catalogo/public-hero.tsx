import type { ReactNode } from "react";
import { initials, shade } from "@/lib/color";
import { cn } from "@/lib/utils";

/** Header of the business's public page (menu or catalog): its color, logo and slogan. */
export function PublicHero({ name, slogan, logoUrl, color, className, children }: {
  name: string;
  slogan: string | null;
  logoUrl: string | null;
  color: string;
  /** Width of the inner column, matching the page body (e.g. "max-w-2xl"). */
  className?: string;
  children?: ReactNode;
}) {
  return (
    <header className="relative overflow-hidden text-white"
      style={{ background: `linear-gradient(150deg, ${shade(color, 0.12)} 0%, ${color} 45%, ${shade(color, -0.45)} 100%)` }}>
      <div aria-hidden className="absolute -right-16 -top-16 size-56 rounded-full bg-white/10" />
      <div aria-hidden className="absolute -left-10 bottom-0 size-32 rounded-full bg-white/5" />
      <div className={cn("relative mx-auto px-5 pb-8 pt-10", className)}>
        <div className="flex items-center gap-4">
          <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white shadow-lg shadow-black/20">
            {logoUrl
              // eslint-disable-next-line @next/next/no-img-element -- business logo on Supabase Storage
              ? <img src={logoUrl} alt={name} className="size-full object-contain p-1.5" />
              : <span className="font-heading text-2xl font-bold" style={{ color }}>{initials(name)}</span>}
          </div>
          <div className="min-w-0">
            <h1 className="break-words font-heading text-2xl font-bold leading-tight sm:text-3xl">{name}</h1>
            {slogan && <p className="mt-1 text-[15px] text-white/85">{slogan}</p>}
          </div>
        </div>
        {children}
      </div>
    </header>
  );
}
