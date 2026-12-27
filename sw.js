const STATIC_CACHE = 'geonotes-static-v1';
const API_CACHE = 'geonotes-api-v1';
const FILES = ['./', './index.html', './style.css', './app.js', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];

// install --  pre-cache all core app files
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

// activate --- remove old cache versions
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== STATIC_CACHE && k !== API_CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// strategy 1 --  cache First (icons and manifest)
async function cacheFirst(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res.ok) (await caches.open(STATIC_CACHE)).put(req, res.clone());
  return res;
}

// strategy 2 --  stale-while-revalidate (HTML, CSS, JS)
async function staleWhileRevalidate(req) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(req);
  const fresh = fetch(req).then((res) => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  }).catch(() => null);
  return cached || (await fresh) || cache.match('./index.html');
}

// strategy 3 --  network first (OpenStreetMap address API)
async function networkFirst(req) {
  const cache = await caches.open(API_CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req)) || new Response('{}', { status: 503 });
  }
}

// pick the right caching strategy for each request
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);

  if (url.hostname === 'nominatim.openstreetmap.org') {
    e.respondWith(networkFirst(e.request));
  } else if (url.origin === self.location.origin) {
    const isAsset = url.pathname.includes('/icons/') || url.pathname.endsWith('manifest.json');
    e.respondWith(isAsset ? cacheFirst(e.request) : staleWhileRevalidate(e.request));
  }
});
