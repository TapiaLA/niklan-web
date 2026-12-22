/* Service Worker de Niklan · Portal Meowl (autoUpdate + NetworkOnly para API/Auth) */
const CACHE_NAME = 'niklan-pwa-shell-v1';

const CORE_PRECACHE_URLS = [
  '/manifest.webmanifest',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
  '/niklanlogo.png',
];

const LARGE_MEDIA_EXT_RE = /\.(gif|zip|pdf|mp4|webm)$/i;
const STATIC_ASSET_RE = /^\/assets\/|\.(js|css|png|svg|ico|webp|woff2|webmanifest)$/i;

/**
 * Regla crítica: excluir por completo del caché las peticiones a api.niklan.org,
 * /api/, Supabase Auth/REST y cualquier solicitud autenticada o no-GET (NetworkOnly).
 */
const isNetworkOnlyRequest = (request, url) => {
  if (request.method !== 'GET') return true;
  if (request.headers.has('Authorization')) return true;

  const host = url.hostname.toLowerCase();
  if (host === 'api.niklan.org' || host.endsWith('.api.niklan.org')) return true;
  if (host.endsWith('.supabase.co') || host.endsWith('.supabase.in')) return true;
  if (url.pathname.startsWith('/api/') || url.pathname.includes('/auth/v1/')) return true;

  // Nunca interceptar peticiones cross-origin (fuentes externas, APIs externas, etc.)
  if (url.origin !== self.location.origin) return true;

  return false;
};

self.addEventListener('install', (event) => {
  // autoUpdate: activar la nueva versión inmediatamente
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_PRECACHE_URLS))
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // NetworkOnly estricto: no interceptar ni cachear
  if (isNetworkOnlyRequest(request, url)) {
    return;
  }

  // Navegaciones SPA: Network-First (evitando cachear callbacks OAuth con ?code=)
  if (request.mode === 'navigate') {
    const isAuthCallback =
      url.searchParams.has('code') ||
      url.searchParams.has('access_token') ||
      url.searchParams.has('error_description');

    if (isAuthCallback) {
      return;
    }

    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put('/index.html', copy))
              .catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // No cachear archivos pesados (GIFs, ZIPs, PDFs)
  if (LARGE_MEDIA_EXT_RE.test(url.pathname)) {
    return;
  }

  // Assets estáticos de la app (JS/CSS con hash de Vite e íconos): Cache-First con fallback a red
  if (STATIC_ASSET_RE.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(request, copy))
              .catch(() => {});
          }
          return response;
        });
      })
    );
  }
});
