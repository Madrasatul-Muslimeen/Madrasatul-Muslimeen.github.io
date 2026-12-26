// J180 -- the Pop-out writing paper (app/js/writing-popout.js) with the phone's text set larger.
// Its first button row (Word/Ayah/Letters, < >, A-, A+, size -, Close) did not fit a 381-480px window and
// ran off the right edge: Close, A+ and the size button could not be reached, even at normal text on a 390px phone,
// and worse at root text 20/24px. Rows may now wrap, so a button only takes a new line when it does not fit.
// For 320x640, 390x800, 430x900, 768x1024 and 1280x800, root text 16/20/24px, after tapping a word:
//   every bar button/select is >= 40px, inside the window and the screen, not cut, not covered, not overlapping
//   another, and the paper below still has height (>= 200px).
// Mutations rewrite the SERVED writing-popout.js by route (every occurrence; "mutation target not found" if none):
//   --mutate=nowrap   rows may not wrap again             -> "(a) inside the window" fails at 390
//   --mutate=small    buttons 30px high/wide              -> "(b) 40px targets" fails
//   --mutate=wide     a 500px-wide Close button           -> "(a) inside the window" fails
// Run from the repository root with serve.js on :8080:  node tools/i18n-verify/writing-popout-larger-text-browser.mjs [--mutate=<name>]
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "fs";
const REAL = fs.readFileSync("mushaf/mushaf-madani-v2.json");
const DATA = JSON.parse(REAL);
const MUSHAF_FONT_BASE = "https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/";

// the page-1 line holding 1:7, split: its last two words go onto a new line of page 2
const SPLIT = JSON.parse(REAL);
{
  const last = SPLIT["1"].filter((l) => l.type === "ayah" && l.words.some((w) => w.loc.startsWith("1:7:"))).pop();
  const moved = last.words.splice(last.words.length - 2, 2);
  SPLIT["2"].push({ ...last, words: moved });
}
const SPLIT_BODY = JSON.stringify(SPLIT);

let pass = 0, fail = 0, mutApplied = 0;
// Architect review (7 Oct 2026): refuse a promise, which would otherwise count as a PASS (CLAUDE.md, standing lessons).
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise; await it first`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
// Decision 83 checks run with --d83-only (and, to prove each can fail, --mutate=<name> which edits the SERVED
// pop-out source so exactly the named behaviour is broken).
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const ONLY = process.argv.includes("--d83-only") || !!MUTATE;
const MUTATIONS = {
  nowrap: [".wp-row{display:flex;gap:3px;align-items:center;min-width:0;flex-wrap:wrap}", ".wp-row{display:flex;gap:3px;align-items:center;min-width:0;flex-wrap:nowrap}"],
  small: [".wp-bar button{min-height:40px;min-width:40px;", ".wp-bar button{min-height:30px;min-width:30px;max-height:30px;"],
  wide: [".wp-bar .wp-sp{flex:1 1 0;min-width:0}", ".wp-bar .wp-sp{flex:1 1 0;min-width:0}.wp-bar [data-wp=close]{min-width:500px}"],
};
if (MUTATE && !MUTATIONS[MUTATE]) throw new Error("unknown mutation " + MUTATE);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const BN = "০১২৩৪৫৬৭৮৯";
const digits = (n, lang) => (lang === "bn" ? String(n).replace(/[0-9]/g, (d) => BN[d]) : String(n));
const firstWord = (loc) => DATA["1"].flatMap((l) => l.words || []).find((w) => w.loc === loc);

async function start({ lang, width, height, body = REAL }) {
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height } });
  await ctx.addInitScript(() => { try { localStorage.setItem("mm_card_look", "night"); localStorage.setItem("mm_fatiha_bismillah_unnumbered", "0"); } catch (e) {} });
  if (MUTATE) await ctx.route("**/writing-popout.js", async (r) => {
    const [a, b] = MUTATIONS[MUTATE];
    const src = await (await r.fetch()).text();
    if (!src.includes(a)) throw new Error("mutation target not found: " + MUTATE);
    mutApplied++;
    r.fulfill({ status: 200, contentType: "application/javascript", body: src.split(a).join(b) });
  });
  await ctx.route("**/gtaf_bangla_timestamps.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.route("https://raw.githubusercontent.com/**/mushaf/**", (r) => {
    const u = r.request().url();
    if (u.endsWith("mushaf-madani-v2.json")) return r.fulfill({ status: 200, contentType: "application/json", body });
    if (u.endsWith("QCF_SurahHeader_COLOR-Regular.woff2")) return r.fulfill({ status: 200, contentType: "font/woff2", body: fs.readFileSync("mushaf/QCF_SurahHeader_COLOR-Regular.woff2") });
    return r.abort();
  });
  await ctx.route(`${MUSHAF_FONT_BASE}**`, (r) => r.fulfill({ status: 200, contentType: "font/woff2", body: fs.readFileSync("mushaf/fonts/" + r.request().url().split("/").pop()) }));
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  return { ctx, page, errors };
}
const readBtnSel = (page) => page.evaluate(() => ((document.getElementById("readHeadBtn")?.getBoundingClientRect().width ?? 0) > 0 ? "#readHeadBtn" : "#readContentsBtn"));
async function pickSurah1(page) {
  await page.evaluate((s) => document.querySelector(s).click(), await readBtnSel(page)); // v15.00: the landing Read button is retired from sight but wired (the bar's Read goes to the Mushaf)
  await page.waitForFunction(() => document.querySelectorAll("#readContentsBody .rc-row").length > 0);
  await page.click('#readContentsBody .rc-row[data-rc-kind="surah"][data-rc-n="1"]');
  await page.waitForFunction(() => document.body.classList.contains("immersive-read"));
  await page.waitForTimeout(400);
  for (let i = 0; i < 4; i++) {
    const bare = await page.evaluate(() => document.body.classList.contains("fs-hide-readbar") && document.body.classList.contains("fs-hide-transport"));
    if (!bare) break;
    await page.click("#hideChromeBtn"); await page.waitForTimeout(150);
  }
  const onBar = await page.evaluate(() => (document.getElementById("readWritingBtn")?.getBoundingClientRect().width ?? 0) > 0);
  if (onBar) await page.click("#readWritingBtn");
  else { await page.click("#tabStudyBtn"); await page.click("#tabWritingBtn"); }
  await page.waitForFunction(() => !!document.querySelector("#writingSheet .ws-page[data-painted]"), null, { timeout: 15000 });
  await page.waitForTimeout(300);
}
// Screen point at the middle of word `loc` on page `n`, from the page's own layout.
const wordPoint = (page, n, loc) => page.evaluate(async ({ n, loc }) => {
  const ws = await import("/app/js/writing-sheet.js");
  const hr = await import("/app/js/hifz-renderer.js");
  const wrap = document.querySelector(`#writingSheet .ws-page[data-page="${n}"]`);
  wrap.scrollIntoView({ block: "start" });
  const r = wrap.querySelector(".ws-ink").getBoundingClientRect();
  const c = document.createElement("canvas").getContext("2d");
  const lay = ws.layoutWritingPage(hr.getMushafPageLines(n), `hifz-p${n}`, r.width, (tx, f, px) => { c.font = `${px}px '${f}'`; return c.measureText(tx).width; }, () => true);
  for (const ln of lay.lines) {
    const w = (ln.words || []).find((q) => q.loc === loc);
    if (w) return { x: r.left + (lay.W - lay.W * 0.07) - ln.scale * (w.offset + w.width / 2), y: r.top + ln.y + lay.pitch * 0.5 };
  }
  return null;
}, { n, loc });
const pop = (page) => page.evaluate(() => {
  const r = document.querySelector("#writingSheet .wp");
  const s = r?.querySelector("[data-wp-stage]");
  return r ? { glyph: r.dataset.glyph, loc: r.dataset.loc, mode: s.dataset.mode, fs: Number(s.dataset.fs), glyphs: s.dataset.glyphs.split("|"), locs: s.dataset.locs.split(","), pages: s.dataset.pages.split(",").map(Number), W: Number(s.dataset.canvasW), size: Number(s.dataset.size) } : null;
});
// bounding box of canvas pixels: kind "paper" = anything unlike the paper colour, "ink" = any alpha
// firstBlock: only the first copy of the copybook (pad + lines x 2em, from writing-popout.js). The pop-out opens full
// screen now (the Owner, 9 Oct 2026), so the paper holds several copies, and a bigger font fits FEWER of them: the
// whole page's box can get shorter while every letter grows. The first copy is the one A+ is about.
const bbox = (page, kind, firstBlock = false) => page.evaluate(([kind, firstBlock]) => {
  const c = document.querySelector(`#writingSheet .wp ${kind === "ink" ? ".wp-ink" : ".wp-paper"}`);
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  const st = document.querySelector("#writingSheet .wp [data-wp-stage]").dataset, dpr = c.width / parseFloat(c.style.width);
  const maxY = firstBlock ? Math.min(c.height, Math.ceil((Number(st.fs) * 0.3 + Number(st.lines) * Number(st.fs) * 2) * dpr)) : c.height;
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < maxY; y++) for (let x = 0; x < c.width; x++) {
    const i = (y * c.width + x) * 4;
    const on = kind === "ink" ? d[i + 3] > 20 : (Math.abs(d[i] - 255) + Math.abs(d[i + 1] - 253) + Math.abs(d[i + 2] - 248) > 20);
    if (on) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return { n, w: x1 - x0 + 1, h: y1 - y0 + 1, x0, y0, x1, y1, dpr };
}, [kind, firstBlock]);
const sheetInk = (page) => page.evaluate(() => [...document.querySelectorAll("#writingSheet .ws-ink")].reduce((a, c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) a++; return a; }, 0));
const stageBox = (page) => page.evaluate(() => { const r = document.querySelector("#writingSheet .wp .wp-scroll").getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
async function stroke(page, pts) {
  await page.mouse.move(pts[0][0], pts[0][1]);
  await page.mouse.down();
  for (const p of pts.slice(1)) await page.mouse.move(p[0], p[1], { steps: 6 });
  await page.mouse.up();
}
const wp = (page, sel) => page.click(`#writingSheet .wp ${sel}`);

async function popFromWord(page, n, loc) {
  await page.click('#writingSheet [data-ws="popout"]');
  let pt = await wordPoint(page, n, loc);
  if (pt.y > page.viewportSize().height - 30) {
    const dy = pt.y - 200;
    const done = await page.evaluate((dy) => { let e = document.querySelector("#writingSheet .ws-page"); while (e && !(e.scrollHeight > e.clientHeight + 5 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; const sc = e || document.scrollingElement; const t = sc.scrollTop; sc.scrollTop += dy; return sc.scrollTop - t; }, dy);
    await page.waitForTimeout(200);
    pt = { x: pt.x, y: pt.y - done };
  }
  await page.mouse.click(pt.x, pt.y);
  await page.waitForFunction(() => { const s = document.querySelector("#writingSheet .wp [data-wp-stage]"); return s && s.dataset.fs; }, null, { timeout: 8000 });
  await page.waitForTimeout(300);
}


// ---- larger-text audit of the pop-out
const sizes = [16, 20, 24];
const views = [[320, 640], [390, 800], [430, 900], [768, 1024], [1280, 800]];
const OUT = process.env.OUT || "/tmp/wp-larger";
fs.mkdirSync(OUT, { recursive: true });
for (const [width, height] of views) for (const px of sizes) {
  const tag = `[${width}x${height} text ${px}px]`;
  const { ctx, page } = await start({ lang: "en", width, height });
  await page.addStyleTag({ content: `html{font-size:${px}px !important}` });
  await pickSurah1(page);
  await popFromWord(page, 1, "1:2:1");
  await page.waitForTimeout(300);
  const m = await page.evaluate(() => {
    const win = document.querySelector("#writingSheet .wp-win").getBoundingClientRect();
    const out = { inside: [], cut: [], small: [], covered: [], overlap: [] };
    const rs = [...document.querySelectorAll("#writingSheet .wp-bar button, #writingSheet .wp-bar select")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => ({ e, r: e.getBoundingClientRect(), n: e.dataset.wp || e.dataset.wpMode || e.textContent.trim().slice(0, 10) }));
    for (const { e, r, n } of rs) {
      if (e.scrollWidth > e.clientWidth + 1) out.cut.push(n);
      if (r.height < 39.5 || r.width < 39.5) out.small.push(`${n} ${Math.round(r.width)}x${Math.round(r.height)}`);
      if (r.right > Math.min(win.right, innerWidth) + 1 || r.left < Math.max(win.left, 0) - 1 || r.bottom > innerHeight + 1) out.inside.push(n);
      const hit = document.elementFromPoint(Math.min(innerWidth - 1, r.left + r.width / 2), r.top + r.height / 2);
      if (hit && hit !== e && !e.contains(hit)) out.covered.push(n);
    }
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i].r, b = rs[j].r;
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.overlap.push(`${rs[i].n}|${rs[j].n}`);
    }
    out.paperH = Math.round(document.querySelector("#writingSheet .wp .wp-scroll").getBoundingClientRect().height);
    out.count = rs.length;
    return out;
  });
  check(`${tag} (a) every bar control is inside the window and screen (and there are controls to measure)`, m.count >= 8 && m.inside.length === 0, JSON.stringify(m));
  check(`${tag} (b) 40px targets`, m.small.length === 0, JSON.stringify(m.small));
  check(`${tag} (c) no label cut, no control covered, no overlap`, m.cut.length === 0 && m.covered.length === 0 && m.overlap.length === 0, JSON.stringify(m));
  check(`${tag} (d) the paper keeps height >= 200px`, m.paperH >= 200, String(m.paperH));
  await page.screenshot({ path: `${OUT}/wp-${width}x${height}-${px}.png` });
  await ctx.close();
}
await browser.close();
if (MUTATE && !mutApplied) { console.log("FAIL mutation text not found"); process.exit(1); }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
