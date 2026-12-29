const CACHE_NAME = "groove-brasil-3d-v2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest"
];
const CDN_HOSTS = [
  "cdn.jsdelivr.net"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

function isCacheableRequest(url) {
  if (url.origin === self.location.origin) return true;
  return CDN_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (!isCacheableRequest(url)) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((response) => {
          const isValidBasic = response && response.status === 200 && response.type === "basic";
          const isValidCdn = response && (response.status === 200 || response.type === "opaque");

          if (url.origin === self.location.origin ? isValidBasic : isValidCdn) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return response;
        })
        .catch(() => cached || caches.match("./index.html"));

      return cached || networkFetch;
    })
  );
});
