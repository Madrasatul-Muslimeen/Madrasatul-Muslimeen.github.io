// J175 -- the Owner, 25 Dec 2026: "When user click on read it should take the user to Surah list. Ok. No issues in that.
// Then, when clicks on a Surah, it shows the home screen first But before it takes to the reading screen. fix pls."
// The Surah list was closed the moment a row was tapped, BEFORE the surah loaded, so the page under it (Home) showed
// for the whole load. Now the list stays up until the Read view is on screen, and closes then.
//
// The surah file is held back 900ms (a phone's real wait), and every animation frame between the tap and the Read view
// is recorded. Per width (390, 1280) and language (en, bn), for a Surah row, a Juz row and a typed reference (2:255):
//   (a) the Read view opens (the Mushaf, body.immersive-read, or the ONE Ayah View, body.one-ayah-view, with #readScroll
//       on screen) and the list is closed after it;
//   (b) NO frame shows the page with the list gone and the Read view not yet up (the home flash);
//   (c) positive control: the list really was on screen at the tap, and the wait really happened (>= 600ms of frames).
// Mutation (rewrites the SERVED app/quranrevival.html by route; "mutation text not found" if none):
//   MUT=early  the list closed at the tap again (both routes) -> "(b) no home flash" fails
// Run from the repository root with serve.js on :8080 (QR_BASE=http://localhost:8081 for a second copy).
import { chromium, newContext, openPage } from "./harness.mjs";
const MUT = process.env.MUT || "";
const MUTS = {
  early: [
    ["    async function openReadContentsRow(kind, n) {\n", "    async function openReadContentsRow(kind, n) {\n      closeReadContents({ restoreFocus: false });\n"],
    ["    async function openReadContentsAyah(row) {\n", "    async function openReadContentsAyah(row) {\n      closeReadContents({ restoreFocus: false });\n"],
  ],
};
if (MUT && !MUTS[MUT]) throw new Error(`unknown mutation ${MUT}`);
let pass = 0, fail = 0, mutApplied = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const browser = await chromium.launch();
const HOLD = 900;

for (const [w, h] of [[390, 844], [1280, 800]]) for (const lang of ["en", "bn"]) for (const route of ["surah", "juz", "ref"]) {
  const tag = `${w} ${lang} ${route}`;
  const ctx = await newContext(browser, { pcBlocks: false, /* the single-window landing (touch screens); the PC blocks have pc-blocks-browser.mjs */ appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width: w, height: h } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUT) await ctx.route("**/app/quranrevival.html*", async (r) => {
    const res = await r.fetch(); let body = await res.text();
    for (const [a, b] of MUTS[MUT]) { const n = body.split(a).length - 1; if (!n) throw new Error(`mutation text not found: ${a.slice(0, 50)}`); body = body.split(a).join(b); mutApplied += n; }
    await r.fulfill({ response: res, body });
  });
  try {
    const { page: P } = await openPage(ctx, "/app/quranrevival.html");
    // Hold back the surah each route opens (Al-Baqarah: surah 2; Juz 3 starts in it too), from now on only.
    await ctx.route("**/tools/quran-data-pull/output/surahs/surah_00{2,3}.json", async (r) => { await new Promise((res) => setTimeout(res, HOLD)); await r.continue(); });
    await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
    // Read opens the Surah list (the Read button the page shows; the head button on a phone).
    await P.evaluate(() => { const b = ["readHeadBtn", "readContentsBtn"].map((id) => document.getElementById(id)).find((e) => e && e.getBoundingClientRect().width > 0) || document.getElementById("readContentsBtn"); b.click(); });
    await P.waitForFunction(() => document.querySelectorAll("#readContentsBody .rc-row").length > 0);
    if (route === "juz") { await P.click('[data-rc-tab="juz"]'); await P.waitForSelector('#readContentsBody .rc-row[data-rc-kind="juz"]'); }
    if (route === "ref") { await P.fill("#readContentsSearch, [data-rc-search]", "2:255").catch(async () => { await P.evaluate(() => { const s = document.querySelector("#readContentsMount input[type=search], #readContentsMount input"); s.value = "2:255"; s.dispatchEvent(new Event("input", { bubbles: true })); }); }); await P.waitForSelector('#readContentsBody .rc-row[data-rc-kind="ayah"]'); }
    const sel = route === "surah" ? '#readContentsBody .rc-row[data-rc-kind="surah"][data-rc-n="2"]' : route === "juz" ? '#readContentsBody .rc-row[data-rc-kind="juz"][data-rc-n="3"]' : '#readContentsBody .rc-row[data-rc-kind="ayah"]';
    const listUpAtTap = await P.evaluate(() => { const m = document.getElementById("readContentsMount"); return !m.hidden && m.getBoundingClientRect().height > 0; });
    // Record every frame from the tap until the Read view is up.
    await P.evaluate((sel) => {
      window.__frames = []; const t0 = performance.now();
      const m = document.getElementById("readContentsMount");
      const tick = () => {
        const listUp = !m.hidden && getComputedStyle(m).display !== "none" && m.getBoundingClientRect().height > 0;
        // The Read view is up: the Mushaf (immersive-read) or the ONE Ayah View (one-ayah-view), with its reading area on screen.
        const rs = document.getElementById("readScroll"), rb = rs?.getBoundingClientRect();
        const read = (document.body.classList.contains("immersive-read") || document.body.classList.contains("one-ayah-view")) && !!rb && rb.height > 0 && getComputedStyle(rs).visibility !== "hidden";
        window.__frames.push({ t: performance.now() - t0, listUp, read });
        if (!read || window.__frames.length < 3 || listUp) requestAnimationFrame(tick); else window.__framesDone = true;
      };
      requestAnimationFrame(tick);
      document.querySelector(sel).click();
    }, sel);
    await P.waitForFunction(() => window.__framesDone === true, null, { timeout: 15000 });
    const f = await P.evaluate(() => window.__frames);
    const flash = f.filter((x) => !x.listUp && !x.read);
    const span = f.length ? f[f.length - 1].t : 0;
    check(`(c) the list was on screen at the tap ${tag}`, listUpAtTap);
    check(`(c) the Read view was not already up at the tap ${tag}`, f.length > 0 && !f[0].read);
    check(`(c) the wait really happened ${tag}`, span >= HOLD * 0.66, `${span | 0}ms`);
    check(`(a) the Read view opens and the list is closed ${tag}`, f.at(-1).read && !f.at(-1).listUp);
    check(`(b) no home flash between the tap and the Read view ${tag}`, flash.length === 0, `${flash.length} frame(s) with neither, from ${flash[0]?.t | 0}ms to ${flash.at(-1)?.t | 0}ms`);
  } catch (e) { check(`${tag} ran to the end`, false, String(e.message).split("\n")[0]); }
  await ctx.close();
}
await browser.close();
if (MUT) { console.log(`mutation ${MUT}: ${mutApplied} replacement(s) served`); if (!mutApplied) { console.log("  FAIL  mutation text not found"); fail++; } }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
