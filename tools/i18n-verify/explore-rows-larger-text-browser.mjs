// J159 -- the Owner: "Make Explore grow". Explore's list rows (Surah names,
// number badges, status chips, group headings) were fixed px, so with the
// phone's text set larger 233 of 262 pieces of text in Explore stayed the
// same size. They are rem now: exactly the same at normal text (16px).
//
// One page per width and language: measure at text 16px, then set the
// root to 20, 22 and 24px and measure again, at 320/390/768/1024/1280, en/bn:
//   (a) a row's name, badge number and status chip each grow with the text
//       (size at N px = size at 16px x N/16);
//   (b) every badge's number fits inside its circle ("114" included);
//   (c) every row's name, badge and chip sit inside the row, the row inside
//       the window, and nothing scrolls sideways;
//   (d) no status chip is cut;
//   (e) at normal text (16px) every row stays on one line, as before.
// Mutations rewrite the SERVED page by route, never the file on disk:
//   MUT=name   .way-row .name back to 13px        -> "(a) Surah name grows" fails
//   MUT=chip   .way-row .status-chip back to 10px -> "(a) status chip grows" fails
//   MUT=badge  the badge circle back to 22px     -> "(b) every badge's number fits" fails
//   MUT=bnum   the badge number back to 10.5px   -> "(a) badge number grows" fails
//   MUT=nowrap the row may not wrap               -> "(c) ... inside the row" fails
//              (with larger text, "NOT STARTED" ran past the row's edge on
//              longer Surah names; the row now breaks once, chip on the right)
//   MUT=wrap16 the name forced onto a line of its own -> "(e) at normal text
//              every row stays on one line" fails
// Run from the repository root.
import { chromium, newContext, openPage } from "./harness.mjs";
const MUT = process.env.MUT || "";
let pass = 0, fail = 0, mutApplied = 0;
const check = (n, ok, d = "") => ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
const MUTS = {
  name: [".way-row .name { flex: 1; font-size: 0.8125rem;", ".way-row .name { flex: 1; font-size: 13px;"],
  chip: [".way-row .status-chip { margin-left: auto; font-size: 0.625rem;", ".way-row .status-chip { margin-left: auto; font-size: 10px;"],
  badge: [".way-row .badge { width: 1.375rem; height: 1.375rem;", ".way-row .badge { width: 22px; height: 22px;"],
  bnum: ["justify-content: center; font-size: 0.65625rem;", "justify-content: center; font-size: 10.5px;"],
  nowrap: [".way-row { display: flex; flex-wrap: wrap;", ".way-row { display: flex; flex-wrap: nowrap;"],
  wrap16: [".way-row .name { flex: 1; font-size: 0.8125rem;", ".way-row .name { flex: 1 0 100%; font-size: 0.8125rem;"],
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
for (const width of [320, 390, 768, 1024, 1280]) for (const lang of ["en", "bn"]) {
  const ctx = await newContext(browser, { appLang: lang, viewport: { width, height: 900 } });
  if (MUT) await ctx.route("**/app/quranrevival.html", async (route) => {
    const res = await route.fetch(); const body = await res.text();
    const [a, b] = MUTS[MUT]; mutApplied = Math.max(mutApplied, body.split(a).length - 1);
    route.fulfill({ response: res, body: body.split(a).join(b) });
  });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  if (!(await page.evaluate(() => document.getElementById("tabExploreBtn")?.getBoundingClientRect().width))) await page.click("#tabStudyBtn").catch(() => {});
  await page.click("#tabExploreBtn");
  await page.waitForFunction(() => document.querySelectorAll("#exploreView .way-row .name").length > 0, null, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(500);
  const measure = () => page.evaluate(() => {
    const cw = document.documentElement.clientWidth;
    const rows = [...document.querySelectorAll("#exploreView .way-row")].filter((r) => r.getBoundingClientRect().width > 0);
    const fs = (e) => e ? parseFloat(getComputedStyle(e).fontSize) : NaN;
    const first = rows.find((r) => r.querySelector(".name") && r.querySelector(".badge") && r.querySelector(".status-chip"));
    const box = (e) => e.getBoundingClientRect();
    const inside = (a, b) => a.left >= b.left - 0.5 && a.right <= b.right + 0.5;
    const badgeOver = [], outRow = [], outWin = [], chipCut = [];
    let wrapped = 0;
    let threeDigit = 0;
    for (const r of rows) {
      const rb = box(r);
      if (rb.left < -0.5 || rb.right > cw + 0.5) outWin.push(r.textContent.trim().slice(0, 30));
      for (const sel of [".name", ".badge", ".status-chip"]) {
        const e = r.querySelector(sel); if (!e || !box(e).width) continue;
        if (!inside(box(e), rb)) outRow.push(`${sel} "${e.textContent.trim().slice(0, 20)}"`);
      }
      const b = r.querySelector(".badge");
      if (b && box(b).width) {
        if (b.textContent.trim().length >= 3) threeDigit++;
        const rg = document.createRange(); rg.selectNodeContents(b); const tw = rg.getBoundingClientRect().width;
        if (tw > box(b).width + 0.5) badgeOver.push(`"${b.textContent.trim()}" ${tw.toFixed(1)}>${box(b).width.toFixed(1)}`);
      }
      const c = r.querySelector(".status-chip"), nm = r.querySelector(".name");
      if (c && nm && box(c).width && box(c).top >= box(nm).bottom - 1) wrapped++;
      if (c && box(c).width && c.scrollWidth > c.clientWidth + 1) chipCut.push(`"${c.textContent.trim()}" ${c.scrollWidth}>${c.clientWidth}`);
    }
    return { rows: rows.length, threeDigit, name: fs(first?.querySelector(".name")), badge: fs(first?.querySelector(".badge")), chip: fs(first?.querySelector(".status-chip")),
      badgeOver: badgeOver.slice(0, 4), badgeOverN: badgeOver.length, outRow: outRow.slice(0, 4), outRowN: outRow.length, outWin: outWin.slice(0, 3), over: document.documentElement.scrollWidth - cw, wrapped, chipCut: chipCut.slice(0, 3) };
  });
  const base = await measure();
  check(`[${lang} ${width}] Explore's list rows are rendered, with a three-digit badge (positive control)`, base.rows > 20 && base.threeDigit > 0 && !Number.isNaN(base.name), JSON.stringify(base));
  if (!(base.rows > 0)) { await ctx.close(); continue; }
  for (const rf of [16, 20, 22, 24]) {
    await page.evaluate((v) => { document.documentElement.style.fontSize = v + "px"; }, rf);
    await page.waitForTimeout(250);
    const m = rf === 16 ? base : await measure();
    const k = rf / 16, tag = `[${lang} ${width} text ${rf}px]`, near = (a, b) => Math.abs(a - b) < 0.05;
    if (rf > 16) {
      check(`${tag} (a) Surah name grows`, near(m.name, base.name * k), `${base.name} -> ${m.name}`);
      check(`${tag} (a) badge number grows`, near(m.badge, base.badge * k), `${base.badge} -> ${m.badge}`);
      check(`${tag} (a) status chip grows`, near(m.chip, base.chip * k), `${base.chip} -> ${m.chip}`);
    }
    if (rf === 16) check(`${tag} (e) at normal text every row stays on one line (nothing changes)`, m.wrapped === 0, `${m.wrapped} rows wrapped`);
    check(`${tag} (b) every badge's number fits inside its circle`, m.badgeOverN === 0, JSON.stringify(m.badgeOver));
    check(`${tag} (c) every row's name, badge and chip inside the row, the row inside the window, no sideways scroll`, m.outRowN === 0 && m.outWin.length === 0 && m.over <= 0, JSON.stringify({ outRow: m.outRow, outWin: m.outWin, over: m.over }));
    check(`${tag} (d) no status chip is cut`, m.chipCut.length === 0, JSON.stringify(m.chipCut));
    if (process.env.SHOT_DIR && rf === 24 && width <= 390) await page.screenshot({ path: `${process.env.SHOT_DIR}/j159-${lang}-${width}-24.png` });
  }
  await ctx.close();
}
await browser.close();
if (MUT) { console.log(`mutation ${MUT}: replaced in ${mutApplied} place(s)`); if (!mutApplied) { fail++; console.log("  FAIL  mutation text not found"); } }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
