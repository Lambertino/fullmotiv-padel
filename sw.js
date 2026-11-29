// Service worker Fullmotiv : démarrage rapide et jeu en solo hors ligne, sans jamais bloquer une mise à jour.
// - page du jeu : réseau d'abord (toujours la dernière version en ligne), copie en cache seulement si le réseau manque
// - bibliothèques versionnées (Three.js, PeerJS, PostHog sur jsDelivr) et polices : cache d'abord, elles ne changent jamais
// - mesure d'audience, connexion entre joueurs et requêtes non GET : jamais interceptées
const CACHE = 'fullmotiv-v1';
const CORE = ['/', '/favicon.png', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const IMMUTABLE = /^https:\/\/(cdn\.jsdelivr\.net\/npm\/[^/]+@\d|fonts\.gstatic\.com\/|fonts\.googleapis\.com\/)/;

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate' && url.origin === location.origin) {
    e.respondWith(
      fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('/', copy)); return res; })
        .catch(() => caches.match('/'))
    );
    return;
  }
  if (IMMUTABLE.test(req.url) || (url.origin === location.origin && /\.(png|jpg|webmanifest)$/.test(url.pathname))) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }))
    );
  }
});
