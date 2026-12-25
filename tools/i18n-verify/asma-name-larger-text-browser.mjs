// J170 (QR Lead 16 larger-text audit, 25 Dec 2026) -- Explore ▸ Asma ul Husna ▸ a group ▸ a Name, and the managers' rows in
// Explore's QCR and Asma lists. With the phone's text set larger these stayed at a fixed px size while the page grew: the
// "Related Ayat & Hadith" and "Belongs to" labels (10.5px), the 📖 Qur'an chips and the group chips (12.5px), the cited āyāt
// label (11px), the cited āyah's translation (14px); on a group's list the "also in…" label (10px) and chips (10.5px) and the
// managers' Move-to box (11px) and "+ Add to this group" row (12px); in a QCR collection the managers' Move-to box (11px) and
// "+ Add āyah" row (12px). They are rem now: exactly the same at normal text (16px). The 📖 Qur'an chip, a button, was 27px
// tall; it is 40px (2.5rem) now.
//
// One page per width, language and screen, measured at text 16px, then 20, 22 and 24px, at 320/390/600/768/1024/1280, en/bn:
//   (a) each piece grows with the text (size at N px = size at 16px x N/16);
//   (c) every piece measured sits inside the window, and nothing scrolls sideways;
//   (e) at normal text (16px) every size is exactly what it was;
//   (g) every 📖 Qur'an chip is at least 40px tall.
// Mutations rewrite the SERVED page by route, never the file on disk:
//   MUT=xlabel   "Related Ayat & Hadith" back to 10.5px  -> "(a) Related label grows" fails
//   MUT=xchip    📖 Qur'an chip back to 12.5px            -> "(a) Qur'an chip grows" fails
//   MUT=blabel   "Belongs to" back to 10.5px             -> "(a) Belongs label grows" fails
//   MUT=bchip    group chip back to 12.5px               -> "(a) group chip grows" fails
//   MUT=clabel   cited āyāt label back to 11px           -> "(a) cited label grows" fails
//   MUT=ctr      cited translation back to 14px          -> "(a) cited translation grows" fails
//   MUT=add      the add rows' button back to 12px       -> "(a) add button grows" fails
//   MUT=chip40   the 📖 chip's 40px floor removed         -> "(g) every Qur'an chip is at least 40px tall" fails
//   MUT=wide     the group chip made at least 30rem wide -> "(c) inside the window" fails (min-width: a flex item may shrink below a width)
// Run from the repository root with serve.js on :8080 (QR_BASE to change it).
import { chromium, newContext, openPage } from "./harness.mjs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const MUT = process.env.MUT || "";
const MUTS = {
  xlabel: [".asma-xref-label { font-size: 0.65625rem;", ".asma-xref-label { font-size: 10.5px;"],
  xchip: ["    font-size: 0.78125rem; padding: 0.3125rem 0.6875rem; border-radius: 999px; display: inline-flex;", "    font-size: 12.5px; padding: 0.3125rem 0.6875rem; border-radius: 999px; display: inline-flex;"],
  blabel: [".asma-belongs-label { font-size: 0.65625rem;", ".asma-belongs-label { font-size: 10.5px;"],
  bchip: ["    font-size: 0.78125rem; padding: 0.3125rem 0.6875rem; border-radius: 999px; font-family: inherit; cursor: pointer;", "    font-size: 12.5px; padding: 0.3125rem 0.6875rem; border-radius: 999px; font-family: inherit; cursor: pointer;"],
  clabel: [".asmax-cited-label { font-size: 0.6875rem;", ".asmax-cited-label { font-size: 11px;"],
  ctr: [".asmax-cited-tr { font-size: 0.875rem;", ".asmax-cited-tr { font-size: 14px;"],
  add: [".qcr-add-form button { font-size: 0.75rem;", ".qcr-add-form button { font-size: 12px;"],
  chip40: ["  .asma-xref-chip.quran { box-sizing: border-box; min-height: 2.5rem; }\n", ""],
  wide: ["    font-size: 0.78125rem; padding: 0.3125rem 0.6875rem; border-radius: 999px; font-family: inherit; cursor: pointer;", "    font-size: 0.78125rem; padding: 0.3125rem 0.6875rem; border-radius: 999px; font-family: inherit; cursor: pointer; min-width: 30rem;"],
};
if (MUT && !MUTS[MUT]) throw new Error(`unknown mutation ${MUT}`);
let mutApplied = 0;

// [label, selector, px at 16px]
const NAME = [
  ["Related label", ".asma-xref-label", 10.5],
  ["Qur'an chip", ".asma-xref-chip.quran", 12.5],
  ["Belongs label", ".asma-belongs-label", 10.5],
  ["group chip", ".asma-belongs-chip", 12.5],
  ["cited label", ".asmax-cited-label", 11],
  ["cited translation", ".asmax-cited-tr", 14],
];
const GROUP = [
  ["add button", "#asmaXAddExistingBtn", 12],
  ["add box", "#asmaXAddExistingSelect", 12],
];
const QCR = [
  ["add button", "#qcrPanel .qcr-add-form button", 12],
  ["add box", "#qcrPanel .qcr-add-form select", 12],
];
const OPTIONAL = { "also-in label": [".asma-also-in-label", 10], "also-in chip": [".asma-also-in-chip", 10.5], "Asma Move-to box": [".asma-way-move", 11], "QCR Move-to box": [".qcr-way-manage select", 11] };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const measure = (page, items) => page.evaluate((items) => {
  const sizes = {}, out = [];
  for (const [label, sel] of items) {
    const els = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && e.getBoundingClientRect().width > 0);
    sizes[label] = els.map((e) => parseFloat(getComputedStyle(e).fontSize));
    for (const e of els) { const r = e.getBoundingClientRect(); if (r.left < -0.5 || r.right > innerWidth + 0.5) out.push(`${label} ${Math.round(r.left)}..${Math.round(r.right)}`); }
  }
  const chips = [...document.querySelectorAll(".asma-xref-chip.quran")].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().height * 10) / 10);
  return { sizes, out, over: document.scrollingElement.scrollWidth - document.scrollingElement.clientWidth, chips };
}, items);

async function run(lang, width, screen) {
  const height = width < 600 ? 844 : width <= 1024 ? 1024 : 800;
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUT) await ctx.route("**/app/quranrevival.html*", async (route) => {
    const res = await route.fetch(); const body = await res.text();
    const [a, b] = MUTS[MUT]; const n = body.split(a).length - 1; mutApplied = Math.max(mutApplied, n);
    route.fulfill({ response: res, body: body.split(a).join(b) });
  });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForFunction(() => document.querySelector("#wheelContainer svg"), null, { timeout: 30000 });
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .mm-splash-overlay').forEach((e) => e.remove()));
  await page.evaluate(() => document.getElementById("tabExploreBtn").click());
  await page.waitForFunction(() => document.querySelector("#exploreWheelContainer .wheel-seg"), null, { timeout: 15000 });
  let items;
  if (screen === "qcr") {
    await page.evaluate(() => document.getElementById("explorePaletteQcrBtn")?.click());
    await page.waitForFunction(() => document.querySelectorAll("#qcrPanel .qcr-way-snippet").length > 0 && document.querySelector("#qcrPanel .qcr-add-form button"), null, { timeout: 12000 }).catch(() => {});
    items = QCR;
  } else {
    await page.evaluate(() => document.getElementById("explorePaletteAsmaBtn")?.click());
    await page.waitForFunction(() => !!document.querySelector("#asmaXPanel .wheel-seg"), null, { timeout: 12000 });
    await page.evaluate(() => document.querySelector("#asmaXPanel .wheel-seg")?.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await page.waitForFunction(() => document.querySelectorAll("#asmaXPanel [data-asma-jump]").length > 0, null, { timeout: 12000 });
    items = GROUP;
    if (screen === "name") {
      await page.evaluate(() => document.querySelector("#asmaXPanel [data-asma-jump]").click());
      await page.waitForFunction(() => document.querySelector("#asmaXPanel .asma-xref-chip.quran") && document.querySelector("#asmaXPanel .asmax-cited-tr"), null, { timeout: 15000 });
      items = NAME;
    }
  }
  const opt = Object.entries(OPTIONAL).map(([l, [sel, px]]) => [l, sel, px]);
  const present = await page.evaluate((opt) => opt.filter(([, sel]) => [...document.querySelectorAll(sel)].some((e) => e.getClientRects().length)).map(([l]) => l), opt);
  items = items.concat(opt.filter(([l]) => present.includes(l)));
  await page.waitForTimeout(300);
  const tag0 = `${lang} ${width} ${screen}`;
  const setRoot = async (rf) => { await page.evaluate((v) => { document.documentElement.style.fontSize = v + "px"; }, rf); await page.waitForTimeout(200); };
  await setRoot(16);
  const base = await measure(page, items.map(([l, s]) => [l, s]));
  const missing = items.filter(([l]) => !base.sizes[l].length).map(([l]) => l);
  check(`${tag0}: positive control: every piece measured is on screen`, missing.length === 0 && items.length > 0, JSON.stringify({ missing, measured: items.map(([l]) => l) }));
  check(`${tag0} text 16px: (e) every size is exactly what it was`, items.every(([l, , px]) => base.sizes[l].length && base.sizes[l].every((v) => Math.abs(v - px) < 0.05)), JSON.stringify(Object.fromEntries(items.map(([l]) => [l, base.sizes[l].slice(0, 2)]))));
  for (const rf of [16, 20, 22, 24]) {
    await setRoot(rf);
    const m = await measure(page, items.map(([l, s]) => [l, s]));
    const tag = `${tag0} text ${rf}px:`;
    if (rf !== 16) for (const [label, , px] of items) {
      const want = px * rf / 16;
      check(`${tag} (a) ${label} grows (${want}px)`, m.sizes[label].length > 0 && m.sizes[label].every((v) => Math.abs(v - want) < 0.1), JSON.stringify(m.sizes[label].slice(0, 3)));
    }
    check(`${tag} (c) inside the window, nothing sideways`, m.out.length === 0 && m.over <= 0, JSON.stringify({ out: m.out.slice(0, 3), over: m.over }));
    if (screen === "name") check(`${tag} (g) every Qur'an chip is at least 40px tall`, m.chips.length > 0 && m.chips.every((h) => h >= 39.5), JSON.stringify(m.chips));
  }
  if (process.env.SHOT_DIR) { await setRoot(22); await page.screenshot({ path: `${process.env.SHOT_DIR}/j170-${lang}-${width}-${screen}.png` }); }
  await ctx.close();
}

const WIDTHS = (process.env.WIDTHS || "320,390,600,768,1024,1280").split(",").map(Number);
for (const lang of ["en", "bn"]) for (const w of WIDTHS) for (const screen of ["name", "group", "qcr"]) await run(lang, w, screen);
await browser.close();
if (MUT && mutApplied === 0) { console.log(`  FAIL  mutation text not found: ${MUT}`); fail++; }
console.log(`\n${pass} passed, ${fail} failed${MUT ? ` (mutation ${MUT})` : ""}`);
process.exit(fail ? 1 : 0);
