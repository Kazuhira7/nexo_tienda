// Run: node --import ./lib/ts-resolve.mjs --experimental-strip-types --test lib/credits.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error -- Node's type stripping needs the extension; the Next build resolves it without one
import { customerCredit, statementText, whatsappLink, daysBetween } from "./credits.ts";

const fmt = (n: number) => `C$${n.toFixed(2)}`;
const sale = (n: number, createdAt: string, due: string, amount: number) =>
  ({ saleId: `s${n}`, saleNumber: n, createdAt, due, amount });

test("abonos pay the oldest fiado first", () => {
  const c = customerCredit(
    [sale(2, "2026-11-20T10:00:00Z", "2026-12-20", 400), sale(1, "2026-11-01T10:00:00Z", "2026-12-01", 250)],
    [{ amount: 300, createdAt: "2026-11-25T10:00:00Z" }],
    "2026-12-04",
  );
  assert.deepEqual(c.lines.map((l) => [l.saleNumber, l.paid, l.pending, l.status]), [
    [1, 250, 0, "pagado"],
    [2, 50, 350, "al_dia"],
  ]);
  assert.equal(c.balance, 350);
  assert.equal(c.overdue, 0);
  assert.equal(c.nextDue, "2026-12-20");
});

test("overdue, due today and days late", () => {
  const c = customerCredit(
    [sale(1, "2026-11-01T10:00:00Z", "2026-11-30", 100), sale(2, "2026-11-10T10:00:00Z", "2026-12-04", 80)],
    [],
    "2026-12-04",
  );
  assert.deepEqual(c.lines.map((l) => [l.status, l.daysLate]), [["vencido", 4], ["vence_hoy", 0]]);
  assert.equal(c.overdue, 100);
  assert.equal(c.maxLate, 4);
  assert.equal(daysBetween("2026-11-30", "2026-12-04"), 4);
});

test("cents stay exact", () => {
  const c = customerCredit([sale(1, "2026-12-01T00:00:00Z", "2026-12-31", 0.3)], [{ amount: 0.1, createdAt: "x" }, { amount: 0.2, createdAt: "y" }], "2026-12-04");
  assert.equal(c.balance, 0);
  assert.equal(c.lines[0].status, "pagado");
});

test("estado de cuenta and WhatsApp link", () => {
  const c = customerCredit([sale(7, "2026-11-01T00:00:00Z", "2026-11-30", 500)], [{ amount: 200, createdAt: "z" }], "2026-12-04");
  const text = statementText("Juana", "Tienda Sol", c, fmt, (d) => d);
  assert.equal(text, [
    "Hola Juana, este es tu estado de cuenta en Tienda Sol:",
    "• Compra #7: debes C$300.00 (venció el 2026-11-30)",
    "Abonos recibidos: C$200.00",
    "Total por pagar: C$300.00",
  ].join("\n"));
  assert.equal(whatsappLink("8888-1234", "hola"), "https://wa.me/50588881234?text=hola");
  assert.equal(whatsappLink("+1 305 555 0100", "a b"), "https://wa.me/13055550100?text=a%20b");
  assert.equal(whatsappLink("", "x"), null);
});
