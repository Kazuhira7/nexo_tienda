// Run: node --import ./lib/ts-resolve.mjs --experimental-strip-types --test lib/offline/sales.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error -- Node's type stripping needs the extension; the Next build resolves it without one
import { applyLocalSale, isMissingOfflineSupport, isNetworkError, pendingFor, pendingLabel, saleRpcArgs, searchLocal, type LocalProduct, type PendingSale } from "./sales.ts";

const p = (id: string, code: string, name: string, stock = 5, active = true): LocalProduct =>
  ({ id, code, name, price: 100, stock_quantity: stock, image_url: null, active, brands: null });

const catalog = [
  p("1", "7441001", "Café Presto 50 g"),
  p("2", "7441002", "Café molido Toro 200 g"),
  p("3", "CAF-1", "Cafetera de aluminio"),
  p("4", "7441003", "Café viejo", 0, false),
  p("5", "8801", "Arroz Faisán 1 lb"),
];

test("búsqueda local: el código exacto del lector va primero", () => {
  assert.equal(searchLocal(catalog, "7441002")[0].id, "2");
  assert.equal(searchLocal(catalog, " 8801 ")[0].id, "5");
});

test("búsqueda local: sin tildes, por palabras y sin inactivos", () => {
  const ids = searchLocal(catalog, "cafe").map((x: LocalProduct) => x.id);
  assert.deepEqual(new Set(ids), new Set(["1", "2", "3"]));
  assert.deepEqual(searchLocal(catalog, "toro cafe").map((x: LocalProduct) => x.id), ["2"]);
  assert.equal(searchLocal(catalog, "viejo").length, 0);
  assert.equal(searchLocal(catalog, "   ").length, 0);
  assert.equal(searchLocal(catalog, "cafe", 2).length, 2);
});

test("lo vendido sin conexión se resta de la copia local (puede quedar en negativo)", () => {
  const next = applyLocalSale(catalog, [
    { product_id: "1", quantity: 2, unit_price: 100, discount: 0 },
    { product_id: "1", quantity: 1, unit_price: 100, discount: 0 },
    { product_id: "5", quantity: 7, unit_price: 100, discount: 0 },
  ]);
  assert.equal(next.find((x: LocalProduct) => x.id === "1")!.stock_quantity, 2);
  assert.equal(next.find((x: LocalProduct) => x.id === "5")!.stock_quantity, -2);
  assert.equal(next.find((x: LocalProduct) => x.id === "2")!.stock_quantity, 5);
  assert.equal(catalog[0].stock_quantity, 5, "no cambia el original");
});

test("errores de red se guardan; los rechazos de la base no", () => {
  assert.equal(isNetworkError({ message: "TypeError: Failed to fetch", code: "" }), true);
  assert.equal(isNetworkError({ message: "Load failed" }), true);
  assert.equal(isNetworkError({ message: "Stock insuficiente para el producto x", code: "P0001" }), false);
  assert.equal(isNetworkError({ message: "duplicate key", code: "23505" }), false);
  assert.equal(isNetworkError(null), false);
});

test("base sin la migración 035", () => {
  assert.equal(isMissingOfflineSupport({ code: "PGRST202", message: "Could not find the function" }), true);
  assert.equal(isMissingOfflineSupport({ code: "P0001", message: "Cliente no encontrado" }), false);
});

const sale = (over: Partial<PendingSale>): PendingSale => ({
  clientId: "c1", orgId: "org-a", userId: "u1", soldAt: "2026-12-10T15:00:00.000Z", customerId: null,
  paymentMethod: "cash", items: [], payments: [], shipping: 0, total: 0, attempts: 0, ...over,
});

test("la venta lleva su código de caja; la hora solo cuenta si fue sin conexión", () => {
  const s = sale({ clientId: "abc" });
  assert.equal(saleRpcArgs(s, true).p_client_id, "abc");
  assert.equal(saleRpcArgs(s, true).p_sold_at, s.soldAt);
  assert.equal(saleRpcArgs(s, true).p_offline, true);
  assert.equal(saleRpcArgs(s, false).p_sold_at, null);
  assert.equal(saleRpcArgs(s, false).p_offline, false);
});

test("solo sube lo de este negocio y esta persona, en orden de hora", () => {
  const list = [
    sale({ clientId: "b", soldAt: "2026-12-10T16:00:00Z" }),
    sale({ clientId: "a", soldAt: "2026-12-10T15:00:00Z" }),
    sale({ clientId: "otro-negocio", orgId: "org-b" }),
    sale({ clientId: "otra-persona", userId: "u2" }),
  ];
  assert.deepEqual(pendingFor(list, "org-a", "u1").map((x: PendingSale) => x.clientId), ["a", "b"]);
});

test("texto del aviso", () => {
  assert.equal(pendingLabel(1), "1 venta por subir");
  assert.equal(pendingLabel(3), "3 ventas por subir");
});
