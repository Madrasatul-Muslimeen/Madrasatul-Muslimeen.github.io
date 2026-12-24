// PCF MSA J165 (the Owner, 24 Dec 2026, Read on on a tablet, not full screen; the bar was two rows: ☰ ← 📍 ⏮ ◂ ▸ ⏭ ▶ ■ / 🏠 Read on 🔍 Mushaf ⤢ ⋮):
// "📍 and 🔍 into the ⋮ menu so the bar is ONE row, exactly as J148 did for the ONE Ayah view." From 600 to 1024px, in Read on (not the full
// screen): 📍 and 🔍 leave the bar, their ⋮ tiles press them, and the bar is ONE row of 40px buttons. Below 700px 📜 Mushaf is its icon alone,
// and Read on's 🏠 gives way only where it would still cost a row. Phones (< 600px), computers (1280) and the full screen keep 📍 and 🔍 as before.
// Run from the repository root with serve.js on :8080:  node tools/i18n-verify/read-on-tablet-one-row-browser.mjs [--mutate=NAME]
//   locstay    📍 stays on the Read on tablet bar           -> "📍 and 🔍 are off the bar"
//   searchstay 🔍 stays on the Read on tablet bar           -> "📍 and 🔍 are off the bar"
//   notile     the 🔍 tile never shows in Read on's ⋮       -> "the ⋮ menu shows the 📍 and 🔍 tiles"
//   noflow     the read-on-flow body class is never set     -> "Read on is open (read-on-flow)"
//   wide       the gaps and chip stay wide below 768px      -> "the bar is one row"
//   mushafword 📜 keeps its word below 700px                -> "the bar is one row"
//   homestays  Read on's 🏠 never gives way                 -> "the bar is one row"
//   homegone   Read on's 🏠 gives way even where it fits    -> "[en 834] Read on's 🏠 is on the bar where it fits"
//   allwidths  the rule reaches phones too                  -> "[en 560] 🔍 stays on the bar"
//   fullscreen the rule also applies in the full screen     -> "[full screen] 🔍 stays on the bar"
import { chromium, newContext, openPage } from "./harness.mjs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  locstay: ["body.read-on-flow:not(.immersive-read) #readBar :is(.read-loc-btn, #readSearchBtn) { display: none; }", "body.read-on-flow:not(.immersive-read) #readBar :is(#readSearchBtn) { display: none; }"],
  searchstay: ["body.read-on-flow:not(.immersive-read) #readBar :is(.read-loc-btn, #readSearchBtn) { display: none; }", "body.read-on-flow:not(.immersive-read) #readBar :is(.read-loc-btn) { display: none; }"],
  notile: ["body.read-on-flow:not(.immersive-read) .qm-sheet .qm-tile:is(.qm-loc-tile, .qm-search-tile) { display: flex; }", "body.read-on-flow:not(.immersive-read) .qm-sheet .qm-tile:is(.qm-loc-tile) { display: flex; }"],
  noflow: ['document.body.classList.toggle("read-on-flow", ONE_AYAH_VIEW && view === "meaning");', 'document.body.classList.toggle("read-on-flow", false);'],
  wide: ["body.read-on-flow:not(.immersive-read) #readBar { gap: 4px; }", "body.read-on-flow:not(.immersive-read) #readBar { }"],
  mushafword: ["  @media (min-width: 600px) and (max-width: 699.98px) {\n    body.read-on-flow:not(.immersive-read) #readBar #readMeaningBtn { padding: 0; width: 40px; }\n    body.read-on-flow:not(.immersive-read) #readBar #readMeaningBtn .read-meaning-word { display: none; }\n  }\n", ""],
  homestays: ["const giver = oneAyahHome ? home : (roHome && !roHome.hidden", "const giver = oneAyahHome ? home : (false && roHome && !roHome.hidden"],
  homegone: ["giver.classList.add(\"fit-off\");\n      fitWord();\n      if (!(rows() < withRows || (withSplit && !split()))) { giver.classList.remove(\"fit-off\"); fitWord(); }", "giver.classList.add(\"fit-off\");\n      fitWord();"],
  allwidths: ["@media (min-width: 600px) and (max-width: 1024px) {\n    body.read-on-flow", "@media (min-width: 300px) and (max-width: 1024px) {\n    body.read-on-flow"],
  fullscreen: ["body.read-on-flow:not(.immersive-read) #readBar :is(.read-loc-btn, #readSearchBtn) { display: none; }", "body.read-on-flow #readBar :is(.read-loc-btn, #readSearchBtn) { display: none; }"],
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
    const [a, b] = MUT[MUTATE];
    await ctx.route("**/app/quranrevival.html*", async (r) => {
      const res = await r.fetch(); const src = await res.text(); const n = src.split(a).length - 1;
      if (n !== 1) throw new Error(`mutation text not found (or not unique: ${n}): ${MUTATE}`);
      r.fulfill({ response: res, body: src.split(a).join(b) });
    });
  }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  if (!(await page.evaluate(() => (document.getElementById("tabReadBtn")?.getBoundingClientRect().width ?? 0) > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn");
  await page.waitForFunction(() => document.body.classList.contains("one-ayah-plain"), null, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => { const c = document.getElementById("readOnCheck"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForFunction(() => !document.body.classList.contains("one-ayah-plain") && !document.getElementById("readBarHomeBtn")?.hidden, null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600); // the bar's fit runs on the next frames
  return { ctx, page, errors };
}
const bar = (page) => page.evaluate(() => {
  const b = document.getElementById("readBar"), vis = (e) => !!e && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0;
  const btns = [...b.querySelectorAll("button, label#readOnSwitch")].filter(vis).filter((e) => !e.closest(".bar-palette, .quick-menu"));
  const tops = new Set(btns.map((e) => Math.round(e.getBoundingClientRect().top / 8)));
  return { rows: tops.size, h: Math.round(b.getBoundingClientRect().height), loc: vis(document.getElementById("readLocBtn")), search: vis(document.getElementById("readSearchBtn")),
    home: vis(document.getElementById("readBarHomeBtn")), flow: document.body.classList.contains("read-on-flow"), plain: document.body.classList.contains("one-ayah-plain"),
    small: btns.filter((e) => e.tagName === "BUTTON" && (e.getBoundingClientRect().height < 40 || e.getBoundingClientRect().width < 36)).map((e) => `${e.id || e.className}:${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`),
    out: btns.filter((e) => e.getBoundingClientRect().right > b.getBoundingClientRect().right + 0.5 || e.getBoundingClientRect().left < b.getBoundingClientRect().left - 0.5).map((e) => e.id), sw: document.documentElement.scrollWidth - innerWidth,
    ids: btns.map((e) => e.id || e.className.split(" ")[0]).join(" ") };
});
async function openSheet(page) { await page.click("#readQuickMenuSlot .ayah-quick-btn"); await page.waitForTimeout(350); }
const tiles = (page) => page.evaluate(() => { const v = (s) => { const e = document.querySelector(`#readQuickMenuSlot ${s}`); return !!e && e.getBoundingClientRect().width > 0; }; return { loc: v('[data-qm-act="location"]'), search: v('[data-qm-act="search"]') }; });
for (const [lang, width] of [["en", 600], ["en", 640], ["en", 700], ["en", 768], ["en", 834], ["en", 900], ["en", 1024], ["bn", 600], ["bn", 700], ["bn", 834], ["bn", 1024]]) {
  const tag = `[${lang} ${width}]`;
  let o;
  try {
    o = await start(lang, width); const { page } = o;
    const g = await bar(page);
    check(`${tag} Read on is open (read-on-flow)`, g.flow && !g.plain, JSON.stringify(g));
    check(`${tag} 📍 and 🔍 are off the bar`, !g.loc && !g.search, JSON.stringify(g));
    check(`${tag} the bar is one row`, g.rows === 1 && g.h < 60, JSON.stringify(g));
    check(`${tag} every bar button is still at least 40px tall (← and 🏠 36px wide, as before)`, g.small.length === 0, g.small.join());
    check(`${tag} nothing runs out of the bar or off the screen`, g.out.length === 0 && g.sw <= 0, JSON.stringify(g));
    if ((width >= 700 && width <= 834) || width === 1024) check(`${tag} Read on's 🏠 is on the bar where it fits`, g.home, g.ids);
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
// Unchanged: phones and the computer keep 🔍 (and 📍 from 400px) on Read on's bar, and their ⋮ shows no 🔍 tile.
for (const [lang, width] of [["en", 390], ["en", 560], ["en", 1280]]) {
  const tag = `[${lang} ${width}]`;
  let o;
  try {
    o = await start(lang, width); const { page } = o;
    const g = await bar(page);
    check(`${tag} Read on is open (read-on-flow)`, g.flow, g.ids);
    check(`${tag} 🔍 stays on the bar`, g.search, g.ids);
    check(`${tag} 📍 is where it was (on the bar from 400px)`, width >= 400 ? g.loc : !g.loc, g.ids);
    check(`${tag} Read on's 🏠 is on the bar as before`, g.home, g.ids);
    await openSheet(page);
    const tl = await tiles(page);
    check(`${tag} the ⋮ menu has no 🔍 tile`, !tl.search, JSON.stringify(tl));
  } catch (err) { check(`${tag} the run finished`, false, String(err)); }
  await o?.ctx.close();
}
// Unchanged on a tablet: the full screen keeps 🔍 on its bar (its own bar is J164).
{
  let o;
  try {
    o = await start("en", 800); const { page } = o;
    await page.click("#hideChromeBtn"); await page.waitForFunction(() => document.body.classList.contains("immersive-read"), null, { timeout: 5000 }); await page.waitForTimeout(600);
    const g = await bar(page);
    check("[full screen] 🔍 stays on the bar", g.search, g.ids);
  } catch (err) { check("[full screen] the run finished", false, String(err)); }
  await o?.ctx.close();
}
await browser.close();
console.log(`\n==== Read on bar one row on a tablet (J165): ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
