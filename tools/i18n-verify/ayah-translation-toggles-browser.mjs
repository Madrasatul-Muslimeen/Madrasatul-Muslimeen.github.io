// The Owner, 1 Dec 2026 ("Translation: Bar menu: global. Ayah menu: Ayah only. Toggle: Ayah only."): English / Bangla on-off tiles in BOTH ⋮ menus, and a tiny
// switch beside each āyah's number. The bar's ⋮ is global (it flips the Study-options tick, every āyah follows); an āyah's own ⋮ tiles and the tiny switch change
// THAT ĀYAH ONLY (held for the visit, not saved); a global change clears the one-āyah choices. Run from the repository root with serve.js on :8080:
//   node tools/i18n-verify/ayah-translation-toggles-browser.mjs [--mutate=NAME]
//   noover    an āyah's own choice is ignored when drawing                -> the one-āyah checks FAIL
//   barlocal  the bar's tiles change one āyah, not every āyah             -> "the bar's tile is global" FAILS
//   leaky     the tiny switch also changes the global tick                -> "the global tick is untouched" FAILS
//   noclear   a global change leaves the one-āyah choices in place        -> "a global change clears" FAILS
//   smalltap  the tiny switch's hit area is 20px                          -> the tap-target check FAILS
//   noswitch  no tiny switch beside the number in the single-āyah view     -> the switch checks FAIL
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const PAGE = "app/quranrevival.html";
const MUT = {
  noover: [PAGE, "      if (!ayahTrOverride.has(`${surah}:${ayah}`)) return translationLangs();", "      return translationLangs();"],
  barlocal: [PAGE, 'if (wrap.closest("#readQuickMenuSlot")) {\n            // the Reading View', 'if (false) {\n            // the Reading View'],
  leaky: [PAGE, "      ayahTrOverride.set(`${surah}:${ayah}`, on ? { en: false, bn: false }", "      if (on) { trEnToggle.checked = false; trEnToggle.dispatchEvent(new Event('change')); }\n      ayahTrOverride.set(`${surah}:${ayah}`, on ? { en: false, bn: false }"],
  noclear: [PAGE, "      ayahTrOverride.clear(); // a global change", "      // a global change"],
  smalltap: [PAGE, "width: 40px; height: 40px; margin: 0 0.1rem; padding: 0; border: 0;", "width: 20px; height: 20px; margin: 0 0.1rem; padding: 0; border: 0;"],
  noswitch: [PAGE, "ayahStripeHtml(currentSurahNum, currentAyahNum) + trSwitchHtml(currentSurahNum, currentAyahNum));", "ayahStripeHtml(currentSurahNum, currentAyahNum));"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [lang, width] of [["en", 390], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}]`;
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: width >= 768 ? 900 : 780 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await ctx.route("**/app/quranrevival.html*", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) })); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  if (!(await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; }))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(700);
  const goAyah = async (n) => { await page.evaluate((n) => { const s = document.getElementById("ayahSelect"); s.value = String(n); s.dispatchEvent(new Event("change", { bubbles: true })); }, n); await page.waitForTimeout(600); };
  const shown = () => page.evaluate(() => ({ tr: document.querySelectorAll("#ayahPanels .ayah-translation:not(.ayah-translation-bn)").length, glob: document.getElementById("trEnToggle").checked }));
  const sw = (key) => page.evaluate((k) => { const b = document.querySelector(`[data-tr-switch="${k}"]`); if (!b) return null; const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { w: r.width, h: r.height, on: b.getAttribute("aria-checked") === "true", hit: !!hit && (hit === b || b.contains(hit)), label: b.getAttribute("aria-label") }; }, key);
  const barTile = async (l) => { await page.evaluate(() => document.querySelector("#readQuickMenuSlot .ayah-quick-btn")?.click()); await page.waitForTimeout(300); return page.evaluate((l) => { const t = document.querySelector(`#readQuickMenuSlot [data-qm-tr="${l}"]`); return t ? { on: t.getAttribute("aria-pressed") === "true" } : null; }, l); };
  const pressBar = async (l) => { await page.evaluate((l) => document.querySelector(`#readQuickMenuSlot [data-qm-tr="${l}"]`)?.click(), l); await page.waitForTimeout(700); };
  await goAyah(2);
  let s = await shown(), w = await sw("1:2");
  check(`${tag} POSITIVE CONTROL: āyah 1:2 shows its translation and the global English tick is on`, s.tr >= 1 && s.glob, JSON.stringify(s));
  check(`${tag} the tiny switch sits beside the number, is on, and is a ≥40px tap target the finger hits`, !!w && w.on && w.w >= 40 && w.h >= 40 && w.hit, JSON.stringify(w));
  await page.evaluate(() => document.querySelector('[data-tr-switch="1:2"]').click()); await page.waitForTimeout(700);
  s = await shown(); w = await sw("1:2");
  check(`${tag} the tiny switch hides THIS āyah's translation and reads off`, s.tr === 0 && !!w && !w.on, JSON.stringify([s, w]));
  check(`${tag} ...and the global tick is untouched (āyah only)`, s.glob === true, JSON.stringify(s));
  await goAyah(3); s = await shown();
  check(`${tag} the next āyah still shows its translation`, s.tr >= 1, JSON.stringify(s));
  await goAyah(2); s = await shown();
  check(`${tag} coming back to 1:2, it is still hidden (held for the visit)`, s.tr === 0, JSON.stringify(s));
  let bt = await barTile("en");
  check(`${tag} the bar's ⋮ carries English and Bangla tiles, English pressed`, !!bt && bt.on && !!(await page.evaluate(() => document.querySelector('#readQuickMenuSlot [data-qm-tr="bn"]'))), JSON.stringify(bt));
  await pressBar("en"); s = await shown();
  check(`${tag} the bar's tile is global: the Study-options tick flips off and every āyah follows`, s.glob === false && s.tr === 0, JSON.stringify(s));
  await goAyah(3); s = await shown();
  check(`${tag} 1:3 shows no translation now either`, s.tr === 0, JSON.stringify(s));
  await barTile("en"); await pressBar("en"); s = await shown();
  check(`${tag} the bar's tile switches it back on for every āyah`, s.glob === true && s.tr >= 1, JSON.stringify(s));
  await goAyah(2); s = await shown();
  check(`${tag} a global change clears the one-āyah choice (1:2 is shown again)`, s.tr >= 1, JSON.stringify(s));
  // Read on (the Reading View): each āyah has its own ⋮ and tiny switch; the bar's ⋮ drives the view's own English / Bangla layers
  await page.evaluate(() => { const c = document.getElementById("readOnCheck"); if (c && !c.checked) c.click(); }); await page.waitForTimeout(1500);
  const flow = () => page.evaluate(() => [...document.querySelectorAll("#pageViewContainer .meaning-ayah")].slice(0, 4).map((a) => ({ k: a.dataset.meaningKey, tr: a.querySelectorAll(".ayah-translation:not(.ayah-translation-bn)").length, sw: !!a.querySelector("[data-tr-switch]") })));
  let f = await flow();
  check(`${tag} Read on: POSITIVE CONTROL: several āyāt are drawn, each with its translation and its tiny switch`, f.length >= 3 && f.every((x) => x.tr >= 1 && x.sw), JSON.stringify(f));
  const tileOn = await page.evaluate(() => { const a = document.querySelectorAll("#pageViewContainer .meaning-ayah")[1]; a?.querySelector(".ayah-quick-btn")?.click(); return new Promise((r) => setTimeout(() => { const t = a?.querySelector('[data-qm-tr="en"]'); r(t ? t.getAttribute("aria-pressed") === "true" : null); }, 400)); });
  check(`${tag} Read on: an āyah's own ⋮ carries the English tile (pressed)`, tileOn === true, String(tileOn));
  await page.evaluate(() => document.querySelectorAll("#pageViewContainer .meaning-ayah")[1].querySelector('[data-qm-tr="en"]').click()); await page.waitForTimeout(1200);
  f = await flow();
  check(`${tag} Read on: that āyah's tile hides ITS translation only; the others keep theirs`, f[1].tr === 0 && f[0].tr >= 1 && f[2].tr >= 1, JSON.stringify(f));
  await page.evaluate(() => document.querySelectorAll("#pageViewContainer .meaning-ayah")[2].querySelector("[data-tr-switch]").click()); await page.waitForTimeout(1200);
  f = await flow();
  check(`${tag} Read on: the tiny switch hides one more āyah (both languages), only that one`, f[1].tr === 0 && f[2].tr === 0 && f[0].tr >= 1 && f[3].tr >= 1, JSON.stringify(f));
  bt = await barTile("en");
  check(`${tag} Read on: the bar's ⋮ has the tiles, English pressed (the view's own layer)`, !!bt && bt.on, JSON.stringify(bt));
  await pressBar("en"); f = await flow();
  check(`${tag} Read on: the bar's tile is global: every āyah's English goes off`, f.length >= 3 && f.every((x) => x.tr === 0), JSON.stringify(f));
  await barTile("en"); await pressBar("en"); f = await flow();
  check(`${tag} Read on: turned back on, every āyah shows it again (the one-āyah choices were cleared)`, f.length >= 3 && f.every((x) => x.tr >= 1), JSON.stringify(f));
  await ctx.close();
}
await browser.close();
console.log(`\n==== āyah translation toggles: ${pass} passed, ${fail} failed ${MUTATE ? `[MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
