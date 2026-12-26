// J182 -- the way-back law (decision 86): a Poster's <- Back returns to the SAME view the reader left from.
// Found by ayah-card-window-browser crashing on main: after the Poster page's <- Back the Read view came back as the
// Mushaf (no ONE Ayah plain view, no number badge). Cause: the browser restores form-control state on a history
// back, and it put the wrong tick on the page's own view ticks (Mushaf view, Word by Word, Root, Derivatives...)
// because the page rebuilds them differently from the stored state. Now the six ticks say autocomplete="off".
// For the ONE Ayah view and for Read on, at 1280x900 and 390x800, en: open an Ayah card, tap Poster, go back:
//   (a) the Āyah card is open again; (b) the same view is showing (body one-ayah-plain / the Read on flow);
//   (c) none of the six ticks changed from what they were when the reader left; (d) the number badge is there.
// Mutation (rewrites the SERVED page by route, every occurrence; "mutation text not found" if none):
//   --mutate=restore   the six ticks lose autocomplete="off" -> (b)/(c)/(d) fail
// J182 round 2 (the Owner's phone check, 26 Dec 2026: "On back it comes to the reading view not to the card"): a phone browser restores the
// page from its BACK/FORWARD CACHE (no reload), the Āyah card was put away before the page left, and nothing read ?qpCard= again. So:
//   (e) a page restored from the cache (pageshow, persisted) reopens the card, once, and takes qpCard out of the address;
//   (f) the same on a REAL cache restore (full Chromium with the cache on; the headless shell has none: that part then says SKIP);
//   --mutate=nopageshow  the pageshow listener is removed -> (e)/(f) fail
// J182 round 3 (the Owner, same check: "it shows the approach (landing page) for a sec" and "2nd time it took to the reading view, not to the Ayah
// Card"): (g) Poster > Back > Poster > Back > Poster > Back, three times in a row on the reload route (CPU slowed 4x, as a phone is): the card is
// open every time, and at no moment from the start of the load does the landing page (#wheelSection) show before the reading view;
// (f) is the real cache, once. --mutate=nocover (the way-back address is no longer covered) -> (g) fails.
// Run from the repository root with serve.js on :8080.
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUT = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUT && !["restore", "nopageshow", "nocover"].includes(MUT)) throw new Error("unknown mutation " + MUT);
let pass = 0, fail = 0, mutHits = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const IDS = ["readOnCheck", "tajweedToggle", "wbwShowToggle", "rootsToggle", "derivativesToggle", "mushafToggle"];
const PAGESHOW = 'addEventListener("pageshow", (e) => { if (e.persisted) reopenAyahCardFromQuery(); });';
async function mutate(ctx) {
  if (!MUT) return;
  await ctx.route("**/app/quranrevival.html*", async (r) => {
    let s = fs.readFileSync("app/quranrevival.html", "utf8");
    if (MUT === "restore") for (const i of IDS) { const a = `id="${i}" autocomplete="off"`; if (s.includes(a)) mutHits++; s = s.split(a).join(`id="${i}"`); }
    if (MUT === "nocover") { const a = 'var back = !!q.get("qpSurah");'; if (s.includes(a)) mutHits++; s = s.split(a).join("var back = false;"); }
    if (MUT === "nopageshow") { if (s.includes(PAGESHOW)) mutHits++; s = s.split(PAGESHOW).join(""); }
    await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: s });
  });
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ticks = (P) => P.evaluate((ids) => ids.map((i) => document.getElementById(i)?.checked), IDS);
for (const [w, h] of [[1280, 900], [390, 800]]) for (const mode of ["plain", "readon"]) {
  const tag = `[${w} ${mode}]`;
  const ctx = await newContext(browser, { appLang: "en", banner: false, viewport: { width: w, height: h }, extraSeedJs: "window.__stubApplyBatches = true;" });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await mutate(ctx);
  const { page: P } = await openPage(ctx, "/app/quranrevival.html");
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(600);
  await P.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "22"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('#readView [data-word-occurrence^="quran-word-occurrence:v1:22:"]'), null, { timeout: 15000 });
  await P.evaluate(() => { const el = document.getElementById("ayahSelect"); el.value = "3"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="22:3"]'), null, { timeout: 8000 });
  if (mode === "readon") {
    await P.evaluate(() => document.getElementById("readOnCheck").click());
    await P.waitForFunction(() => document.querySelectorAll(".meaning-ayah").length > 1, null, { timeout: 10000 });
  }
  const wasPlain = await P.evaluate(() => document.body.classList.contains("one-ayah-plain"));
  check(`${tag} POSITIVE CONTROL: before leaving, the view is ${mode === "plain" ? "the ONE Ayah plain view" : "Read on"}`, mode === "plain" ? wasPlain : !wasPlain);
  const before = await ticks(P);
  await P.evaluate(() => document.querySelector('[data-ayah-num-badge="22:3"]').click());
  await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"));
  await P.waitForTimeout(500);
  await P.evaluate(() => document.querySelector("[data-ayah-sheet] [data-ayah-sheet-poster]").click());
  await P.waitForFunction(() => /ayah-poster\.html/.test(location.pathname), null, { timeout: 10000 });
  await P.goBack({ waitUntil: "networkidle" });
  await P.waitForFunction(() => document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), null, { timeout: 12000 }).catch(() => {});
  await P.waitForTimeout(800);
  check(`${tag} (a) the Āyah card is open again`, await P.evaluate(() => !!document.getElementById("ayahActionSheetOverlay")?.classList.contains("open")));
  check(`${tag} (b) the same view is showing`, await P.evaluate((m) => m === "plain" ? document.body.classList.contains("one-ayah-plain") : (!document.body.classList.contains("one-ayah-plain") && document.querySelectorAll(".meaning-ayah").length > 1), mode));
  const after = await ticks(P);
  check(`${tag} (c) none of the six view ticks changed`, JSON.stringify(before) === JSON.stringify(after), `${JSON.stringify(before)} -> ${JSON.stringify(after)}`);
  check(`${tag} (d) the number badge is there`, await P.evaluate(() => !!document.querySelector('[data-ayah-num-badge="22:3"]')));
  await ctx.close();
}
// (e) a page restored from the back/forward cache: the card is closed, qpCard is in the address; pageshow(persisted) reopens it once.
{
  const ctx = await newContext(browser, { appLang: "en", banner: false, viewport: { width: 390, height: 800 }, extraSeedJs: "window.__stubApplyBatches = true;" });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await mutate(ctx);
  const { page: P } = await openPage(ctx, "/app/quranrevival.html?qpSurah=22&qpAyah=3&qpView=read");
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="22:3"]'), null, { timeout: 15000 });
  const open = () => P.evaluate(() => !!document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"));
  check("[e] POSITIVE CONTROL: with no qpCard in the address the card is not open", !(await open()));
  await P.evaluate(() => { const u = new URL(location.href); u.searchParams.set("qpCard", "ayah:22:3"); history.replaceState(history.state, "", u); window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: false })); });
  await P.waitForTimeout(500);
  check("[e] a normal pageshow (not from the cache) does not open the card", !(await open()));
  await P.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await P.waitForFunction(() => document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), null, { timeout: 6000 }).catch(() => {});
  check("[e] a page restored from the back/forward cache reopens the Āyah card of 22:3", (await open()) && await P.evaluate(() => /22:3/.test(document.querySelector("[data-ayah-sheet] .ayah-sheet-ref")?.textContent ?? "")));
  check("[e] ...and qpCard has left the address (once)", await P.evaluate(() => !new URLSearchParams(location.search).has("qpCard")), await P.evaluate(() => location.search));
  await ctx.close();
}
// (g) three returns in a row on the reload route, CPU slowed, the landing page never showing.
{
  const ctx = await newContext(browser, { appLang: "en", banner: false, latencyMs: 300, viewport: { width: 390, height: 800 }, extraSeedJs: "window.__stubApplyBatches = true;" });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await mutate(ctx);
  await ctx.addInitScript(() => {
    if (!/qpSurah=/.test(location.search)) return; // only a way-back load is watched
    window.__seen = [];
    const vis = (id) => { const e = document.getElementById(id); return !!e && e.getBoundingClientRect().height > 0 && getComputedStyle(e).visibility !== "hidden" && getComputedStyle(e).display !== "none"; };
    const id = setInterval(() => { if (vis("wheelSection")) window.__seen.push(Math.round(performance.now())); }, 20);
    setTimeout(() => clearInterval(id), 9000);
  });
  const { page: P } = await openPage(ctx, "/app/quranrevival.html");
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(600);
  await P.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "22"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('#readView [data-word-occurrence^="quran-word-occurrence:v1:22:"]'), null, { timeout: 20000 });
  await P.evaluate(() => { const el = document.getElementById("ayahSelect"); el.value = "3"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="22:3"]'), null, { timeout: 8000 });
  await P.evaluate(() => document.querySelector('[data-ayah-num-badge="22:3"]').click());
  const cdp = await ctx.newCDPSession(P); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  for (let round = 1; round <= 3; round++) {
    await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"), null, { timeout: 15000 });
    await P.waitForTimeout(400);
    await P.evaluate(() => document.querySelector("[data-ayah-sheet] [data-ayah-sheet-poster]").click());
    await P.waitForFunction(() => /ayah-poster\.html/.test(location.pathname), null, { timeout: 15000 });
    await P.waitForTimeout(600);
    await P.click("#apBack");
    await P.waitForFunction(() => /quranrevival/.test(location.pathname), null, { timeout: 15000 });
    await P.waitForFunction(() => document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), null, { timeout: 15000 }).catch(() => {});
    await P.waitForTimeout(800);
    check(`[g] return ${round}: the reading view is back and the Āyah card is open`, await P.evaluate(() => !!document.getElementById("ayahActionSheetOverlay")?.classList.contains("open") && !!document.querySelector('[data-ayah-num-badge="22:3"]')));
    const seen = await P.evaluate(() => window.__seen ?? null);
    check(`[g] return ${round}: the landing page never showed while it came back`, Array.isArray(seen) && seen.length === 0, JSON.stringify(seen?.slice?.(0, 4)));
  }
  await ctx.close();
}
// (f) the REAL cache: full Chromium with the back/forward cache on (the headless shell has none).
const FULL = process.env.CHROMIUM_FULL || "/opt/pw-browsers/chromium";
if (fs.existsSync(FULL)) {
  const b2 = await chromium.launch({ executablePath: FULL, ignoreDefaultArgs: ["--disable-back-forward-cache"], args: ["--enable-features=BackForwardCache", "--disable-features=BackForwardCacheMemoryControls"] });
  const ctx = await newContext(b2, { appLang: "en", banner: false, viewport: { width: 390, height: 800 }, extraSeedJs: "window.__stubApplyBatches = true;" });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await mutate(ctx);
  const { page: P } = await openPage(ctx, "/app/quranrevival.html");
  await P.evaluate(() => { window.__sameDocument = true; document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()); });
  if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(600);
  await P.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "22"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('#readView [data-word-occurrence^="quran-word-occurrence:v1:22:"]'), null, { timeout: 15000 });
  await P.evaluate(() => { const el = document.getElementById("ayahSelect"); el.value = "3"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="22:3"]'), null, { timeout: 8000 });
  await P.evaluate(() => document.querySelector('[data-ayah-num-badge="22:3"]').click());
  await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"));
  await P.waitForTimeout(500);
  await P.evaluate(() => document.querySelector("[data-ayah-sheet] [data-ayah-sheet-poster]").click());
  await P.waitForFunction(() => /ayah-poster\.html/.test(location.pathname), null, { timeout: 10000 });
  await P.waitForTimeout(800);
  await P.click("#apBack");
  await P.waitForFunction(() => /quranrevival/.test(location.pathname), null, { timeout: 10000 });
  await P.waitForTimeout(2500);
  const restored = await P.evaluate(() => window.__sameDocument === true);
  check("[f] POSITIVE CONTROL: the page really came back from the back/forward cache (the same document, no reload)", restored);
  check("[f] the Poster's ← Back lands on the reading view AND the Āyah card is open again", restored && await P.evaluate(() => !!document.getElementById("ayahActionSheetOverlay")?.classList.contains("open")));
  await b2.close();
} else console.log("  SKIP  [f] no full Chromium at " + FULL + " (CHROMIUM_FULL=...): the real back/forward cache was not exercised");
await browser.close();
if (MUT && !mutHits) { console.log("FAIL mutation text not found"); process.exit(1); }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
