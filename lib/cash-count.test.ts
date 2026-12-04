// Run: node --import ./lib/ts-resolve.mjs --experimental-strip-types --test lib/cash-count.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error -- Node's type stripping needs the extension; the Next build resolves it without one
import { expectedCash, countedTotal, parseAmount, drawerResult } from "./cash-count.ts";

test("expected cash adds abonos and takes out what was paid from the drawer", () => {
  assert.equal(expectedCash({ opening: 500, cashSales: 1250.5, cashAbonos: 300, cashExpenses: 120.25 }), 1930.25);
  assert.equal(expectedCash({ opening: 0, cashSales: 0, cashAbonos: 0, cashExpenses: 0 }), 0);
});

test("dollars count at the day's rate", () => {
  assert.equal(countedTotal(1000, 20, 36.63), 1732.6);
  assert.equal(countedTotal(0.1, 0, 36.63), 0.1);
  assert.equal(countedTotal(100, 5, 0), 100);
});

test("amount parsing and result", () => {
  assert.equal(parseAmount(""), null);
  assert.equal(parseAmount("12,5"), 12.5);
  assert.ok(Number.isNaN(parseAmount("-1")));
  assert.ok(Number.isNaN(parseAmount("abc")));
  assert.equal(drawerResult(0.001), "cuadrada");
  assert.equal(drawerResult(5), "sobrante");
  assert.equal(drawerResult(-0.5), "faltante");
});
