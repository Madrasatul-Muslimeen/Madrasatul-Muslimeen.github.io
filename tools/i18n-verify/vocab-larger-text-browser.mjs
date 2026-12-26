// J190: at larger text on a narrow phone, the Learn / Practise window (#vocabSheet) pushed ✕ off the screen in every mode
// (the title, ⛶, – and ✕ did not fit one row). Run from the repo root with `node serve.js` on :8080.
// Mutations: --mutate=<name> (--prove lists them).
import { chromium, newContext, openPage } from "./harness.mjs";
import { readFileSync } from "node:fs";

const MUTATIONS = {
  nowrap: ["#vocabSheet .vo-head { flex-wrap: wrap;", "#vocabSheet .vo-head { flex-wrap: nowrap;"],
  title: ["#vocabSheet .vo-title { order: 9; flex: 1 0 100%;", "#vocabSheet .vo-title { flex: 0 1 auto;"],
  backword: ["#vocabSheet .vo-back-w { display: none; }", ""],
  normal: ["@container vocab (max-width: 18em)", "@container vocab (max-width: 30em)"],
};
if (process.argv.includes("--prove")) { console.log(Object.keys(MUTATIONS).join(" ")); process.exit(0); }
const mutate = (process.argv.find((a) => a.startsWith("--mutate=")) || "").split("=")[1];
if (mutate && !MUTATIONS[mutate]) { console.error(`unknown mutation ${mutate}`); process.exit(2); }

let pass = 0, fail = 0;
const check = (name, ok, extra = "") => { if (ok) pass++; else fail++; console.log(`  ${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` — ${extra}`}`); };
const browser = await chromium.launch();

for (const [vw, vh] of [[320, 640], [390, 844], [844, 390]]) for (const lang of ["en", "bn"]) for (const fs of [16, 24]) {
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
  await page.evaluate(() => document.querySelector('[data-ln-blk-toggle="grid"]').click());
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector("#learnNextSheet [data-ln-tile='25']").click());
  await page.waitForTimeout(700);
  await page.evaluate(() => document.querySelector("#learnNextSheet [data-ln-vocab='learn']").click());
  await page.waitForSelector("#vocabSheet:not([hidden]) .vo-lw", { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  const measure = () => page.evaluate(() => {
    const s = document.getElementById("vocabSheet"), h = s.querySelector(".vo-head"), r = (e) => e.getBoundingClientRect(), mid = (e) => (r(e).top + r(e).bottom) / 2;
    const back = h.querySelector(".vo-back"), close = h.querySelector(".vo-close"), title = h.querySelector(".vo-title"), word = h.querySelector(".vo-back-w");
    return {
      offScreen: [...h.querySelectorAll("button, h2")].filter((e) => e.checkVisibility() && (r(e).right > r(s).right + 0.5 || r(e).left < r(s).left - 0.5)).map((e) => e.className),
      closeInFirstRow: Math.abs(mid(back) - mid(close)) < 8,
      back44: r(back).height <= 60 && r(back).width >= 44, backName: back.getAttribute("aria-label"),
      wordShown: word.checkVisibility(), titleBeside: Math.abs(mid(title) - mid(back)) < 8,
    };
  });
  const states = [["learn", await measure()]];
  await page.evaluate(() => document.querySelector("#vocabSheet .vo-back").click());
  await page.waitForSelector("#vocabSheet [data-vo='start']");
  states.push(["menu", await measure()]);
  for (const kind of ["flashcard", "test"]) {
    await page.evaluate((k) => document.querySelector(`#vocabSheet [data-vo='start'][data-kind='${k}']`).click(), kind);
    await page.waitForSelector("#vocabSheet .vo-card");
    states.push([kind, await measure()]);
    await page.evaluate(() => document.querySelector("#vocabSheet .vo-back").click());
    await page.waitForSelector("#vocabSheet [data-vo='start']");
  }
  for (const [name, m] of states) {
    const at = `[${lang} ${vw}x${vh} text ${fs}px ${name}]`;
    check(`${at} nothing in the title row is off screen`, m.offScreen.length === 0, JSON.stringify(m));
    check(`${at} ✕ is in the first row, and Back is one 44px button with a name`, m.closeInFirstRow && m.back44 && !!m.backName, JSON.stringify(m));
    if (fs === 16 && vw >= 390) check(`${at} at normal text nothing changes: Back says its word, the title is beside it`, m.wordShown && m.titleBeside, JSON.stringify(m));
  }
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
