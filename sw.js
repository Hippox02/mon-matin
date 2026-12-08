// Service worker : garde une copie de l'application sur le téléphone
// pour qu'elle s'ouvre même sans connexion.
//
// Stratégie : on affiche tout de suite la copie enregistrée, et en arrière-plan
// on télécharge la dernière version (si Internet est disponible).
// => Après une mise à jour du site, la nouvelle version apparaît au 2e lancement.

const CACHE = 'mon-matin-v1';
const FILES = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'store.js',
  'dates.js',
  'logic.js',
  'ui.js',
  'sources/index.js',
  'sources/manual.js',
  'manifest.json',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true });
    const network = fetch(req)
      .then((res) => {
        if (res.ok) cache.put(req, res.clone());
        return res;
      })
      .catch(() => cached);
    if (cached) {
      event.waitUntil(network); // mise à jour silencieuse
      return cached;
    }
    return network;
  })());
});
