import fs from "node:fs";
import path from "node:path";

const APP_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#191816"/>
  <rect x="36" y="36" width="440" height="440" rx="84" fill="none" stroke="#c6613f" stroke-width="14" stroke-opacity="0.5"/>
  <text x="256" y="318" text-anchor="middle" fill="#f2efe9" font-family="Georgia, serif" font-size="210" font-weight="700" letter-spacing="-8">IT</text>
</svg>
`;

const SERVICE_WORKER_JS = `const CACHE_NAME = "daily-it-news-v5";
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
`;

/**
 * Emit PWA assets (manifest.json, icon.svg, sw.js) into docs/ so users can
 * install the digest to their phone home screen and read offline on commutes.
 */
export function writePwaAssets(docsDir, locale) {
  fs.mkdirSync(docsDir, { recursive: true });

  const manifest = {
    name: locale.ui.brandName,
    short_name: "Daily IT",
    description: locale.ui.heroTitle,
    start_url: "./index.html",
    scope: "./",
    display: "standalone",
    background_color: "#f5f2eb",
    theme_color: "#191816",
    icons: [
      {
        src: "./icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any maskable",
      },
    ],
  };

  fs.writeFileSync(path.join(docsDir, "icon.svg"), APP_ICON_SVG, "utf8");
  fs.writeFileSync(path.join(docsDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(docsDir, "sw.js"), SERVICE_WORKER_JS, "utf8");
}
