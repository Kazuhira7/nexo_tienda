"use client";

import { useMemo, useState } from "react";
import { SearchIcon, XIcon } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { filterCatalog, groupByBrand, sortProducts, whatsappProductLink } from "@/lib/catalog";
import { ProductCard } from "@/components/catalogo/product-card";
import type { PublicCatalog, PublicCatalogProduct } from "@/types/database";

// How many articles render at once; "Ver más" adds the next batch (slow phones, big stores).
const PAGE = 48;

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** Search, brand chips (collectives) and the grid of articles. Filters run in the browser. */
export function CatalogView({ catalog, initialBrandId }: { catalog: PublicCatalog; initialBrandId: string | null }) {
  const { brands, currency, phone } = catalog;
  const showBrands = catalog.vertical === "colectivo" && brands.length > 0;

  const [query, setQuery] = useState("");
  const [brandId, setBrandId] = useState<string | null>(showBrands ? initialBrandId : null);
  const [visible, setVisible] = useState(PAGE);

  const brandNames = useMemo(() => new Map(brands.map((b) => [b.id, b.name])), [brands]);
  const sorted = useMemo(() => sortProducts(catalog.products, brands), [catalog.products, brands]);
  const results = useMemo(() => filterCatalog(sorted, { brandId, query }), [sorted, brandId, query]);
  const shown = results.slice(0, visible);
  const rest = results.length - shown.length;
  const brandName = brandId ? brandNames.get(brandId) ?? null : null;
  const q = query.trim();
  // Collective, "Todas", no search: one section per brand. While searching, a flat list where
  // each card names its brand (inside a section or a brand filter it would only repeat it).
  const groups = showBrands && brandId === null && !q ? groupByBrand(shown, brands) : null;
  const cardShowsBrand = showBrands && brandId === null && !groups;

  function selectBrand(id: string | null) {
    setBrandId(id);
    setVisible(PAGE);
    // Each brand has its own shareable link (?marca=<id>); no reload, no extra history entry.
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("marca", id); else url.searchParams.delete("marca");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }

  function search(value: string) {
    setQuery(value);
    setVisible(PAGE);
  }

  function showAll() {
    search("");
    selectBrand(null);
  }

  const card = (p: PublicCatalogProduct) => (
    <ProductCard key={p.id} product={p}
      brandName={cardShowsBrand && p.brand_id ? brandNames.get(p.brand_id) ?? null : null}
      price={formatMoney(Number(p.price), currency, Number(catalog.exchange_rate))}
      whatsappHref={whatsappProductLink(phone, p)} />
  );
  const grid = (items: PublicCatalogProduct[]) => (
    <ul className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">{items.map(card)}</ul>
  );

  if (catalog.products.length === 0) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-7">
        <p className="rounded-2xl border border-dashed border-black/15 bg-white px-5 py-12 text-center text-neutral-700">
          Este negocio todavía no tiene artículos publicados.
        </p>
      </main>
    );
  }

  const summary = q
    ? `${plural(results.length, "resultado", "resultados")} para “${q}”${brandName ? ` en ${brandName}` : ""}`
    : `${plural(results.length, "artículo", "artículos")}${brandName ? ` de ${brandName}` : ""}`;

  return (
    <>
      {/* ── Search (sticky) ── */}
      <div className="sticky top-0 z-20 border-b border-black/5 bg-[#F7F6F3]/90 backdrop-blur">
        <div className="mx-auto max-w-5xl px-5 py-3">
          <label htmlFor="catalog-search" className="sr-only">Buscar artículos</label>
          <div className="relative">
            <SearchIcon aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-neutral-500" />
            <input id="catalog-search" type="search" inputMode="search" enterKeyHint="search" autoComplete="off"
              value={query} onChange={(e) => search(e.target.value)}
              placeholder="Buscar por nombre o código"
              className="h-12 w-full appearance-none rounded-xl border border-black/10 bg-white pl-11 pr-12 text-base text-neutral-900 placeholder:text-neutral-500 focus:border-[var(--biz-ink)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--biz-ink)] [&::-webkit-search-cancel-button]:appearance-none" />
            {query && (
              <button type="button" onClick={() => search("")} aria-label="Borrar búsqueda"
                className="absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-neutral-600 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-[var(--biz-ink)]">
                <XIcon aria-hidden className="size-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-5 pb-10 pt-5">
        {/* ── Brand chips (collectives): they wrap, never scroll sideways ── */}
        {showBrands && (
          <nav aria-label="Marcas" className="mb-5 flex flex-wrap gap-2">
            {[{ id: null, name: "Todas" }, ...brands].map((b) => {
              const on = brandId === b.id;
              return (
                <button key={b.id ?? "todas"} type="button" aria-pressed={on} onClick={() => selectBrand(b.id)}
                  className={`min-h-11 rounded-full border px-4 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--biz-ink)] ${
                    on ? "border-[var(--biz-ink)] bg-[var(--biz-ink)] text-white"
                       : "border-black/10 bg-white text-neutral-800 hover:border-[var(--biz-ink)] hover:text-[var(--biz-ink)]"}`}>
                  {b.name}
                </button>
              );
            })}
          </nav>
        )}

        <p role="status" className="mb-3 break-words text-sm text-neutral-700">{summary}</p>

        {results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white px-5 py-10 text-center">
            <p className="break-words font-semibold text-neutral-900">No encontramos artículos con “{q}”{brandName ? ` en ${brandName}` : ""}.</p>
            <p className="mt-1 text-sm text-neutral-700">Revisa cómo lo escribiste o busca por el código del artículo.</p>
            <button type="button" onClick={showAll}
              className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-[var(--biz-ink)] px-5 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--biz-ink)]">
              Ver todos
            </button>
          </div>
        ) : groups ? (
          <div className="space-y-8">
            {groups.map((g) => (
              <section key={g.brand?.id ?? "sin-marca"} aria-labelledby={`marca-${g.brand?.id ?? "otros"}`}>
                <h2 id={`marca-${g.brand?.id ?? "otros"}`} className="mb-3 flex items-center gap-2 break-words font-heading text-xl font-bold text-neutral-900">
                  <span aria-hidden className="h-5 w-1.5 shrink-0 rounded-full bg-[var(--biz)]" />
                  {g.brand?.name ?? "Otros artículos"}
                </h2>
                {grid(g.products)}
              </section>
            ))}
          </div>
        ) : (
          <>
            <h2 className="sr-only">{brandName ?? "Artículos"}</h2>
            {grid(shown)}
          </>
        )}

        {rest > 0 && (
          <button type="button" onClick={() => setVisible((v) => v + PAGE)}
            className="mx-auto mt-6 flex min-h-11 items-center rounded-lg border border-[var(--biz-line)] bg-white px-5 text-sm font-semibold text-[var(--biz-ink)] hover:bg-[var(--biz-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--biz-ink)]">
            Ver más artículos ({rest === 1 ? "queda 1" : `quedan ${rest.toLocaleString("en-US")}`})
          </button>
        )}
      </main>
    </>
  );
}
