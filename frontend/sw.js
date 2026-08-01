/**
 * sw.js
 * Service worker simples: cacheia o shell do app para uso offline básico.
 * Chamadas à API de conversão (/api/*) nunca são cacheadas.
 */
const CACHE_NAME = 'bruno-converter-v1';
const APP_SHELL = [
  'index.html',
  'history.html',
  'settings.html',
  'css/reset.css',
  'css/tokens.css',
  'css/layout.css',
  'css/components.css',
  'css/animations.css',
  'js/formats.js',
  'js/theme.js',
  'js/storage.js',
  'js/converters.js',
  'js/upload.js',
  'js/app.js',
  'manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Nunca cachear chamadas de API (conversão real de arquivos)
  if (url.pathname.startsWith('/api/')) return;

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
