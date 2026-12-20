/**
 * Service Worker: Facharztprüfung Anästhesiologie Smart Trainer
 * Strategy: Network-First with Cache Fallback for instant updates and reliable offline operation
 */

const CACHE_NAME = 'facharzt-cache-v12.38'; // upgraded from facharzt-cache-v12.37 - Klinik-Hub Phase 2 (TBW/IBW/LBW, Perfusor, Chefarzt/Email/Crisis, eLogbuch)
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './questions.js',
  './js/storage_idb.js',
  './js/sm2.js',
  './js/voice.js',
  './js/gemini_evaluator.js',
  './js/abbreviations_data.js',
  './js/klinik_hub_data.js',
  './js/klinik_hub.js',
  './js/exam_simulation.js',
  './js/calculators.js',
  './js/storage_sync.js',
  './js/speech_engine.js',
  './js/curriculum_engine.js',
  './js/audio_manifest.js',
  './js/podcast_manifest.js',
  './images/melis_love_card.jpg',
  './manifest.json',
  './favicon.svg',
  './study.html',
  './study.css',
  './study.js'
];

// 1. Install: Pre-cache core application shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Pre-caching core shell assets...');
      return cache.addAll(CORE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// 2. Activate: Instantly claim clients and remove obsolete caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            console.log('[Service Worker] Removing legacy cache:', name);
            return caches.delete(name);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. Fetch: Network-First with Cache Fallback for fresh code & 100% offline support
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // External origins: let audio streams & Gemini API pass directly through browser media/network stack
  if (url.origin !== self.location.origin) {
    if (url.hostname.includes('translate.google.com') || url.hostname.includes('googleapis.com')) {
      return;
    }
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response(JSON.stringify({ offline: true, message: 'Offline mode active' }), {
          status: 503,
          statusText: 'Service Unavailable (Offline)',
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );
    return;
  }

  // Local assets: Network-First with Cache Fallback (normalize cache key without ?v= query string to avoid double-caching)
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && event.request.method === 'GET') {
          const responseToCache = networkResponse.clone();
          const cleanCacheUrl = new URL(event.request.url);
          cleanCacheUrl.search = '';
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(cleanCacheUrl.toString(), responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.headers.get('accept')?.includes('text/html')) {
            return caches.match('./index.html');
          }
        });
      })
  );
});
