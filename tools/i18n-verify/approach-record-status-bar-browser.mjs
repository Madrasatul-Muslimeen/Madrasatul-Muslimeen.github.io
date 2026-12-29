// Issue #428 (Owner decision 37) -- Take an Approach | Record Your Progress |
// Know Your Status: one gold pill of three equal buttons, in Read (text and
// Mushaf view) and under the Note view's button bar.
//
//   node tools/i18n-verify/approach-record-status-bar-browser.mjs   (from the repo root, serve.js on :8080)
//
// Every expected value is written by hand from the issue.
//
// UPDATED IN PLACE, MSA · QR J132 (the Owner, 10 Nov 2026: "Study moves to dot"): the gold pill, the picker row and Study ▾ are no longer
// ON the Read bar at any width; the three buttons are the Approach | Record | Status TILES in the Study group at the top of the bar's ⋮
// sheet. So section 1 now asserts (a) the old pill is NOT on screen at any width and (b) the three tiles are equal, uncut, finger-sized,
// inside the screen and readable; section 2 presses the same three things through their tiles. The pill's own palette / divider / line
// position checks are retired with the pill (it still exists, hidden, as the button the tiles press).
import { chromium, newContext, openPage, goReadOn } from "./harness.mjs";
import fs from "fs";

let pass = 0, fail = 0;
const check = (n, ok, d = "") => ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

const MUSHAF_JSON_URL = "https://raw.githubusercontent.com/Madrasatul-Muslimeen/Madrasatul-Muslimeen.github.io/main/mushaf/mushaf-madani-v2.json";
const MUSHAF_FONT_BASE = "https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/";
const SURAH_HEADER_FONT_URL = "https://raw.githubusercontent.com/Madrasatul-Muslimeen/Madrasatul-Muslimeen.github.io/main/mushaf/QCF_SurahHeader_COLOR-Regular.woff2";
const MUSHAF = { "50": [{ type: "ayah", words: [{ g: "Ⓦ", loc: "3:55:1" }, { g: "Ⓜ", loc: "3:55:2" }] }] };
const SEED = `
DATA.records.push(
  { _id: TENANT_ID + "__p1__surah_3", tenantId: TENANT_ID, personId: "p1", entries: {} },
  { _id: TENANT_ID + "__p1__subject_quran", tenantId: TENANT_ID, personId: "p1", entries: {} }
);
`;
const LABELS = {
  en: ["Take an Approach", "Record Your Progress", "Know Your Status"],
  bn: ["একটি পদ্ধতি গ্রহণ করুন", "আপনার অগ্রগতি লিপিবদ্ধ করুন", "আপনার অবস্থা জানুন"],
};
const WIDTHS = [320, 340, 360, 390, 412, 768, 1280];

async function start(lang, width) {
  // MSA · QR J132: no legacyTools now: the three buttons are driven through the ⋮ sheet's tiles, the route a reader has
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: width >= 768 ? 1024 : 844 }, extraSeedJs: SEED });
  await ctx.route(MUSHAF_JSON_URL, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(MUSHAF) }));
  await ctx.route(`${MUSHAF_FONT_BASE}**`, (r) => r.abort("failed"));
  await ctx.route(SURAH_HEADER_FONT_URL, (r) => r.abort("failed"));
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  return { ctx, page, errors };
}
/** PCF MSA J99 (the Owner, 25 Oct 2026: "put those 3 buttons inside the dots on the card"): below 600px the three live in
 *  the Read bar's ⋯ card, so a check opens the card first, as a reader does. Updated in place, reason recorded. */
async function openCardFor(page, sel) {
  if (sel === BAR.read) { await openSheet(page); return; }
  const inCard = await page.evaluate((s) => { const e = document.querySelector(s); const m = document.getElementById("readToolsMenu"); return !!e && !!m && m.contains(e) && !m.classList.contains("open"); }, sel);
  if (inCard) { await page.click("#readToolsBtn"); await page.waitForTimeout(250); }
}
async function closeCard(page) {
  if (await page.evaluate((q) => document.querySelector(q)?.classList.contains("open"), SHEET)) { await page.keyboard.press("Escape"); await page.evaluate((q) => document.querySelector(q)?.classList.remove("open"), SHEET); await page.waitForTimeout(150); }
  if (await page.evaluate(() => document.getElementById("readToolsMenu")?.classList.contains("open"))) { await page.keyboard.press("Escape"); await page.waitForTimeout(150); }
}
async function click(page, sel) {
  if (TILE[sel]) { await openSheet(page); await page.click(`${SHEET} ${TILE[sel]}`, { timeout: 4000 }); return; } // J132: the real route to each button is its tile
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
    await openCardFor(page, sel);
    try { await page.click(sel, { timeout: 4000 }); return; } catch (e) { if (i === 3) throw e; }
  }
}
/** Read, Surah 3, unit Whole Surah; mushaf true/false. */
async function wholeSurah(page) {
  await page.evaluate(() => { const s = document.getElementById("unitTypeSelect"); s.value = "surah"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(800);
}
async function openRead(page, mushaf) {
  const inRead = await page.evaluate(() => (document.getElementById("readBar")?.getBoundingClientRect().width ?? 0) > 0);
  if (!inRead) {
    const ok = await page.evaluate(() => (document.getElementById("tabReadBtn")?.getBoundingClientRect().width ?? 0) > 0);
    if (!ok) { await click(page, "#tabStudyBtn"); await page.waitForTimeout(150); }
    await click(page, "#tabReadBtn");
    await page.waitForTimeout(500);
  }
  await page.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "3"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const c = document.getElementById("readOnCheck"); if (c?.checked) c.click(); }); await page.waitForTimeout(500); // Read on off first: the Mushaf tick has no effect while it runs
  await page.evaluate((m) => {
    const t = document.getElementById("mushafToggle");
    if (t && t.checked !== m) { t.checked = m; t.dispatchEvent(new Event("change", { bubbles: true })); }
  }, mushaf);
  await page.waitForTimeout(800);
  // UPDATED IN PLACE, 29 Dec 2026: the unit is chosen last, in the view it is for; since 14 Dec the ONE Ayah view turns a longer unit back into one āyah.
  await wholeSurah(page);
  if (mushaf) await page.waitForFunction(() => Number.isFinite(Number(document.getElementById("mushafPageRef")?.dataset.page)), null, { timeout: 10000 }).catch(() => {});
}
const BAR = { read: "#readQuickMenuSlot .qm-study-tiles" };
const TILE = { "#readBarTakeBtn": '[data-qm-act="approach"]', "#readBarRecordBtn": '[data-qm-act="record"]', "#readBarStatusBtn": '[data-qm-act="status"]' };
const SHEET = "#readQuickMenuSlot .quick-menu";
async function openSheet(page) {
  if (await page.evaluate((q) => !document.querySelector(q)?.classList.contains("open"), SHEET)) { await page.click("#readQuickMenuSlot .ayah-quick-btn"); await page.waitForTimeout(300); }
}
const measure = (page, sel) => page.evaluate((sel) => {
  let bar = document.querySelector(sel); if (!bar) return null;
  const R = (e) => e.getBoundingClientRect();
  let btns = [...bar.querySelectorAll("button")];
  const tileMode = bar.classList.contains("qm-study-tiles");
  // UPDATED IN PLACE, v16.56 (the Owner, 14 Dec 2026, five across on a phone): below 600px the three join the sheet's one grid (its
  // fourth row: Approach, Asma, QCR, Record, Status), so they are measured there, with that grid standing for the bar.
  if (!btns.length && tileMode) {
    const sh = bar.closest(".quick-menu");
    btns = sh ? [...sh.querySelectorAll('[data-qm-act="approach"], [data-qm-act="record"], [data-qm-act="status"]')] : [];
    bar = sh?.querySelector(".qm-tiles:not(.qm-study-tiles)") ?? bar;
  }
  const cs = getComputedStyle(bar);
  const lines = (b) => Math.round(R(b).height - 0) && Math.round((R(b).height - parseFloat(getComputedStyle(b).paddingTop) - parseFloat(getComputedStyle(b).paddingBottom)) / parseFloat(getComputedStyle(b).lineHeight));
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const L = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bg = rgb(tileMode ? getComputedStyle(btns[0]).backgroundColor : cs.backgroundColor);
  return {
    shown: R(bar).width > 0 && R(bar).height > 0 && cs.display !== "none" && btns.every((b) => R(b).width > 0),
    n: btns.length, labels: btns.map((b) => tileMode ? b.getAttribute("aria-label") : b.textContent.trim()),
    widths: btns.map((b) => R(b).width), heights: btns.map((b) => R(b).height),
    cut: btns.some((b) => b.scrollWidth > b.clientWidth + 1),
    lines: btns.map(lines), left: R(bar).left, right: R(bar).right, vw: innerWidth,
    over: document.documentElement.scrollWidth - innerWidth,
    contrast: btns.map((b) => +ratio(rgb(getComputedStyle(b).color), bg).toFixed(2)),
    barBg: cs.backgroundColor, border: cs.borderTopColor,
    // J99: in the ⋯ card (below 600px) the three are stacked, so the divider is each one's top border. Updated in place.
    dividers: btns.slice(1).map((b) => { const top = !!bar.closest("#readToolsMenu"), c = getComputedStyle(b); return top ? [parseFloat(c.borderTopWidth), c.borderTopStyle, c.borderTopColor] : [parseFloat(c.borderLeftWidth), c.borderLeftStyle, c.borderLeftColor]; }),
  };
}, sel);

function assertLayout(tag, lang, width, m) {
  check(`${tag}: one bar, exactly three buttons, labels ${JSON.stringify(LABELS[lang])}`, m?.shown && m.n === 3 && JSON.stringify(m.labels) === JSON.stringify(LABELS[lang]), JSON.stringify(m));
  if (!m) return;
  check(`${tag}: three buttons of equal width (±2px)`, Math.max(...m.widths) - Math.min(...m.widths) <= 2, JSON.stringify(m.widths));
  check(`${tag}: no label cut`, !m.cut, JSON.stringify(m));
  check(`${tag}: every button at least 36px tall`, m.heights.every((h) => h >= 35.5), JSON.stringify(m.heights));
  check(`${tag}: inside the screen, no sideways scroll`, m.left >= -0.5 && m.right <= m.vw + 0.5 && m.over <= 0, JSON.stringify({ l: m.left, r: m.right, over: m.over }));
  check(`${tag}: label colour reads on its background (>=4.5:1)`, m.contrast.every((c) => c >= 4.5), JSON.stringify(m.contrast));
  // (the 1.5px gold divider between pill buttons is retired with the pill, MSA · QR J132)
}

// ---- 1. Layout, every width, both languages, three views
for (const lang of ["en", "bn"]) {
  for (const width of WIDTHS) {
    const { ctx, page, errors } = await start(lang, width);
    await openRead(page, false);
    await openCardFor(page, BAR.read);
    assertLayout(`[${lang} ${width}] Read text view`, lang, width, await measure(page, BAR.read));
    if (width === 320 && lang === "bn" || width === 390 && lang === "en" || width === 1280 && lang === "en") await page.screenshot({ path: `/tmp/bar-read-text-${lang}-${width}.png` });
    await closeCard(page);
    await openRead(page, true);
    await openCardFor(page, BAR.read);
    const m = await measure(page, BAR.read);
    assertLayout(`[${lang} ${width}] Read Mushaf view`, lang, width, m);
    check(`[${lang} ${width}] J132: the gold pill, the picker row and Study ▾ are NOT on the bar (their controls are in the ⋮ sheet's Study group)`, await page.evaluate(() => ["readApproachBar", "readPickers", "readQuickRow"].every((id) => (document.getElementById(id)?.getBoundingClientRect().width ?? 0) === 0)));
    check(`[${lang} ${width}] #readApproachCapsule is gone`, await page.evaluate(() => !document.getElementById("readApproachCapsule")));
    await closeCard(page);
    if (width === 320 && lang === "bn" || width === 390 && lang === "en" || width === 1280 && lang === "en") await page.screenshot({ path: `/tmp/bar-read-mushaf-${lang}-${width}.png` });
    // UPDATED IN PLACE (Note view retirement, step b): the Note view's approach bar is deleted with the view; the bar that
    // does this job is the Read view's, asserted above. The Note view checks become one absence assertion.
    check(`[${lang} ${width}] #noteView, __dormantOpenNoteView and the Note approach bar are absent (Note layout/palette/position checks retired with the view)`, await page.evaluate(() => document.getElementById("noteView") === null && typeof window.__dormantOpenNoteView === "undefined" && !document.querySelector("[data-note-approach-bar]")));
    const real = errors.filter((e) => !/Failed to load resource|net::ERR_/.test(e));
    check(`[${lang} ${width}] no page errors`, real.length === 0, real.join("; "));
    await ctx.close();
  }
}

// ---- 2. What each button opens (390, English)
{
  let { ctx, page } = await start("en", 390);
  const wheelShown = () => page.evaluate(() => { const w = document.getElementById("wheelSection"); return !!w && !w.hidden && w.getBoundingClientRect().width > 0; });
  const statusShown = () => page.evaluate(() => { const m = document.getElementById("myStatusMount"); return !!m && !m.hidden && m.getBoundingClientRect().width > 0; });

  // Read, text view
  await openRead(page, false);
  await goReadOn(page); await page.waitForTimeout(1500); await wholeSurah(page);
  await click(page, "#readBarRecordBtn");
  await page.waitForTimeout(700);
  const unit = await page.evaluate(() => { const o = document.getElementById("ayahActionSheetOverlay"); const cards = [...document.querySelectorAll("#ayahActionSheetMount [data-unit-card]")].filter((e) => e.getBoundingClientRect().width > 0); return { open: o.classList.contains("open"), n: cards.length, text: cards.map((c) => c.textContent).join(" ") }; });
  check("Read text: Record Your Progress opens the Unit Card for the chosen unit (Surah 3)", unit.open && unit.n > 0 && /Imraan|Imran|3/.test(unit.text), JSON.stringify(unit).slice(0, 300));
  await page.keyboard.press("Escape"); await page.evaluate(() => document.getElementById("ayahActionSheetOverlay")?.click()); await page.waitForTimeout(300);
  await click(page, "#readBarStatusBtn");
  await page.waitForTimeout(700);
  check("Read text: Know Your Status opens Know Your Status", await statusShown());
  await page.evaluate(() => document.getElementById("myStatusCloseBtn").click()); await page.waitForTimeout(300);
  await click(page, "#readBarTakeBtn");
  await page.waitForTimeout(700);
  check("Read text: Take an Approach shows the Approaches wheel view", await wheelShown());

  // Read, Mushaf view (UPDATED IN PLACE, 29 Dec 2026: on a freshly opened page, so nothing the Read on part left behind is measured here)
  await ctx.close(); ({ ctx, page } = await start("en", 390));
  await openRead(page, true);
  const pageNum = await page.evaluate(() => document.getElementById("mushafPageRef").dataset.page);
  check("Mushaf: the page on screen is 50 (hand-written fixture)", pageNum === "50", pageNum);
  // UPDATED IN PLACE, 9 Oct 2026 (the Owner: "Range is chosen but the indication shows page. Fix."): with Whole
  // Surah chosen, Mushaf view's Record Your Progress opens the SURAH's card, as text view does; the page card is
  // for a chosen Page, checked next.
  await click(page, "#readBarRecordBtn");
  await page.waitForTimeout(800);
  const mu = await page.evaluate(() => { const cards = [...document.querySelectorAll("#ayahActionSheetMount [data-unit-card]")].filter((e) => e.getBoundingClientRect().width > 0); return { n: cards.length, page: !!document.querySelector(".page-approach-card"), text: cards.map((c) => c.textContent).join(" ").slice(0, 160) }; });
  check("Mushaf, Whole Surah chosen: Record Your Progress opens the Surah's Unit Card, not the page card", mu.n > 0 && !mu.page && /Imraan|Imran|3/.test(mu.text), JSON.stringify(mu));
  await page.keyboard.press("Escape"); await page.evaluate(() => document.getElementById("ayahActionSheetOverlay")?.click()); await page.waitForTimeout(300);
  await page.evaluate(() => { const s = document.getElementById("unitTypeSelect"); s.value = "page"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(1200);
  await click(page, "#readBarRecordBtn");
  await page.waitForFunction(() => !!document.querySelector(".page-approach-card"), null, { timeout: 8000 }).catch(() => {});
  const card = await page.evaluate(() => { const c = document.querySelector(".page-approach-card"); return c ? { w: c.getBoundingClientRect().width, text: c.textContent } : null; });
  check("Mushaf, Page chosen: Record Your Progress opens the page card for page 50", !!card && card.w > 0 && /50/.test(card.text), JSON.stringify(card && card.text.slice(0, 120)));
  const title = await page.evaluate(() => document.getElementById("readBarRecordBtn").title);
  check("Mushaf: the Record button's title carries the chosen-Approach text (\"Choose an Approach\" before one is chosen)", title === "Choose an Approach", title);
  await page.keyboard.press("Escape"); await page.evaluate(() => document.getElementById("ayahActionSheetOverlay")?.click()); await page.waitForTimeout(300);
  await click(page, "#readBarStatusBtn");
  await page.waitForTimeout(700);
  check("Mushaf: Know Your Status opens Know Your Status", await statusShown());
  await page.evaluate(() => document.getElementById("myStatusCloseBtn").click()); await page.waitForTimeout(300);
  await click(page, "#readBarTakeBtn");
  await page.waitForTimeout(700);
  check("Mushaf: Take an Approach shows the Approaches wheel view", await wheelShown());

  // Note view: UPDATED IN PLACE (Note view retirement, step b) -- Record / Know Your Status / Take an Approach on the Read
  // view are asserted above; the Note view's own copies are gone.
  await openRead(page, false);
  check("Note: the Note view and its Record Your Progress / Know Your Status / Take an Approach bar no longer exist", await page.evaluate(() => document.getElementById("noteView") === null && typeof window.__dormantOpenNoteView === "undefined" && !document.querySelector("[data-note-approach-bar]")));
  await ctx.close();
}

await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
