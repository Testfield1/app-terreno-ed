/* Service worker de "ED Terreno": deja la app instalable y la abre rápido / sin señal.
   - La página (index.html) se pide primero a internet, así siempre llega la última versión publicada.
   - Librerías (cdnjs) e íconos se guardan y se sirven desde el teléfono.
   - Las llamadas al flujo (POST) nunca se guardan. */
const VERSION = "ed-terreno-v2";
const BASE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", ev => {
  ev.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", ev => {
  ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", ev => {
  const req = ev.request;
  if (req.method !== "GET") return;                       // flujo / envíos: directo a internet
  const url = new URL(req.url);
  const esPagina = req.mode === "navigate" || url.pathname.endsWith("/index.html") || url.pathname.endsWith("/");
  if (esPagina && url.origin === location.origin) {
    // primero internet (versión nueva); sin señal, la última guardada
    ev.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(k => k.put("./index.html", c)); return r; })
      .catch(() => caches.match("./index.html")));
    return;
  }
  if (url.origin === location.origin || url.hostname === "cdnjs.cloudflare.com") {
    ev.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(VERSION).then(k => k.put(req, c)); }
      return r;
    })));
  }
});
