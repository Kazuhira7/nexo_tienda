// Run: node --experimental-strip-types --test lib/payment-split.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

const load = <T,>(path: string): Promise<T> => import(path);
const P = await load<typeof import("./payment-split")>("./payment-split.ts");

const obj = (m: Map<string, number>) => Object.fromEntries(m);

test("canales y nombres", () => {
  assert.equal(P.channelOf("transfer", "Maikel"), "transfer:Maikel");
  assert.equal(P.channelOf("transfer", null), "transfer");
  assert.equal(P.channelOf("cash", "Maikel"), "cash");
  assert.equal(P.channelLabel("transfer:Daniel"), "Transferencia · Daniel");
  assert.equal(P.channelLabel("pos"), "Tarjeta (POS)");
  assert.equal(P.channelShortLabel("transfer:Nazely"), "Transf. Nazely");
});

test("orden: efectivo, tarjeta, transferencias en el orden del negocio, mixto al final", () => {
  const order = P.sortChannels(["mixed", "transfer:Nazely", "pos", "transfer:Maikel", "cash", "transfer:Vieja"], ["Maikel", "Daniel", "Nazely"]);
  assert.deepEqual(order, ["cash", "pos", "transfer:Maikel", "transfer:Nazely", "transfer:Vieja", "mixed"]);
});

test("ventas sin pagos detallados usan su forma de pago; mixto queda sin desglose", () => {
  assert.deepEqual(P.salePaymentCents({ payment_method: "pos", total: "450.00" }, []), [{ channel: "pos", cents: 45000 }]);
  assert.deepEqual(P.salePaymentCents({ payment_method: "mixed", total: 100 }, undefined), [{ channel: "mixed", cents: 10000 }]);
  assert.deepEqual(P.salePaymentCents({ payment_method: "cash", total: 0 }, []), []);
  assert.deepEqual(
    P.salePaymentCents({ payment_method: "mixed", total: 100 }, [
      { method: "cash", amount: "60" }, { method: "transfer", amount: 40, account: "Maikel" },
    ]),
    [{ channel: "cash", cents: 6000 }, { channel: "transfer:Maikel", cents: 4000 }],
  );
});

test("splitCents reparte exacto al centavo", () => {
  assert.deepEqual(P.splitCents(100, [1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(P.splitCents(1000, [0, 0]), [1000, 0]);
  const parts = P.splitCents(99999, [3, 7, 11, 13]);
  assert.equal(parts.reduce((a, b) => a + b, 0), 99999);
});

test("un solo pago: cada línea recibe su total en ese canal", () => {
  const lines = P.allocateSale([65000, 41850], [{ channel: "pos", cents: 106850 }]);
  assert.deepEqual(lines.map(obj), [{ pos: 65000 }, { pos: 41850 }]);
});

test("pago dividido entre dos marcas: proporcional y exacto en ambos sentidos", () => {
  // Marca A vendió 300, marca B 100; pagaron 200 en efectivo y 200 por transferencia a Maikel
  const lines = P.allocateSale([30000, 10000], [
    { channel: "cash", cents: 20000 }, { channel: "transfer:Maikel", cents: 20000 },
  ]);
  assert.deepEqual(lines.map(obj), [
    { cash: 15000, "transfer:Maikel": 15000 },
    { cash: 5000, "transfer:Maikel": 5000 },
  ]);
});

test("centavos difíciles: nunca se pierde ni sobra un centavo", () => {
  const lineCents = [3333, 3333, 3334, 1];
  const payments = [{ channel: "cash", cents: 3401 }, { channel: "pos", cents: 3300 }, { channel: "transfer", cents: 3300 }];
  const lines = P.allocateSale(lineCents, payments);
  lines.forEach((m, i) => assert.equal([...m.values()].reduce((a, b) => a + b, 0), lineCents[i], `línea ${i}`));
  for (const p of payments) {
    assert.equal(lines.reduce((a, m) => a + (m.get(p.channel) ?? 0), 0), p.cents, p.channel);
  }
});

test("si lo pagado no coincide con las líneas, se reparte lo pagado", () => {
  const lines = P.allocateSale([5000, 5000], [{ channel: "cash", cents: 9000 }]);
  assert.deepEqual(lines.map(obj), [{ cash: 4500 }, { cash: 4500 }]);
});

test("comisión del POS: 7 % de 740 = 51.80 (la marca recibe 688.20)", () => {
  assert.equal(P.cardFeeCents(74000, 7), 5180);
  assert.equal(P.cardFeeCents(29600, 7), 2072); // 296 → 275.28
  assert.equal(P.cardFeeCents(74000, 0), 0);
  assert.equal(P.cardFeeCents(74000, -3), 0);
});

test("addTo suma por clave y canal", () => {
  const acc = new Map<string, Map<string, number>>();
  P.addTo(acc, "a", new Map([["cash", 100]]));
  P.addTo(acc, "a", new Map([["cash", 50], ["pos", 10]]));
  assert.deepEqual(obj(acc.get("a")!), { cash: 150, pos: 10 });
});
