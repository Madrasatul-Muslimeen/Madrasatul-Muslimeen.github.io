// The Owner, 30 Nov 2026 (a marked-up screenshot of Choose a Unit): the unit pickers sit in TWO rows: "Study Unit", then ONE line with Surah and, by the unit chosen,
// its Ayah or its From and To. Real page, the real panel (#wbPanelUnit). Run from the repository root with the dev server on :8080.
//   node tools/i18n-verify/unit-two-rows-browser.mjs [--mutate=NAME]
//   --mutate=stack    the line is a plain block again (three rows)           -> "Surah, From and To share one line" FAILS
//   --mutate=nowrap   the line may not wrap, so 320px cuts a control         -> "no control outside the panel" FAILS at 320
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const FILE = "app/quranrevival.html";
const MUT = {
  stack: [FILE, "  .wheel-unit-line { display: flex; flex-wrap: wrap;", "  .wheel-unit-line { display: block; flex-wrap: wrap;"],
  nowrap: [FILE, "  .wheel-unit-line { display: flex; flex-wrap: wrap;", "  .wheel-unit-line { display: flex; flex-wrap: nowrap;"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [width, lang] of [[320, "en"], [360, "en"], [390, "en"], [390, "bn"], [768, "en"], [1280, "en"]]) {
  const tag = `[${lang} ${width}]`;
  const ctx = await newContext(browser, { banner: false, appLang: lang === "bn" ? "bn" : null, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) }); }); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.click("#wbUnit"); await page.waitForTimeout(500);
  const measure = async (type) => {
    await page.evaluate((t) => { const s = document.getElementById("wheelUnitTypeSelect"); s.value = t; s.dispatchEvent(new Event("change", { bubbles: true })); }, type);
    await page.waitForTimeout(600);
    return page.evaluate(() => {
      const box = (id) => { const e = document.getElementById(id); if (!e || e.closest("[hidden]")) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, w: b.width, h: b.height }; };
      const p = document.getElementById("wbPanelUnit").getBoundingClientRect();
      return { panel: { l: p.left, r: p.right }, unit: box("wheelUnitTypeSelect"), surah: box("wheelUnitSurahSelect"), ayah: box("wheelUnitAyahSelect"), from: box("wheelUnitFromSelect"), to: box("wheelUnitToSelect") };
    });
  };
  const within = (m) => [m.unit, m.surah, m.ayah, m.from, m.to].filter(Boolean).every((b) => b.l >= m.panel.l - 0.5 && b.r <= m.panel.r + 0.5 && b.w >= 40);
  const range = await measure("range"), ayah = await measure("ayah"), surah = await measure("surah");
  check(`${tag} Study Unit is its own row, above the line`, range.unit && range.surah && range.surah.t > range.unit.t + 20, JSON.stringify(range));
  if (width >= 360) {
    check(`${tag} range: Surah, From and To share one line`, !!range.surah && !!range.from && !!range.to && Math.abs(range.surah.t - range.from.t) < 4 && Math.abs(range.surah.t - range.to.t) < 4, JSON.stringify(range));
    check(`${tag} single ayah: Surah and Ayah share one line`, !!ayah.surah && !!ayah.ayah && Math.abs(ayah.surah.t - ayah.ayah.t) < 4, JSON.stringify(ayah));
  }
  check(`${tag} no control outside the panel, none squeezed under 40px (range, ayah, surah)`, within(range) && within(ayah) && within(surah), JSON.stringify({ range, ayah, surah }));
  check(`${tag} a whole sūrah shows Surah alone on its line, and it is wide`, !!surah.surah && !surah.ayah && !surah.from && surah.surah.w > range.surah.w - 1, JSON.stringify(surah));
  await ctx.close();
}
await browser.close();
console.log(`\n==== Choose a Unit in two rows${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
