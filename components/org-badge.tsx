import { BRAND } from "@/lib/brand";
import { initials } from "@/lib/color";
import { cn } from "@/lib/utils";

/** The business's logo (or its initials in its own color) + its name: the identity at the top of the app.
 *  ventti only appears small ("en ventti"): the system is the business's, not ours. */
export function OrgBadge({ orgName, orgLogo, size = "md", tone = "light", className }: {
  orgName?: string; orgLogo?: string | null; size?: "sm" | "md"; tone?: "light" | "dark"; className?: string;
}) {
  const box = size === "sm" ? "size-8 rounded-lg" : "size-10 rounded-xl";
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      {orgLogo
        // eslint-disable-next-line @next/next/no-img-element -- user upload on Supabase Storage
        ? <img src={orgLogo} alt="" className={cn(box, "shrink-0 bg-white object-contain p-0.5", tone === "light" && "border")} />
        : (
          <span aria-hidden className={cn(box, "grid shrink-0 place-items-center bg-primary font-heading font-bold text-primary-foreground", size === "sm" ? "text-xs" : "text-sm")}>
            {initials(orgName || BRAND.displayName)}
          </span>
        )}
      <span className="min-w-0">
        <span className={cn("block truncate font-heading font-bold leading-tight", size === "sm" ? "text-sm" : "text-[15px]")}>
          {orgName || BRAND.displayName}
        </span>
        <span className={cn("block text-[11px] leading-tight", tone === "dark" ? "text-slate-400" : "text-muted-foreground")}>
          en <span className="font-display font-bold">{BRAND.name}</span>
        </span>
      </span>
    </span>
  );
}
