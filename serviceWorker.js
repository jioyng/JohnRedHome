const CACHE = 'johnred-static-v8';
const staticAssets = [
    './',
    './index.html',
    './style.css?v=7',
    './index.js?v=7',
    './bgm.js?v=7',
    './install.js?v=7',
    './manifest.json',
    './images/bg/circuit.svg?v=7',
    './sounds/bubbles.mp3',
    './sounds/clay.mp3',
    './sounds/confetti.mp3',
    './sounds/glimmer.mp3',
    './sounds/moon.mp3',
    './sounds/ufo.mp3',
    './sounds/synth7.wav',
    './sounds/synth8.wav',
    './sounds/synth9.wav'
];

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(staticAssets)));
    self.skipWaiting();
});

self.addEventListener('activate', event => {
    // 예전 캐시(MixCentro 시절) 정리
    event.waitUntil(
        caches.keys().then(keys => Promise.all(
            keys.filter(k => k !== CACHE).map(k => caches.delete(k))
        ))
    );
    self.clients.claim();
});

self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);

    // 내 사이트 파일만 처리 (게임 링크 등 외부 주소는 그대로 통과)
    if (url.origin === location.origin) {
        event.respondWith(networkFirst(req));
    }
});

async function networkFirst(req) {
    const cache = await caches.open(CACHE);
    try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
    } catch (error) {
        return (await cache.match(req)) || Response.error();
    }
}
