/* Bible reading — service worker simples para funcionar offline */
const CACHE = "bible-reading-v1";
const ASSETS = [
  ".",
  "index.html",
  "styles.css",
  "app.js",
  "plan.js",
  "manifest.webmanifest",
  "icon.png",
  "icon-192.png",
  "icon-512.png",
  "apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // Um arquivo faltando (ex.: ícone ainda não enviado) não deve
      // impedir a instalação dos demais.
      Promise.all(ASSETS.map((url) => cache.add(url).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      // Cache primeiro (abre rápido e offline), rede atualiza em segundo plano.
      return cached || network;
    })
  );
});
