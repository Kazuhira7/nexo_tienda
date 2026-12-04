// Run: node --experimental-strip-types --test lib/pos-payment.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

const load = <T,>(path: string): Promise<T> => import(path);
const P = await load<typeof import("./pos-payment")>("./pos-payment.ts");
const fmt = (n: number) => `C$${n.toFixed(2)}`;
const ACC = ["Maikel", "Daniel", "Nazely"];

test("sin elegir no se puede cobrar", () => {
  const r = P.resolvePayment(P.EMPTY_CHOICE, 100, [], fmt);
  assert.equal(r.ok, false); assert.equal(r.message, "Elige cómo paga");
});

test("un solo método cubre el total", () => {
  const r = P.resolvePayment({ mode: "cash", account: "", parts: [] }, 450, ACC, fmt);
  assert.deepEqual(r.payments, [{ method: "cash", amount: 450, account: null }]);
  assert.equal(r.method, "cash");
});

test("transferencia pide la cuenta solo si el negocio tiene varias", () => {
  assert.equal(P.resolvePayment({ mode: "transfer", account: "", parts: [] }, 100, ACC, fmt).message, "Elige a qué cuenta transfirió");
  const ok = P.resolvePayment({ mode: "transfer", account: "Daniel", parts: [] }, 100, ACC, fmt);
  assert.deepEqual(ok.payments, [{ method: "transfer", amount: 100, account: "Daniel" }]);
  const single = P.resolvePayment({ mode: "transfer", account: "", parts: [] }, 100, [], fmt);
  assert.deepEqual(single.payments, [{ method: "transfer", amount: 100, account: null }]);
});

test("pago dividido: un monto vacío toma lo que falta", () => {
  const r = P.resolvePayment({ mode: "split", account: "", parts: [
    { method: "cash", amount: "300", account: "" },
    { method: "transfer", amount: "", account: "Maikel" },
  ] }, 500, ACC, fmt);
  assert.equal(r.ok, true);
  assert.equal(r.method, "mixed");
  assert.deepEqual(r.payments, [
    { method: "cash", amount: 300, account: null },
    { method: "transfer", amount: 200, account: "Maikel" },
  ]);
  assert.equal(P.paymentSummary(r.payments, fmt), "Efectivo C$300.00 + Transferencia · Maikel C$200.00");
});

test("pago dividido: falta, sobra y montos inválidos", () => {
  const base = (a: string, b: string) => ({ mode: "split" as const, account: "", parts: [
    { method: "cash" as const, amount: a, account: "" }, { method: "pos" as const, amount: b, account: "" },
  ] });
  assert.equal(P.resolvePayment(base("100", "100"), 250, [], fmt).message, "Falta C$50.00");
  assert.equal(P.resolvePayment(base("200", "100"), 250, [], fmt).message, "Sobra C$50.00");
  assert.equal(P.resolvePayment(base("abc", "100"), 250, [], fmt).message, "Revisa los montos: solo números");
  assert.match(P.resolvePayment(base("", ""), 250, [], fmt).message!, /puedes dejar una vacía/);
  assert.match(P.resolvePayment(base("250", ""), 250, [], fmt).message!, /quita la forma de pago vacía/);
  assert.equal(P.resolvePayment(base("100.10", "149,90"), 250, [], fmt).ok, true);
});

test("dos transferencias a cuentas distintas son un solo método", () => {
  const r = P.resolvePayment({ mode: "split", account: "", parts: [
    { method: "transfer", amount: "100", account: "Maikel" }, { method: "transfer", amount: "50", account: "Nazely" },
  ] }, 150, ACC, fmt);
  assert.equal(r.method, "transfer");
  const missing = P.resolvePayment({ mode: "split", account: "", parts: [
    { method: "transfer", amount: "100", account: "" }, { method: "cash", amount: "50", account: "" },
  ] }, 150, ACC, fmt);
  assert.equal(missing.message, "Elige a qué cuenta fue cada transferencia");
});

test("fiado: needs the business to allow it and a customer", () => {
  const credit: import("./pos-payment").PaymentChoice = { mode: "credit", account: "", parts: [] };
  assert.equal(P.resolvePayment(credit, 250, [], fmt).message, "El fiado no está activado en Configuración → Cobros");
  assert.equal(P.resolvePayment(credit, 250, [], fmt, { enabled: true, hasCustomer: false }).message, "Elige el cliente para fiar");
  const ok = P.resolvePayment(credit, 250, [], fmt, { enabled: true, hasCustomer: true });
  assert.equal(ok.ok, true);
  assert.equal(ok.method, "credit");
  assert.deepEqual(ok.payments, [{ method: "credit", amount: 250, account: null }]);
});

test("fiado: a split can leave part on credit", () => {
  const split: import("./pos-payment").PaymentChoice = { mode: "split", account: "", parts: [
    { method: "cash", amount: "100", account: "" },
    { method: "credit", amount: "", account: "" },
  ] };
  assert.equal(P.resolvePayment(split, 500, [], fmt, { enabled: true, hasCustomer: false }).message, "Elige el cliente para fiar");
  const ok = P.resolvePayment(split, 500, [], fmt, { enabled: true, hasCustomer: true });
  assert.equal(ok.method, "mixed");
  assert.deepEqual(ok.payments.map((p) => [p.method, p.amount]), [["cash", 100], ["credit", 400]]);
  assert.equal(P.paymentSummary(ok.payments, fmt), "Efectivo C$100.00 + Fiado C$400.00");
});
