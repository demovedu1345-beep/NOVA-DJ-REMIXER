// Audify AI DJ Service Worker — Static App Shell Only
// Excludes /api/* auth/likes/user data and third-party media streams.

const CACHE_VERSION = 'audify-shell-v3-20261215';
const SHELL_ASSETS = [
  '/',
  '/songs',
  '/manifest.webmanifest',
  '/icon',
  '/apple-icon',
  '/icon-512.png',
  '/opengraph-image.png',
  '/naux/static/immutable/chunks/2imx6i21-1sy0.css',
  '/naux/static/immutable/media/83afe278b6a6bb3c-s.p.45535valc9rzk.woff2',
  '/naux/static/immutable/media/9e9f04e3c37952ab-s.p.002ht2t_o636a.woff2',
  '/styles/artist-explorer.css?v=20261215',
  '/js/lib/lenis.min.js?v=20261215',
  '/js/ui/smooth-scroll.js?v=20261215',
  '/js/engine/beat-analyzer.js?v=20261215',
  '/js/ui/aurora-and-mix-engine.js?v=20261215',
  '/js/ui/eq-modal.js?v=20261215',
  '/js/ui/artist-explorer.js?v=20261215',
  '/js/engine/background-audio.js?v=20261215',
  '/js/engine/native-bridge.js?v=20261215',
  '/js/engine/playback-controller.js?v=20261215',
  '/js/ui/background-dj-mode.js?v=20261215',
  '/js/ui/virtual-list.js?v=20261215',
  '/js/ui/liked-songs.js?v=20261215'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      const results = await Promise.allSettled(
        SHELL_ASSETS.map(async (url) => {
          try {
            await cache.add(new Request(url, { cache: 'reload' }));
          } catch (err) {
            console.warn('[sw] precache skipped:', url, err && err.message ? err.message : err);
          }
        })
      );
      const rejected = results.filter((r) => r.status === 'rejected').length;
      if (rejected > 0) {
        console.warn('[sw] precache completed with skipped entries:', rejected);
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k !== CACHE_VERSION)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isShellAssetPath(pathname) {
  return (
    pathname.startsWith('/js/') ||
    pathname.startsWith('/styles/') ||
    pathname.startsWith('/naux/static/') ||
    pathname === '/manifest.webmanifest' ||
    pathname.startsWith('/icon') ||
    pathname.startsWith('/apple-icon') ||
    pathname.startsWith('/opengraph-image')
  );
}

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
      (async () => {
        try {
          const res = await fetch(req);
          if (
            res &&
            res.ok &&
            (url.pathname === '/' ||
              url.pathname === '/songs' ||
              url.pathname.startsWith('/songs/'))
          ) {
            const cache = await caches.open(CACHE_VERSION);
            cache.put(url.pathname, res.clone()).catch(() => {});
          }
          return res;
        } catch {
          return (
            (await caches.match(url.pathname)) ||
            (await caches.match(req, { ignoreSearch: true })) ||
            (await caches.match('/')) ||
            new Response('Offline — Reconnect to load Audify.', {
              status: 503,
              headers: { 'content-type': 'text/plain; charset=utf-8' }
            })
          );
        }
      })()
    );
    return;
  }

  // Immutable hashed Next.js assets: cache-first with network fallback
  if (url.pathname.startsWith('/naux/static/immutable/')) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && res.ok) {
            const cache = await caches.open(CACHE_VERSION);
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        } catch {
          return new Response('Offline', {
            status: 503,
            headers: { 'content-type': 'text/plain; charset=utf-8' }
          });
        }
      })()
    );
    return;
  }

  // Static JS/CSS, manifest, icons, and OG image: network-first with ignoreSearch fallback
  if (isShellAssetPath(url.pathname)) {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res && res.ok) {
            const cache = await caches.open(CACHE_VERSION);
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        } catch {
          return (
            (await caches.match(req, { ignoreSearch: true })) ||
            new Response('Offline', {
              status: 503,
              headers: { 'content-type': 'text/plain; charset=utf-8' }
            })
          );
        }
      })()
    );
  }
});
