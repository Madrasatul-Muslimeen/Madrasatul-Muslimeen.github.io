// The Owner, 5 Dec 2026: (2) the Approach walk's header lets the reader choose the Approach AND the Unit again; (4) Word by Word on a Range/Surah first asks WHICH āyah;
// (5) step 2 "Learn each word's meaning" opens the real Word Card with a way back to the walk; (3) the Choose-a-Unit fields sit in ONE row on a tablet/computer.
// Updated in place for PCF MSA J198 (the one Approach Card replaced the walk sheet): the pull-downs sit behind the card's unit button,
// the āyah chooser sits in the card's tools, and the Word Card button is in the same place for every step.
// Run from the repository root:  node tools/i18n-verify/approach-walk-choice-browser.mjs [--mutate=NAME]
//   --mutate=nopickers   no Approach/Unit pull-downs in the header   -> A FAILS
//   --mutate=noaskayah   a Range goes straight to the question        -> B FAILS
//   --mutate=nowordcard  the step has no Word Card button             -> C FAILS
//   --mutate=norow       the unit fields stack again on a tablet      -> D FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const PG = "app/quranrevival.html", MODF = "app/js/approach-tools.js", CARD = "app/js/approach-card.js";
const MUT = {
  nopickers: [CARD, '<div class="ac-units" data-ac-units>', '<div class="ac-units" style="display:none" data-x="'],
  noaskayah: [CARD, '} else if (choose) {', '} else if (false) {'],
  nowordcard: [PG, 'if (family.wordCard && ay?.words?.length) tools.push(', 'if (false) tools.push('],
  norow: [PG, '#wbPanelUnit { flex-direction: row; flex-wrap: wrap;', '#wbPanelUnit { flex-direction: column; flex-wrap: wrap;'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const fixtureAlias = (src) => { const a = 'approach_01: "recite",'; if (src.split(a).length !== 2) throw new Error("alias anchor"); return src.replace(a, `memorise: "wbw", ${a}`); };
for (const [width] of [[1024], [390]]) {
  const tag = `[${width}]`;
  const ctx = await newContext(browser, { banner: false, appLang: "en", viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  const [mf, ma, mb] = MUTATE ? MUT[MUTATE] : [];
  const serve = (path) => ctx.route(`**/${path}*`, async (r) => {
    let src = fs.readFileSync(path, "utf8");
    if (path === MODF) src = fixtureAlias(src);
    if (path === mf) { if (src.split(ma).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); src = src.replace(ma, mb); }
    await r.fulfill({ status: 200, contentType: path.endsWith(".html") ? "text/html; charset=utf-8" : "application/javascript", body: src });
  });
  await serve(MODF);
  if (mf && mf !== MODF) await serve(mf);
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'));
  await page.waitForTimeout(800);
  // D: the unit fields in one row (a tablet and up) -- open the Choose a Unit panel on a Range.
  await page.evaluate(() => { const s = document.getElementById("unitTypeSelect"); s.value = "range"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(400);
  if (width >= 600) {
    await page.click("#wbUnit"); await page.waitForTimeout(500);
    await page.evaluate(() => { const s = document.getElementById("wheelUnitTypeSelect"); if (s) { s.value = "range"; s.dispatchEvent(new Event("change", { bubbles: true })); } });
    await page.waitForTimeout(500);
    const rows = await page.evaluate(() => {
      const ids = ["wheelUnitTypeSelect", "wheelUnitSurahSelect", "wheelUnitFromSelect", "wheelUnitToSelect"].map((i) => document.getElementById(i));
      const tops = ids.filter((e) => e && e.getBoundingClientRect().width > 0).map((e) => Math.round(e.getBoundingClientRect().top));
      return { tops, scrollX: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    check(`D ${tag}: Study Unit, Surah, From and To sit on ONE row, no sideways scroll`, rows.tops.length === 4 && Math.max(...rows.tops) - Math.min(...rows.tops) <= 6 && !rows.scrollX, JSON.stringify(rows));
    await page.click("#wbUnit"); await page.waitForTimeout(300);
  }
  const C = '[data-approach-card]:not(.ac-flow)';
  const press = async (sel) => { await page.evaluate((s) => document.querySelector(s)?.click(), `${C} ${sel}`); await page.waitForTimeout(350); };
  await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await page.waitForTimeout(700);
  await press('[data-ac-panel="action"][aria-expanded="false"]'); // the Owner, 1 Jan 2027: the tools are under Action
  const txt = () => page.evaluate((C) => { const h = document.querySelector(C); return h && h.style.display !== "none" ? h.innerText : ""; }, C);
  // The Owner, 1 Jan 2027: the steps sit in a closed block at the bottom, so innerText no longer holds them; read the block itself.
  const steps = () => page.evaluate((C) => document.querySelector(`${C} [data-ac-fold="about"]`)?.textContent ?? "", C);
  await press('[data-ac-act="units"]');
  const pickers = await page.evaluate((C) => { const h = document.querySelector(C); const a = h.querySelector("[data-ac-select]"), u = h.querySelector('[data-ac-src="unitTypeSelect"]'); const vis = (e) => !!e && e.getBoundingClientRect().height > 0; return { a: vis(a), u: vis(u), au: u?.value, ao: a?.options.length }; }, C);
  check(`A ${tag}: the card has an Approach pull-down, and the unit button opens a Unit pull-down`, pickers.a && pickers.u && pickers.ao >= 1, JSON.stringify(pickers));
  const hasChooser = () => page.evaluate((C) => !!document.querySelector(`${C} [data-ac-ayah]`), C);
  check(`B ${tag}: Word by Word on a Range asks WHICH āyah (a chooser in the card)`, (await hasChooser()) && /choose an āyah|which āyah/i.test(await txt()), (await txt()).slice(0, 200));
  await page.evaluate((C) => { const s = document.querySelector(`${C} [data-ac-ayah]`); if (s) s.value = s.options[Math.min(1, s.options.length - 1)].value; }, C);
  await press('[data-ac-act="pickayah"]');
  const after = await page.evaluate((C) => ({ chooser: !!document.querySelector(`${C} [data-ac-ayah]`), unit: document.getElementById("unitTypeSelect").value, label: document.querySelector(`${C} [data-ac-unit]`)?.textContent }), C);
  check(`B ${tag}: choosing an āyah makes the unit that one āyah, with no chooser left`, !after.chooser && after.unit === "ayah" && /, Ayah 1\b|, Ayah 2\b/.test(after.label), JSON.stringify(after));
  const btn = await page.evaluate((C) => !!document.querySelector(`${C} [data-ac-act="wordcard"]`), C);
  check(`C ${tag}: the card offers "Open the Word Card"`, btn && /Learn each word/.test(await steps()));
  await press('[data-ac-act="wordcard"]'); await page.waitForTimeout(800);
  const wc = await page.evaluate((C) => ({ cardGone: document.querySelector(C)?.style.display === "none", word: !!document.querySelector("[data-word-card-close]"), back: [...document.querySelectorAll("button, a")].some((b) => /Back to the Approach Card/.test(b.textContent) && b.getBoundingClientRect().height > 0) }), C);
  check(`C ${tag}: the real Word Card opens, with a visible "Back to the Approach Card"`, wc.cardGone && wc.word && wc.back, JSON.stringify(wc));
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Back to the Approach Card/.test(b.textContent) && b.getBoundingClientRect().height > 0)?.click()); await page.waitForTimeout(500);
  check(`C ${tag}: the way back returns to the card, the Word Card closed`, (await txt()).length > 0 && /Learn each word/.test(await steps()) && !(await page.evaluate(() => !!document.querySelector("[data-word-card-close]") && document.querySelector("[data-word-card-close]").getBoundingClientRect().height > 0)));
  await page.close();
}
await browser.close();
console.log(`\n==== Approach walk choices (5 Dec): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
