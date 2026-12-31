// Ouverture rapide et sans réseau. Les pages viennent toujours du réseau quand il existe : une mise à jour n'est jamais bloquée.
// D'autres applications (Réseau & Vente, Agence…) partagent la même adresse : on ne lit et on n'efface QUE nos propres mémoires.
const PREFIX = "basilua-marketing-", CACHE = PREFIX + "v2", OLD = ["bulk-v1"];
const mine = (k) => k !== CACHE && (k.startsWith(PREFIX) || OLD.includes(k));
const find = (req, o) => caches.open(CACHE).then((c) => c.match(req, o));
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter(mine).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  // Ni l'API, ni les comptes, ni les autres sites ne passent par ce cache.
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const save = (r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then((k) => k.put(e.request, c))); } return r; };
  if (u.pathname.includes("/_next/static/")) e.respondWith(find(e.request).then((h) => h || fetch(e.request).then(save)));
  else e.respondWith(fetch(e.request).then(save).catch(() => find(e.request, { ignoreSearch: true }).then((h) => h || Response.error())));
});
