// The Owner, 11 Dec 2026 (a phone in airplane mode, Al-Fātiḥah): "Recitation needs the internet" came up after Aʿūdhu, and again, before the
// sūrah played. The Aʿūdhu clip is kept on the device by "Save for offline" (offline-files.json lists it), but nothing played it from there.
// With the app's own worker, no internet, and Al-Fātiḥah's recitation saved (Abdullah Basfar), Play over the whole sūrah:
//   A. Aʿūdhu KEPT on the device: no prompt at all, the clip is not asked of the network, and all 7 āyāt play.
//   B. (the pair of A, one fact differs) Aʿūdhu NOT kept: the reader is still told "Recitation needs the internet" (I15), and the āyāt still play.
//   --mutate=nokept serves audio-player.js without the kept-copy lookup in playClipAndWait(); A must then FAIL by name.
//
//   node tools/i18n-verify/audhu-offline-browser.mjs        (needs `node serve.js` on :8080, or QR_BASE)
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium, newContext, BASE } from "./harness.mjs";

const MUTATE = process.argv.includes("--mutate=nokept");
const AUDHU = "/tools/quran-data-pull/output/audio/audhu.mp3";
const tone = execFileSync("ffmpeg", ["-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=440:duration=1", "-ar", "44100", "-b:a", "64k", "-f", "mp3", "pipe:1"]);
let pass = 0, fail = 0;
const check = (ok, what, detail = "") => { ok ? pass++ : fail++; console.log(`${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : ` ${detail}`}`); };

const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
try {
  const a = await run({ kept: true });
  check(a.dialogs.length === 0, "A: Aʿūdhu kept on the device: no 'Recitation needs the internet' prompt", JSON.stringify(a));
  check(a.audhuNet === 0, "A: the Aʿūdhu clip is not asked of the network", JSON.stringify(a));
  check(a.played.length === 7, "A: all 7 āyāt of Al-Fātiḥah play", JSON.stringify(a.played));
  const b = await run({ kept: false });
  check(b.dialogs.some((d) => /Recitation needs the internet/.test(d)), "B: Aʿūdhu NOT kept: the reader is told 'Recitation needs the internet'", JSON.stringify(b));
  check(b.played.length === 7, "B: the āyāt still play", JSON.stringify(b.played));
} finally {
  await browser.close();
}
console.log(`\n==== Aʿūdhu offline (11 Dec): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);

async function run({ kept }) {
  const ctx = await newContext(browser, { viewport: { width: 390, height: 844 }, allowServiceWorker: true });
  if (MUTATE) {
    await ctx.route("**/app/js/audio-player.js", async (route) => {
      const res = await route.fetch(); const body = await res.text();
      const anchor = "prepareLocalSource(url).then(() => { if (!settled) return playUrl(el, url); })";
      if (body.split(anchor).length !== 2) throw new Error("mutation anchor missing or ambiguous");
      await route.fulfill({ response: res, body: body.replace(anchor, "playUrl(el, url)") });
    });
  }
  const page = await ctx.newPage();
  const dialogs = [], played = [];
  let audhuNet = 0;
  page.on("dialog", async (d) => { dialogs.push(d.message()); await d.accept(); });
  page.on("request", (r) => { if (r.url().endsWith(AUDHU) && r.url().startsWith("http")) audhuNet++; });
  await page.goto(`${BASE}/app/quranrevival.html`, { waitUntil: "networkidle" });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: "networkidle" });
  await page.evaluate(async ({ b64, kept, audhu }) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const c = await caches.open("mm-audio-v1");
    for (let n = 1; n <= 7; n++) await c.put(`https://archive.org/download/abdullah-ali-basfar.ayahbyayah/001${String(n).padStart(3, "0")}.mp3`, new Response(new Blob([bytes]), { headers: { "content-type": "audio/mpeg", "content-length": String(bytes.length) } }));
    localStorage.setItem("mmsa.recitationSaved.v1", JSON.stringify({ ar: { 1: { bytes: bytes.length, at: Date.now() } } }));
    navigator.serviceWorker.controller.postMessage({ type: "audio-saved-changed" });
    const q = await caches.open("mm-quran-v1");
    const abs = new URL(audhu, location.href).href;
    if (kept) await q.put(abs, await fetch(audhu)); else await q.delete(abs);
  }, { b64: tone.toString("base64"), kept, audhu: AUDHU });
  await page.reload({ waitUntil: "networkidle" });
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay, .mm-splash-overlay').forEach((e) => e.remove()));
  await ctx.setOffline(true);
  audhuNet = 0;
  await page.evaluate(() => document.getElementById("tabReadBtn").click());
  await page.waitForFunction(() => document.getElementById("unitTypeSelect") && document.getElementById("readPlayBtn"), null, { timeout: 20000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const s = document.getElementById("unitTypeSelect"); s.value = "surah"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(600);
  // which āyāt sound: read off the shared element's source as it changes (blob: clips are the kept files)
  await page.evaluate(() => {
    const seen = (window.__played = []);
    const orig = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "src");
    Object.defineProperty(HTMLMediaElement.prototype, "src", { configurable: true, get() { return orig.get.call(this); }, set(v) { const m = /001(\d{3})\.mp3$/.exec(v); if (m && !seen.includes(m[1])) seen.push(m[1]); orig.set.call(this, v); } });
    document.getElementById("readPlayBtn").click();
  });
  await page.waitForFunction(() => window.__played.length >= 7, null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1500);
  played.push(...(await page.evaluate(() => window.__played)));
  await ctx.close();
  return { kept, dialogs, audhuNet, played };
}
