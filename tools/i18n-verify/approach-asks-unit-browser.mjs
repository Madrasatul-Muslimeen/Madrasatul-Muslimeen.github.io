// The Owner, 2 Dec 2026: "Approach: every time asks for unit if it's not set." On a fresh visit, Take an Approach opens Choose a Unit with a line saying so; once a unit is
// chosen the Approach goes on, and from then on the button goes straight there. Real page. Run from the repository root, dev server on :8080.
//   node tools/i18n-verify/approach-asks-unit-browser.mjs [--mutate=NAME]
//   --mutate=noask     Take an Approach never asks                                   -> "asks for the unit" FAILS
//   --mutate=noproceed the unit chosen does not carry on to the Approach             -> "carries on" FAILS
//   --mutate=always    it asks every time, even once a unit was chosen               -> "goes straight" FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const F = "app/quranrevival.html";
const MUT = {
  noask: [F, "          if (unitChosenThisVisit) { goApproach(); return; }", "          if (true) { goApproach(); return; }"],
  noproceed: [F, "      if (go) go();\n", "      void go;\n"],
  always: [F, "          if (unitChosenThisVisit) { goApproach(); return; }", "          if (false) { goApproach(); return; }"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const width of [390, 1280]) {
  const tag = `[${width}]`;
  const ctx = await newContext(browser, { banner: false, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/html", body: src.replace(a, b) }); }); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForTimeout(1800);
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  const st = () => page.evaluate(() => ({
    unitOpen: !document.getElementById("wbPanelUnit")?.hidden,
    hint: (() => { const h = document.getElementById("wbUnitAskHint"); return !!h && !h.hidden && h.getBoundingClientRect().height > 0; })(),
    kind: document.querySelector("[data-wheel-kind][aria-pressed='true'], [data-wheel-kind].active")?.dataset.wheelKind ?? null,
  }));
  await page.click("#wbApproach"); await page.waitForTimeout(700);
  let s = await st();
  check(`${tag} Take an Approach with no unit chosen asks for the unit (Choose a Unit opens, with its line)`, s.unitOpen && s.hint, JSON.stringify(s));
  await page.evaluate(() => { const e = document.getElementById("wheelUnitTypeSelect"); e.value = "surah"; e.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(1200);
  s = await st();
  check(`${tag} choosing a unit carries on to the Approach (the panel closes, the line goes)`, !s.unitOpen && !s.hint, JSON.stringify(s));
  await page.click("#wbApproach"); await page.waitForTimeout(700);
  s = await st();
  check(`${tag} with a unit chosen, Take an Approach goes straight there (no ask)`, !s.unitOpen && !s.hint, JSON.stringify(s));
  await ctx.close();
}
await browser.close();
console.log(`\n==== Approach asks for a unit (2 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
