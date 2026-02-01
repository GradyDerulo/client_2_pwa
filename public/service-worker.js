const CACHE_NAME = 'ventes-offline-v2'; // ⭐ Change version
const OFFLINE_URL = '/offline.html';

// ⭐ AJOUTE : Liste des assets à cacher
const APP_ASSETS = [
  OFFLINE_URL,
  '/',
  '/manifest.json',
  // ⭐ AJOUTE tes assets React (après build)
  '/assets/index-*.js',
  '/assets/index-*.css',
  '/vite.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('📦 Installation PWA - Cache des fichiers');
        // ⭐ MODIFIE : addAll avec fallback
        return cache.addAll(APP_ASSETS).catch(err => {
          console.log('Certains fichiers non cachés:', err);
        });
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('🧹 Suppression ancien cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // ⭐ MODIFIE : Gestion plus robuste
  const { request } = event;
  
  // Ignore les requêtes API et données
  if (request.url.includes('/api/') || request.url.startsWith('chrome-extension://')) {
    return;
  }

  // Pour les pages (navigation)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          const cached = await cache.match(OFFLINE_URL);
          return cached || new Response('Hors ligne');
        })
    );
    return;
  }

  // Pour les autres ressources
  event.respondWith(
    caches.match(request)
      .then((cached) => {
        // Retourne cache si disponible
        if (cached) return cached;
        
        // Sinon va au réseau et cache
        return fetch(request).then(response => {
          // Si valide, met en cache pour plus tard
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(request, clone);
            });
          }
          return response;
        });
      })
      .catch(() => {
        // En dernier recours, offline.html
        if (request.mode === 'navigate') {
          return caches.match(OFFLINE_URL);
        }
        return new Response('Ressource non disponible hors ligne');
      })
  );
});