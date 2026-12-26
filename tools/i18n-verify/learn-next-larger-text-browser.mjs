// J189: Learn next at larger text on a narrow phone split words into letters (the step tabs showed "Wb / W",
// "Roo / t"), the About / Vocabulary / Coverage switches ran into each other, ✕ dropped out of the title row and
// the word list squeezed the meaning into a few letters' width.
// Run from the repo root with `node serve.js` on :8080. Mutations: --mutate=<name> (--prove lists them).
import { chromium, newContext, openPage } from "./harness.mjs";
import { readFileSync } from "node:fs";

const MUTATIONS = {
  tabs: [".ln-levels { display: flex; flex-wrap: wrap; gap: 0.3rem;", ".ln-levels { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.3rem;"],
  switches: ["display: flex; flex-wrap: wrap; align-items: stretch; gap: 0.25rem;", "display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); align-items: stretch; gap: 0.25rem;"],
  close: ["min-height: 44px; padding: 0; margin-inline-start: auto;", "min-height: 44px; margin-inline-start: auto;"],
  rows: ["@container lnbody (max-width: 14em)", "@container lnbody (max-width: 1em)"],
};
if (process.argv.includes("--prove")) { console.log(Object.keys(MUTATIONS).join(" ")); process.exit(0); }
const mutate = (process.argv.find((a) => a.startsWith("--mutate=")) || "").split("=")[1];
if (mutate && !MUTATIONS[mutate]) { console.error(`unknown mutation ${mutate}`); process.exit(2); }

let pass = 0, fail = 0;
const check = (name, ok, extra = "") => { if (ok) pass++; else fail++; console.log(`  ${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` — ${extra}`}`); };
const browser = await chromium.launch();

for (const [vw, vh] of [[320, 640], [390, 844], [844, 390]]) for (const lang of ["en", "bn"]) for (const fs of [16, 24]) {
  const at = `[${lang} ${vw}x${vh} text ${fs}px]`;
  const ctx = await newContext(browser, { viewport: { width: vw, height: vh }, appLang: lang, accountLang: lang });
  if (mutate) await ctx.route("**/app/quranrevival.html*", async (route) => {
    const src = readFileSync("app/quranrevival.html", "utf8");
    const [from, to] = MUTATIONS[mutate];
    if (!src.includes(from)) throw new Error("mutation text not found");
    await route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(from).join(to) });
  });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.addStyleTag({ content: `html{font-size:${fs}px!important}` });
  await page.evaluate(() => document.getElementById("tabVocabularyBtn").click());
  await page.waitForSelector("#learnNextSheet:not([hidden]) [data-ln-row]", { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  const m = await page.evaluate(() => {
    const sheet = document.getElementById("learnNextSheet"), body = sheet.querySelector(".ln-body");
    const split = [];
    const walk = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(), k = 0; n && k < 1500; n = walk.nextNode(), k++) {
      const p = n.parentElement;
      // the levels, the switches and the first rows of the list (words with a hyphen or a slash may break there)
      if (!p.closest(".ln-levels, .ln-blk-row, [data-ln-row]") || !p.checkVisibility()) continue;
      for (const w of n.textContent.matchAll(/\S+/g)) {
        if (/[-–/·]/.test(w[0])) continue;
        const r = document.createRange(); r.setStart(n, w.index); r.setEnd(n, w.index + w[0].length);
        if (new Set([...r.getClientRects()].filter((c) => c.width > 0.5).map((c) => Math.round(c.top / 10))).size > 1) split.push(w[0]);
      }
    }
    const rect = (e) => e.getBoundingClientRect(), mid = (e) => (rect(e).top + rect(e).bottom) / 2;
    const back = sheet.querySelector(".ln-head .ln-back"), close = sheet.querySelector(".ln-head .ln-close");
    const row = sheet.querySelector("[data-ln-row]");
    const spill = [...sheet.querySelectorAll(".ln-blk-title, .ln-level")].filter((e) => {
      const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(), b = rect(e.closest("button"));
      return t.left < b.left - 0.5 || t.right > b.right + 0.5;
    }).map((e) => e.textContent.trim());
    return {
      spill,
      split: [...new Set(split)].slice(0, 6),
      sideways: body.scrollWidth - body.clientWidth,
      closeInTitleRow: Math.abs(mid(close) - mid(back)) < 8,
      closeW: rect(close).width, closeH: rect(close).height, closeRight: rect(close).right, W: innerWidth,
      levelRows: new Set([...sheet.querySelectorAll(".ln-level")].map((e) => Math.round(rect(e).top))).size,
      switchRows: new Set([...sheet.querySelectorAll(".ln-blk-head")].map((e) => Math.round(rect(e).top))).size,
      countBeside: rect(row.querySelector(".ln-count")).top < rect(row.querySelector(".ln-mean")).top,
    };
  });
  check(`${at} no word is split over two lines (tabs, switches, word rows)`, m.split.length === 0, JSON.stringify(m));
  check(`${at} every tab and switch name stays inside its own button`, m.spill.length === 0, JSON.stringify(m));
  check(`${at} the sheet does not scroll sideways`, m.sideways <= 0, JSON.stringify(m));
  check(`${at} ✕ stays in the title row, on screen, 40px`, m.closeInTitleRow && m.closeRight <= m.W && m.closeW >= 40 && m.closeH >= 40, JSON.stringify(m));
  if (fs === 16) check(`${at} at normal text: one row of step tabs, one of switches, the count beside the word`, m.levelRows === 1 && m.switchRows === 1 && m.countBeside, JSON.stringify(m));
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
