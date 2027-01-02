const CACHE_NAME = 'hafihub-v2';

const STATIC_FILES = [
    './',
    './index.html',
    './manifest.json',
    './assets/css/style.css',
    './assets/js/app.js',
    './assets/images/icon-192.png',
    './assets/images/icon-512.png'
];

// INSTALL
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(STATIC_FILES))
            .then(() => self.skipWaiting())
    );
});

// ACTIVATE
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

// FETCH
self.addEventListener('fetch', event => {

    const request = event.request;
    const url = new URL(request.url);

    if (
        request.method !== 'GET' ||
        url.origin !== self.location.origin ||
        url.pathname.includes('/api/')
    ) {
        return;
    }

    if (request.mode === 'navigate') {

        event.respondWith(
            fetch(request).catch(async () => {
                return await caches.match(request) ||
                       await caches.match('./index.html');
            })
        );

        return;
    }

    event.respondWith(
        fetch(request).then(response => {

            if (response.ok) {
                const copy = response.clone();

                caches.open(CACHE_NAME).then(cache => {
                    cache.put(request, copy);
                });
            }

            return response;

        }).catch(async () => {
            return await caches.match(request);
        })
    );

});