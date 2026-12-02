// Run: node --experimental-strip-types --test lib/color.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

const load = <T,>(path: string): Promise<T> => import(path);
const C = await load<typeof import("./color")>("./color.ts");

test("cualquier color del negocio queda legible en la app", () => {
  for (const hex of ["#FDE047", "#22C55E", "#0EA5E9", "#C2410C", "#111111", "#FFFFFF", "#EC4899", "#7C3AED", "#A3E635"]) {
    const t = C.businessTheme(hex)!;
    assert.ok(C.contrast(t.primary, "#ffffff") >= 4.5, `botón claro ${hex} → ${t.primary}`);
    assert.ok(C.contrast(t.primaryDark, "#0f172a") >= 4.5, `botón oscuro ${hex} → ${t.primaryDark}`);
    assert.ok(C.contrast(t.sidebar, "#ffffff") >= 7, `menú ${hex} → ${t.sidebar}`);
    assert.ok(C.contrast(t.highlight, t.sidebar) >= 3, `resalte ${hex} → ${t.highlight}`);
  }
});

test("sin color válido se queda la paleta de ventti", () => {
  assert.equal(C.businessTheme(null), null);
  assert.equal(C.businessTheme("rojo"), null);
  assert.equal(C.businessThemeStyle(undefined), undefined);
});
