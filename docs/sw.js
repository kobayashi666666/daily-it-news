const CACHE_NAME = "daily-it-news-v5";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./archive.html",
  "./archive.json",
  "./manifest.json",
  "./icon.svg",
  "./assets/app.css?v=5",
  "./assets/daily.js?v=5",
  "./assets/archive.js?v=5",
  "./assets/weekly.js?v=5",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Network-first strategy: always get latest edition online, fall back to cache offline (e.g. subway)
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  let url;
  try {
    url = new URL(event.request.url);
  } catch {
    return;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  if (url.origin !== self.location.origin) return;

  const isLiveJson = url.pathname.endsWith("/archive.json") || url.pathname.endsWith("/status.json");

  event.respondWith(
    fetch(event.request, isLiveJson ? { cache: "no-store" } : undefined)
      .then((response) => {
        if (response && response.ok && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => cached || (isLiveJson ? Response.error() : caches.match("./index.html")))
      )
  );
});
