// Sello de Oro 9.2 (encaje) + 9.3 (contraste axe), adaptado a Ventti: sin tamaños de letra (aún no existen), claro y oscuro.
// Uso (con la app corriendo):
//   BASE=http://localhost:3000 QA_EMAIL=... QA_PASS=... node scripts/auditar-encaje-contraste.mjs [carpeta-resultado]
// Playwright: el del sistema (PW_ROOT=$(npm root -g)/playwright) o uno instalado en el proyecto.
// Debe terminar con 0 pantallas con problemas de encaje y 0 con fallas de contraste.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(process.env.PW_ROOT ? process.env.PW_ROOT + "/" : import.meta.url);
const { chromium } = require("playwright");
const AXE = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const BASE = process.env.BASE || "http://localhost:3000";
const OUT = process.argv[2] || ".";
const PUBLICAS = ["/", "/login", "/registro", "/terminos", "/privacidad", "/contrato", "/m/restaurante-demo"];
const PRIVADAS = ["/dashboard", "/salon", "/menu", "/mesas", "/equipo", "/impresion", "/reportes", "/caja", "/clientes",
  "/configuracion", "/configuracion/marca", "/configuracion/carta", "/configuracion/carta/tarjetas", "/configuracion/suscripcion",
  "/configuracion/suscripcion/contrato", "/configuracion/sistema", "/perfil"];
const out = { encaje: {}, contraste: {} };

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
const p = await ctx.newPage();
const errores = [];
p.on("pageerror", (e) => errores.push(`${p.url()}: ${e.message}`));
p.on("console", (m) => { if (m.type() === "error") errores.push(`${p.url()}: ${m.text().slice(0, 160)}`); });

async function login() {
  await p.goto(BASE + "/login", { waitUntil: "networkidle" });
  await p.getByRole("button", { name: "Iniciar sesión" }).first().click().catch(() => {});
  await p.fill("#email", process.env.QA_EMAIL); await p.fill("#password", process.env.QA_PASS);
  await p.locator('button[type="submit"]').click();
  await p.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 });
}
async function setDark(on) {
  await p.evaluate((on) => { try { localStorage.setItem("nexo-dark", String(on)); } catch {} document.documentElement.classList.toggle("dark", on); }, on);
}
async function encaje(W) {
  return p.evaluate((W) => {
    const visible = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.visibility !== "hidden" && cs.display !== "none" && r.width > 0 && !el.closest("[aria-hidden=true],[role=dialog]"); };
    const fuera = [], cortados = [];
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.right > W + 1 && r.left < W && visible(el) && ![...el.children].some((c) => c.getBoundingClientRect().right > W + 1)) fuera.push(`${el.tagName.toLowerCase()} «${(el.innerText || "").trim().slice(0, 40)}»`);
      if (getComputedStyle(el).textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1 && visible(el)) cortados.push((el.innerText || "").trim().slice(0, 40));
    }
    return { ancho: document.documentElement.scrollWidth, fuera: fuera.slice(0, 4), cortados: [...new Set(cortados)].slice(0, 4) };
  }, W);
}
async function contraste() {
  await p.addScriptTag({ content: AXE });
  return p.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: ["color-contrast"], resultTypes: ["violations"] });
    return r.violations.flatMap((v) => v.nodes.map((n) => `${(n.target || []).join(" ").slice(-60)} → ${(n.any?.[0]?.message || "").replace(/\s+/g, " ").slice(0, 120)}`));
  });
}
async function revisar(rutas) {
  for (const r of rutas) {
    const enc = [], con = [];
    for (const dark of [false, true]) {
      for (const w of [360, 390, 430]) {
        await p.setViewportSize({ width: w, height: 844 });
        await p.goto(BASE + r, { waitUntil: "networkidle" }); await setDark(dark); await p.waitForTimeout(300);
        const res = await encaje(w);
        if (res.ancho > w + 1 || res.fuera.length || res.cortados.length)
          enc.push(`${w}px ${dark ? "oscuro" : "claro"}: ancho=${res.ancho} se sale: ${res.fuera.join(" | ")} cortado: ${res.cortados.join(" | ")}`);
      }
      for (const w of [390, 1280]) {
        await p.setViewportSize({ width: w, height: 900 });
        await p.goto(BASE + r, { waitUntil: "networkidle" }); await setDark(dark); await p.waitForTimeout(300);
        const v = await contraste();
        v.forEach((x) => con.push(`${w}px ${dark ? "oscuro" : "claro"}: ${x}`));
      }
    }
    out.encaje[r] = enc; out.contraste[r] = [...new Set(con)];
    console.log(`${enc.length ? "✗" : "✓"} encaje  ${con.length ? "✗" : "✓"} contraste (${con.length})  ${r}`);
  }
}
await revisar(PUBLICAS);
await login();
await revisar(PRIVADAS);
await setDark(false);
out.errores = [...new Set(errores)].slice(0, 30);
writeFileSync(OUT + "/resultado-auditoria.json", JSON.stringify(out, null, 1));
const malasE = Object.values(out.encaje).filter((x) => x.length).length;
const malasC = Object.values(out.contraste).filter((x) => x.length).length;
console.log(`pantallas con problemas de encaje: ${malasE} de ${PUBLICAS.length + PRIVADAS.length}`);
console.log(`pantallas con fallas de contraste: ${malasC} de ${PUBLICAS.length + PRIVADAS.length}`);
console.log(`errores de consola: ${out.errores.length}`);
await b.close();
