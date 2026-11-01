/* Offline shell for the ALT hunt club app. Bump CACHE when you change index.html. */
const CACHE = "althc-v4";
const TILES = "althc-tiles-v1"; // saved map pieces — kept across app updates
const SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // The app page itself: try the network first so fixes reach phones right away; fall back to the saved copy when offline
  if (u.origin === location.origin && (e.request.mode === "navigate" || u.pathname.endsWith("/") || u.pathname.endsWith("/index.html"))) {
    e.respondWith(fetch(e.request).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; }).catch(() => caches.match(e.request).then(hit => hit || caches.match("./index.html"))));
    return;
  }
  // USGS map pieces (public domain): saved copy first, otherwise fetch and keep it for no-signal use
  if (u.hostname === "basemap.nationalmap.gov") {
    e.respondWith(caches.open(TILES).then(c => c.match(e.request.url).then(hit => hit || fetch(e.request).then(res => { if (res.ok && res.type !== "opaque") c.put(e.request.url, res.clone()); return res; }))));
    return;
  }
  // Firebase SDK, the map library, and our other files: cache first, then network
  if (u.origin === location.origin || u.hostname === "www.gstatic.com" || u.hostname === "unpkg.com") {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; })));
    return;
  }
  // Satellite photos (Esri), weather and Firestore traffic: network only
});
