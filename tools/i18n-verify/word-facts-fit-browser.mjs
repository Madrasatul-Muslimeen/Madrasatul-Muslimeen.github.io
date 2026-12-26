// J188: the Word card's WbW facts (Root / Dictionary word / Form) split words in two on a narrow phone at larger
// text (the Arabic form فَعَلَ showed as فَعَ / لَ). A box now takes its own line only when its word does not fit.
// Run from the repo root with `node serve.js` on :8080. Mutations: --mutate=grid|breakany (--prove lists them).
import { chromium, newContext, openPage } from "./harness.mjs";
import { readFileSync } from "node:fs";

const MUTATIONS = {
  grid: [".word-card-facts { display: flex; flex-wrap: wrap; gap: 0.5rem;", ".word-card-facts { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 0.5rem;"],
  breakany: ["padding: 0.45rem 0.6rem; overflow-wrap: break-word; }", "padding: 0.45rem 0.6rem; min-width: 0; overflow-wrap: anywhere; }"],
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
  const reach = await page.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0);
  if (!reach) await page.click("#tabStudyBtn");
  await page.click("#tabReadBtn");
  await page.evaluate(() => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForSelector("[data-word-occurrence]");
  await page.addStyleTag({ content: `html{font-size:${fs}px!important}` });
  await page.locator("[data-word-occurrence]").first().evaluate((e) => e.click());
  await page.waitForSelector(".quran-word-card [data-word-card-facts] .word-card-fact-sub", { timeout: 10000 });
  await page.evaluate(() => document.fonts.ready);
  // the first word's own form (فَعَلَ), then the longest of the ten forms (Form X) put into the same box
  for (const [which, form] of [["this word's form", null], ["the longest form (X)", "اِسْتَفْعَلَ"]]) {
    if (form) await page.evaluate((f) => { document.querySelector(".quran-word-card .word-card-fact-sub").textContent = f; }, form);
    await page.waitForTimeout(200);
    const m = await page.evaluate(() => {
      const wrap = document.querySelector(".quran-word-card [data-word-card-facts]"), W = wrap.getBoundingClientRect();
      const split = [];
      const walk = document.createTreeWalker(wrap, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        for (const w of n.textContent.matchAll(/\S+/g)) {
          const r = document.createRange(); r.setStart(n, w.index); r.setEnd(n, w.index + w[0].length);
          const tops = new Set([...r.getClientRects()].filter((c) => c.width > 0.5).map((c) => Math.round(c.top / 8)));
          if (tops.size > 1) split.push(w[0]);
        }
      }
      const boxes = [...wrap.children].map((c) => c.getBoundingClientRect());
      const out = [...wrap.querySelectorAll("small, b, span")].filter((e) => { const r = e.getBoundingClientRect(), p = e.closest(".word-card-fact").getBoundingClientRect(); return r.right > p.right + 1 || r.left < p.left - 1; }).map((e) => e.textContent);
      return { split, out, n: boxes.length, inside: boxes.every((b) => b.left >= W.left - 1 && b.right <= W.right + 1), tops: boxes.map((b) => Math.round(b.top)), widths: boxes.map((b) => Math.round(b.width)) };
    });
    check(`${at} ${which}: no word is split over two lines`, m.split.length === 0, JSON.stringify(m));
    check(`${at} ${which}: every box and its words stay inside`, m.inside && m.out.length === 0, JSON.stringify(m));
    if (!form && fs === 16) check(`${at} at normal text the three boxes are one row of equal width`, m.n === 3 && new Set(m.tops).size === 1 && Math.max(...m.widths) - Math.min(...m.widths) <= 2, JSON.stringify(m));
  }
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
