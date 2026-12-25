// The Owner, 5 Dec 2026: (2) the Approach walk's header lets the reader choose the Approach AND the Unit again; (4) Word by Word on a Range/Surah first asks WHICH āyah;
// (5) step 2 "Learn each word's meaning" opens the real Word Card with a way back to the walk; (3) the Choose-a-Unit fields sit in ONE row on a tablet/computer.
// Run from the repository root:  node tools/i18n-verify/approach-walk-choice-browser.mjs [--mutate=NAME]
//   --mutate=nopickers   no Approach/Unit pull-downs in the header   -> A FAILS
//   --mutate=noaskayah   a Range goes straight to the question        -> B FAILS
//   --mutate=nowordcard  the step has no Word Card button             -> C FAILS
//   --mutate=norow       the unit fields stack again on a tablet      -> D FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const PG = "app/quranrevival.html", MODF = "app/js/approach-walk.js";
const MUT = {
  // Updated in place (QR B5, 13 Dec 2026): the pickers are now the title itself (Approach) and the Unit row where the chip was; hide the row.
  nopickers: [PG, '<div class="aw-unitpick" data-aw-unitpick>', '<div class="aw-unitpick" style="display:none" data-x="'],
  // Updated in place (PCF MSA J167, 25 Dec 2026): the āyah-choice test now also skips a page already being studied whole.
  noaskayah: [PG, 'if (!pageStudy && walkNeedsAyahChoice(walk, info.unitType)) {', 'if (false) {'],
  nowordcard: [PG, '${way.opensWordCard && ay?.words?.length ?', '${false ?'],
  norow: [PG, '#wbPanelUnit { flex-direction: row; flex-wrap: wrap;', '#wbPanelUnit { flex-direction: column; flex-wrap: wrap;'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const fixtureAlias = (src) => { const a = "export function walkFor(approachId) {"; if (src.split(a).length !== 2) throw new Error("alias anchor"); return src.replace(a, `${a}\n  if (approachId === "memorise") approachId = "approach_04";`); };
for (const [width] of [[1024], [390]]) {
  const tag = `[${width}]`;
  const ctx = await newContext(browser, { banner: false, appLang: "en", viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.route(`**/${MODF}*`, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: fixtureAlias(fs.readFileSync(MODF, "utf8")) }));
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "application/javascript", body: src.split(a).join(b) }); }); }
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
  const press = async (sel) => { await page.evaluate((s) => document.querySelector(`#approachWalkHost ${s}`)?.click(), sel); await page.waitForTimeout(250); };
  await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await page.waitForTimeout(600);
  const txt = () => page.evaluate(() => document.querySelector("#approachWalkHost .aw-sheet")?.innerText ?? "");
  const pickers = await page.evaluate(() => { const h = document.getElementById("approachWalkHost"); const a = h.querySelector("[data-aw-approach]"), u = h.querySelector('[data-aw-src="unitTypeSelect"]'); const vis = (e) => !!e && e.getBoundingClientRect().height > 0; return { a: vis(a), u: vis(u), au: u?.value, ao: a?.options.length }; });
  check(`A ${tag}: the walk header has an Approach pull-down and a Unit pull-down`, pickers.a && pickers.u && pickers.ao >= 1, JSON.stringify(pickers));
  check(`B ${tag}: Word by Word on a Range first asks WHICH āyah (a choose-āyah screen, not the question)`, /choose an āyah/i.test(await txt()) && !/Do I know what each word/.test(await txt()), (await txt()).slice(0, 200));
  await page.evaluate(() => { const s = document.querySelector("#approachWalkHost [data-aw-ayah]"); if (s) s.value = s.options[Math.min(1, s.options.length - 1)].value; });
  await press('[data-aw="pickayah"]');
  check(`B ${tag}: choosing an āyah goes to the question on that one āyah`, /Do I know what each word/.test(await txt()) && (await page.evaluate(() => !!document.querySelector('#approachWalkHost [data-aw-src="ayahSelect"]'))) /* B5: the Unit row now shows the Ayah pull-down where the "Ayah N" chip was */, (await txt()).slice(0, 200));
  await press('[data-aw="next"]'); await press('[data-aw="next"]');
  const btn = await page.evaluate(() => !!document.querySelector('#approachWalkHost [data-aw="wordcard"]'));
  check(`C ${tag}: step 2 offers "Open the Word Card"`, btn && /Learn each word/.test(await txt()));
  await press('[data-aw="wordcard"]'); await page.waitForTimeout(800);
  const wc = await page.evaluate(() => ({ walkGone: !document.querySelector("#approachWalkHost .aw-sheet"), card: !!document.querySelector("[data-word-card-close]"), back: [...document.querySelectorAll("button, a")].some((b) => /Back to the walk/.test(b.textContent) && b.getBoundingClientRect().height > 0) }));
  check(`C ${tag}: the real Word Card opens, with a visible "Back to the walk"`, wc.walkGone && wc.card && wc.back, JSON.stringify(wc));
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Back to the walk/.test(b.textContent) && b.getBoundingClientRect().height > 0)?.click()); await page.waitForTimeout(500);
  check(`C ${tag}: "Back to the walk" returns to the same step, card closed`, /Learn each word/.test(await txt()) && !(await page.evaluate(() => !!document.querySelector("[data-word-card-close]") && document.querySelector("[data-word-card-close]").getBoundingClientRect().height > 0)));
  await page.close();
}
await browser.close();
console.log(`\n==== Approach walk choices (5 Dec): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
