// Audify AI DJ Service Worker — Static App Shell Only
// Excludes /api/* auth/likes/user data and third-party media streams.

const CACHE_VERSION = 'audify-shell-v1';
const SHELL_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/styles/artist-explorer.css?v=20261126_v3',
  '/js/lib/lenis.min.js',
  '/js/ui/smooth-scroll.js?v=20261125_mobile_v5',
  '/js/engine/beat-analyzer.js',
  '/js/ui/aurora-and-mix-engine.js?v=20261125_mobile_v5',
  '/js/ui/eq-modal.js',
  '/js/ui/artist-explorer.js',
  '/js/engine/background-audio.js?v=20261125_mobile_v5',
  '/js/ui/liked-songs.js?v=20261126_v3',
  '/js/engine/playback-controller.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => {
      return Promise.allSettled(SHELL_ASSETS.map((url) => cache.add(url).catch(() => null)));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('audify-shell-') && k !== CACHE_VERSION)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Only handle same-origin requests; never intercept YouTube, Google, or external media
  if (url.origin !== self.location.origin) return;

  // Never cache API, auth, user data, or partial range requests
  if (url.pathname.startsWith('/api/') || req.headers.has('range')) return;

  // Navigation requests: network-first with cached app shell fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && url.pathname === '/') {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('/') || new Response('Offline — Reconnect to load Audify.', { status: 503, headers: { 'content-type': 'text/plain' } }))
    );
    return;
  }

  // Static JS/CSS/fonts: stale-while-revalidate
  if (
    url.pathname.startsWith('/js/') ||
    url.pathname.startsWith('/styles/') ||
    url.pathname.startsWith('/naux/static/')
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetchPromise = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      })
    );
  }
});
