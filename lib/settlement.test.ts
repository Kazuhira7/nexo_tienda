// Run: node --experimental-strip-types --test lib/settlement.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

// Node needs the .ts extension; TypeScript (bundler resolution) types it without it.
const load = <T,>(path: string): Promise<T> => import(path);
const S = await load<typeof import("./settlement")>("./settlement.ts");
const D = await load<typeof import("./dates")>("./dates.ts");

test("modelo comisión: solo comisión", () => {
  assert.deepEqual(S.computeSettlement({ gross: 10_000, model: "commission", commissionRate: 20, spaceFee: 1_500 }), {
    gross: 10_000, rate: 20, commission: 2_000, fee: 0, cardFee: 0, cardSales: 0, cardFeeRate: 0, net: 8_000,
  });
});

test("modelo cuota: solo cuota", () => {
  assert.deepEqual(S.computeSettlement({ gross: 10_000, model: "space_fee", commissionRate: 20, spaceFee: 1_500 }), {
    gross: 10_000, rate: 0, commission: 0, fee: 1_500, cardFee: 0, cardSales: 0, cardFeeRate: 0, net: 8_500,
  });
});

test("modelo ambos: comisión y cuota", () => {
  assert.deepEqual(S.computeSettlement({ gross: 10_000, model: "both", commissionRate: 15, spaceFee: 1_000 }), {
    gross: 10_000, rate: 15, commission: 1_500, fee: 1_000, cardFee: 0, cardSales: 0, cardFeeRate: 0, net: 7_500,
  });
});

test("modelo sin cobro: neto = ventas", () => {
  assert.deepEqual(S.computeSettlement({ gross: 4_321.5, model: "none", commissionRate: 20, spaceFee: 800 }), {
    gross: 4_321.5, rate: 0, commission: 0, fee: 0, cardFee: 0, cardSales: 0, cardFeeRate: 0, net: 4_321.5,
  });
});

test("redondeo a centavos", () => {
  // 1,234.56 × 12.5 % = 154.32
  const r = S.computeSettlement({ gross: 1_234.56, model: "commission", commissionRate: 12.5, spaceFee: 0 });
  assert.equal(r.commission, 154.32);
  assert.equal(r.net, 1_080.24);
  // 0.1 + 0.2 sin basura de punto flotante
  assert.equal(S.computeSettlement({ gross: 0.1 + 0.2, model: "none", commissionRate: 0, spaceFee: 0 }).gross, 0.3);
  // la mitad se redondea hacia arriba: 33.35 × 15 % = 5.0025 → 5.00; 100.05 × 10 % = 10.005 → 10.01
  assert.equal(S.computeSettlement({ gross: 33.35, model: "commission", commissionRate: 15, spaceFee: 0 }).commission, 5);
  assert.equal(S.computeSettlement({ gross: 100.05, model: "commission", commissionRate: 10, spaceFee: 0 }).commission, 10.01);
  assert.equal(S.round2(1.005), 1.01);
  assert.equal(S.round2(-1.005), -1.01);
  assert.equal(S.round2(-0.001), 0);
  assert.equal(S.sumMoney([0.1, 0.2, "0.3", null]), 0.6);
});

test("entradas inválidas no inventan dinero", () => {
  const r = S.computeSettlement({ gross: -50, model: "both", commissionRate: 150, spaceFee: -10 });
  assert.deepEqual(r, { gross: 0, rate: 100, commission: 0, fee: 0, cardFee: 0, cardSales: 0, cardFeeRate: 0, net: 0 });
  assert.equal(S.computeSettlement({ gross: Number.NaN, model: "both", commissionRate: 10, spaceFee: 0 }).gross, 0);
});

test("neto negativo: la marca le debe a la tienda", () => {
  const r = S.computeSettlement({ gross: 600, model: "both", commissionRate: 10, spaceFee: 1_000 });
  assert.equal(r.net, -460);
  const p = S.settlementPayments(r);
  // se le acredita lo vendido menos comisión, se descuenta solo eso de la cuota y el resto queda pendiente
  assert.deepEqual(p, { payout: 540, feeDiscounted: 540, cash: 0, brandOwes: 460 });
});

test("pago: efectivo a entregar = neto", () => {
  const r = S.computeSettlement({ gross: 10_000, model: "both", commissionRate: 15, spaceFee: 1_000 });
  assert.deepEqual(S.settlementPayments(r), { payout: 8_500, feeDiscounted: 1_000, cash: 7_500, brandOwes: 0 });
  assert.equal(S.settlementPayments(r).cash, r.net);
});

test("pago sin ventas: no hay pago y la cuota queda pendiente", () => {
  const r = S.computeSettlement({ gross: 0, model: "space_fee", commissionRate: 0, spaceFee: 800 });
  assert.deepEqual(S.settlementPayments(r), { payout: 0, feeDiscounted: 0, cash: 0, brandOwes: 800 });
});

test("quincenas: el 15 y el 16", () => {
  assert.deepEqual(D.periodContaining("2026-12-15", "quincenal"), { start: "2026-12-01", end: "2026-12-15" });
  assert.deepEqual(D.periodContaining("2026-12-16", "quincenal"), { start: "2026-12-16", end: "2026-12-31" });
  assert.deepEqual(D.periodContaining("2026-12-01", "quincenal"), { start: "2026-12-01", end: "2026-12-15" });
});

test("quincenas: febrero y meses de 30 y 31 días", () => {
  assert.deepEqual(D.periodContaining("2027-02-20", "quincenal"), { start: "2027-02-16", end: "2027-02-28" });
  assert.deepEqual(D.periodContaining("2028-02-29", "quincenal"), { start: "2028-02-16", end: "2028-02-29" });
  assert.deepEqual(D.periodContaining("2026-11-30", "quincenal"), { start: "2026-11-16", end: "2026-11-30" });
  assert.deepEqual(D.periodContaining("2026-10-31", "quincenal"), { start: "2026-10-16", end: "2026-10-31" });
});

test("meses", () => {
  assert.deepEqual(D.periodContaining("2027-02-10", "mensual"), { start: "2027-02-01", end: "2027-02-28" });
  assert.deepEqual(D.periodContaining("2026-12-31", "mensual"), { start: "2026-12-01", end: "2026-12-31" });
  assert.deepEqual(D.periodContaining("2026-04-16", "mensual"), { start: "2026-04-01", end: "2026-04-30" });
});

test("periodo anterior y siguiente cruzan meses y años", () => {
  assert.deepEqual(D.previousPeriod({ start: "2027-01-01", end: "2027-01-15" }, "quincenal"), { start: "2026-12-16", end: "2026-12-31" });
  assert.deepEqual(D.nextPeriod({ start: "2026-12-16", end: "2026-12-31" }, "quincenal"), { start: "2027-01-01", end: "2027-01-15" });
  assert.deepEqual(D.previousPeriod({ start: "2027-03-01", end: "2027-03-31" }, "mensual"), { start: "2027-02-01", end: "2027-02-28" });
  assert.deepEqual(D.nextPeriod({ start: "2027-02-01", end: "2027-02-15" }, "quincenal"), { start: "2027-02-16", end: "2027-02-28" });
});

test("el periodo cierra según la hora de Nicaragua", () => {
  const tz = "America/Managua"; // UTC−6
  // 15 dic, 11:30 pm en Managua = 16 dic 05:30 UTC: la quincena aún no termina
  assert.equal(D.hasPeriodEnded("2026-12-15", tz, new Date("2026-12-16T05:30:00Z")), false);
  // 16 dic, 12:30 am en Managua: ya terminó
  assert.equal(D.hasPeriodEnded("2026-12-15", tz, new Date("2026-12-16T06:30:00Z")), true);
  // 2 dic 7 pm en Managua (ya es 3 dic en UTC): la quincena en curso es 1–15 dic
  assert.deepEqual(D.currentPeriod("quincenal", tz, new Date("2026-12-03T01:00:00Z")), { start: "2026-12-01", end: "2026-12-15" });
});

test("lista de periodos: el primero está en curso y los demás cerrados", () => {
  const list = D.recentPeriods("quincenal", "America/Managua", 4, new Date("2026-12-02T18:00:00Z"));
  assert.deepEqual(list.map((p) => `${p.start}|${p.end}|${p.open}`), [
    "2026-12-01|2026-12-15|true",
    "2026-11-16|2026-11-30|false",
    "2026-11-01|2026-11-15|false",
    "2026-10-16|2026-10-31|false",
  ]);
});

test("reconoce quincenas y meses completos", () => {
  assert.equal(D.periodKindOf("2026-12-01", "2026-12-15"), "quincenal");
  assert.equal(D.periodKindOf("2026-12-16", "2026-12-31"), "quincenal");
  assert.equal(D.periodKindOf("2026-12-01", "2026-12-31"), "mensual");
  assert.equal(D.periodKindOf("2026-12-02", "2026-12-15"), null);
  assert.equal(D.periodKindOf("2026-12-01", "2026-12-30"), null);
});

test("periodo de la pantalla: por omisión, el último cerrado o el en curso", () => {
  const tz = "America/Managua";
  const now = new Date("2026-12-02T18:00:00Z");
  const last = D.resolvePeriod("quincenal", tz, undefined, undefined, "last-ended", now);
  assert.deepEqual([last.start, last.end, last.open], ["2026-11-16", "2026-11-30", false]);
  assert.deepEqual(last.next, { start: "2026-12-01", end: "2026-12-15" });
  const cur = D.resolvePeriod("quincenal", tz, undefined, undefined, "current", now);
  assert.deepEqual([cur.start, cur.end, cur.open, cur.next], ["2026-12-01", "2026-12-15", true, null]);
  assert.ok(cur.options[0].label.endsWith("· en curso"));
  const month = D.resolvePeriod("mensual", tz, undefined, undefined, "last-ended", now);
  assert.deepEqual([month.start, month.end], ["2026-11-01", "2026-11-30"]);
});

test("periodo de la pantalla: un rango a medias se ajusta a la quincena", () => {
  const now = new Date("2026-12-02T18:00:00Z");
  const p = D.resolvePeriod("quincenal", "America/Managua", "2026-11-03", "2026-11-09", "current", now);
  assert.deepEqual([p.start, p.end], ["2026-11-01", "2026-11-15"]);
  // un periodo antiguo fuera de la lista se agrega a las opciones
  const old = D.resolvePeriod("quincenal", "America/Managua", "2025-01-16", "2025-01-31", "current", now);
  assert.ok(old.options.some((o) => o.start === "2025-01-16" && o.end === "2025-01-31"));
  // un periodo futuro no se acepta: se muestra el en curso
  const future = D.resolvePeriod("quincenal", "America/Managua", "2027-01-01", "2027-01-15", "current", now);
  assert.equal(future.start, "2026-12-01");
});

test("mensualidad una vez al mes: día 15 → quincena 1–15; día 1 → quincena 16–fin", () => {
  assert.equal(S.feeDueInPeriod("2026-12-01", "2026-12-15", 15), true);
  assert.equal(S.feeDueInPeriod("2026-12-16", "2026-12-31", 15), false);
  assert.equal(S.feeDueInPeriod("2026-12-01", "2026-12-15", 1), false);
  assert.equal(S.feeDueInPeriod("2026-12-16", "2026-12-31", 1), true);
  assert.equal(S.feeDueInPeriod("2027-02-16", "2027-02-28", 1), true);
  // sin día guardado se cobra en la segunda quincena (valor por omisión de la columna: 1)
  assert.equal(S.feeDueInPeriod("2026-12-16", "2026-12-31", null), true);
  // liquidación mensual: siempre
  assert.equal(S.feeDueInPeriod("2026-12-01", "2026-12-31", 15), true);
  assert.equal(S.feeDueInPeriod("2026-12-01", "2026-12-31", 1), true);
});

test("cuota que no toca en esta quincena: neto = ventas − comisión", () => {
  const b = S.computeSettlement({ gross: 5000, model: "both", commissionRate: 10, spaceFee: 1500, feeDue: false });
  assert.deepEqual([b.commission, b.fee, b.net], [500, 0, 4500]);
  const c = S.computeSettlement({ gross: 5000, model: "space_fee", commissionRate: 0, spaceFee: 1500, feeDue: true });
  assert.deepEqual([c.fee, c.net], [1500, 3500]);
});

test("mensualidad aparte: no se descuenta aunque toque en la quincena", () => {
  assert.equal(S.feeTakenFromSales("2026-12-01", "2026-12-15", 15, "separate"), false);
  assert.equal(S.feeTakenFromSales("2026-12-01", "2026-12-15", 15, "discount"), true);
  assert.equal(S.feeTakenFromSales("2026-12-16", "2026-12-31", 15, "discount"), false);
  assert.equal(S.feeTakenFromSales("2026-12-16", "2026-12-31", 1, null), true);
  const b = S.computeSettlement({ gross: 3000, model: "space_fee", commissionRate: 0, spaceFee: 45,
    feeDue: S.feeTakenFromSales("2026-12-01", "2026-12-15", 15, "separate") });
  assert.deepEqual([b.fee, b.net], [0, 3000]);
});

test("comisión del POS: se descuenta solo sobre lo vendido con tarjeta", () => {
  // Marca de la hoja real: vendió 5,428.50; 1,050 con tarjeta; POS 7 %; mensualidad 1,850
  const r = S.computeSettlement({ gross: 5_502, model: "space_fee", commissionRate: 0, spaceFee: 1_850, cardSales: 1_050, cardFeeRate: 7 });
  assert.equal(r.cardFee, 73.5);
  assert.equal(r.net, 5_502 - 73.5 - 1_850);
  assert.equal(r.cardFeeRate, 7);
  const pay = S.settlementPayments(r);
  assert.equal(pay.payout, 5_428.5);
  assert.equal(pay.cash, 3_578.5);
});

test("comisión del POS en 0 o sin ventas con tarjeta no cambia nada", () => {
  const a = S.computeSettlement({ gross: 1_000, model: "space_fee", commissionRate: 0, spaceFee: 0, cardSales: 500, cardFeeRate: 0 });
  assert.equal(a.cardFee, 0); assert.equal(a.cardFeeRate, 0); assert.equal(a.net, 1_000);
  const b = S.computeSettlement({ gross: 1_000, model: "space_fee", commissionRate: 0, spaceFee: 0, cardSales: 0, cardFeeRate: 7 });
  assert.equal(b.cardFee, 0); assert.equal(b.cardFeeRate, 0);
  // Nunca más tarjeta que lo vendido
  const c = S.computeSettlement({ gross: 100, model: "none", commissionRate: 0, spaceFee: 0, cardSales: 900, cardFeeRate: 10 });
  assert.equal(c.cardSales, 100); assert.equal(c.cardFee, 10);
});
