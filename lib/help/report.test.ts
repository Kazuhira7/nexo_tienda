// Run: node --experimental-strip-types --test lib/help/report.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

const load = <T,>(path: string): Promise<T> => import(path);
const R = await load<typeof import("./report")>("./report.ts");

test("el mensaje trae el contexto y nada de emojis", () => {
  const msg = R.buildReportMessage({
    appName: "ventti",
    kind: "falla", text: "  Toqué Liquidar y salió un aviso rojo.  ", orgName: "Colectivo Luna", userName: "Ana",
    audience: "owner", pathname: "/liquidaciones", device: "Android · Chrome", when: new Date("2026-12-02T18:30:00Z"),
  });
  assert.match(msg, /^Falla en ventti\n\nToqué Liquidar y salió un aviso rojo\.\n/);
  for (const part of ["Negocio: Colectivo Luna", "Usuario: Ana (dueña o dueño)", "Pantalla: /liquidaciones", "Equipo: Android · Chrome"]) {
    assert.ok(msg.includes(part), part);
  }
  assert.doesNotMatch(msg, /\p{Extended_Pictographic}/u);
});

test("equipo sin datos personales", () => {
  assert.equal(R.describeDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1"), "iPhone/iPad · Safari");
  assert.equal(R.describeDevice("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36"), "Android · Chrome");
  assert.equal(R.describeDevice("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36 Edg/131.0"), "Windows · Edge");
  assert.equal(R.describeDevice(""), "Otro · otro navegador");
});
