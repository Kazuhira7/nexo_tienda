// Caja sin conexión de Ventti. Guarda en el equipo lo necesario para abrir «Nueva venta» sin internet:
// la pantalla (la última que se abrió con conexión) y los archivos de la app. Los datos del negocio
// (catálogo y ventas por subir) los guarda la página en IndexedDB, no aquí.
const VERSION = "v1";
const PAGES = `ventti-paginas-${VERSION}`;
const FILES = `ventti-archivos-${VERSION}`;
const OFFLINE_PAGES = ["/ventas/nueva"];
const FALLBACK = "/sin-conexion.html";
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(FILES).then((c) => c.add(FALLBACK)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("ventti-") && key !== PAGES && key !== FILES) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then((r) => { clearTimeout(t); resolve(r); }, (e) => { clearTimeout(t); reject(e); });
  });
}

// Archivos con nombre fijo por versión (/_next/static), letras e íconos: del equipo primero
async function cacheFirst(request) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) (await caches.open(FILES)).put(request, res.clone());
  return res;
}

// La pantalla de venta: de internet si responde a tiempo; si no, la última guardada
async function offlinePage(request, path) {
  const cache = await caches.open(PAGES);
  try {
    const res = await withTimeout(fetch(request), NETWORK_TIMEOUT_MS);
    // Solo se guarda la pantalla real (no la redirección al inicio de sesión)
    if (res.ok && !res.redirected) await cache.put(path, res.clone());
    return res;
  } catch {
    return (await cache.match(path)) ?? (await caches.match(FALLBACK)) ?? Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // la base de datos y otros servicios, nunca

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || /\.woff2$/.test(url.pathname)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (request.mode === "navigate") {
    if (OFFLINE_PAGES.includes(url.pathname)) {
      event.respondWith(offlinePage(request, url.pathname));
    } else {
      // Otras pantallas necesitan internet: si no hay, una página que lo explica y lleva a la caja
      event.respondWith(fetch(request).catch(async () => (await caches.match(FALLBACK)) ?? Response.error()));
    }
  }
});
