// Run: node --experimental-strip-types --test lib/help/guides.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

// Node needs the .ts extension; TypeScript (bundler resolution) types it without it.
const load = <T,>(path: string): Promise<T> => import(path);
const H = await load<typeof import("./guides")>("./guides.ts");
type Guide = import("./guides").Guide;

const APP = fileURLToPath(new URL("../../app", import.meta.url));
const GROUPS = ["(owner)", "(restaurante)", "(estacion)", "(brand)", "(cuenta)"];
// Screens no owner, brand or staff ever uses
const SKIPPED: Record<string, string> = {
  "/verificacion": "segundo factor del superadmin, no lo ve ningún negocio",
};
const ID = "3f2b8c1e-9a4d-4e6b-8c2a-1d5e7f9a0b3c";

/** Every route with a page.tsx under the user-facing groups, as written in app/ ("/marcas/[brandId]"). */
function pageRoutes(): string[] {
  const routes: string[] = [];
  const walk = (dir: string, parts: string[]) => {
    if (existsSync(join(dir, "page.tsx"))) routes.push("/" + parts.join("/"));
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name), [...parts, entry.name]);
    }
  };
  for (const group of GROUPS) walk(join(APP, group), []);
  return routes;
}

const sample = (route: string) => route.replace(/\[[^\]]+\]/g, ID);

function texts(g: Guide): string[] {
  return [g.title, g.summary, ...g.steps, ...(g.tips ?? [])];
}

function allTexts(): string[] {
  const welcome = Object.values(H.WELCOME).flatMap((w) => [w.title, ...w.slides.flatMap((s) => [s.title, s.text])]);
  return [...H.GUIDES.flatMap(texts), ...welcome];
}

test("cada pantalla con page.tsx tiene guía", () => {
  const routes = pageRoutes();
  assert.ok(routes.length >= 35, `se esperaban al menos 35 rutas, salieron ${routes.length}`);
  const missing = routes.filter((r) => !SKIPPED[r] && !H.GUIDES.some((g) => g.routes.includes(r)));
  assert.deepEqual(missing, []);
});

test("cada guía apunta a una ruta que existe", () => {
  const routes = new Set(pageRoutes());
  for (const g of H.GUIDES) for (const r of g.routes) assert.ok(routes.has(r), `${g.id}: ${r} no existe en app/`);
});

test("cada ruta encuentra su guía para su público", () => {
  for (const g of H.GUIDES) {
    for (const route of g.routes) {
      for (const role of g.audience) {
        for (const vertical of g.verticals ?? (["restaurante", "retail", "colectivo"] as const)) {
          const found = H.findGuide(sample(route), { role, vertical });
          assert.ok(found, `${g.id}: sin guía para ${route} (${role}, ${vertical})`);
          assert.ok(found.routes.includes(route), `${route} dio ${found.id}`);
        }
      }
    }
  }
});

test("rutas dinámicas", () => {
  const owner = { role: "owner", vertical: "colectivo" } as const;
  assert.equal(H.findGuide(`/marcas/${ID}`, owner)?.id, "marca-estado-de-cuenta");
  assert.equal(H.findGuide(`/reporte/${ID}?from=2026-11-16&to=2026-11-30`, owner)?.id, "reporte-marca");
  assert.equal(H.findGuide(`/orden/${ID}`, { role: "staff", vertical: "restaurante" })?.id, "orden");
  assert.equal(H.findGuide(`/cobrar/${ID}/`, { role: "owner", vertical: "restaurante" })?.id, "cobrar");
  assert.equal(H.findGuide(`/reportes/orden/${ID}`, { role: "owner", vertical: "restaurante" })?.id, "reporte-orden");
  assert.equal(H.findGuide(`/ventas/${ID}`, { role: "owner", vertical: "retail" })?.id, "recibo-venta");
});

test("una ruta fija gana a una dinámica", () => {
  assert.equal(H.findGuide("/ventas/nueva", { role: "owner", vertical: "retail" })?.id, "vender-tienda");
  assert.equal(H.findGuide("/ventas/nueva", { role: "owner", vertical: "colectivo" })?.id, "vender-colectivo");
});

test("elige la variante del tipo de negocio", () => {
  const ids = (["restaurante", "retail", "colectivo"] as const).map(
    (vertical) => H.findGuide("/dashboard", { role: "owner", vertical })?.id,
  );
  assert.deepEqual(ids, ["inicio-restaurante", "inicio-tienda", "inicio-colectivo"]);
  assert.equal(H.findGuide("/caja", { role: "owner", vertical: "restaurante" })?.id, "caja-restaurante");
  assert.equal(H.findGuide("/configuracion", { role: "owner", vertical: "colectivo" })?.id, "configuracion-general-colectivo");
  assert.equal(H.findGuide("/suscripcion", { role: "brand", vertical: "colectivo" })?.id, "cuenta-en-pausa-equipo");
});

test("alias de páginas que redirigen", () => {
  assert.equal(H.findGuide("/mi-negocio", { role: "owner", vertical: "restaurante" })?.id, "configuracion-marca-restaurante");
  assert.equal(H.findGuide("/mi-negocio/qr", { role: "owner", vertical: "restaurante" })?.id, "tarjetas-qr");
});

test("no muestra guías de otro público ni de rutas desconocidas", () => {
  assert.equal(H.findGuide("/liquidaciones", { role: "brand", vertical: "colectivo" }), null);
  assert.equal(H.findGuide("/liquidaciones", { role: "owner", vertical: "retail" }), null);
  assert.equal(H.findGuide("/mi-cuenta", { role: "owner", vertical: "colectivo" }), null);
  assert.equal(H.findGuide("/no-existe", { role: "owner", vertical: "retail" }), null);
  assert.equal(H.findGuide("/", { role: "owner", vertical: "retail" }), null);
});

test("forma de cada guía", () => {
  const ids = new Set<string>();
  for (const g of H.GUIDES) {
    assert.ok(!ids.has(g.id), `id repetido: ${g.id}`);
    ids.add(g.id);
    assert.ok(g.audience.length > 0, `${g.id}: sin público`);
    assert.ok(g.steps.length >= 3 && g.steps.length <= 6, `${g.id}: ${g.steps.length} pasos`);
    assert.ok((g.tips?.length ?? 0) <= 3, `${g.id}: más de 3 consejos`);
    for (const s of g.steps) {
      const words = s.split(/\s+/).filter(Boolean).length;
      assert.ok(words <= 20, `${g.id}: paso de ${words} palabras: ${s}`);
    }
    assert.ok(g.summary.endsWith(".") && !/\.\s+\S/.test(g.summary), `${g.id}: el resumen debe ser una oración`);
  }
});

test("bienvenida: 3 a 4 láminas por público y la última explica Ayuda", () => {
  for (const key of ["restaurante", "retail", "colectivo", "brand"] as const) {
    const { slides } = H.WELCOME[key];
    assert.ok(slides.length >= 3 && slides.length <= 4, `${key}: ${slides.length} láminas`);
    const last = slides[slides.length - 1].text;
    assert.match(last, /«Ayuda»/);
    assert.match(last, /pregunta/);
    assert.match(last, /falla/);
  }
});

test("textos en tú, sin exclamaciones, frases vacías ni emojis", () => {
  const voseo = /\b(vos|podés|tenés|querés|sabés|revisá|tocá|elegí|escribí|andá|mirá|fijate|poné|usá)\b/i;
  for (const t of allTexts()) {
    assert.ok(!voseo.test(t), `voseo: ${t}`);
    assert.ok(!/[!¡]/.test(t), `exclamación: ${t}`);
    assert.ok(!/sin complicaciones/i.test(t), `frase vacía: ${t}`);
    assert.ok(!/\p{Extended_Pictographic}/u.test(t), `emoji: ${t}`);
    assert.equal(t, t.trim(), `espacios sobrantes: «${t}»`);
  }
});
