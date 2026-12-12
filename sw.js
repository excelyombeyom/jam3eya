// كاش كامل للتطبيق: بيفتح ويشتغل من غير نت، حتى بعد ما المتصفح يتقفل ويتفتح تاني.
const CACHE = 'jam3eya-v1';

const ASSETS = [
    './',
    './index.html',
    './style.css',
    './fonts.css',
    './app.js',
    './j.js',
    './ui.js',
    './screens.js',
    './manifest.webmanifest',
    './icon-192.png',
    './icon-512.png',
    './icon-192-maskable.png',
    './icon-512-maskable.png',
    './noto-arabic-400-arabic.woff2',
    './noto-arabic-400-latin.woff2',
    './noto-arabic-500-arabic.woff2',
    './noto-arabic-500-latin.woff2',
    './noto-arabic-700-arabic.woff2',
    './noto-arabic-700-latin.woff2',
];

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        await cache.addAll(ASSETS);
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
        await self.clients.claim();
    })());
});

async function fromCache(request) {
    const cache = await caches.open(CACHE);
    return (await cache.match(request)) || (await cache.match('./index.html')) || (await cache.match('./'));
}

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    if (request.mode === 'navigate') {
        event.respondWith((async () => {
            const cache = await caches.open(CACHE);
            try {
                const fresh = await Promise.race([
                    fetch(request),
                    new Promise((resolve, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
                ]);
                if (fresh && fresh.ok) {
                    cache.put('./index.html', fresh.clone());
                    return fresh;
                }
                throw new Error('bad response');
            } catch (error) {
                const cached = (await cache.match(request)) || (await cache.match('./index.html')) || (await cache.match('./'));
                if (cached) return cached;
                return Response.error();
            }
        })());
        return;
    }

    event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        const cached = await cache.match(request);
        if (cached) {
            fetch(request).then((response) => {
                if (response && response.ok) cache.put(request, response.clone());
            }).catch(() => { /* أوفلاين: الكاش هو اللي بيشتغل */ });
            return cached;
        }
        try {
            const response = await fetch(request);
            if (response && response.ok) cache.put(request, response.clone());
            return response;
        } catch (error) {
            const fallback = await fromCache(request);
            if (fallback) return fallback;
            return Response.error();
        }
    })());
});
