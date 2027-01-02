/* Offline support. The network always comes first, so a push to GitHub Pages reaches players on
   their next load; the cache is only for when the network fails. Nothing here needs a version bump. */

// Every project on this github.io account shares one cache storage, so only ever touch this cache.
const CACHE = "night-fishing";
// How long to wait for the page on a bad connection before opening the saved copy.
const PATIENCE = 4000;

// Everything the game needs offline. Add new files here: a missing or misspelled one stops the install.
const FILES = [
  "./",
  "manifest.webmanifest",
  "favicon.svg",
  "apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "css/fonts.css",
  "css/style.css",
  "fonts/averia-sans-libre-400.woff2",
  "fonts/averia-sans-libre-700.woff2",
  "fonts/averia-serif-libre-400.woff2",
  "fonts/averia-serif-libre-700.woff2",
  "fonts/patrick-hand-400.woff2",
  "js/aquarium.js",
  "js/aquarium-art.js",
  "js/museum.js",
  "js/oddities.js",
  "js/ornaments.js",
  "js/audio.js",
  "js/backup.js",
  "js/boat-art.js",
  "js/book-art.js",
  "js/journal-art.js",
  "js/clouds.js",
  "js/companion.js",
  "js/companion-art.js",
  "js/creatures.js",
  "js/data.js",
  "js/finery.js",
  "js/fins.js",
  "js/fish.js",
  "js/game.js",
  "js/gear.js",
  "js/got-away.js",
  "js/intro.js",
  "js/looks.js",
  "js/moonbeams.js",
  "js/moonlight.js",
  "js/habits.js",
  "js/lures.js",
  "js/legends.js",
  "js/day-art.js",
  "js/daylight.js",
  "js/story.js",
  "js/main.js",
  "js/mastery.js",
  "js/passing.js",
  "js/passing-art.js",
  "js/postcard.js",
  "js/postcard-art.js",
  "js/prowl.js",
  "js/hiding.js",
  "js/seabed.js",
  "js/share.js",
  "js/cove.js",
  "js/marsh.js",
  "js/lake.js",
  "js/reef.js",
  "js/deep.js",
  "js/bay.js",
  "js/city.js",
  "js/aurora.js",
  "js/relics.js",
  "js/roam.js",
  "js/render.js",
  "js/reveal.js",
  "js/save.js",
  "js/scene.js",
  "js/skies.js",
  "js/sketches.js",
  "js/snags.js",
  "js/state.js",
  "js/myth-art.js",
  "js/myths.js",
  "js/swim.js",
  "js/tank-brush.js",
  "js/tank-scenes.js",
  "js/turn.js",
  "js/turn-gl.js",
  "js/ui.js",
  "js/util.js",
  "js/small-talk.js",
  "js/visitors.js",
  "js/voyage-art.js",
  "js/voyage.js",
];

const HOME = new URL("./", self.location).href;
// Pages opened from the cache. Their scripts come from the cache too, so old and new code never mix.
const offline = new Set();

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))),
  );
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || !url.href.startsWith(HOME)) return;
  url.search = url.hash = "";
  const key = url.href === HOME + "index.html" ? HOME : url.href;
  if (e.request.mode === "navigate") {
    if (key === HOME) e.respondWith(page(e));
  } else e.respondWith(asset(e, key));
});

async function page(e) {
  const cache = await caches.open(CACHE);
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), PATIENCE);
  let res;
  try {
    res = await fetch(e.request, { cache: "no-cache", signal: stop.signal });
  } catch (err) {}
  clearTimeout(timer);
  if (res && res.status < 500) {
    keep(e, cache, HOME, res);
    return res;
  }
  const saved = await cache.match(HOME);
  if (saved) offline.add(e.resultingClientId);
  return saved || res || Response.error();
}

async function asset(e, key) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(key);
  // Fonts never change under the same name
  if (saved && (offline.has(e.clientId) || key.endsWith(".woff2"))) return recheck(saved);
  let res;
  try {
    // By URL, not e.request: that can carry the browser's own "only if changed" headers, and an
    // empty 304 would leave the saved copy out of date
    res = await fetch(e.request.url, { cache: "no-cache" });
  } catch (err) {}
  if (res && res.status < 500) {
    keep(e, cache, key, res);
    return recheck(res);
  }
  return saved ? recheck(saved) : res || Response.error();
}

// Pages lets browsers reuse files for ten minutes without asking, not even this worker, which would
// pair a new page with old scripts. This makes them ask every time.
function recheck(res) {
  const headers = new Headers(res.headers);
  headers.set("Cache-Control", "no-cache");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

function keep(e, cache, key, res) {
  if (res.status === 200 && res.type === "basic")
    e.waitUntil(cache.put(key, res.clone()).catch(() => {}));
}
