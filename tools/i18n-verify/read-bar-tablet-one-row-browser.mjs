// PCF MSA J148 (the Owner, 19 Dec 2026, the ONE Ayah view on a tablet): "try moving lower bar's buttons in one bar. Put location n search buttons
// inside dot button. You might be able to fit in the rest in one bar." From 600 to 1024px, in the ONE Ayah view (not Read on, not the Mushaf, not
// the full screen): 📍 and 🔍 leave the bar, their tiles in the bar's ⋮ menu press them, and the bar is ONE row with 40px buttons.
// Phones (< 600px), computers (1280) and the other views keep 📍 and 🔍 on the bar as before.
// Run from the repository root with serve.js on :8080 (or QR_BASE=...):  node tools/i18n-verify/read-bar-tablet-one-row-browser.mjs [--mutate=NAME]
//   locstay    📍 stays on the tablet bar                    -> "📍 and 🔍 are off the bar"
//   searchstay 🔍 stays on the tablet bar                    -> "📍 and 🔍 are off the bar"
//   notile     the 🔍 tile never shows in ⋮                  -> "the ⋮ menu shows the 📍 and 🔍 tiles"
//   deadtile   the 🔍 tile does nothing                      -> "the 🔍 tile opens the search"
//   wide       the gaps and unit chip stay wide below 768px  -> "the bar is one row"
//   everyview  the rule also hides them in the full screen   -> "[full screen] 🔍 stays on the bar"
//   allwidths  the rule reaches phones too                   -> "[en 560] 🔍 stays on the bar"
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const HTML = "app/quranrevival.html";
const MUT = {
  locstay: ["body.one-ayah-plain:not(.immersive-read) #readBar :is(.read-loc-btn, #readSearchBtn) { display: none; }", "body.one-ayah-plain:not(.immersive-read) #readBar :is(#readSearchBtn) { display: none; }"],
  searchstay: ["body.one-ayah-plain:not(.immersive-read) #readBar :is(.read-loc-btn, #readSearchBtn) { display: none; }", "body.one-ayah-plain:not(.immersive-read) #readBar :is(.read-loc-btn) { display: none; }"],
  notile: ["body.one-ayah-plain:not(.immersive-read) .qm-sheet .qm-tile:is(.qm-loc-tile, .qm-search-tile) { display: flex; }", "body.one-ayah-plain:not(.immersive-read) .qm-sheet .qm-tile:is(.qm-loc-tile) { display: flex; }"],
  deadtile: ['if (key === "location" || key === "search") {', 'if (key === "search") return; if (key === "location") {'],
  wide: ["body.one-ayah-plain:not(.immersive-read) #readBar { gap: 4px; }", "body.one-ayah-plain:not(.immersive-read) #readBar { }"],
  everyview: ["body.one-ayah-plain:not(.immersive-read) #readBar :is(.read-loc-btn, #readSearchBtn) { display: none; }", "body.one-ayah-plain #readBar :is(.read-loc-btn, #readSearchBtn) { display: none; }"],
  allwidths: ["@media (min-width: 600px) and (max-width: 1024px) {\n    body.one-ayah-plain", "@media (min-width: 300px) and (max-width: 1024px) {\n    body.one-ayah-plain"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 400)}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function start(lang, width) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.route("**/gtaf_bangla_timestamps.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  if (MUTATE) {
    const [a, b] = MUT[MUTATE]; const src = fs.readFileSync(HTML, "utf8");
    if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
    await ctx.route("**/app/quranrevival.html*", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) }));
  }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  if (!(await page.evaluate(() => (document.getElementById("tabReadBtn")?.getBoundingClientRect().width ?? 0) > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(1400);
  return { ctx, page, errors };
}
const bar = (page) => page.evaluate(() => {
  const b = document.getElementById("readBar"), vis = (e) => !!e && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0;
  const btns = [...b.querySelectorAll("button, label#readOnSwitch")].filter(vis).filter((e) => !e.closest(".bar-palette, .quick-menu"));
  const tops = new Set(btns.map((e) => Math.round(e.getBoundingClientRect().top / 4)));
  return { rows: tops.size, h: Math.round(b.getBoundingClientRect().height), loc: vis(document.getElementById("readLocBtn")), search: vis(document.getElementById("readSearchBtn")),
    small: btns.filter((e) => e.tagName === "BUTTON" && (e.getBoundingClientRect().height < 40 || e.getBoundingClientRect().width < 36)).map((e) => `${e.id || e.className}:${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`),
    out: btns.filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5).map((e) => e.id), sw: document.documentElement.scrollWidth - innerWidth,
    ids: btns.map((e) => e.id || e.className.split(" ")[0]).join(" "), plain: document.body.classList.contains("one-ayah-plain") };
});
async function openSheet(page) { await page.click("#readQuickMenuSlot .ayah-quick-btn"); await page.waitForTimeout(350); }
const tiles = (page) => page.evaluate(() => { const v = (s) => { const e = document.querySelector(`#readQuickMenuSlot ${s}`); return !!e && e.getBoundingClientRect().width > 0; }; return { loc: v('[data-qm-act="location"]'), search: v('[data-qm-act="search"]') }; });
for (const [lang, width] of [["en", 600], ["en", 640], ["en", 700], ["en", 768], ["en", 800], ["en", 900], ["en", 1024], ["bn", 600], ["bn", 800]]) {
  const tag = `[${lang} ${width}]`;
  let o;
  try {
    o = await start(lang, width); const { page } = o;
    const g = await bar(page);
    check(`${tag} the ONE Ayah view is open`, g.plain, g.ids);
    check(`${tag} 📍 and 🔍 are off the bar`, !g.loc && !g.search, JSON.stringify(g));
    check(`${tag} the bar is one row`, g.rows === 1 && g.h < 60, JSON.stringify(g));
    check(`${tag} every bar button is still at least 40px tall (← 36px wide, as before)`, g.small.length === 0, g.small.join());
    check(`${tag} nothing runs off the screen`, g.out.length === 0 && g.sw <= 0, JSON.stringify(g));
    await openSheet(page);
    const tl = await tiles(page);
    check(`${tag} the ⋮ menu shows the 📍 and 🔍 tiles`, tl.loc && tl.search, JSON.stringify(tl));
    await page.click('#readQuickMenuSlot [data-qm-act="search"]'); await page.waitForTimeout(500);
    const dlg = await page.evaluate(() => { const d = document.getElementById("readSearchDlg"); return !!d && d.getBoundingClientRect().width > 0 && !d.classList.contains("is-parked"); });
    check(`${tag} the 🔍 tile opens the search`, dlg);
    await page.keyboard.press("Escape"); await page.waitForTimeout(250);
    await page.evaluate(() => document.getElementById("readSearchDlg")?.querySelector("[data-rs-close], .rs-close, button[aria-label='Close']")?.click()); await page.waitForTimeout(200);
    if (await page.evaluate(() => !!document.getElementById("readSearchDlg") && document.getElementById("readSearchDlg").getBoundingClientRect().width > 0)) await page.mouse.click(5, 890);
    await page.waitForTimeout(200);
    await openSheet(page);
    await page.click('#readQuickMenuSlot [data-qm-act="location"]'); await page.waitForTimeout(900);
    const pal = await page.evaluate(() => { const p = document.querySelector('[data-bar-palette="readLoc"]'), r = p?.getBoundingClientRect(); return { shown: !!r && r.width > 0 && getComputedStyle(p).display !== "none" && getComputedStyle(p).visibility !== "hidden", rows: p?.querySelectorAll("[data-read-loc-unit]").length ?? 0 }; });
    check(`${tag} the 📍 tile opens "Where this āyah is"`, pal.shown && pal.rows >= 3, JSON.stringify(pal));
    check(`${tag} no page errors`, o.errors.length === 0, o.errors.join(" | "));
  } catch (err) { check(`${tag} the run finished`, false, String(err)); }
  await o?.ctx.close();
}
// Unchanged: phones and the computer keep 🔍 on the bar (📍 too from 400px, as before), and their ⋮ shows no 🔍 tile.
for (const [lang, width] of [["en", 390], ["en", 560], ["en", 1280]]) {
  const tag = `[${lang} ${width}]`;
  let o;
  try {
    o = await start(lang, width); const { page } = o;
    const g = await bar(page);
    check(`${tag} 🔍 stays on the bar`, g.search, g.ids);
    check(`${tag} 📍 is where it was (on the bar from 400px)`, width >= 400 ? g.loc : !g.loc, g.ids);
    await openSheet(page);
    const tl = await tiles(page);
    check(`${tag} the ⋮ menu has no 🔍 tile`, !tl.search, JSON.stringify(tl));
  } catch (err) { check(`${tag} the run finished`, false, String(err)); }
  await o?.ctx.close();
}
// Unchanged on a tablet: the full screen keeps 🔍 on the bar (the full screen's own bar is J149). Read on: PCF MSA J165 (the Owner, 24 Dec 2026)
// now moves 📍 and 🔍 into ⋮ there too (read-on-tablet-one-row-browser.mjs), so this check is updated in place: 🔍 is off Read on's tablet bar
// and the ⋮ menu carries its tile.
{
  let o;
  try {
    o = await start("en", 800); const { page } = o;
    await page.evaluate(() => { const c = document.getElementById("readOnCheck"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); }); await page.waitForTimeout(1200);
    const g = await bar(page);
    check("[Read on] 🔍 is in ⋮ there too (J165)", !g.plain && !g.search, g.ids);
  } catch (err) { check("[Read on] the run finished", false, String(err)); }
  await o?.ctx.close();
  try {
    o = await start("en", 800); const { page } = o;
    await page.click("#hideChromeBtn"); await page.waitForTimeout(900);
    const g = await bar(page);
    check("[full screen] 🔍 stays on the bar", g.search, g.ids);
  } catch (err) { check("[full screen] the run finished", false, String(err)); }
  await o?.ctx.close();
}
await browser.close();
console.log(`\n==== Read bar one row on a tablet (J148): ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
