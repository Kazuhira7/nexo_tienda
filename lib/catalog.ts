// Funciones PURAS del catálogo público (tiendas y colectivos): búsqueda, filtro por marca,
// orden, agrupación y enlace de WhatsApp. Sin imports "@/": node las prueba directamente
// (node --experimental-strip-types --test lib/catalog.test.ts).

export interface CatalogBrandLike { id: string; name: string }
export interface CatalogProductLike {
  id:          string;
  code:        string;
  name:        string;
  description: string | null;
  brand_id:    string | null;
}

const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });

/** "  Café   NICA " → "cafe nica": sin tildes, minúsculas, espacios simples. */
export function normalizeText(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Every word of the query must appear in the name, code or description (any order, no accents). */
export function matchesQuery(product: CatalogProductLike, query: string): boolean {
  const words = normalizeText(query).split(" ").filter(Boolean);
  if (words.length === 0) return true;
  const haystack = normalizeText(`${product.name} ${product.code} ${product.description ?? ""}`);
  return words.every((w) => haystack.includes(w));
}

/** The brand id from the URL, only if it is one of the published brands; otherwise null ("Todas"). */
export function resolveBrandId(brands: readonly CatalogBrandLike[], id: string | null | undefined): string | null {
  return id && brands.some((b) => b.id === id) ? id : null;
}

/** Products of one brand (or all when brandId is null) that match the search. Keeps the given order. */
export function filterCatalog<P extends CatalogProductLike>(
  products: readonly P[], opts: { brandId?: string | null; query?: string },
): P[] {
  const { brandId = null, query = "" } = opts;
  return products.filter((p) => (brandId === null || p.brand_id === brandId) && matchesQuery(p, query));
}

/** Brand name (A→Z, products without a brand last), then product name. Stable and accent-aware. */
export function sortProducts<P extends CatalogProductLike>(products: readonly P[], brands: readonly CatalogBrandLike[]): P[] {
  const names = new Map(brands.map((b) => [b.id, b.name]));
  const brandOf = (p: P) => (p.brand_id ? names.get(p.brand_id) ?? null : null);
  return [...products].sort((a, b) => {
    const ba = brandOf(a), bb = brandOf(b);
    if (ba !== bb) {
      if (ba === null) return 1;
      if (bb === null) return -1;
      const byBrand = collator.compare(ba, bb);
      if (byBrand !== 0) return byBrand;
    }
    return collator.compare(a.name, b.name) || collator.compare(a.code, b.code);
  });
}

export interface CatalogGroup<P> { brand: CatalogBrandLike | null; products: P[] }

/** Sections by brand, in brand order; products without a known brand go in a last group (brand null). */
export function groupByBrand<P extends CatalogProductLike>(products: readonly P[], brands: readonly CatalogBrandLike[]): CatalogGroup<P>[] {
  const byId = new Map(brands.map((b) => [b.id, b]));
  const groups = new Map<string | null, CatalogGroup<P>>();
  for (const p of sortProducts(products, brands)) {
    const brand = (p.brand_id && byId.get(p.brand_id)) || null;
    const key = brand?.id ?? null;
    let g = groups.get(key);
    if (!g) { g = { brand, products: [] }; groups.set(key, g); }
    g.products.push(p);
  }
  return [...groups.values()];
}

/** Phone as wa.me wants it: digits only, with Nicaragua's 505 when the number has 8 digits. */
export function whatsappNumber(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length === 8) return `505${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return null;
}

/** wa.me link asking the business about one product, or null when the business has no usable phone. */
export function whatsappProductLink(phone: string | null | undefined, product: Pick<CatalogProductLike, "name" | "code">): string | null {
  const number = whatsappNumber(phone);
  if (!number) return null;
  const code = product.code.trim();
  const text = `Hola, me interesa ${product.name.trim()}${code ? ` (${code})` : ""} que vi en su catálogo.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
