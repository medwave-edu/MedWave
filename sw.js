// MedWave – appli installable (PWA)
// Page d'accueil : réseau d'abord (toujours la dernière version), copie de secours hors ligne.
// Icônes, logo, scripts Firebase : gardés en cache. Matières chiffrées : déjà gérées par la page.
const V = "medwave-pwa-1";
const CORE = ["./", "index.html", "app.webmanifest", "favicon.png", "logo.webp",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("medwave-pwa-") && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (r.mode === "navigate" && u.origin === location.origin) {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put("./", cp)); }
      return res;
    }).catch(() => caches.match("./").then(x => x || caches.match("index.html"))));
    return;
  }
  const isStatic = u.origin === location.origin && /\/(favicon\.png|logo\.webp|app\.webmanifest|icons\/[^/]+)$/.test(u.pathname);
  const isFirebaseLib = u.origin === "https://www.gstatic.com" && u.pathname.startsWith("/firebasejs/");
  if (isStatic || isFirebaseLib) {
    e.respondWith(caches.match(r).then(x => x || fetch(r).then(res => {
      if (res.ok || res.type === "opaque") { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return res;
    })));
  }
  // tout le reste (app/manifest.json, matières .bin, Firebase en ligne) passe normalement
});
