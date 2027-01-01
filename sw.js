// Keeps the app and its bundled disks on the device, so they open fast and work offline.
// Bump VERSION when files in vendor/ or images/ change.
const VERSION = "v1";
const SHELL = [
  "./", "css/app.css", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png",
  "js/app.js", "js/catalog.js", "js/store.js", "js/keys.js", "js/input.js", "js/frame.js", "js/pc.js",
  "vendor/v86/libv86.mjs", "vendor/v86/v86.wasm", "vendor/v86/seabios.bin", "vendor/v86/vgabios.bin",
];

self.addEventListener("install", e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));

async function fromNetwork(req) {
  const res = await fetch(req);
  if (res.ok && res.status === 200) (await caches.open(VERSION)).put(req, res.clone());
  return res;
}
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || e.request.headers.has("range")) return;
  const big = /\/(vendor|images)\//.test(url.pathname);
  e.respondWith((async () => {
    const cached = () => caches.match(e.request, { ignoreSearch: true });
    if (big) return (await cached()) || fromNetwork(e.request);
    try { return await fromNetwork(e.request); }
    catch (err) { return (await cached()) || Promise.reject(err); }
  })());
});
