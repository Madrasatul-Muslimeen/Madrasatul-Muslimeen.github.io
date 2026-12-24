// J162 -- follows the Owner's "Make Explore grow" (J159) into Explore's QCR and Asma lists. These sizes were fixed px,
// so with the phone's text set larger they stayed small: QCR's āyah line (11.5px) and level badge ("Y3", 10px); in
// an Asma group, the Name's number circle (34px, 11px), its position "01.01.01" (10px), the status chip (10px), the
// "beyond 99" badge (10px) and the meaning line (11.5px). They are rem now: exactly the same at normal text (16px).
//
// One page per width, language and list: measure at text 16px, then 20, 22 and 24px, at 320/390/768/1024/1280, en/bn:
//   (a) each piece grows with the text (size at N px = size at 16px x N/16), the Asma circle too;
//   (b) every Asma number fits inside its circle;
//   (c) every row's pieces sit inside the row, the row inside the window, and nothing scrolls sideways;
//   (d) no status chip or badge is cut;
//   (e) at normal text (16px) every size is exactly what it was (11.5, 10, 34/11, 10, 10, 10, 11.5px);
//   (f) at normal text (16px) every QCR row's number, name and status chip stay on one line, as before.
// Measured before the fix (v17.06): at 320 from text 20px and at 390 with 24px, QCR's "Not started" chip and the
// managers' "Move to…" box and × ran past the row's right edge, because the chip sits inside the row's button, which
// could not wrap, and the Move-to box could not shrink. Both are let go now, for QCR's rows only.
// Mutations rewrite the SERVED page by route, never the file on disk:
//   MUT=snippet  QCR's āyah line back to 11.5px      -> "(a) QCR āyah line grows" fails
//   MUT=level    QCR's level badge back to 10px      -> "(a) QCR level badge grows" fails
//   MUT=pos      Asma's position back to 10px        -> "(a) Asma position grows" fails
//   MUT=num      Asma's number back to 11px          -> "(a) Asma number grows" fails
//   MUT=circle   Asma's circle back to 34px          -> "(a) Asma number circle grows" fails
//                (the numbers shown still fit a 34px circle at 24px text, so (b) holds)
//   MUT=chip     Asma's status chip back to 10px     -> "(a) Asma status chip grows" fails
//   MUT=item     Asma's "beyond 99" back to 10px     -> "(a) Asma beyond-99 badge grows" fails
//   MUT=meaning  Asma's meaning back to 11.5px       -> "(a) Asma meaning line grows" fails
//   MUT=wide     the status chip made 30rem wide     -> "(c) inside the row" fails
//   MUT=nowrap   QCR's row button may not wrap again -> "(c) inside the row" fails at 320
//   MUT=noshrink QCR's Move-to box may not shrink    -> "(c) inside the row" fails at 320
//   MUT=wrap16   QCR's name forced onto its own line -> "(f) one line at normal text" fails
// Run from the repository root with serve.js on :8080.
import { chromium, newContext, openPage } from "./harness.mjs";
const MUT = process.env.MUT || "";
const MUTS = {
  snippet: [".qcr-way-snippet { flex-basis: 100%; font-size: 0.71875rem;", ".qcr-way-snippet { flex-basis: 100%; font-size: 11.5px;"],
  level: ["#qcrListHeader .qcr-level-badge { font-size: 0.625rem;", "#qcrListHeader .qcr-level-badge { font-size: 10px;"],
  pos: [".asma-pos-label { font-size: 0.625rem;", ".asma-pos-label { font-size: 10px;"],
  num: [".asma-way-row .badge { width: 2.125rem; height: 2.125rem; font-size: 0.6875rem; }", ".asma-way-row .badge { width: 2.125rem; height: 2.125rem; font-size: 11px; }"],
  circle: [".asma-way-row .badge { width: 2.125rem; height: 2.125rem;", ".asma-way-row .badge { width: 34px; height: 34px;"],
  chip: ["border-radius: 10px; font-size: 0.625rem; font-weight: 600; white-space: nowrap; margin-left: auto; }", "border-radius: 10px; font-size: 10px; font-weight: 600; white-space: nowrap; margin-left: auto; }"],
  item: [".asma-item-badge { font-size: 0.625rem;", ".asma-item-badge { font-size: 10px;"],
  meaning: [".asma-way-meaning { display: block; font-size: 0.71875rem;", ".asma-way-meaning { display: block; font-size: 11.5px;"],
  wide: [".asma-status-chip { color: white;", ".asma-status-chip { min-width: 30rem; color: white;"],
  nowrap: [".qcr-way-row .way-click { min-height: 40px; flex-wrap: wrap; }", ".qcr-way-row .way-click { min-height: 40px; }"],
  noshrink: [".qcr-way-manage select { box-sizing: border-box; min-height: 40px; min-width: 0; flex: 0 1 auto; }", ".qcr-way-manage select { box-sizing: border-box; min-height: 40px; }"],
  wrap16: [".qcr-way-row .way-click { min-height: 40px; flex-wrap: wrap; }", ".qcr-way-row .way-click { min-height: 40px; flex-wrap: wrap; } .qcr-way-row .way-click .name { flex-basis: 100%; }"],
};
if (MUT && !MUTS[MUT]) throw new Error(`unknown mutation ${MUT}`);
let pass = 0, fail = 0, mutApplied = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
// [label, selector, size at 16px]
const QCR = [["QCR āyah line", "#qcrPanel .qcr-way-snippet", 11.5], ["QCR level badge", "#qcrListHeader .qcr-level-badge", 10]];
const ASMA = [["Asma position", "#asmaXPanel .asma-pos-label", 10], ["Asma number", "#asmaXPanel .asma-way-row .badge", 11], ["Asma status chip", "#asmaXPanel .asma-status-chip", 10], ["Asma beyond-99 badge", "#asmaXPanel .asma-item-badge", 10], ["Asma meaning line", "#asmaXPanel .asma-way-meaning", 11.5]];
const measure = (page, items, rowSel) => page.evaluate(([items, rowSel]) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const sizes = {};
  for (const [label, sel] of items) { const els = [...document.querySelectorAll(sel)].filter(vis); sizes[label] = [...new Set(els.map((e) => parseFloat(getComputedStyle(e).fontSize)))]; }
  const rows = [...document.querySelectorAll(rowSel)].filter(vis);
  const out = []; const cut = [];
  for (const row of rows) {
    const rr = row.getBoundingClientRect();
    if (rr.left < -0.5 || rr.right > innerWidth + 0.5) out.push("row:" + row.textContent.trim().slice(0, 20));
    for (const e of row.querySelectorAll("*")) {
      if (!vis(e) || e.closest("select, .asma-way-manage")) continue;
      const r = e.getBoundingClientRect();
      if (r.left < rr.left - 0.5 || r.right > rr.right + 0.5) out.push(e.className + ":" + e.textContent.trim().slice(0, 16));
    }
    for (const e of row.querySelectorAll(".asma-status-chip, .asma-item-badge, .badge, .qcr-level-badge")) if (vis(e) && e.scrollWidth > e.clientWidth + 1) cut.push(e.textContent.trim());
  }
  const circles = [...document.querySelectorAll("#asmaXPanel .asma-way-row .badge")].filter(vis).map((b) => {
    const rg = document.createRange(); rg.selectNodeContents(b); const t = rg.getBoundingClientRect(); const r = b.getBoundingClientRect();
    return { w: r.width, fits: t.width <= r.width + 0.5 && t.height <= r.height + 0.5 && t.left >= r.left - 0.5 && t.right <= r.right + 0.5, txt: b.textContent.trim() };
  });
  const twoLine = rows.filter((row) => { const parts = [...row.querySelectorAll(":scope > .way-click > .badge, :scope > .way-click > .name, :scope > .way-click > .status-chip")].filter(vis); const tops = parts.map((e) => e.getBoundingClientRect()); return parts.length === 3 && !tops.every((r) => r.top < tops[0].bottom && r.bottom > tops[0].top); }).map((r) => r.textContent.trim().slice(0, 16));
  return { twoLine, sizes, nRows: rows.length, out, cut, circles, over: document.documentElement.scrollWidth - innerWidth };
}, [items, rowSel]);

for (const lang of ["en", "bn"]) for (const width of [320, 390, 768, 1024, 1280]) for (const list of ["qcr", "asma"]) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 800 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUT) await ctx.route("**/app/quranrevival.html", async (route) => {
    const res = await route.fetch(); const body = await res.text();
    const [a, b] = MUTS[MUT]; const n = body.split(a).length - 1; mutApplied = Math.max(mutApplied, n);
    route.fulfill({ response: res, body: body.split(a).join(b) });
  });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  if (!(await page.evaluate(() => document.getElementById("tabExploreBtn")?.getBoundingClientRect().width))) await page.click("#tabStudyBtn").catch(() => {});
  await page.click("#tabExploreBtn"); await page.waitForTimeout(800);
  const items = list === "qcr" ? QCR : ASMA;
  const rowSel = list === "qcr" ? "#qcrPanel .qcr-way-row" : "#asmaXPanel .asma-way-row";
  if (list === "qcr") {
    await page.evaluate(() => document.getElementById("explorePaletteQcrBtn")?.click());
    await page.waitForFunction(() => document.querySelectorAll("#qcrPanel .qcr-way-snippet").length > 0, null, { timeout: 12000 }).catch(() => {});
  } else {
    await page.evaluate(() => document.getElementById("explorePaletteAsmaBtn")?.click());
    await page.waitForFunction(() => !!document.querySelector("#asmaXPanel .wheel-seg"), null, { timeout: 12000 }).catch(() => {});
    await page.evaluate(() => document.querySelector("#asmaXPanel .wheel-seg")?.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await page.waitForFunction(() => document.querySelectorAll("#asmaXPanel .asma-way-row").length > 0, null, { timeout: 12000 }).catch(() => {});
  }
  await page.waitForTimeout(400);
  const tag0 = `${lang} ${width} ${list === "qcr" ? "QCR" : "Asma"}`;
  const setRoot = async (rf) => { await page.evaluate((v) => { document.documentElement.style.fontSize = v + "px"; }, rf); await page.waitForTimeout(200); };
  await setRoot(16);
  const base = await measure(page, items, rowSel);
  // positive control: the list is really on screen with every piece this suite measures
  check(`${tag0}: positive control: the list is shown with every piece measured`, base.nRows > 0 && items.every(([l]) => base.sizes[l].length > 0), JSON.stringify({ rows: base.nRows, sizes: base.sizes }));
  check(`${tag0} text 16px: (e) every size is exactly what it was`, items.every(([l, , px]) => base.sizes[l].length > 0 && base.sizes[l].every((v) => Math.abs(v - px) < 0.05)) && (list === "qcr" || base.circles.every((c) => Math.abs(c.w - 34) < 0.1)), JSON.stringify({ sizes: base.sizes, circle: base.circles.map((c) => c.w).slice(0, 2) }));
  if (list === "qcr") check(`${tag0} text 16px: (f) every row's number, name and status chip stay on one line`, base.twoLine.length === 0, JSON.stringify(base.twoLine.slice(0, 3)));
  for (const rf of [16, 20, 22, 24]) {
    await setRoot(rf);
    const m = await measure(page, items, rowSel);
    const tag = `${tag0} text ${rf}px:`;
    if (rf !== 16) for (const [label, , px] of items) {
      const want = px * rf / 16;
      check(`${tag} (a) ${label} grows (${want}px)`, m.sizes[label].length > 0 && m.sizes[label].every((v) => Math.abs(v - want) < 0.1), JSON.stringify(m.sizes[label]));
    }
    if (list === "asma") {
      if (rf !== 16) check(`${tag} (a) Asma number circle grows (${34 * rf / 16}px)`, m.circles.length > 0 && m.circles.every((c) => Math.abs(c.w - 34 * rf / 16) < 0.2), JSON.stringify(m.circles.map((c) => c.w).slice(0, 3)));
      check(`${tag} (b) every Asma number fits inside its circle`, m.circles.length > 0 && m.circles.every((c) => c.fits), JSON.stringify(m.circles.filter((c) => !c.fits).slice(0, 3)));
    }
    check(`${tag} (c) every row's pieces inside the row, the row inside the window, nothing sideways`, m.out.length === 0 && m.over <= 0, JSON.stringify({ out: m.out.slice(0, 4), over: m.over }));
    check(`${tag} (d) no status chip or badge is cut`, m.cut.length === 0, JSON.stringify(m.cut.slice(0, 4)));
  }
  await ctx.close();
}
await browser.close();
if (MUT && mutApplied === 0) { console.log(`  FAIL  mutation text not found: ${MUT}`); fail++; }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
