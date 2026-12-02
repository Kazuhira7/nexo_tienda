import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { UtensilsCrossedIcon } from "lucide-react";
import { createAnonClient } from "@/lib/supabase/anon";
import { formatMoney } from "@/lib/money";
import { DEFAULT_BUSINESS_COLOR, readableOnWhite } from "@/lib/color";
import { PublicHero } from "@/components/catalogo/public-hero";
import { PublicFooter } from "@/components/catalogo/public-footer";
import { PublicError } from "@/components/catalogo/public-error";
import { CatalogPage } from "@/components/catalogo/catalog-page";
import type { PublicCatalog, PublicMenu } from "@/types/database";

// Public page of a business, shared by link and QR. Read-only; each RPC returns nothing unless
// the business published it (organizations.menu_public) and its account is open.
//   restaurante       → carta digital (public_menu)
//   retail, colectivo → catálogo de artículos (public_catalog, 028)
// public_menu does not look at the vertical, so a published store also gets an (empty) menu:
// the catalog wins whenever it exists. Both run in parallel to keep the restaurant path fast.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// PostgREST "function not found": public_catalog is not in the database yet (028 pending), not an outage.
const RPC_MISSING = "PGRST202";

type Loaded<T> = { data: T | null; failed: boolean };

const getMenu = cache(async (slug: string, table: string | null): Promise<Loaded<PublicMenu>> => {
  const { data, error } = await createAnonClient().rpc("public_menu", {
    p_slug: slug, p_table: table && UUID.test(table) ? table : null,
  });
  if (error) console.error("public_menu", error.message);
  return { data: (data as PublicMenu | null) ?? null, failed: !!error };
});

const getCatalog = cache(async (slug: string): Promise<Loaded<PublicCatalog>> => {
  const { data, error } = await createAnonClient().rpc("public_catalog", { p_slug: slug });
  if (error && error.code !== RPC_MISSING) console.error("public_catalog", error.message);
  return { data: (data as PublicCatalog | null) ?? null, failed: !!error && error.code !== RPC_MISSING };
});

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ mesa?: string | string[]; marca?: string | string[] }> };

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [{ data: catalog }, { data: menu }] = await Promise.all([getCatalog(slug), getMenu(slug, null)]);
  if (catalog) {
    return {
      title: `Catálogo · ${catalog.name}`,
      description: catalog.slogan ?? `Mira los artículos de ${catalog.name}: fotos y precios.`,
      openGraph: { title: `Catálogo de ${catalog.name}`, images: catalog.logo_url ? [catalog.logo_url] : undefined },
    };
  }
  if (!menu) return { title: "Página no disponible" };
  return {
    title: `Menú · ${menu.name}`,
    description: menu.slogan ?? `Mira el menú de ${menu.name}: platillos, fotos y precios.`,
    openGraph: { title: `Menú de ${menu.name}`, images: menu.logo_url ? [menu.logo_url] : undefined },
  };
}

export default async function PublicBusinessPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const mesa = one(query.mesa), marca = one(query.marca);
  const [catalog, menu] = await Promise.all([getCatalog(slug), getMenu(slug, mesa)]);

  if (catalog.data) return <CatalogPage catalog={catalog.data} brandParam={marca} />;
  // A store whose catalog failed to load would otherwise fall through to an empty restaurant menu.
  if (menu.data && !(catalog.failed && menu.data.categories.length === 0)) return <MenuView menu={menu.data} />;
  if (menu.failed || catalog.failed) {
    const qs = new URLSearchParams();
    if (mesa) qs.set("mesa", mesa);
    if (marca) qs.set("marca", marca);
    return <PublicError retryHref={`/m/${encodeURIComponent(slug)}${qs.size ? `?${qs}` : ""}`} />;
  }
  notFound();
}

/** Carta digital del restaurante: what a guest sees after scanning the QR on the table or the ticket. */
function MenuView({ menu }: { menu: PublicMenu }) {
  const color = menu.brand_color ?? DEFAULT_BUSINESS_COLOR;
  const fmt = (n: number) => formatMoney(Number(n), menu.currency, Number(menu.exchange_rate));
  const categories = menu.categories.filter((c) => c.items.length > 0);
  const anchor = (i: number) => `cat-${i}`;

  return (
    <div className="min-h-svh bg-[#F7F6F3] text-neutral-900" style={{ "--biz": color } as React.CSSProperties}>
      {/* ── Hero ── */}
      <PublicHero name={menu.name} slogan={menu.slogan} logoUrl={menu.logo_url} color={color} className="max-w-2xl">
        {menu.table && (
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-medium backdrop-blur">
            <UtensilsCrossedIcon className="size-4" /> Estás en {menu.table}
          </p>
        )}
      </PublicHero>

      {/* ── Category tabs ── */}
      {categories.length > 1 && (
        <nav className="sticky top-0 z-20 border-b border-black/5 bg-[#F7F6F3]/90 backdrop-blur">
          <div className="mx-auto flex max-w-2xl flex-wrap gap-2 px-5 py-3">
            {categories.map((c, i) => (
              <a key={c.name} href={`#${anchor(i)}`}
                className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition-colors hover:border-[var(--biz)] hover:text-[var(--biz)]">
                {c.name}
              </a>
            ))}
          </div>
        </nav>
      )}

      {/* ── Menu ── */}
      <main className="mx-auto max-w-2xl space-y-9 px-5 py-7">
        {categories.length === 0 && (
          <p className="rounded-2xl border border-dashed border-black/15 bg-white px-5 py-12 text-center text-neutral-600">
            El menú se está preparando. ¡Vuelve pronto!
          </p>
        )}
        {categories.map((c, i) => (
          <section key={c.name} id={anchor(i)} className="scroll-mt-20">
            <h2 className="mb-3 flex items-center gap-2 font-heading text-xl font-bold">
              <span className="h-5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
              {c.name}
            </h2>
            <ul className="space-y-3">
              {c.items.map((item) => (
                <li key={item.id}
                  className={`flex gap-4 rounded-xl border p-3.5 ${item.available ? "border-black/5 bg-white" : "border-dashed border-black/15 bg-neutral-50"}`}>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className={`font-semibold leading-snug ${item.available ? "" : "text-neutral-600"}`}>{item.name}</p>
                    {item.description && <p className="mt-1 text-sm text-neutral-600">{item.description}</p>}
                    <div className="mt-auto flex items-center gap-2 pt-2">
                      <span className="font-heading text-[17px] font-bold" style={{ color: item.available ? readableOnWhite(color) : "#525252" }}>{fmt(item.price)}</span>
                      {!item.available && (
                        <span className="rounded-full bg-neutral-800 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">Agotado</span>
                      )}
                    </div>
                  </div>
                  {item.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element -- dish photo on Supabase Storage
                    <img src={item.image_url} alt={item.name} loading="lazy"
                      className={`size-24 shrink-0 rounded-xl object-cover sm:size-28 ${item.available ? "" : "grayscale"}`} />
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>

      {/* ── Contact + footer ── */}
      <PublicFooter address={menu.address} phone={menu.phone} social={menu.social}
        currency={menu.currency} color={color} madeWith="Carta digital hecha con" className="max-w-2xl" />
    </div>
  );
}
