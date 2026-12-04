// Run: node --import ./lib/ts-resolve.mjs --experimental-strip-types --test lib/expenses.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error -- Node's type stripping needs the extension; the Next build resolves it without one
import { byCategory, monthBounds, shiftMonth, isMonth, profitSummary } from "./expenses.ts";

test("months", () => {
  assert.deepEqual(monthBounds("2026-02"), { from: "2026-02-01", to: "2026-02-28" });
  assert.deepEqual(monthBounds("2028-02"), { from: "2028-02-01", to: "2028-02-29" });
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(isMonth("2026-13"), false);
  assert.equal(isMonth("2026-12"), true);
});

test("totals by category, largest first, exact cents", () => {
  assert.deepEqual(byCategory([
    { category: "otros", amount: 0.1 }, { category: "alquiler", amount: 5000 }, { category: "otros", amount: 0.2 },
  ]), [{ category: "alquiler", amount: 5000 }, { category: "otros", amount: 0.3 }]);
});

test("tienda: ventas − costo − gastos, warns about products without cost", () => {
  const s = profitSummary({ kind: "tienda", sales: 10000, costOfSales: 6000, unitsNoCost: 3, storeIncome: 0, expenses: 1500.5 });
  assert.equal(s.profit, 2499.5);
  assert.equal(s.margin, 25);
  assert.match(s.note ?? "", /^3 unidades vendidas no tienen costo/);
});

test("colectivo: lo que retuvo − gastos; restaurante: ventas − gastos", () => {
  const col = profitSummary({ kind: "colectivo", sales: 50000, costOfSales: 0, unitsNoCost: 0, storeIncome: 8000, expenses: 9000 });
  assert.equal(col.profit, -1000);
  assert.equal(col.lines[0].label, "Lo que te quedó de las marcas");
  const res = profitSummary({ kind: "restaurante", sales: 0, costOfSales: 0, unitsNoCost: 0, storeIncome: 0, expenses: 0 });
  assert.equal(res.profit, 0);
  assert.equal(res.margin, null);
});
