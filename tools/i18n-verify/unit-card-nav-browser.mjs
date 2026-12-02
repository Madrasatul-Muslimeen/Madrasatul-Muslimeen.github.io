// The Owner, 2 Dec 2026 (a marked-up screenshot of the Whole Surah card): "add nav buttons here ... previous/next". The unit card (Whole Surah, Range, Ruku',
// Juz, Hizb, Page) carries ‹ › in the empty space beside ←, and they step to the previous / next unit of that kind and show ITS card.
// Real page, real card, real stepUnit. Run from the repository root, dev server on :8080.
//   node tools/i18n-verify/unit-card-nav-browser.mjs [--mutate=NAME]
//   --mutate=nobuttons  the card never draws the pair                      -> "the card has ‹ ›" FAILS
//   --mutate=nostep     the press does nothing                              -> "› opens the next sūrah's card" FAILS
//   --mutate=wrap       the title takes 12rem again, so × wraps on a phone    -> the same line check FAILS at 320/360/390
//   --mutate=order     the pair is back before the title                    -> "sit in the header's own line, left of ←" FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  nobuttons: ["app/js/unit-card.js", "${canStep ? `<span class=\"ayah-sheet-nav-pair unit-card-nav-pair\">", "${false ? `<span class=\"ayah-sheet-nav-pair unit-card-nav-pair\">"],
  nostep: ["app/quranrevival.html", "          await stepUnit(dir);\n          const now = currentUnitInfo();", "          const now = currentUnitInfo();"],
  wrap: ["app/quranrevival.html", ".unit-card .ayah-sheet-header .ayah-sheet-ref { flex: 1 1 6rem;", ".unit-card .ayah-sheet-header .ayah-sheet-ref { flex: 1 1 12rem;"],
  order: ["app/quranrevival.html", ".unit-card-nav-pair { order: 2; margin-inline-start: auto; }", ".unit-card-nav-pair { order: -1; margin-inline-start: auto; }"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const width of [320, 360, 390, 768, 1280]) {
  const tag = `[${width}]`;
  const ctx = await newContext(browser, { banner: false, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".js") ? "text/javascript" : "text/html", body: src.replace(a, b) }); }); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  const set = (id, v) => page.evaluate(([i, val]) => { const s = document.getElementById(i); s.value = val; s.dispatchEvent(new Event("change", { bubbles: true })); }, [id, v]);
  await set("unitTypeSelect", "surah"); await page.waitForTimeout(500);
  await set("surahSelect", "16"); await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById("readUnitChip").click()); await page.waitForTimeout(1200);
  const card = () => page.evaluate(() => {
    const c = document.querySelector("#ayahActionSheetMount [data-unit-card]"); if (!c) return null;
    const h = c.querySelector(".ayah-sheet-header"), pair = c.querySelector(".unit-card-nav-pair"), back = c.querySelector("[data-unit-card-homeback]"), x = c.querySelector(".ayah-sheet-close"), ref = c.querySelector(".ayah-sheet-ref");
    const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; };
    return { ref: ref?.textContent.trim(), pair: r(pair), back: r(back), x: r(x), refBox: r(ref), head: r(h), steps: [...c.querySelectorAll("[data-unit-card-step]")].map((b) => ({ s: b.dataset.unitCardStep, ...r(b) })) };
  });
  let m = await card();
  check(`${tag} the Whole Surah card opens on An-Nahl (16)`, !!m && /16/.test(m.ref ?? ""), JSON.stringify(m));
  check(`${tag} the card has ‹ › (two buttons, 40px or more)`, !!m?.pair && m.steps.length === 2 && m.steps.every((b) => b.w >= 40 && b.h >= 40), JSON.stringify(m));
  check(`${tag} ‹ › sit in the header's own line, left of ←, in the space after the title, and nothing wraps`, !!m?.pair && m.pair.r <= m.back.l + 1 && m.pair.l >= m.refBox.r - 1 && Math.abs(m.pair.t - m.back.t) <= 4 && Math.abs(m.x.t - m.back.t) <= 4 && m.x.r <= m.head.r + 1, JSON.stringify(m));
  await page.screenshot({ path: `/tmp/unit-card-nav-${width}.png` });
  await page.click("[data-unit-card-step='1']"); await page.waitForTimeout(2200);
  m = await card();
  check(`${tag} › opens the next sūrah's card (17)`, !!m && /17/.test(m.ref ?? "") && !/16/.test(m.ref ?? ""), JSON.stringify(m?.ref));
  await page.click("[data-unit-card-step='-1']"); await page.waitForTimeout(2200);
  await page.click("[data-unit-card-step='-1']"); await page.waitForTimeout(2200);
  m = await card();
  check(`${tag} ‹ twice goes back to the sūrah before (15), the card still open`, !!m && /15/.test(m.ref ?? ""), JSON.stringify(m?.ref));
  // an Āyah never gets a unit card (it has its own ‹ ▶ ›)
  await page.evaluate(() => document.querySelector("[data-unit-card-close]")?.click()); await page.waitForTimeout(400);
  await set("unitTypeSelect", "ayah"); await page.waitForTimeout(800);
  await page.evaluate(() => document.getElementById("readUnitChip").click()); await page.waitForTimeout(1000);
  check(`${tag} an Āyah has no unit card; the Āyah card is what opens`, await page.evaluate(() => !document.querySelector("#ayahActionSheetMount [data-unit-card]") && !!document.querySelector("#ayahActionSheetMount [data-ayah-sheet]")));
  await page.evaluate(() => document.querySelector("[data-ayah-sheet-close]")?.click()); await page.waitForTimeout(300);
  await ctx.close();
}
await browser.close();
console.log(`\n==== Unit card ‹ › (2 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
