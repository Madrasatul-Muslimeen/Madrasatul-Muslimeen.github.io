// The app's own on-device cache (load speed, issue #272, 25 Sep 2026).
//
// A second open of any /app/ page should load every static file from the
// phone, never the network. app/js/sw-register.js is the page-side half --
// whether to register this at all, and the "Updated -- tap to reload"
// notice; this file is the worker itself: what gets cached, and how an
// update to a new APP_VERSION replaces it without ever silently swapping
// code out from under a reader mid-session.
//
// Registered as a MODULE worker ({ type: "module" }, in sw-register.js) so
// this can import APP_VERSION directly -- one source of truth for the cache
// name, the same rule version.js's own header already states for every
// other place that shows the version.
import { APP_VERSION } from "./js/version.js";

const CACHE_NAME = `mm-app-${APP_VERSION}`;

// This worker's own registration scope is /app/ (registered from
// /app/sw.js, and GitHub Pages sends no Service-Worker-Allowed header to
// widen it), so it only ever controls pages under /app/ -- /legacy/,
// /legacy-v07/, /legacy-v08/, /legacy-v09/, /legacy-v10/, /legacy-v11/, /legacy-v12/, /legacy-v13/, /legacy-v14/, /legacy-v15/, /legacy-v16/ and /legacy-v17/ are structurally outside its reach. But once a page it
// controls fetches something, the fetch handler below sees EVERY request
// that page makes, wherever the URL points -- scope limits which pages are
// controlled, not which of their requests can be seen. So the path check
// here is a second, explicit line of defence, in case this file is ever
// moved or the archives ever move under /app/.
const CACHEABLE_PATH_PREFIXES = [
  "/app/",
  // The Qur'an data this app reads at study time (surah text, indexes, word
  // data) is same-origin but lives outside /app/ -- see quran-data.js's own
  // BASE_URL comment for why. The Mushaf's own two off-site files (its page
  // layout JSON and the surah-header font, both raw.githubusercontent.com)
  // are refused by the origin check below, same as ever, but ARE now kept:
  // issue #339 gives them their own separate handling further down (a
  // dedicated cache, kept on first use, refreshed at most daily) -- the same
  // shape issue #335 already gave the per-page glyph fonts (plain and,
  // since issue #332, Tajweed) on verses.quran.foundation. Issue #339 also
  // gives the Firebase SDK itself (www.gstatic.com) its own handling the
  // same way. None of the three join this same-origin list, because none of
  // them are same-origin.
  //
  // PCF MSA J120 O2: the Qur'an data (/tools/quran-data-pull/output/) is no
  // longer on this list. It has its own long-lived cache, QURAN_CACHE_NAME
  // below, because this list feeds the per-version app cache: a release
  // replaced that cache and carryOverPreviousCache() fetched all ~56 MB of
  // Qur'an data again for every reader who had it, at every release.
];

function isCacheable(request) {
  if (request.method !== "GET") return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith("/legacy/") || url.pathname.startsWith("/legacy-v07/") || url.pathname.startsWith("/legacy-v08/") || url.pathname.startsWith("/legacy-v09/") || url.pathname.startsWith("/legacy-v10/") || url.pathname.startsWith("/legacy-v11/") || url.pathname.startsWith("/legacy-v12/") || url.pathname.startsWith("/legacy-v13/") || url.pathname.startsWith("/legacy-v14/") || url.pathname.startsWith("/legacy-v15/") || url.pathname.startsWith("/legacy-v16/") || url.pathname.startsWith("/legacy-v17/")) return false;
  if (!CACHEABLE_PATH_PREFIXES.some((p) => url.pathname.startsWith(p))) return false;
  if (url.pathname.includes("/mushaf-printed/")) return false; // PRINTED-EXCLUDED: the 604 printed-page pictures (~100 MB) are only ever kept by the reader's own "keep in the app" choice (its own cache), never by this run-time cache
  // Firestore's OWN traffic -- every read, write and auth token exchange the
  // SDK makes once it's actually running, all *.googleapis.com -- never
  // reaches this worker's cache: different origin, refused above, exactly as
  // before. The one thing issue #339 changes is the SDK's own STATIC JS
  // FILES (www.gstatic.com/firebasejs/10.12.2/*.js) -- those are kept now,
  // by isFirebaseSdk()/handleFirebaseSdk() below, checked BEFORE this
  // function is ever asked, because without them the page cannot even boot
  // to make a Firestore call in the first place. Nothing else on
  // gstatic.com, and no live Firestore/Auth request of any kind, is ever
  // cached. This extension allow-list is the second guard the issue asks
  // for: static files only, HTML, JS, CSS, fonts and the Quran data's own
  // JSON, never a document a reader's own actions changed.
  return /\.(?:html|js|mjs|css|json|woff2?|ttf|otf|png|jpe?g|svg|webp|webmanifest)$/i.test(url.pathname);
}

// ---------------------------------------------------------------------------
// Quran Foundation Mushaf page fonts, offline (issue #335, a follow-up to
// #332 -- see docs/reports/2026-09-27-tajweed-font-permission.md's own
// "Update, 27 Sep 2026": the Owner holds a Quran Foundation Developer
// Console account, so keeping these files on the phone is now permitted, on
// two conditions the code below exists to satisfy -- never offered
// separately, and refreshed at least weekly.
//
// A DIFFERENT cache from CACHE_NAME, deliberately: that cache is versioned by
// APP_VERSION and its old generation is deleted every time the app updates
// (the "activate" handler below), which is correct for app files but would
// throw away a multi-megabyte font over a version bump that touched nothing
// about the Mushaf at all. This cache's own name is versioned separately, so
// it is untouched by an app update and only cleared if THIS format changes.
//
// Nothing here is pre-downloaded (I9) -- a page number's font is fetched (and
// so cached) only the first time a reader actually opens that page with that
// style (plain or Tajweed) on screen; hifz-renderer.js is what decides when
// to ask for one, this worker only ever answers a request that was made.
const QF_FONT_CACHE_NAME = "mm-qf-fonts-v1";
const QF_FONT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const QF_FONT_ORIGIN = "https://verses.quran.foundation";
// Exactly the two paths hifz-renderer.js's own MUSHAF_FONT_BASE/
// TAJWEED_FONT_BASE constants fetch from -- kept as a literal list rather
// than importing those constants, because this worker must not depend on the
// app's own JS graph (I2's "modules never call each other" applies to this
// file too: a worker is its own thing, not a third module of the page it
// serves). Nothing else on this host is ever matched, so nothing else is
// ever stored, whatever else this host happens to serve.
const QF_FONT_PATH_PREFIXES = [
  "/fonts/quran/hafs/v2/woff2/",
  "/fonts/quran/hafs/v4/colrv1/woff2/",
];
const QF_CACHED_AT_HEADER = "x-mm-cached-at";

function isQuranFoundationFont(request) {
  if (request.method !== "GET") return false;
  let url;
  try { url = new URL(request.url); } catch { return false; }
  if (url.origin !== QF_FONT_ORIGIN) return false;
  return QF_FONT_PATH_PREFIXES.some((p) => url.pathname.startsWith(p));
}

function cachedAtMs(response) {
  const raw = response.headers.get(QF_CACHED_AT_HEADER);
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) ? n : 0;
}

// The Cache API stores a Response as given -- it carries no "when was this
// put here" of its own, so the storage time is stamped as a response header
// instead (readable back by cachedAtMs() above). A 206 (partial content) is
// still `.ok`, and Chrome refuses to store one via cache.put() at all -- so
// only a genuine whole-file 200 is ever kept, exactly the shape every font
// request here actually returns.
async function stampAndStore(cache, request, response) {
  if (!response || response.status !== 200) return;
  const headers = new Headers(response.headers);
  headers.set(QF_CACHED_AT_HEADER, String(Date.now()));
  const body = await response.arrayBuffer();
  await cache.put(request, new Response(body, { status: response.status, statusText: response.statusText, headers }));
}

// Cache-first, refresh-if-stale: a kept copy answers immediately, whatever
// its age, because "when the network fails, serve the kept copy" (the
// issue's own rule) has to hold even for a copy that is overdue for a
// refresh. Staleness only decides whether a background re-fetch also
// happens, via event.waitUntil() so it can finish after respondWith()
// settles -- the same shape the app-file handler below already uses.
//
// Shared by the Quran Foundation Mushaf page fonts above and, since issue
// #339, the Mushaf's own layout JSON and banner font further down: same
// shape, different cache and a different max age, so it is parameterised
// rather than copied a second time.
async function cacheFirstWithBackgroundRefresh(event, cacheName, maxAgeMs) {
  const { request } = event;
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  if (cached) {
    if (Date.now() - cachedAtMs(cached) > maxAgeMs) {
      event.waitUntil(
        fetch(request).then((response) => stampAndStore(cache, request, response)).catch(() => null)
      );
    }
    return cached;
  }

  // Never opened before: nothing to serve from the cache, so this one genuine
  // network fetch decides both the response AND whether anything is kept.
  // AWAITED rather than fired via waitUntil -- respondWith()'s own promise
  // (this function) already keeps the worker alive until it settles, and
  // awaiting means a request for the SAME resource a moment later reliably
  // sees it already in the cache, rather than racing this write.
  try {
    const response = await fetch(request);
    if (response && response.ok) await stampAndStore(cache, request, response.clone());
    return response;
  } catch {
    return Response.error();
  }
}

function handleQuranFoundationFont(event) {
  return cacheFirstWithBackgroundRefresh(event, QF_FONT_CACHE_NAME, QF_FONT_MAX_AGE_MS);
}

// ---------------------------------------------------------------------------
// The Firebase SDK itself (issue #339): www.gstatic.com/firebasejs/10.12.2/
// *.js, the exact files firebase-init.js and every page's own <script
// type="module"> import at boot. isCacheable() above refuses this origin
// like any other off-site host, and until now that was correct -- but with
// no network those three imports THROW, so the page never boots at all, even
// though every /app/ file it needs is already on the phone. Firebase Auth
// keeps the signed-in user on the device and Firestore's own offline
// persistence is on (D5), so once the SDK itself loads, the app opens and
// shows what it last read.
//
// A THIRD cache, separate from both CACHE_NAME and the QF font cache, for
// the same reason those two are separate from each other: an app update (a
// new CACHE_NAME) must not throw this away, and neither should a future
// change to the QF font cache's own format.
//
// The version is pinned in the URL path itself and this app only ever
// imports that one pinned version, so -- unlike the QF fonts or the Mushaf
// assets below -- there is nothing here to go stale: a kept file is correct
// forever, served straight from the cache with no background re-fetch at
// all. If this app's own pinned Firebase version is ever bumped, the new
// URLs are simply new cache keys; the old entries become harmless dead
// weight rather than needing a migration.
const EXT_SDK_CACHE_NAME = "mm-ext-v1";
const EXT_SDK_ORIGIN = "https://www.gstatic.com";
const EXT_SDK_PATH_PREFIX = "/firebasejs/10.12.2/";

function isFirebaseSdk(request) {
  if (request.method !== "GET") return false;
  let url;
  try { url = new URL(request.url); } catch { return false; }
  if (url.origin !== EXT_SDK_ORIGIN) return false;
  return url.pathname.startsWith(EXT_SDK_PATH_PREFIX);
}

// Cache-first, kept the first time it's actually fetched -- deliberately NOT
// precached at "install" below. This worker's own install pattern has never
// precached anything on a fixed schedule (the app's own files are warmed
// reactively, from what a page tells it AFTER loading -- see the "message"
// handler below); precaching a hardcoded URL list at install would be the
// one exception to that, not a continuation of it. The very first page a
// reader ever opens still needs the network for these three files, exactly
// like it does for every other file this worker keeps -- this worker is not
// even registered yet, let alone controlling that load. Every open after
// that is served from here with no network at all.
async function handleFirebaseSdk(request) {
  const cache = await caches.open(EXT_SDK_CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    return Response.error();
  }
}

// ---------------------------------------------------------------------------
// The Mushaf's own layout JSON and banner font (issue #339), both fetched
// from raw.githubusercontent.com by hifz-renderer.js's own MUSHAF_JSON_URL
// and SURAH_HEADER_FONT_URL. Kept as literal URLs here rather than importing
// those constants -- the same reasoning the QF font path-prefix list above
// gives: this worker must not depend on the app's own JS graph (I2 applies
// to this file too, even though it is not itself an app module).
const MUSHAF_CACHE_NAME = "mm-mushaf-v1";
const MUSHAF_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 1 day
const MUSHAF_URLS = new Set([
  "https://raw.githubusercontent.com/Madrasatul-Muslimeen/Madrasatul-Muslimeen.github.io/main/mushaf/mushaf-madani-v2.json",
  "https://raw.githubusercontent.com/Madrasatul-Muslimeen/Madrasatul-Muslimeen.github.io/main/mushaf/QCF_SurahHeader_COLOR-Regular.woff2",
]);

function isMushafAsset(request) {
  return request.method === "GET" && MUSHAF_URLS.has(request.url);
}

function handleMushafAsset(event) {
  return cacheFirstWithBackgroundRefresh(event, MUSHAF_CACHE_NAME, MUSHAF_MAX_AGE_MS);
}

// The Hadith and Dua data (audit part 130 finding F4, v12.120): Hadith Books,
// Dua, the Encyclopedia and the translations all read same-origin files under
// /tools/hadith-data-pull/output/, and nothing kept them, so with no internet
// every book showed an error even after it had been opened. Kept on first use,
// file by file, as a reader opens it -- never pre-downloaded (I9; the whole
// folder is over 200 MB). Its OWN cache, not CACHE_NAME: CACHE_NAME is emptied
// on every release, and a book of several MB should not be fetched again
// after each update. Refreshed in the background at most weekly.
const HADITH_CACHE_NAME = "mm-hadith-v1";
const HADITH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const HADITH_DATA_PREFIX = "/tools/hadith-data-pull/output/";

function isHadithData(request) {
  if (request.method !== "GET") return false;
  let url;
  try { url = new URL(request.url); } catch { return false; }
  return url.origin === self.location.origin && url.pathname.startsWith(HADITH_DATA_PREFIX) && /\.(?:json|txt)$/i.test(url.pathname);
}

function handleHadithData(event) {
  return cacheFirstWithBackgroundRefresh(event, HADITH_CACHE_NAME, HADITH_MAX_AGE_MS);
}

// The Owner, 6 Oct 2026: "opening of all files, modules takes ages". The
// cause, measured: every release made a new, EMPTY CACHE_NAME and deleted the
// old one on activate, so the first opens after each update (several a day at
// times) downloaded every app file, the Qur'an text, the word indexes (about
// 2 MB for the first Word Card) and the Hadith data again, at the moment the
// reader was waiting for them. Now the new version, while it waits, refreshes
// into its own cache every file the OLD cache held -- only those, never a
// fixed list. Each is a revalidating fetch (cache: "no-cache"), so an
// unchanged file costs a "not modified" answer, and a changed one its new
// copy: the new cache is all of the new version (no mixing), and it is full
// before the reader taps "Updated". Best effort: a file that fails is simply
// fetched when it is next asked for, as before.
// PCF MSA J120 O2 -- the Qur'an data (/tools/quran-data-pull/output/: sūrah
// text, meanings, indexes, word data) in its OWN cache, named without the app
// version, so a release never empties it: "Get ready for offline" (My
// account, js/offline-ready.js) keeps all ~56 MB here once, and it stays.
// Cache-first, the same shape as the Hadith data above, refreshed in the
// background at most DAILY, file by file, only for the files a reader opens.
// Daily rather than weekly: these files change with app rounds (a new word
// field, a corrected meaning) far more often than the Hadith books do, and a
// day bounds how long a page can read yesterday's data after a release,
// while a reader who opens nothing costs nothing. Kept out of
// carryOverPreviousCache() (isCacheable() no longer lists this path) and out
// of the activate clean-up, except for an older mm-quran-* name.
const QURAN_CACHE_NAME = "mm-quran-v1";
const QURAN_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 1 day
const QURAN_DATA_PREFIX = "/tools/quran-data-pull/output/";

function isQuranData(request) {
  if (request.method !== "GET") return false;
  let url;
  try { url = new URL(request.url); } catch { return false; }
  return url.origin === self.location.origin && url.pathname.startsWith(QURAN_DATA_PREFIX) && /\.json$/i.test(url.pathname);
}

function handleQuranData(event) {
  return cacheFirstWithBackgroundRefresh(event, QURAN_CACHE_NAME, QURAN_MAX_AGE_MS);
}

// PCF MSA J120 O2, Architect review (9 Nov 2026): a reader who had Qur'an data
// in an older per-version app cache (every release before this one kept it
// there) would lose it at this update, because isCacheable() no longer carries
// that path over and activate then deletes the old mm-app-* cache. So, once at
// install, COPY those responses as they are into mm-quran-v1: no network, no
// re-download, and a file mm-quran-v1 already holds is left alone. The copy is
// stamped as old (0), so the first time a reader opens it online the daily
// background refresh rechecks it; offline it is served as it is.
async function moveQuranDataFromAppCaches() {
  const names = (await caches.keys()).filter((n) => n.startsWith("mm-app-"));
  if (!names.length) return 0;
  const quran = await caches.open(QURAN_CACHE_NAME);
  let moved = 0;
  for (const n of names) {
    const old = await caches.open(n);
    for (const req of await old.keys()) {
      if (!isQuranData(req) || await quran.match(req)) continue;
      const res = await old.match(req);
      if (!res || !res.ok) continue;
      const headers = new Headers(res.headers);
      headers.set(QF_CACHED_AT_HEADER, "0");
      await quran.put(req, new Response(await res.arrayBuffer(), { status: res.status, statusText: res.statusText, headers }));
      moved++;
    }
  }
  return moved;
}

const CARRY_CONCURRENCY = 6;
async function carryOverPreviousCache() {
  const names = (await caches.keys()).filter((n) => n.startsWith("mm-app-") && n !== CACHE_NAME);
  if (!names.length) return 0;
  const urls = new Set();
  for (const n of names) for (const req of await (await caches.open(n)).keys()) urls.add(req.url);
  const cache = await caches.open(CACHE_NAME);
  const queue = [...urls];
  let kept = 0;
  async function worker() {
    while (queue.length) {
      const u = queue.shift();
      try {
        const request = new Request(u);
        if (!isCacheable(request) || await cache.match(request)) continue;
        const response = await fetch(request, { cache: "no-cache" });
        if (response && response.ok) { await cache.put(request, response); kept++; }
      } catch { /* best effort */ }
    }
  }
  await Promise.all(Array.from({ length: CARRY_CONCURRENCY }, worker));
  return kept;
}

self.addEventListener("install", (event) => {
  event.waitUntil(Promise.all([
    carryOverPreviousCache().catch(() => 0),
    moveQuranDataFromAppCaches().catch(() => 0),
  ]));
  // Architect review, 25 Sep 2026: NO skipWaiting() here. A new version waits
  // until the reader taps "Updated -- tap to reload" (sw-register.js sends
  // "skipWaiting") or closes every tab of the app. Taking over at once let an
  // already-open page of the OLD version fetch its not-yet-loaded modules
  // from the NEW version -- two versions' files mixed in one page.
  //
  // Issue #339: the Firebase SDK and the Mushaf's own layout JSON/banner
  // font are deliberately NOT precached here either. This handler only ever
  // decides whether the new worker takes over; every file this worker keeps
  // is kept the first time something actually asks for it -- the app's own
  // files via the page's "warm" message below, the QF fonts/SDK/Mushaf
  // assets straight from the fetch handler that first sees them -- never a
  // fixed list fetched up front on a schedule the reader had no part in.
  // (6 Oct 2026: the one thing install does is carryOverPreviousCache()
  // above -- a refresh of what the reader ALREADY had, not a fixed list.)
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "skipWaiting") {
    self.skipWaiting();
    return;
  }
  // J120 O6: the page saved or removed a sūrah's recitation (recitation-offline.js): read the saved set again.
  if (data.type === "audio-saved-changed") {
    event.waitUntil(refreshSavedAudio());
    return;
  }
  // The page kept or removed printed Mushaf pages (printed-offline.js): read the kept set again.
  if (data.type === "printed-saved-changed") {
    event.waitUntil(refreshSavedPrinted());
    return;
  }
  // Architect review: the first open of a page happens BEFORE this worker
  // controls it, so nothing that page loaded passed through the fetch handler
  // and the SECOND open still went to the network. The page sends the list of
  // files it has already loaded, and they are cached now, so the second open
  // really is served from the phone.
  if (data.type === "warm" && Array.isArray(data.urls)) {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.all(data.urls.map(async (u) => {
        try {
          const request = new Request(u);
          if (!isCacheable(request) || await cache.match(request)) return;
          const response = await fetch(request);
          if (response && response.ok) await cache.put(request, response);
        } catch { /* best effort: a file that fails to cache is fetched next time */ }
      }));
    })());
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((n) =>
            (n.startsWith("mm-app-") && n !== CACHE_NAME) ||
            // The font cache is versioned separately from CACHE_NAME
            // precisely so an ordinary app update does NOT reach this
            // filter (see the cache's own comment above) -- this only
            // fires if the font-cache format itself is ever bumped to a
            // new "mm-qf-fonts-vN" name, the one case it should still be
            // cleaned up rather than left to grow forever.
            (n.startsWith("mm-qf-fonts-") && n !== QF_FONT_CACHE_NAME) ||
            // Issue #339's two new caches, same reasoning as the QF font
            // cache immediately above: each is versioned by its own name,
            // not by CACHE_NAME, so this only fires on a future format bump
            // of one of THESE, never on an ordinary app update.
            (n.startsWith("mm-ext-") && n !== EXT_SDK_CACHE_NAME) ||
            (n.startsWith("mm-mushaf-") && n !== MUSHAF_CACHE_NAME) ||
            (n.startsWith("mm-hadith-") && n !== HADITH_CACHE_NAME) ||
            (n.startsWith("mm-quran-") && n !== QURAN_CACHE_NAME) ||
            (n.startsWith("mm-audio-") && n !== AUDIO_CACHE_NAME) ||
            (n.startsWith("mm-printed-") && n !== PRINTED_CACHE_NAME)
          )
          .map((n) => caches.delete(n))
      );
      await self.clients.claim();
    })()
  );
});

// Recitation saved for offline (PCF MSA J120 O6, the Owner's answer G): the reader chooses sūrahs in Quran Study and
// recitation-offline.js puts each file, as a plain full Response, in this cache. THIS worker answers an archive.org
// recitation request from it when the file is saved, and slices it for the Range requests an <audio> element makes (so
// it plays AND seeks offline); a file that is not saved goes to the network exactly as if no worker existed. Its own cache
// like the Qur'an data one: NEVER emptied by a release, since the reader chose what is in it.
const AUDIO_CACHE_NAME = "mm-audio-v1";
// Architect 97L review: the worker steps in ONLY for a file that is saved (the set below, read from the cache when the
// worker starts and again whenever the page says it saved or removed a sūrah). Recitation that was never saved goes to
// the network exactly as before this change, with no worker in the way, so online playback is untouched. While the
// set is still being read (the first moments after the worker starts), it checks the cache as before.
let savedAudio = null;
function refreshSavedAudio() {
  return caches.open(AUDIO_CACHE_NAME).then((c) => c.keys())
    .then((keys) => { savedAudio = new Set(keys.map((r) => r.url)); })
    .catch(() => { savedAudio = null; });
}
refreshSavedAudio();
function isRecitationAudio(request) {
  return request.method === "GET" && /^https:\/\/archive\.org\/download\/.+\.mp3$/i.test(request.url);
}
async function handleRecitationAudio(request) {
  let hit = null;
  try { hit = await caches.match(request.url, { cacheName: AUDIO_CACHE_NAME }); } catch { hit = null; }
  if (!hit) return fetch(request);
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") || "");
  if (!m || (m[1] === "" && m[2] === "")) return hit;
  const blob = await hit.blob();
  const size = blob.size;
  const start = m[1] === "" ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  const end = m[1] === "" || m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  if (start >= size || end < start) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "content-type": hit.headers.get("content-type") || "audio/mpeg",
      "content-range": `bytes ${start}-${end}/${size}`,
      "content-length": String(end - start + 1),
      "accept-ranges": "bytes",
    },
  });
}

// Printed Mushaf pages kept in the app (the Owner, 11 Nov 2026): the reader chooses sūrahs, a juz' or the whole Mushaf in
// Study options and printed-offline.js puts each page picture, as a plain full Response, in this cache. THIS worker answers
// a printed-page request from it when that page is kept; a page that is not kept goes to the network exactly as if no
// worker existed, and the pictures are still never kept by this worker on its own (PRINTED-EXCLUDED above). Its own cache
// like the audio one: NEVER emptied by a release, since the reader chose what is in it.
const PRINTED_CACHE_NAME = "mm-printed-v1";
let savedPrinted = null;
function refreshSavedPrinted() {
  return caches.open(PRINTED_CACHE_NAME).then((c) => c.keys())
    .then((keys) => { savedPrinted = new Set(keys.map((r) => r.url)); })
    .catch(() => { savedPrinted = null; });
}
refreshSavedPrinted();
function isPrintedPage(request) {
  if (request.method !== "GET") return false;
  try { return /\/mushaf-printed\/ksu-madani\/\d{3}\.png$/i.test(new URL(request.url).pathname); } catch { return false; }
}
async function handlePrintedPage(request) {
  let hit = null;
  try { hit = await caches.match(request.url, { cacheName: PRINTED_CACHE_NAME }); } catch { hit = null; }
  return hit || fetch(request);
}

// Audit part 53 (PCF MSA J29): background refreshes wait for a quiet page.
// Every fetch event -- cacheable or not, so the page's own Firestore calls
// count too -- marks the page busy. Held refreshes start once nothing has been
// asked for during REFRESH_QUIET_MS, or at the latest REFRESH_MAX_WAIT_MS after
// the first was held. A refresh only fills the cache for the NEXT open, so
// holding it never changes what this open shows.
const REFRESH_QUIET_MS = 2000;
const REFRESH_MAX_WAIT_MS = 15000;
const REFRESH_CONCURRENCY = 4;
let lastFetchAt = 0;
let refreshFlush = null;
const heldRefreshes = new Map();
function deferRefresh(event, cache, request) {
  if (!heldRefreshes.has(request.url)) heldRefreshes.set(request.url, { cache, request });
  if (!refreshFlush) refreshFlush = flushRefreshes();
  event.waitUntil(refreshFlush);
}
async function flushRefreshes() {
  const startedAt = Date.now();
  while (Date.now() - lastFetchAt < REFRESH_QUIET_MS && Date.now() - startedAt < REFRESH_MAX_WAIT_MS) {
    await new Promise((r) => setTimeout(r, 250));
  }
  const queue = [...heldRefreshes.values()];
  heldRefreshes.clear();
  async function worker() {
    while (queue.length) {
      const { cache, request } = queue.shift();
      try {
        const response = await fetch(request);
        if (response && response.ok) await cache.put(request, response);
      } catch { /* best effort: the cached copy stays */ }
    }
  }
  await Promise.all(Array.from({ length: REFRESH_CONCURRENCY }, worker));
  refreshFlush = null;
  if (heldRefreshes.size) refreshFlush = flushRefreshes();
}

self.addEventListener("fetch", (event) => {
  lastFetchAt = Date.now();
  const { request } = event;

  if (isQuranFoundationFont(request)) {
    event.respondWith(handleQuranFoundationFont(event));
    return;
  }

  // Issue #339: two more off-origin exceptions, the same shape as the QF
  // fonts above -- without them the page cannot even boot offline (the
  // Firebase SDK) or draw the Mushaf offline (its own layout JSON and
  // banner font).
  if (isFirebaseSdk(request)) {
    event.respondWith(handleFirebaseSdk(request));
    return;
  }

  if (isMushafAsset(request)) {
    event.respondWith(handleMushafAsset(event));
    return;
  }

  if (isHadithData(request)) {
    event.respondWith(handleHadithData(event));
    return;
  }

  if (isQuranData(request)) {
    event.respondWith(handleQuranData(event));
    return;
  }

  if (isRecitationAudio(request) && (savedAudio === null || savedAudio.has(request.url))) {
    event.respondWith(handleRecitationAudio(request));
    return;
  }

  if (isPrintedPage(request) && (savedPrinted === null || savedPrinted.has(request.url))) {
    event.respondWith(handlePrintedPage(request));
    return;
  }

  if (!isCacheable(request)) return; // let the browser (and this app's own
  // Firestore/Auth network calls) proceed exactly as if no worker existed.

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);

      // Stale-while-revalidate: a cache hit answers immediately -- the
      // whole point of a second open costing no round trip -- and a fresh
      // copy is fetched too, so the NEXT open already has whatever changed.
      // Audit part 53: a hit's refresh is HELD until the page has gone quiet
      // (see deferRefresh), because ~60 refreshes started at once shared the
      // slow line with the page's own modules and reads and made the second
      // visit slower than the first. A miss still fetches at once.
      if (cached) {
        deferRefresh(event, cache, request);
        return cached;
      }
      const revalidate = fetch(request)
        .then((response) => {
          if (response && response.ok) cache.put(request, response.clone());
          return response;
        })
        .catch(() => null);
      event.waitUntil(revalidate);

      const fresh = await revalidate;
      if (fresh) return fresh;
      // J120 (the Owner, 15 Nov 2026: "Offline didn't work. all files downloaded, tick mark shown"): a PAGE opened
      // with anything after "?" (hadith-study.html?resume=…, notes.html?back=1, quranrevival.html?s=2 -- the app
      // writes these itself) missed the saved copy, which is stored under the bare address, so with no internet
      // Chrome showed its own offline page. Every page here is static and reads its "?" part in the browser, so
      // the saved copy of the same page is the right answer. Only after the network has failed, so nothing changes
      // online.
      if (request.mode === "navigate") {
        const page = await cache.match(request, { ignoreSearch: true });
        if (page) return page;
      }
      return Response.error();
    })()
  );
});
