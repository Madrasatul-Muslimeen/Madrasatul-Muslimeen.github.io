// J158 -- the Mushaf page's small labels ("Page N", "Tajweed colours", the red
// font-error line, and the printed page's credit and "missing" lines) follow
// the phone's text size. They were fixed at 11/13/14px, so with the text set
// larger the checkbox beside "Tajweed colours" grew (18px to 24px) while the
// words did not. At normal text (root 16px) every size is exactly what it was.
//
// Measures at root 16, 22 and 24px, 320/390/768/1280, English and Bangla:
//   (a) each label's computed size is its old px size x (root / 16);
//   (b) the "Page N · Tajweed colours" row stays inside the page, nothing cut.
// Mutations rewrite the SERVED page (route), never the file on disk:
//   MUT=pagenum  .hifz-page-num back to 11px     -> "(a) Page N label" fails
//   MUT=tajweed  .hifz-tajweed-toggle back to 11px -> "(a) Tajweed colours label" fails
//   MUT=error    .hifz-line-error back to 13px    -> "(a) font-error line" fails
//   MUT=printed  printed credit back to 11px      -> "(a) printed page credit" fails
//   MUT=wide     the Tajweed label made 22rem wide -> "(b) label row inside the page" fails
// (A "cannot wrap" mutation was tried first and PASSED: measured, "Page N" and
// "Tajweed colours" fit on one line even at 320px with 24px text, so wrapping
// is not what keeps the row inside the page. "wide" proves (b) can fail.)
// Run from the repository root.
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "fs";
const REAL = fs.readFileSync("mushaf/mushaf-madani-v2.json");
const MUT = process.env.MUT || "";

let pass = 0, fail = 0;
const check = (n, ok, d = "") => ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));

const MUTS = {
  pagenum: [".hifz-page-num { font-size: 0.6875rem;", ".hifz-page-num { font-size: 11px;"],
  tajweed: ["padding: 0.1rem 0.4rem; font-size: 0.6875rem; color: #8a7c55;", "padding: 0.1rem 0.4rem; font-size: 11px; color: #8a7c55;"],
  error: [".hifz-line-error { font-size: 0.8125rem;", ".hifz-line-error { font-size: 13px;"],
  printed: ["font: 0.6875rem/1.4 'Inter', system-ui, sans-serif; color: #6b5f3a;", "font: 11px/1.4 'Inter', system-ui, sans-serif; color: #6b5f3a;"],
  wide: [".hifz-tajweed-toggle { display: inline-flex;", ".hifz-tajweed-toggle { min-width: 22rem; display: inline-flex;"],
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const MUSHAF_JSON_URL = "https://raw.githubusercontent.com/Madrasatul-Muslimeen/Madrasatul-Muslimeen.github.io/main/mushaf/mushaf-madani-v2.json";
const MUSHAF_FONT_BASE = "https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/";

let mutApplied = 0;
for (const rf of [16, 22, 24]) for (const width of [320, 390, 768, 1280]) for (const lang of ["en", "bn"]) {
  const ctx = await newContext(browser, { appLang: lang, viewport: { width, height: 800 } });
  await ctx.route(MUSHAF_JSON_URL, (r) => r.fulfill({ status: 200, contentType: "application/json", body: REAL }));
  await ctx.route(`${MUSHAF_FONT_BASE}**`, (r) => { const f = r.request().url().split("/").pop(); r.fulfill({ status: 200, contentType: "font/woff2", body: fs.readFileSync("mushaf/fonts/" + f) }); });
  if (MUT) await ctx.route("**/app/quranrevival.html", async (route) => {
    const res = await route.fetch(); let body = await res.text();
    const [a, b] = MUTS[MUT];
    const n = body.split(a).length - 1; mutApplied = Math.max(mutApplied, n);
    body = body.split(a).join(b);
    route.fulfill({ response: res, body });
  });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate((v) => { document.documentElement.style.fontSize = v + "px"; }, rf);
  const reachable = await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; });
  if (!reachable) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn");
  await page.waitForTimeout(500);
  await page.evaluate(() => { const m = document.getElementById("mushafToggle"); if (m && !m.checked) { m.checked = true; m.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForFunction(() => !!document.querySelector("#pageViewContainer .hifz-page .hifz-page-num"), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(400);
  const m = await page.evaluate(() => {
    const pg = document.querySelector("#pageViewContainer .hifz-page");
    if (!pg) return { hasPage: false };
    const fs = (e) => e ? parseFloat(getComputedStyle(e).fontSize) : NaN;
    // The error line and the printed page's lines only appear when a font or
    // picture fails, so probe their rules with real elements in the real
    // containers (same classes the renderers use), then remove them.
    const err = document.createElement("div"); err.className = "hifz-line-error"; err.textContent = "x"; pg.appendChild(err);
    const pp = document.createElement("div"); pp.className = "hifz-page mushaf-printed-page";
    pp.innerHTML = '<p class="printed-credit">x</p><p class="printed-missing">x</p>';
    pg.parentElement.appendChild(pp);
    const hdr = pg.querySelector(".hifz-page-header"), pb = pg.getBoundingClientRect();
    const out = {
      hasPage: true,
      pageNum: fs(pg.querySelector(".hifz-page-num")),
      tajweed: fs(pg.querySelector(".hifz-tajweed-toggle")),
      error: fs(err),
      credit: fs(pp.querySelector(".printed-credit")),
      missing: fs(pp.querySelector(".printed-missing")),
      cut: [...(hdr ? hdr.querySelectorAll("*") : [])].filter((e) => {
        const r = e.getBoundingClientRect(); if (!r.width) return false;
        return r.left < pb.left - 0.5 || r.right > pb.right + 0.5 || (e.children.length === 0 && e.scrollWidth > e.clientWidth + 1);
      }).map((e) => `${e.className || e.tagName} ${e.getBoundingClientRect().left.toFixed(0)}-${e.getBoundingClientRect().right.toFixed(0)} page ${pb.left.toFixed(0)}-${pb.right.toFixed(0)}`),
      hdrIn: !!hdr && hdr.getBoundingClientRect().left >= pb.left - 0.5 && hdr.getBoundingClientRect().right <= pb.right + 0.5,
    };
    err.remove(); pp.remove();
    return out;
  });
  const tag = `[${lang} ${width} text ${rf}px]`;
  const k = rf / 16, near = (got, want) => Math.abs(got - want) < 0.05;
  check(`${tag} a Mushaf page with its label row is rendered (positive control)`, m.hasPage && !Number.isNaN(m.pageNum), JSON.stringify(m));
  if (!m.hasPage) { await ctx.close(); continue; }
  check(`${tag} (a) Page N label is ${(11 * k).toFixed(2)}px`, near(m.pageNum, 11 * k), `got ${m.pageNum}`);
  check(`${tag} (a) Tajweed colours label is ${(11 * k).toFixed(2)}px`, near(m.tajweed, 11 * k), `got ${m.tajweed}`);
  check(`${tag} (a) font-error line is ${(13 * k).toFixed(2)}px`, near(m.error, 13 * k), `got ${m.error}`);
  check(`${tag} (a) printed page credit is ${(11 * k).toFixed(2)}px`, near(m.credit, 11 * k), `got ${m.credit}`);
  check(`${tag} (a) printed page "missing" line is ${(14 * k).toFixed(2)}px`, near(m.missing, 14 * k), `got ${m.missing}`);
  check(`${tag} (b) label row inside the page, nothing cut`, m.hdrIn && m.cut.length === 0, JSON.stringify(m.cut));
  if (process.env.SHOT_DIR && width === 320 && rf === 24) await page.screenshot({ path: `${process.env.SHOT_DIR}/j158-${lang}-320-24.png` });
  await ctx.close();
}
await browser.close();
if (MUT) { console.log(`mutation ${MUT}: replaced in ${mutApplied} place(s)`); if (!mutApplied) { console.log("  FAIL  mutation text not found"); fail++; } }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
