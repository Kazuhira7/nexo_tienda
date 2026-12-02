// Run: node --experimental-strip-types --test lib/catalog.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

// Node needs the .ts extension; TypeScript (bundler resolution) types it without it.
const load = <T,>(path: string): Promise<T> => import(path);
const C = await load<typeof import("./catalog")>("./catalog.ts");

const brands = [
  { id: "b-sol", name: "Sol de Masaya" },
  { id: "b-arte", name: "Árbol de Arte" },
];
const p = (id: string, name: string, brand_id: string | null, extra: { code?: string; description?: string | null } = {}) => ({
  id, name, brand_id, code: extra.code ?? id.toUpperCase(), description: extra.description ?? null,
});
const products = [
  p("p1", "Hamaca matrimonial", "b-sol", { code: "HAM-01", description: "Algodón tejido a mano en Masaya" }),
  p("p2", "Café Jinotega 1 lb", null, { code: "CAF-12" }),
  p("p3", "Aretes de jícaro", "b-arte", { code: "ARE-03" }),
  p("p4", "Bolso de cuero", "b-sol", { code: "BOL-07" }),
  p("p5", "Taza de barro", "b-borrada", { code: "TAZ-02" }),
];

test("normalizeText quita tildes, mayúsculas y espacios de más", () => {
  assert.equal(C.normalizeText("  Café   JINÓTEGA  "), "cafe jinotega");
  assert.equal(C.normalizeText("Ñandú"), "nandu");
  assert.equal(C.normalizeText(null), "");
});

test("matchesQuery busca sin tildes en nombre, código y descripción", () => {
  assert.equal(C.matchesQuery(products[1], "cafe"), true);
  assert.equal(C.matchesQuery(products[1], "caf-12"), true);
  assert.equal(C.matchesQuery(products[0], "algodon masaya"), true);
  assert.equal(C.matchesQuery(products[0], "masaya seda"), false);
  assert.equal(C.matchesQuery(products[2], "   "), true);
});

test("filterCatalog combina marca y búsqueda y respeta el orden", () => {
  assert.deepEqual(C.filterCatalog(products, { brandId: "b-sol" }).map((x) => x.id), ["p1", "p4"]);
  assert.deepEqual(C.filterCatalog(products, { brandId: "b-sol", query: "cuero" }).map((x) => x.id), ["p4"]);
  assert.deepEqual(C.filterCatalog(products, { query: "JICARO" }).map((x) => x.id), ["p3"]);
  assert.equal(C.filterCatalog(products, {}).length, products.length);
  assert.deepEqual(C.filterCatalog(products, { query: "computadora" }), []);
});

test("resolveBrandId solo acepta marcas publicadas", () => {
  assert.equal(C.resolveBrandId(brands, "b-arte"), "b-arte");
  assert.equal(C.resolveBrandId(brands, "b-borrada"), null);
  assert.equal(C.resolveBrandId(brands, ""), null);
  assert.equal(C.resolveBrandId(brands, undefined), null);
});

test("sortProducts: marca A→Z (con tildes), luego nombre; sin marca al final", () => {
  assert.deepEqual(C.sortProducts(products, brands).map((x) => x.id), ["p3", "p4", "p1", "p2", "p5"]);
});

test("groupByBrand arma secciones por marca y deja lo demás en un grupo sin marca", () => {
  const groups = C.groupByBrand(products, brands);
  assert.deepEqual(groups.map((g) => g.brand?.name ?? null), ["Árbol de Arte", "Sol de Masaya", null]);
  assert.deepEqual(groups.map((g) => g.products.map((x) => x.id)), [["p3"], ["p4", "p1"], ["p2", "p5"]]);
  assert.deepEqual(C.groupByBrand([], brands), []);
});

test("whatsappNumber agrega 505 a números de 8 dígitos", () => {
  assert.equal(C.whatsappNumber("8888-1234"), "50588881234");
  assert.equal(C.whatsappNumber("+505 8888 1234"), "50588881234");
  assert.equal(C.whatsappNumber("(506) 7000-1234"), "50670001234");
  assert.equal(C.whatsappNumber("2270"), null);
  assert.equal(C.whatsappNumber(null), null);
});

test("whatsappProductLink arma el mensaje con nombre y código", () => {
  const url = C.whatsappProductLink("8888-1234", { name: "Hamaca matrimonial", code: "HAM-01" });
  assert.ok(url);
  const u = new URL(url);
  assert.equal(u.origin + u.pathname, "https://wa.me/50588881234");
  assert.equal(u.searchParams.get("text"), "Hola, me interesa Hamaca matrimonial (HAM-01) que vi en su catálogo.");
  assert.equal(
    new URL(C.whatsappProductLink("88881234", { name: "Taza", code: " " })!).searchParams.get("text"),
    "Hola, me interesa Taza que vi en su catálogo.",
  );
  assert.equal(C.whatsappProductLink(null, { name: "Taza", code: "T-1" }), null);
});
