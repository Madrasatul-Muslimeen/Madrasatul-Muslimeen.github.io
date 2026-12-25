// PCF MSA J164 (the Owner, 24 Dec 2026, Read on in the full screen ⤢ on a tablet; the bare bar ☰ 🏠 ← [gap] 📍 · Read on 🔍 Mushaf ⤢ ⋮):
// "put ▶ Play and ■ Stop in the empty space between ← and 📍" (as J149 did for the ONE Ayah view); the Owner's answer: if the row would wrap,
// 📍 moves into ⋮. From 600 to 1024px, the BARE bar of Read on only; ⏮ ⏭ stay hidden; phones, computers and the ONE Ayah view as before.
// Run from the repository root with serve.js on :8080 (or QR_BASE=...):  node tools/i18n-verify/read-on-fullscreen-play-browser.mjs [--mutate=NAME]
//   norule     the tablet rule is gone                     -> "▶ ■ are on the bar"
//   noorder    ▶ ■ keep their place after 📍                -> "▶ ■ sit between ← and 📍"
//   steps      ⏮ ⏭ come back too                           -> "⏮ ⏭ stay hidden"
//   phones     the rule reaches phones                     -> "[en 390] ▶ ■ stay hidden, as before"
//   nolocfit   📍 never moves into ⋮                        -> "[text 24px en 600] the bar is one row"
//   localways  📍 moves into ⋮ even where the row fits      -> "📍 stays on the bar where the row fits"
//   deadtile   the 📍 tile is not shown in ⋮                -> "[text 24px en 600] the ⋮ menu shows the 📍 tile"
import { chromium, newContext, openPage } from "./harness.mjs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const RULE = "body.immersive-read.fs-hide-readbar.fs-hide-transport:not(.one-ayah-plain) #readBar:has(#readBarHomeBtn:not([hidden])) :is(#readPlayBtn, #readStopBtn) { display: inline-flex; order: -1; }";
const MUT = {
  norule: [RULE, ""],
  noorder: [RULE, RULE.replace(" order: -1;", "")],
  steps: [RULE, RULE.replace(":is(#readPlayBtn, #readStopBtn)", ":is(#readPlayBtn, #readStopBtn, #prevUnitBtn, #nextUnitBtn)")],
  phones: ["@media (min-width: 600px) and (max-width: 1024px) {\n    body.immersive-read.fs-hide-readbar.fs-hide-transport:not(.one-ayah-plain)", "@media (min-width: 300px) and (max-width: 1024px) {\n    body.immersive-read.fs-hide-readbar.fs-hide-transport:not(.one-ayah-plain)"],
  nolocfit: ['if (btnRows() > 1) { bar.classList.add("fs-loc-in-menu"); fitReadListWordOnly(); }', ""],
  localways: ['if (btnRows() > 1) { bar.classList.add("fs-loc-in-menu"); fitReadListWordOnly(); }', 'bar.classList.add("fs-loc-in-menu"); fitReadListWordOnly();'],
  deadtile: ["#readBar.fs-loc-in-menu .qm-sheet .qm-tile.qm-loc-tile { display: flex; }", ""],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 400)}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function start(lang, width, { readOn = true, font = 16 } = {}) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.route("**/gtaf_bangla_timestamps.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  if (MUTATE) {
    const [a, b] = MUT[MUTATE];
    await ctx.route("**/app/quranrevival.html*", async (r) => {
      const res = await r.fetch(); const src = await res.text(); const n = src.split(a).length - 1;
      if (n !== 1) throw new Error(`mutation text not found (or not unique: ${n}): ${MUTATE}`);
      r.fulfill({ response: res, body: src.split(a).join(b) });
    });
  }
  const opened = await openPage(ctx, "/app/quranrevival.html"); const { page } = opened;
  const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  if (font !== 16) await page.evaluate((f) => { document.documentElement.style.fontSize = f + "px"; }, font);
  if (!(await page.evaluate(() => (document.getElementById("tabReadBtn")?.getBoundingClientRect().width ?? 0) > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn");
  await page.waitForFunction(() => document.body.classList.contains("one-ayah-plain"), null, { timeout: 8000 }).catch(() => {});
  if (readOn) {
    await page.evaluate(() => { const c = document.getElementById("readOnCheck"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
    await page.waitForFunction(() => !document.body.classList.contains("one-ayah-plain") && !document.getElementById("readBarHomeBtn")?.hidden, null, { timeout: 8000 }).catch(() => {});
  }
  // ⤢ steps through the full-screen states: the second is the BARE bar of the Owner's screenshot
  for (let i = 0; i < 2; i++) { await page.click("#hideChromeBtn"); await page.waitForTimeout(700); }
  await page.waitForFunction(() => ["immersive-read", "fs-hide-readbar", "fs-hide-transport"].every((c) => document.body.classList.contains(c)), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500); // the bar's fit runs on the next frames
  return { ctx, page, errors };
}
const bar = (page) => page.evaluate(() => {
  const b = document.getElementById("readBar"), box = (id) => { const r = document.getElementById(id)?.getBoundingClientRect(); return r && r.width > 0 && r.height > 0 ? r : null; };
  const btns = [...b.querySelectorAll("button, label#readOnSwitch")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest(".bar-palette, .quick-menu"); });
  const play = box("readPlayBtn"), stop = box("readStopBtn"), loc = box("readLocBtn");
  const leftEnd = Math.max(...["readNavBackBtn", "readNavHomeBtn", "readListBtn"].map((id) => box(id)?.right ?? 0));
  return { bare: ["immersive-read", "fs-hide-readbar", "fs-hide-transport"].every((c) => document.body.classList.contains(c)), readOn: !document.body.classList.contains("one-ayah-plain") && !document.getElementById("readBarHomeBtn").hidden,
    play: !!play, stop: !!stop, size: !!play && !!stop && play.width >= 40 && play.height >= 40 && stop.width >= 40 && stop.height >= 40, loc: !!loc,
    between: !!play && !!stop && play.left >= leftEnd - 0.5 && (!loc || stop.right <= loc.left + 0.5), steps: !!box("prevUnitBtn") || !!box("nextUnitBtn"),
    rows: btns.map((e) => e.getBoundingClientRect().top).sort((x, y) => x - y).reduce((acc, t) => (acc.length && t - acc[acc.length - 1] < 20 ? acc : [...acc, t]), []).length, // a row starts 20px+ lower
    out: btns.filter((e) => e.getBoundingClientRect().right > b.getBoundingClientRect().right + 0.5).map((e) => e.id), ids: btns.map((e) => e.id || e.className.split(" ")[0]).join(" ") };
});
const locTile = (page) => page.evaluate(() => { const e = document.querySelector('#readQuickMenuSlot [data-qm-act="location"]'); return !!e && e.getBoundingClientRect().width > 0; });
async function tabletCase(lang, width, font) {
  const tag = `[${font === 16 ? "" : `text ${font}px `}${lang} ${width}]`;
  let o;
  try {
    o = await start(lang, width, { font }); const { page } = o;
    const g = await bar(page);
    check(`${tag} Read on's bare full-screen bar is on`, g.bare && g.readOn, JSON.stringify(g));
    check(`${tag} ▶ ■ are on the bar`, g.play && g.stop, g.ids);
    check(`${tag} they are 40px finger targets`, g.size, g.ids);
    check(`${tag} ▶ ■ sit between ← and 📍`, g.between, g.ids);
    check(`${tag} ⏮ ⏭ stay hidden`, !g.steps, g.ids);
    check(`${tag} the bar is one row`, g.rows === 1, g.ids);
    check(`${tag} nothing runs out of the bar`, g.out.length === 0, g.out.join());
    if (font === 16) check(`${tag} 📍 stays on the bar where the row fits`, g.loc, g.ids);
    else if (!g.loc) {
      await page.click("#readQuickMenuSlot .ayah-quick-btn"); await page.waitForTimeout(400);
      check(`${tag} the ⋮ menu shows the 📍 tile`, await locTile(page));
      await page.click('#readQuickMenuSlot [data-qm-act="location"]').catch(() => {}); await page.waitForTimeout(900);
      const pal = await page.evaluate(() => { const p = document.querySelector('[data-bar-palette="readLoc"]'), r = p?.getBoundingClientRect(); return !!r && r.width > 0 && getComputedStyle(p).display !== "none" && getComputedStyle(p).visibility !== "hidden"; });
      check(`${tag} the 📍 tile opens "Where this āyah is"`, pal);
    }
    const before = await page.evaluate(() => document.getElementById("readPlayBtn").getAttribute("aria-pressed") + "|" + document.getElementById("readPlayBtn").textContent);
    await page.click("#readPlayBtn"); await page.waitForTimeout(500);
    const after = await bar(page);
    check(`${tag} ▶ can be pressed and the full screen stays`, after.bare, before);
    check(`${tag} no page errors`, o.errors.length === 0, o.errors.join(" | "));
  } catch (err) { check(`${tag} the run finished`, false, String(err)); }
  await o?.ctx.close();
}
for (const [lang, width] of [["en", 600], ["en", 700], ["en", 768], ["en", 834], ["en", 1024], ["bn", 600], ["bn", 834]]) await tabletCase(lang, width, 16);
for (const [lang, width, font] of [["en", 600, 24], ["en", 700, 22], ["en", 1024, 22], ["en", 834, 20]]) await tabletCase(lang, width, font);
// As before: phones, the computer and the ONE Ayah view's Read-on-less bare bar.
for (const [lang, width, readOn, name] of [["en", 390, true, "en 390"], ["en", 560, true, "en 560"], ["en", 1280, true, "en 1280"]]) {
  let o;
  try {
    o = await start(lang, width, { readOn }); const g = await bar(o.page);
    check(`[${name}] ▶ ■ stay hidden, as before`, g.bare && !g.play && !g.stop, g.ids);
    check(`[${name}] 📍 is where it was`, width >= 400 ? g.loc : true, g.ids);
  } catch (err) { check(`[${name}] the run finished`, false, String(err)); }
  await o?.ctx.close();
}
await browser.close();
console.log(`\n==== Read on full-screen ▶ ■ on a tablet (J164): ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
