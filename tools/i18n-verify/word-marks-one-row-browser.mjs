// MSA · QR J150 (the Owner, 20 Dec 2026, a phone screenshot: "Fit the 6 marking the word tabs in one row"). The Owner's phone showed
// Already Known · Learned Easy · Little Hard · Hard · Very Hard on one line and Learn Now alone on a second. Measured cause: a phone whose
// TEXT is made larger (Android's text size raises the page's base font) made each 3rem column wider, so six no longer fitted (5 + 1 at
// 390px with 20px text). Fix: under 560px the six are always six equal columns, and their type is capped by the screen width.
// Checks, at 320/360/390/412px, in English and Bangla, at ordinary (16px) and larger (20px, 24px) text:
//   (a) all six buttons share ONE row;  (b) each is at least 40px tall;  (c) no letter of a name or its small line lies outside its button;
//   (d) at ordinary text the name's size is exactly what it was before (11.2px from 360px up, 9.6px at 320px).
// The pairing: the same width with ordinary text passes both with and without the fix (the allow); only the larger text, one fact
// changed, needs it (the denial).  Run from the repo root, serve.js on :8080. --mutate=NAME must make the suite FAIL by name:
//   nogrid  the six-column rule is gone   -> (a) at larger text
//   nocap   the width cap on the type is gone -> (c) (the larger type spills out of its button)
//   nosubcap the small line (<small class="we-sub">) is uncapped and large -> (c): the small line is measured too (Codex P2 on #2041)
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${String(detail).slice(0, 300)}`); }
};
const HTML = "app/quranrevival.html";
const MUT = {
  nogrid: [".quran-word-card [data-word-marks-row] .we-buttons { grid-template-columns: repeat(6, minmax(0, 1fr)); }", ""],
  nocap: ["font-size: min(0.7rem, 3.12vw);", "font-size: 0.7rem;"],
  // Codex P2 on #2041: the small line is a <small class="we-sub">, so (c) measures it too; with its cap gone it must spill at larger text.
  nosubcap: [".we-sub { font-size: min(0.56rem, 2.2vw); }", ".we-sub { font-size: 0.9rem; }"],
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const ev = (p, f, a) => p.evaluate(f, a);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function openCard(lang, width) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 860 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [a, b] = MUT[MUTATE];
    await ctx.route(`**/${HTML}*`, async (r) => {
      const src = fs.readFileSync(HTML, "utf8");
      if (!src.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`);
      await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) });
    });
  }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await ev(page, () => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.waitForTimeout(1200);
  if (!(await ev(page, () => !document.getElementById("readView").hidden))) {
    if (!(await ev(page, () => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(200); }
    await page.click("#tabReadBtn");
    await page.waitForFunction(() => !document.getElementById("readView").hidden && document.getElementById("ayahPanels").textContent.trim().length > 20, null, { timeout: 8000 });
  }
  await ev(page, () => { const el = document.getElementById("ayahSelect"); el.value = "1"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(700);
  await ev(page, () => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForTimeout(500);
  const occ = "quran-word-occurrence:v1:1:1:1";
  await page.waitForFunction((i) => document.querySelector(`#readView [data-word-occurrence="${i}"]`), occ, { timeout: 8000 });
  await ev(page, (i) => document.querySelector(`#readView [data-word-occurrence="${i}"]`).click(), occ);
  await page.waitForSelector(".quran-word-card [data-word-marks-row]", { timeout: 8000 });
  return { ctx, page };
}
const measure = (page) => ev(page, () => {
  const bs = [...document.querySelectorAll(".quran-word-card [data-word-mark]")].filter((b) => b.getBoundingClientRect().width > 0);
  return bs.map((b) => {
    const cr = b.getBoundingClientRect();
    const out = [...b.querySelectorAll("span, small")].some((s) => { const r = document.createRange(); r.selectNodeContents(s); return [...r.getClientRects()].some((q) => q.width > 0 && (q.left < cr.left - 0.5 || q.right > cr.right + 0.5)); });
    return { id: b.dataset.wordMark, top: Math.round(cr.top), h: Math.round(cr.height), w: Math.round(cr.width), out, fs: parseFloat(getComputedStyle(b).fontSize) };
  });
});

for (const lang of ["en", "bn"]) for (const width of [320, 360, 390, 412]) {
  let ctx;
  try {
    ({ ctx } = await openCard(lang, width).then((o) => (ctx = o.ctx, o)).then(async ({ ctx: c, page }) => {
      for (const root of [16, 20, 24]) {
        if (root === 24 && width !== 390) continue;
        const tag = `[${lang} ${width}px, text ${root}px]`;
        await ev(page, (f) => { document.documentElement.style.fontSize = f + "px"; }, root);
        await page.waitForTimeout(300);
        const m = await measure(page);
        check(`${tag} (a) the six buttons share one row`, m.length === 6 && new Set(m.map((x) => x.top)).size === 1, JSON.stringify(m.map((x) => [x.id, x.top])));
        check(`${tag} (b) every button is at least 40px tall`, m.length === 6 && m.every((x) => x.h >= 40), JSON.stringify(m.map((x) => x.h)));
        check(`${tag} (c) no name or small line spills out of its button`, m.length === 6 && m.every((x) => !x.out), JSON.stringify(m.filter((x) => x.out).map((x) => [x.id, x.w, x.fs])));
        if (root === 16) check(`${tag} (d) ordinary text keeps its size`, m.length === 6 && m.every((x) => Math.abs(x.fs - (width < 360 ? 9.6 : 11.2)) < 0.05), JSON.stringify(m.map((x) => x.fs)));
      }
      return { ctx: c };
    }));
  } catch (e) { check(`[${lang} ${width}px] the run finished`, false, e.message); }
  await ctx?.close().catch(() => {});
}
await browser.close();
console.log(`\nword-marks-one-row-browser${MUTATE ? ` --mutate=${MUTATE}` : ""}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
