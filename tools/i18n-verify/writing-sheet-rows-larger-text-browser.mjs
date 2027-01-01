// J173, re-written 1 Jan 2027 for the Owner's one-line floating bar -- the Writing sheet's bar and holders on a small
// phone and with the phone's text set larger. (The two rows J173 measured are gone.)
//
// Per width (320/360/390/600/1280, and short wide 844x390), en and bn, text 16/22/32px:
//   (a) the line: no two of its buttons overlap, every one is inside the window, at least 40x40, and none clips its word;
//   (b) each holder (Unit, Menu, Tools, Edit): the same, and the bar stays inside the window (it scrolls if it must);
//   (c) at normal text, from 360px up, the words stay under the icons.
// Mutations rewrite the SERVED app/js/writing-sheet.js by route ("mutation text not found" if none):
//   MUT=fit1   the words never leave        -> "(a) no clipped word" fails with large text
//   MUT=fit2   the title never moves up     -> "(a) no overlap / inside" fails at 320 with large text
// Run from the repository root with serve.js on :8080.
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "fs";
const REAL = fs.readFileSync("mushaf/mushaf-madani-v2.json");
const MUSHAF_FONT_BASE = "https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/";
const MUT = process.env.MUT || "";
const MUTS = {
  fit1: [['    root.classList.add("ws-fit1");\n', ""]],
  fit2: [['    if (over()) root.classList.add("ws-fit2");\n', ""]],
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


const SIZES = [[320, 640], [360, 740], [390, 844], [600, 900], [1280, 800], [844, 390]];
for (const [w, h] of SIZES) for (const lang of ["en", "bn"]) for (const px of [16, 22, 32]) {
  const tag = `${w}x${h} ${lang} text ${px}px`;
  // On a short wide screen with larger text the Read contents window cannot be reached (PCF J169's held window), so
  // there the text is made larger after the sheet opens, and its own resize handler re-measures the bar.
  const late = h < 500 && px !== 16;
  const { ctx, page } = await start({ lang, width: w, height: h, rootPx: late || px === 32 ? 16 : px });
  try {
    await pick(page, "surah", 2); await unbare(page); await openSheet(page);
    if (late || px === 32) await page.evaluate((px) => { document.documentElement.style.fontSize = px + "px"; window.dispatchEvent(new Event("resize")); }, px);
    let last = "", same = 0;
    for (let i = 0; i < 40 && same < 3; i++) { await page.waitForTimeout(100); const c = await page.evaluate(() => document.getElementById("writingSheet").className); same = c === last ? same + 1 : 0; last = c; }
    const measure = (sel) => page.evaluate((sel) => {
      const ws = document.getElementById("writingSheet");
      const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
      const els = [...ws.querySelectorAll(`${sel} button`)].filter(vis);
      const R = els.map((e) => e.getBoundingClientRect());
      const name = (e) => e.dataset.ws || e.dataset.wsTool || e.dataset.wsShade || e.className;
      const overlaps = [];
      for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
        const a = R[i], b = R[j];
        if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) overlaps.push(`${name(els[i])}/${name(els[j])}`);
      }
      const c = ws.querySelector(".ws-chrome").getBoundingClientRect();
      return { n: els.length, overlaps, outside: els.filter((e, i) => R[i].left < -0.5 || R[i].right > innerWidth + 0.5).map(name),
        small: els.filter((e, i) => R[i].width < 39.5 || R[i].height < 39.5).map(name), cut: els.filter((e) => e.scrollWidth > e.clientWidth + 1).map(name),
        barIn: c.left >= -0.5 && c.right <= innerWidth + 0.5 && c.bottom <= innerHeight + 0.5,
        words: [...ws.querySelectorAll(".ws-ib span")].every(vis) };
    }, sel);
    const line = await measure(".ws-line");
    const ok = (r) => !r.overlaps.length && !r.outside.length && !r.small.length && !r.cut.length && r.barIn;
    check(`(a) the line: 7 buttons, no overlap, inside, 40px, no clipped word ${tag}`, line.n === 7 && ok(line), JSON.stringify(line));
    if (px === 16 && w >= 360) check(`(c) the words stay at normal text ${tag}`, line.words);
    for (const k of ["unit", "menu", "tools", "edit"]) {
      await page.click(`#writingSheet [data-ws="${k}"]`);
      const r = await measure(`[data-ws-holder="${k}"]`);
      check(`(b) ${k} holder ${tag}`, r.n >= 2 && ok(r), JSON.stringify(r));
    }
    if (process.env.SHOTS && (px === 16 || px === 24)) await page.screenshot({ path: `${process.env.SHOTS}/j173-${w}x${h}-${lang}-${px}.png` });
  } catch (e) { check(`${tag} ran to the end`, false, String(e.message).split("\n")[0]); }
  await ctx.close();
}
await browser.close();
if (MUT) { console.log(`mutation ${MUT}: ${mutApplied} replacement(s) served`); if (!mutApplied) { console.log("  FAIL  mutation text not found"); fail++; } }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
