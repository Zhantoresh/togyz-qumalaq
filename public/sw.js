// Togyz Qumalaq service worker (hand-written).
// The build step (vite.config.js) replaces the two placeholders below:
//   __BUILD_VERSION__  — a hash of all built files: every deploy gets a new cache
//   __PRECACHE_URLS__  — every file of the build (JS, CSS, fonts, icons, the bot worker…)
// With all of them cached, vs Bot and Pass & Play work with no network at all.
const VERSION = "__BUILD_VERSION__";
const PRECACHE_URLS = ["__PRECACHE_URLS__"];

const PREFIX = "togyz";
const SHELL_CACHE = `${PREFIX}-shell-${VERSION}`;
const RUNTIME_CACHE = `${PREFIX}-runtime-v1`; // avatars and other same-origin extras
const CURRENT_CACHES = [SHELL_CACHE, RUNTIME_CACHE];
const RUNTIME_MAX_ENTRIES = 40;

const BASE = new URL("./", self.location).href;
const INDEX_URL = new URL("index.html", BASE).href;

// ---------- install: download the whole app once ----------
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: "reload" })))),
  );
  // no skipWaiting(): a new version waits until the player presses "Update" in the banner
});

// ---------- activate: delete caches of older versions ----------
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter((name) => name.startsWith(PREFIX) && !CURRENT_CACHES.includes(name)).map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

// ---------- fetch ----------
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Firebase / Google APIs are live data — always the network, never cached here
  if (url.origin !== self.location.origin) return;

  // the app uses hash routes, so every page is index.html: answer from the cache (works offline)
  if (request.mode === "navigate") {
    event.respondWith(appShell(request));
    return;
  }
  event.respondWith(cacheFirst(request));
});

async function appShell(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(INDEX_URL, { ignoreSearch: true, ignoreVary: true });
  if (cached) return cached;
  try {
    return await fetch(request);
  } catch {
    return new Response("<h1>Offline</h1><p>Open the game once online to install it.</p>", {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
}

// built files have hashes in their names, so a cached copy is always correct.
// ignoreVary: module scripts are requested in CORS mode and servers often send "Vary: Origin",
// which would otherwise make the stored copy never match.
async function cacheFirst(request) {
  const cached = await caches.match(request, { ignoreSearch: true, ignoreVary: true });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      await cache.put(request, response.clone());
      const keys = await cache.keys();
      for (const key of keys.slice(0, Math.max(0, keys.length - RUNTIME_MAX_ENTRIES))) await cache.delete(key);
    }
    return response;
  } catch {
    return Response.error();
  }
}
