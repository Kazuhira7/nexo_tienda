import { DEFAULT_BUSINESS_COLOR, readableOnWhite, shade } from "@/lib/color";
import { resolveBrandId } from "@/lib/catalog";
import { PublicHero } from "@/components/catalogo/public-hero";
import { PublicFooter } from "@/components/catalogo/public-footer";
import { CatalogView } from "@/components/catalogo/catalog-view";
import type { PublicCatalog } from "@/types/database";

/** Public catalog of a store or collective: /m/<slug>, and /m/<slug>?marca=<id> for one brand. */
export function CatalogPage({ catalog, brandParam }: { catalog: PublicCatalog; brandParam: string | null }) {
  const color = catalog.brand_color ?? DEFAULT_BUSINESS_COLOR;
  const vars = {
    "--biz": color,
    "--biz-ink": readableOnWhite(color), // text and filled buttons on white (4.5:1)
    "--biz-tint": shade(color, 0.9),     // photo placeholder, hover
    "--biz-line": shade(color, 0.55),    // outlined buttons
  } as React.CSSProperties;

  return (
    <div className="min-h-svh bg-[#F7F6F3] text-neutral-900" style={vars}>
      <PublicHero name={catalog.name} slogan={catalog.slogan} logoUrl={catalog.logo_url} color={color} className="max-w-5xl" />
      <CatalogView catalog={catalog} initialBrandId={resolveBrandId(catalog.brands, brandParam)} />
      <PublicFooter address={catalog.address} phone={catalog.phone} social={catalog.social}
        currency={catalog.currency} color={color} madeWith="Catálogo hecho con" className="max-w-5xl" />
    </div>
  );
}
