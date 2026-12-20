// Aura Flow service worker: keeps versioned game files (engine, character model, scripts, icons) on the device.
// Pages are never cached here, so every visit gets the newest game; a new build ships new ?v= names for changed files.
const CACHE = 'flow-assets';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin || !u.searchParams.has('v') || !/\.(js|glb|png|jpg)$/.test(u.pathname)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(r, { ignoreVary: true });
    if (hit) return hit;
    const res = await fetch(r);
    if (res.ok && res.status === 200) {
      c.put(r, res.clone()).catch(() => {});
      c.keys().then(ks => ks.forEach(k => { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) c.delete(k); })).catch(() => {});
    }
    return res;
  }).catch(() => fetch(r)));
});
