import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error -- Node's type stripping needs the extension; the Next build resolves it without one
import { kardexColumns, kardexRows, moveDetail, moveLabel, type KardexMove } from "./kardex.ts";

const mv = (p: Partial<KardexMove>): KardexMove => ({
  kind: "ajuste", quantity: 0, balance: 0, unit_cost: null, note: null, created_at: "2026-12-01T10:00:00Z", sale_number: null, ...p,
});

test("kardex: en un colectivo la entrada y el retiro son de la marca", () => {
  assert.equal(moveLabel("entrada", true), "Entrada de la marca");
  assert.equal(moveLabel("retiro", true), "Retiro de la marca");
  assert.equal(moveLabel("entrada", false), "Entrada");
  assert.equal(moveLabel("anulacion", false), "Venta anulada");
});

test("kardex: la venta muestra su número; lo demás, su nota", () => {
  assert.equal(moveDetail(mv({ kind: "venta", sale_number: 12 })), "Venta #12");
  assert.equal(moveDetail(mv({ kind: "anulacion", sale_number: 12 })), "Se anuló la venta #12");
  assert.equal(moveDetail(mv({ kind: "ajuste", note: "Dañado" })), "Dañado");
  assert.equal(moveDetail(mv({ kind: "entrada" })), "");
});

test("kardex en Excel: del más viejo al más nuevo, entra y sale en columnas separadas", () => {
  const rows = kardexRows([
    mv({ kind: "venta", quantity: -2, balance: 8, sale_number: 3, created_at: "2026-12-02T10:00:00Z" }),
    mv({ kind: "inicial", quantity: 10, balance: 10, unit_cost: 50, note: "Saldo al activar el kardex", created_at: "2026-12-01T10:00:00Z" }),
  ], false, (iso) => iso.slice(0, 10));
  assert.deepEqual(rows, [
    ["2026-12-01", "Saldo inicial", "Saldo al activar el kardex", 10, null, 10, 50],
    ["2026-12-02", "Venta", "Venta #3", null, 2, 8, null],
  ]);
});

test("kardex en Excel de un colectivo: sin columna de costo", () => {
  assert.equal(kardexColumns(true).length, 6);
  assert.equal(kardexColumns(false).at(-1)?.header, "Costo unitario");
  const [row] = kardexRows([mv({ kind: "entrada", quantity: 3, balance: 3, unit_cost: 40 })], true, () => "hoy");
  assert.deepEqual(row, ["hoy", "Entrada de la marca", null, 3, null, 3]);
});
