// Service worker con scope RAÍZ: este archivo DEBE servirse como /sw.js.
// En /js/ u otro subdirectorio solo controlaría ese prefijo (ver SKILL.md).
const CACHE = 'app-notas-shell-v3';

// Solo shell estática con cache-first. Datos y navegaciones: network-first.
const SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/css/style.css',
  '/css/nota.css',
  '/css/cuadro.css',
  '/css/prompt.css',
  '/css/promptConfirm.css',
  '/css/promptBase.css',
  '/css/desarrolladores.css',
  '/js/Nota.js',
  '/js/util.js',
  '/js/index.js',
  '/js/notaReducida.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(
        SHELL.map((url) =>
          c.add(url).catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;

  // Fuentes de Google: cache-first en runtime (cross-origin).
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request)
          .then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(event.request, copy));
            return res;
          })
          .catch(() => cached);
      })
    );
    return;
  }

  // Solo mismo origen a partir de acá.
  if (url.origin !== self.location.origin) return;

  // Cache-first para TODOS los assets same-origin (CSS, JS, imágenes, etc.).
  // Se pobla en runtime la primera vez que se piden.
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(event.request, copy));
          }
          // Mantener '/' cacheado para navegaciones offline.
          if (res.ok && url.pathname === '/') {
            const copy2 = res.clone();
            caches.open(CACHE).then((c) => c.put('/', copy2));
          }
          return res;
        })
        .catch(() =>
          event.request.mode === 'navigate'
            ? caches.match('/').then((r) => r || new Response('Sin conexión', {
                status: 503,
                headers: { 'Content-Type': 'text/plain;charset=utf-8' }
              }))
            : new Response('Sin conexión', {
                status: 503,
                headers: { 'Content-Type': 'text/plain;charset=utf-8' }
              })
        );
    })
  );
});