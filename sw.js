// Service worker do Pulso: permite uso offline.
// Ao publicar uma nova versão do app, troque o número em CACHE.
const CACHE = "pulso-v2";
const ARQUIVOS = ["./", "index.html", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png",
  "icons/apple-touch-icon.png", "icons/favicon-32.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Fontes do Google: guarda na primeira visita e atualiza em segundo plano.
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => {
      const rede = fetch(req).then(r => { c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || rede;
    })));
    return;
  }

  if (url.origin !== location.origin) return;

  // Páginas: tenta a rede primeiro e usa o cache se estiver offline.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => {
      const copia = r.clone(); caches.open(CACHE).then(c => c.put("index.html", copia)); return r;
    }).catch(() => caches.match("index.html")));
    return;
  }

  // Demais arquivos: cache primeiro.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); return r;
  })));
});
