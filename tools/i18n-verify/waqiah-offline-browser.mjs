// The Owner, 2 Dec 2026: "Enable both Archive n offline options" for ZikrullahTV Studio. The Wāqiʿah recording (a file in this repository, not on archive.org) can be
// SAVED FOR OFFLINE and DOWNLOADED from Study options ▸ Listening ▸ "Recitation for offline", like the archive.org reciters, and a saved copy plays with the network cut.
// Real page, real recording (13 MB). Run from the repository root, dev server on :8080.
//   node tools/i18n-verify/waqiah-offline-browser.mjs [--mutate=NAME]
//   --mutate=nolocal   the app refuses local recordings (as before)               -> "the card offers Save for offline" FAILS
//   --mutate=noplay    a saved copy is never used to play                         -> "plays with the network cut" FAILS
//   --mutate=noforget  removing it leaves the kept copy in use                    -> "after Remove it no longer plays offline" FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  nolocal: ["app/js/recitation-offline.js", "  urls = urls.map((u) => (isLocalRecitationUrl(u) &&", "  urls = urls.filter((u) => !isLocalRecitationUrl(u)).map((u) => (isLocalRecitationUrl(u) &&"],
  noplay: ["app/js/audio-player.js", "  el.src = localBlobUrls.get(url) ?? url;", "  el.src = url;"],
  noforget: ["app/js/audio-player.js", "  const b = localBlobUrls.get(url);\n  if (b) {", "  const b = null;\n  if (b) {"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await newContext(browser, { banner: false, viewport: { width: 390, height: 900 }, acceptDownloads: true });
await ctx.route("**/archive.org/**", (r) => r.abort());
if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/javascript", body: src.replace(a, b) }); }); }
const { page } = await openPage(ctx, "/app/quranrevival.html");
await page.waitForTimeout(1500);
await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
await page.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "56"; s.dispatchEvent(new Event("change", { bubbles: true })); });
await page.waitForTimeout(1500);
await page.evaluate(() => document.getElementById("tabStudyOptionsBtn")?.click()); await page.waitForTimeout(900);
const tick = async (id, on) => { await page.evaluate(([i, v]) => { const c = document.querySelector(`#drillReciterChecks .drill-reciter-check[value="${i}"]`); if (c && c.checked !== v) c.click(); }, [id, on]); await page.waitForTimeout(350); };
for (const id of ["ar", "en_ibraheemwalk", "en_kevanbrighting", "bn"]) await tick(id, false);
await tick("waqiah", true);
const card = () => page.evaluate(() => {
  const b = document.getElementById("recitationOfflineBox"); if (!b) return null;
  const opts = [...(document.getElementById("recitOfflineSurah")?.options ?? [])].map((o) => o.value);
  return { text: b.textContent.replace(/\s+/g, " ").trim(), opts, save: document.getElementById("recitOfflineSave")?.textContent.trim() ?? null, file: document.getElementById("recitFileBtn")?.textContent.trim() ?? null, remove: !!document.getElementById("recitOfflineRemove") };
});
let c = await card();
check("the card offers Save for offline for ZikrullahTV Studio, with its real size (about 12.4 MB)", !!c && /ZikrullahTV Studio/.test(c.text) && /Save for offline/.test(c.save ?? "") && /12\.4/.test(c.save ?? ""), JSON.stringify(c));
check("...only for its own sūrah (no \"whole Qur'an\", no other sūrah)", !!c && c.opts.length === 1 && c.opts[0] === "56", JSON.stringify(c?.opts));
check("...and a download button that says it is an audio file (not an mp3)", !!c && /Download audio file/.test(c.file ?? ""), JSON.stringify(c?.file));
const hasCopy = () => page.evaluate(async () => { const k = await (await caches.open("mm-audio-v1")).keys(); return k.map((r) => new URL(r.url).pathname); });
// control: nothing saved, the network for the recording cut -> it cannot play
await ctx.route("**/waqiah.webm", (r) => r.abort("failed"));
const playIt = () => page.evaluate(async () => {
  const m = await import("/app/js/audio-player.js"); m.unlockAudio();
  let err = null, src = "";
  try { await m.playDrill({ surahNum: 56, fromAyah: 2, toAyah: 2, reciterIds: ["waqiah"], repeatCount: 1, mode: "each" }); } catch (e) { err = String(e?.message ?? e); }
  const a = [...(window.__aud ?? [])]; void a;
  return { err };
});
await page.addInitScript(() => { window.__aud = []; });
let r0 = await playIt();
check("control: with nothing saved and the network cut, the recording does not play", !!r0.err, JSON.stringify(r0));
await ctx.unroute("**/waqiah.webm");
await page.click("#recitOfflineSave", { timeout: 5000 }).catch(() => {}); await page.waitForFunction(() => /Saved for offline/.test(document.getElementById("recitOfflineStatus")?.textContent ?? ""), null, { timeout: 60000 }).catch(() => {});
c = await card();
const kept = await hasCopy();
check("Save for offline keeps the recording (the worker's cache holds waqiah.webm) and lists the sūrah with a Remove", kept.includes("/tools/quran-data-pull/output/audio/waqiah.webm") && c?.remove, JSON.stringify({ kept, remove: c?.remove }));
// network cut again: it plays from the kept copy
await ctx.route("**/waqiah.webm", (r) => r.abort("failed"));
const playKept = () => page.evaluate(async () => {
  const m = await import("/app/js/audio-player.js"); m.unlockAudio();
  if (!window.__patched) { window.__patched = true; window.__aud = []; const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (!window.__aud.includes(this)) window.__aud.push(this); return pl.apply(this, arguments); }; }
  let err = null, stopped = false;
  const p = m.playDrill({ surahNum: 56, fromAyah: 2, toAyah: 2, reciterIds: ["waqiah"], repeatCount: 1, mode: "each" }).catch((e) => { if (!stopped) err = String(e?.message ?? e); });
  await new Promise((r) => setTimeout(r, 2500));
  const els = window.__aud.map((e) => ({ s: (e.currentSrc || e.src || "").slice(0, 5), t: Number(e.currentTime.toFixed(2)), paused: e.paused }));
  stopped = true; m.stopDrill(); await p;
  return { err, els };
});
const r1 = await playKept();
check("with the network cut, the saved recording plays (from the kept copy: a blob: source that is moving)", !r1.err && r1.els.some((e) => e.s === "blob:" && e.t > 0), JSON.stringify(r1));
// download
await ctx.unroute("**/waqiah.webm"); // the download is made from the network copy (online, as a reader would)
const dl = page.waitForEvent("download", { timeout: 15000 }).catch(() => null);
await page.click("#recitFileBtn", { timeout: 5000 }).catch(() => {}); // a missing button is a named failure below, not a crash
const d = await dl;
check("Download gives one file named for the sūrah, as .webm", !!d && /^056 - .*\.webm$/.test(d.suggestedFilename()), d ? d.suggestedFilename() : "no download");
// remove
await page.click("#recitOfflineRemove", { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(1500);
await ctx.route("**/waqiah.webm", (r) => r.abort("failed"));
const after = await hasCopy();
check("Remove takes the recording out of the cache", !after.includes("/tools/quran-data-pull/output/audio/waqiah.webm"), JSON.stringify(after));
const r2 = await playKept();
check("after Remove it no longer plays offline (the kept copy is let go)", !!r2.err || !r2.els.some((e) => e.s === "blob:" && e.t > 0), JSON.stringify(r2));
await browser.close();
console.log(`\n==== ZikrullahTV Studio: save for offline and download (2 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
