import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error -- Node's type stripping needs the extension; the Next build resolves it without one
import { cleanLines, deliveryProblem, deliveryTotals, lineChange, type SavedLine } from "./deliveries.ts";

const line = { code: "B1", name: "Blusa", price: 300, quantity: 2 };

test("deliveryProblem accepts good lines and names the first problem", () => {
  assert.equal(deliveryProblem([line]), null);
  assert.equal(deliveryProblem([]), "Agrega al menos un producto a la entrega.");
  assert.equal(deliveryProblem([{ ...line, code: " " }]), "Escribe el código del producto 1.");
  assert.equal(deliveryProblem([line, { ...line, name: "" }]), "Escribe el nombre del producto 2 (B1).");
  assert.equal(deliveryProblem([{ ...line, price: -1 }]), "Revisa el precio de Blusa.");
  assert.equal(deliveryProblem([{ ...line, quantity: 1.5 }]), "Revisa la cantidad de Blusa.");
  assert.equal(deliveryProblem([{ ...line, quantity: 0 }]), "Revisa la cantidad de Blusa.");
  assert.equal(deliveryProblem([line, { ...line, code: "b1 ", name: "Otra" }]), "El código b1 está dos veces en la entrega.");
});

test("cleanLines trims and rounds to the cent", () => {
  assert.deepEqual(cleanLines([{ code: " B1 ", name: " Blusa ", price: 299.999, quantity: 2, product_id: "" }]),
    [{ product_id: null, code: "B1", name: "Blusa", price: 300, quantity: 2 }]);
  assert.equal(cleanLines([{ ...line, id: "x" }])[0].id, "x");
});

const saved = (over: Partial<SavedLine>): SavedLine => ({
  id: "1", product_id: null, code: "B1", name: "Blusa", price: 300, quantity: 2,
  orig_code: null, orig_name: null, orig_price: null, orig_quantity: null, added_in_review: false, removed: false, ...over,
});

test("lineChange tells what the store corrected", () => {
  assert.deepEqual(lineChange(saved({})), { kind: "same" });
  assert.deepEqual(lineChange(saved({ orig_code: "B1", orig_name: "Blusa", orig_price: 300, orig_quantity: 2 })), { kind: "same" });
  assert.deepEqual(lineChange(saved({ added_in_review: true })), { kind: "added" });
  assert.deepEqual(lineChange(saved({ removed: true })), { kind: "removed" });
  assert.deepEqual(lineChange(saved({ orig_code: "B1", orig_name: "Blusa", orig_price: 30, orig_quantity: 3 })), {
    kind: "changed",
    fields: [{ field: "price", from: 30, to: 300 }, { field: "quantity", from: 3, to: 2 }],
  });
});

test("deliveryTotals skips removed lines", () => {
  assert.deepEqual(deliveryTotals([{ price: 300, quantity: 2 }, { price: 0.1, quantity: 3 }, { price: 99, quantity: 9, removed: true }]),
    { pieces: 5, value: 600.3 });
});
