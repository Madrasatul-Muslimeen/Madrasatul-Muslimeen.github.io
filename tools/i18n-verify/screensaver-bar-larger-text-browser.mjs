// J161 -- the Asma screensaver's control bar (‹ ❚❚ › Open this Name ✕ Close) stays on the screen and keeps every
// word whole. Before: the bar was centred with left:50% + translateX(-50%), which left it only HALF the screen to
// size itself in, so "Open this Name" and "✕ Close" broke over 2-3 lines and, on a 320 phone in English, the bar
// ran 4px past both edges at normal text and put ‹ and ✕ Close off the screen from text 20px (360: 24px).
// Now the bar is as wide as its buttons (max-content), never wider than the screen less 8px each side, and wraps
// into tidy centred rows when the buttons do not fit on one.
//
// Measures at root 16, 20, 22 and 24px, 320/360/390/768/1280, English and Bangla:
//   (a) the bar and every button are inside the screen, and every button is inside the bar;
//   (b) every button's label is whole, on one line;
//   (c) every button is at least 44x44 (a finger target);
//   (d) on a tablet or computer (768 and up) the buttons sit on one row.
// Mutations rewrite the SERVED script (route), never the file on disk:
//   MUT=nomax   the max-width is gone        -> "(a) inside the screen" fails at 320
//   MUT=nowrap  the bar may not wrap         -> "(b) every label whole" fails (the buttons squeeze their words)
//   MUT=nowidth the max-content width is gone -> "(b) every label whole" and "(d) one row" fail
//   MUT=small   buttons lose their 44px floor -> "(c) finger targets" fails
//   MUT=old     the bar exactly as it was before J161 -> "(a)" fails at 320/360, "(b)" on phones and tablets
// Run from the repository root with serve.js on :8080.
import { chromium, newContext, openPage } from "./harness.mjs";
const MUT = process.env.MUT || "";
const MUTS = {
  nomax: ["max-width:calc(100vw - 16px);", ""],
  nowrap: ["flex-wrap:wrap;justify-content:center;gap:8px;z-index:4;", "justify-content:center;gap:8px;z-index:4;"],
  nowidth: ["width:max-content;max-width:calc(100vw - 16px);", "max-width:calc(100vw - 16px);"],
  small: ["#mmSaver button{min-width:44px;min-height:44px;", "#mmSaver button{"],
  old: ["width:max-content;max-width:calc(100vw - 16px);box-sizing:border-box;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;", "display:flex;gap:8px;"],
};
if (MUT && !MUTS[MUT]) throw new Error(`unknown mutation ${MUT}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
let mutApplied = 0;
for (const lang of ["en", "bn"]) for (const width of [320, 360, 390, 768, 1280]) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 760 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUT) await ctx.route("**/app/js/asma-screensaver.js*", async (route) => {
    const res = await route.fetch(); let body = await res.text();
    const [a, b] = MUTS[MUT];
    const n = body.split(a).length - 1; mutApplied = Math.max(mutApplied, n);
    route.fulfill({ response: res, body: body.split(a).join(b) });
  });
  const { page } = await openPage(ctx, "/app/quranrevival.html?noscreensaver");
  await page.waitForTimeout(400);
  await page.evaluate(async () => { (await import("/app/js/screensaver-idle.js")).startScreensaver({}); });
  await page.waitForSelector("#mmSaver .mms-ctl", { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  for (const rf of [16, 20, 22, 24]) {
    const tag = `${lang} ${width} text ${rf}px:`;
    await page.evaluate((v) => { document.documentElement.style.fontSize = v + "px"; document.getElementById("mmSaver")?.classList.add("ctl"); }, rf);
    // the bar fades in over 0.3s: wait for the state, not a guessed number of milliseconds
    await page.waitForFunction(() => { const b = document.querySelector("#mmSaver .mms-ctl"); return !b || getComputedStyle(b).opacity === "1"; }, null, { timeout: 3000 }).catch(() => {});
    const m = await page.evaluate(() => {
      const bar = document.querySelector("#mmSaver .mms-ctl");
      if (!bar) return null;
      const br = bar.getBoundingClientRect();
      const bs = [...bar.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().width > 0);
      const name = (b) => b.textContent.trim() || b.getAttribute("aria-label");
      const lines = (b) => { const r = document.createRange(); r.selectNodeContents(b); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; };
      return {
        n: bs.length, opacity: getComputedStyle(bar).opacity,
        barOut: br.left < -0.5 || br.right > innerWidth + 0.5,
        offScreen: bs.filter((b) => { const r = b.getBoundingClientRect(); return r.left < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5; }).map(name),
        outOfBar: bs.filter((b) => { const r = b.getBoundingClientRect(); return r.left < br.left - 0.5 || r.right > br.right + 0.5 || r.top < br.top - 0.5 || r.bottom > br.bottom + 0.5; }).map(name),
        broken: bs.filter((b) => lines(b) > 1 || b.scrollWidth > b.clientWidth + 1).map(name),
        small: bs.filter((b) => { const r = b.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; }).map((b) => `${name(b)} ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}`),
        rows: new Set(bs.map((b) => Math.round(b.getBoundingClientRect().top))).size,
      };
    });
    // positive control: the bar is really shown, with its buttons (Open this Name only on a template poster)
    check(`${tag} positive control: the control bar is shown with its 4-5 buttons`, !!m && m.n >= 4 && m.opacity === "1", JSON.stringify(m && { n: m.n, o: m.opacity }));
    if (!m) continue;
    check(`${tag} (a) the bar and every button are inside the screen, every button inside the bar`, !m.barOut && m.offScreen.length === 0 && m.outOfBar.length === 0, JSON.stringify({ bar: m.barOut, off: m.offScreen, out: m.outOfBar }));
    check(`${tag} (b) every label is whole, on one line`, m.broken.length === 0, JSON.stringify(m.broken));
    check(`${tag} (c) every button is a finger target (44x44 or more)`, m.small.length === 0, JSON.stringify(m.small));
    if (width >= 768) check(`${tag} (d) on a tablet or computer the buttons sit on one row`, m.rows === 1, JSON.stringify({ rows: m.rows }));
  }
  await ctx.close();
}
await browser.close();
if (MUT && mutApplied === 0) { console.log(`  FAIL  mutation text not found: ${MUT}`); fail++; }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
