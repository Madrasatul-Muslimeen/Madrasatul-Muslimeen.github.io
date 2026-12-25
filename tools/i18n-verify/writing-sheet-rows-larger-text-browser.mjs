// J173 -- the Writing sheet's two toolbar rows on a small phone and with the phone's text set larger.
// Measured before the fix (v17.15): on a 320px phone row 1 (✏ 🖊 🧽 ↶ 🗑, ✕ and the Tools switch) needed 333px of 312 EVEN
// AT NORMAL TEXT, so ✕ Close sat over 🗑 Clear (Bangla 326 of 312), and 346-360px with text 20-24px (360px too from 20px):
// its 13 Dec step-down (title first, then icons) had no further step. Row 2 (the unit, 🔍 ✅ 🔖, the letter style, ⋯) had
// no step-down at all: on a 600px screen with text 20-24px it needed 625-747px of 584 and the letter style and ⋯ were off
// the screen (640px Bangla from 20px). Now row 1 has a third step (the Tools switch drops its word, keeping its switch
// and its name) and row 2 is measured the same way (its words go to icons; then the letter style may give way).
//
// Per width (320/360/390/600/640/768/1024/1280, and short wide 844x390 / 915x412), en and bn, text 16/20/22/24px
// (set before the sheet opens, as a phone's text setting is):
//   (a) row 1: no two of its buttons overlap, and every one is inside the window;
//   (b) row 2: no two of its controls overlap, every one is inside the window, and the unit's name keeps at least 4em;
//   (c) at normal text (16px), from 360px up, neither new step is taken (nothing changes where it already fitted);
//   (d) when the Tools switch has dropped its word, its switch is still shown and it still has its name (aria-label);
//   (e) every toolbar button is at least 40x40.
// Mutations rewrite the SERVED app/js/writing-sheet.js by route (every occurrence; "mutation text not found" if none):
//   MUT=fit3   row 1's third step never taken            -> "(a) row 1 no overlap" fails at 320
//   MUT=tw     the Tools word not in its own span         -> "(a) row 1 no overlap" fails at 320
//   MUT=row2   row 2 never steps down                     -> "(b) row 2 inside the window" fails at 600
//   MUT=shade  row 2's second step (letter style gives way) gone -> "(b) row 2 unit keeps 4em" fails
//   MUT=unit4  the unit's 4em in that step gone                 -> "(b) row 2 unit keeps 4em" fails
//   MUT=eager  row 2 steps down even when it fits          -> "(c) no new step at normal text" fails
//   MUT=name   the Tools switch loses its aria-label      -> "(d) Tools switch keeps its name" fails
// Run from the repository root with serve.js on :8080.
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "fs";
const REAL = fs.readFileSync("mushaf/mushaf-madani-v2.json");
const MUSHAF_FONT_BASE = "https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/";
const MUT = process.env.MUT || "";
const MUTS = {
  fit3: [['    if (over()) root.classList.add("ws-fit3");\n', ""]],
  tw: [['<span class="mm-sw" aria-hidden="true"></span><span class="ws-tw"> ${t("Tools")}</span>', '<span class="mm-sw" aria-hidden="true"></span> ${t("Tools")}']],
  row2: [['    if (!over()) return;\n    root.classList.add("ws-r2fit");', '    return;\n    root.classList.add("ws-r2fit");']],
  shade: [['    if (over()) root.classList.add("ws-r2fit2");\n', ""]],
  unit4: [['#writingSheet.ws-r2fit2 .ws-row2 .ws-unit{min-width:max(64px,4em)}', '']],
  eager: [['    if (!over()) return;\n    root.classList.add("ws-r2fit");', '    root.classList.add("ws-r2fit");']],
  name: [['tg.setAttribute("aria-label", toolsHidden ? t("Show the tools") : t("Hide the tools"));', 'tg.setAttribute("aria-label", "");']],
};
if (MUT && !MUTS[MUT]) throw new Error(`unknown mutation ${MUT}`);
let mutApplied = 0;
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`); return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`)); };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function start({ lang = "en", width = 390, height = 844, requests = null, rootPx = 16 } = {}) {
  // legacyTools: drives the retired ⋯ path (PCF MSA J114 ONE menu; measured against main: loses checks without it)
  const ctx = await newContext(browser, { legacyTools: true, appLang: lang, banner: false, viewport: { width, height } });
  await ctx.addInitScript(() => {
    try { localStorage.setItem("mm_card_look", "night"); } catch (e) {}
    window.__printed = 0;
    window.print = () => { window.__printed++; };
    window.__shared = [];
    Object.defineProperty(navigator, "canShare", { value: undefined, configurable: true });
  });
  await ctx.route("**/gtaf_bangla_timestamps.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.route("https://raw.githubusercontent.com/**/mushaf/**", (r) => {
    if (requests) requests.push(r.request().url());
    const u = r.request().url();
    if (u.endsWith("mushaf-madani-v2.json")) return r.fulfill({ status: 200, contentType: "application/json", body: REAL });
    if (u.endsWith("QCF_SurahHeader_COLOR-Regular.woff2")) return r.fulfill({ status: 200, contentType: "font/woff2", body: fs.readFileSync("mushaf/QCF_SurahHeader_COLOR-Regular.woff2") });
    return r.abort();
  });
  await ctx.route(`${MUSHAF_FONT_BASE}**`, (r) => {
    if (requests) requests.push(r.request().url());
    const f = r.request().url().split("/").pop();
    r.fulfill({ status: 200, contentType: "font/woff2", body: fs.readFileSync("mushaf/fonts/" + f) });
  });
  await ctx.addInitScript((px) => { if (px !== 16) document.addEventListener("DOMContentLoaded", () => { document.documentElement.style.fontSize = px + "px"; }); }, rootPx);
  if (MUT) await ctx.route("**/app/js/writing-sheet.js*", async (route) => {
    const res = await route.fetch(); let b = await res.text();
    for (const [a, c] of MUTS[MUT]) { const n = b.split(a).length - 1; if (!n) throw new Error(`mutation text not found: ${a}`); b = b.split(a).join(c); mutApplied += n; }
    await route.fulfill({ response: res, body: b });
  });
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  return { ctx, page, errors };
}

const readBtnSel = (page) => page.evaluate(() => ((document.getElementById("readHeadBtn")?.getBoundingClientRect().width ?? 0) > 0 ? "#readHeadBtn" : "#readContentsBtn"));
const pick = async (page, tab, n) => {
  await page.evaluate((s) => document.querySelector(s).click(), await readBtnSel(page)); // v15.00: the landing Read button is retired from sight but wired (the bar's Read goes to the Mushaf)
  await page.waitForFunction(() => document.querySelectorAll("#readContentsBody .rc-row").length > 0);
  if (tab !== "surah") await page.click(`[data-rc-tab="${tab}"]`);
  await page.waitForFunction((t) => document.querySelector(`#readContentsBody .rc-row[data-rc-kind="${t}"]`), tab);
  await page.click(`#readContentsBody .rc-row[data-rc-kind="${tab}"][data-rc-n="${n}"]`);
  await page.waitForFunction(() => document.body.classList.contains("immersive-read"));
  await page.waitForFunction(() => !!document.querySelector("#pageViewContainer .hifz-page .hifz-word"), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(300);
};
// A bar with all its buttons (the bare full-screen state hides them): leave the bare state.
const unbare = async (page) => {
  for (let i = 0; i < 4; i++) {
    const bare = await page.evaluate(() => document.body.classList.contains("fs-hide-readbar") && document.body.classList.contains("fs-hide-transport"));
    if (!bare) return;
    await page.click("#hideChromeBtn"); await page.waitForTimeout(150);
  }
};
const setUnit = (page, o) => page.evaluate(async (o) => {
  const fire = (el, v) => { el.value = String(v); el.dispatchEvent(new Event("change", { bubbles: true })); };
  const s = document.getElementById("surahSelect");
  if (o.surah && s.value !== String(o.surah)) { fire(s, o.surah); await new Promise((r) => setTimeout(r, 900)); }
  fire(document.getElementById("unitTypeSelect"), o.type);
  await new Promise((r) => setTimeout(r, 300));
  if (o.ayah) { fire(document.getElementById("ayahSelect"), o.ayah); await new Promise((r) => setTimeout(r, 300)); }
  if (o.from) { fire(document.getElementById("rangeFromSelect"), o.from); fire(document.getElementById("rangeToSelect"), o.to); await new Promise((r) => setTimeout(r, 300)); }
}, o);
const sheetPages = (page) => page.evaluate(() => [...document.querySelectorAll("#writingSheet .ws-page")].map((e) => Number(e.dataset.page)));
// Updated in place, Architect, 30 Sep 2026 ("Both"): the bar's ✍ is shown only
// where it fits, so open through it when it is on screen and through the Study
// menu's ✍ Writing sheet otherwise -- both call the same function.
const openSheet = async (page) => {
  const onBar = await page.evaluate(() => (document.getElementById("readWritingBtn")?.getBoundingClientRect().width ?? 0) > 0);
  if (onBar) await page.click("#readWritingBtn");
  else { await page.click("#tabStudyBtn"); await page.click("#tabWritingBtn"); }
  await page.waitForFunction(() => !!document.querySelector("#writingSheet .ws-page[data-painted]"), null, { timeout: 15000 });
  await page.waitForTimeout(250);
};
const closeSheet = async (page) => { await page.evaluate(() => document.querySelector('#writingSheet [data-ws="close"]')?.click()); await page.waitForTimeout(100); };


const SIZES = [[320, 640], [360, 740], [390, 844], [600, 900], [640, 900], [768, 1024], [1024, 768], [1280, 800], [844, 390], [915, 412]];
for (const [w, h] of SIZES) for (const lang of ["en", "bn"]) for (const px of [16, 20, 22, 24]) {
  const tag = `${w}x${h} ${lang} text ${px}px`;
  // On a short wide screen with larger text the Read contents window cannot be reached (PCF J169's held window), so
  // there the text is made larger after the sheet opens, and its own resize handler re-measures the rows.
  const late = h < 500 && px !== 16;
  const { ctx, page } = await start({ lang, width: w, height: h, rootPx: late ? 16 : px });
  try {
    await pick(page, "surah", 2); await unbare(page); await openSheet(page);
    if (late) await page.evaluate((px) => { document.documentElement.style.fontSize = px + "px"; window.dispatchEvent(new Event("resize")); }, px);
    // fitRow1/fitRow2 run when the sheet is painted and again after fonts load: wait until the classes stop changing.
    let last = "", same = 0;
    for (let i = 0; i < 40 && same < 3; i++) { await page.waitForTimeout(100); const c = await page.evaluate(() => document.getElementById("writingSheet").className); same = c === last ? same + 1 : 0; last = c; }
    const r = await page.evaluate(() => {
      const ws = document.getElementById("writingSheet");
      const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
      const row = (sel) => {
        const els = [...ws.querySelectorAll(`${sel} button, ${sel} select`)].filter(vis);
        const R = els.map((e) => e.getBoundingClientRect());
        const overlaps = [];
        for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
          const a = R[i], b = R[j];
          if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) overlaps.push(`${els[i].dataset.ws || els[i].className}/${els[j].dataset.ws || els[j].className}`);
        }
        const outside = els.filter((e, i) => R[i].left < -0.5 || R[i].right > innerWidth + 0.5).map((e) => e.dataset.ws || e.className);
        const small = els.filter((e, i) => e.tagName === "BUTTON" && (R[i].width < 39.5 || R[i].height < 39.5)).map((e, i) => `${e.dataset.ws || e.className}`);
        return { n: els.length, overlaps, outside, small };
      };
      const unit = ws.querySelector(".ws-unit"), tg = ws.querySelector('[data-ws="tools"]'), tw = tg.querySelector(".ws-tw");
      return {
        cls: ws.className, r1: row(".ws-row1"), r2: row(".ws-row2"),
        unitW: unit.getBoundingClientRect().width, unitEm: parseFloat(getComputedStyle(unit).fontSize),
        twHidden: !tw || !vis(tw), swShown: vis(tg.querySelector(".mm-sw")), name: tg.getAttribute("aria-label") || "",
      };
    });
    check(`(a) row 1 has its buttons ${tag}`, r.r1.n >= 7, `${r.r1.n}`);
    check(`(a) row 1 no overlap ${tag}`, r.r1.overlaps.length === 0, r.r1.overlaps.join(", "));
    check(`(a) row 1 inside the window ${tag}`, r.r1.outside.length === 0, r.r1.outside.join(", "));
    check(`(b) row 2 has its controls ${tag}`, r.r2.n >= 5, `${r.r2.n}`);
    check(`(b) row 2 no overlap ${tag}`, r.r2.overlaps.length === 0, r.r2.overlaps.join(", "));
    check(`(b) row 2 inside the window ${tag}`, r.r2.outside.length === 0, r.r2.outside.join(", "));
    check(`(b) row 2 unit keeps 4em ${tag}`, r.unitW >= 4 * r.unitEm - 0.5, `${r.unitW.toFixed(1)} < ${(4 * r.unitEm).toFixed(1)}`);
    if (px === 16 && w >= 360) check(`(c) no new step at normal text ${tag}`, !/\bws-fit3\b|\bws-r2fit/.test(r.cls), r.cls);
    if (r.twHidden) {
      check(`(d) Tools switch still shown when its word goes ${tag}`, r.swShown);
      check(`(d) Tools switch keeps its name ${tag}`, r.name.trim().length > 0, JSON.stringify(r.name));
    }
    if (w === 320 && px === 16) check(`(d) at 320px the Tools word goes (positive control) ${tag}`, r.twHidden);
    check(`(e) toolbar buttons at least 40x40 ${tag}`, r.r1.small.length + r.r2.small.length === 0, [...r.r1.small, ...r.r2.small].join(", "));
    if (process.env.SHOTS && (px === 16 || px === 22)) await page.screenshot({ path: `${process.env.SHOTS}/j173-${w}x${h}-${lang}-${px}.png`, clip: { x: 0, y: 0, width: w, height: Math.min(h, 160) } });
  } catch (e) { check(`${tag} ran to the end`, false, String(e.message).split("\n")[0]); }
  await ctx.close();
}
await browser.close();
if (MUT) { console.log(`mutation ${MUT}: ${mutApplied} replacement(s) served`); if (!mutApplied) { console.log("  FAIL  mutation text not found"); fail++; } }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
