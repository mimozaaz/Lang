const CACHE = "mx-v2";
const CORE = ["./", "./index.html", "./manifest.json", "./icon-180.png", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const page = e.request.mode === "navigate" || e.request.url.endsWith(".html");
  e.respondWith(
    caches.open(CACHE).then(async c => {
      const hit = await c.match(e.request, {ignoreSearch: true});
      const net = fetch(e.request, page ? {cache: "no-store"} : undefined).then(r => {
        if (r && (r.ok || r.type === "opaque")) c.put(e.request, r.clone());
        return r;
      }).catch(() => null);
      if (page) {
        // Page: newest from the network first, cached copy when offline
        const r = await net;
        return r || hit || c.match("./index.html");
      }
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || Response.error();
    })
  );
});
