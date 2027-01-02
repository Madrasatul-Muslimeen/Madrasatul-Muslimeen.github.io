// The Approach Card in the Owner's order (1 Jan 2027, demo 4), the parts approach-card-browser does not reach (Architect's review of #2286):
// the whole-Quran chart adds up, says so when it cannot load, and takes in a stage just recorded; a longer unit opened in the Mushaf or the
// printed page comes back to the same card, unit and reading choice. Run with `node serve.js` on :8080. SHOTS=dir for pictures.
//   --mutate=stale   the chart is kept after a stage is recorded   -> "the chart takes in the stage" fails
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";
let pass = 0, fail = 0; const check = (n, ok, d = "") => (ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`)));
const MUTATE = process.argv.includes("--mutate=stale"), SHOTS = process.env.SHOTS;
const C = "[data-approach-card]:not(.ac-flow)", b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const jobs = [["en", 390, 844], ["bn", 390, 844], ["en", 600, 866], ["en", 1280, 800], ["en", 390, 844, false]];
async function one([lang, width, height, each = true]) { // each: marks on single āyāt fill a bigger unit for this Approach
  const tag = `[${lang} ${width}${each ? "" : " whole units only"}]`, ctx = await newContext(b, { appLang: lang, banner: false, viewport: { width, height }, extraSeedJs: `window.__stubApplyBatches = true; ${each ? 'DATA.trackables.forEach((t) => { if (/memorise$/.test(t._id ?? t.id ?? "")) t.countsForEachAyah = true; });' : ""}` });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const src = fs.readFileSync("app/js/approach-card.js", "utf8"), a = "s.bars.clear();"; if (src.split(a).length !== 2) throw new Error("anchor"); await ctx.route("**/app/js/approach-card.js*", (r) => r.fulfill({ contentType: "text/javascript", body: src.replace(a, "") })); }
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  const press = async (q, ms = 350) => { await page.evaluate((x) => document.querySelector(x)?.click(), `${C} ${q}`); await page.waitForTimeout(ms); };
  const open = async () => { await page.waitForSelector('#wheelContainer .wheel-seg[data-key="memorise"]', { state: "attached" }); await page.waitForTimeout(600); await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true }))); await page.waitForTimeout(700); };
  await page.evaluate(() => { const a = document.getElementById("ayahSelect"); a.value = "2"; a.dispatchEvent(new Event("change", { bubbles: true })); }); await page.waitForTimeout(400);
  await open();
  const order = await page.evaluate((c) => [...document.querySelector(`${c} .ac-body`).children].map((e) => e.dataset.acFold ?? (e.matches(".ac-unitrow") ? "unit" : e.matches("[data-ac-who]") ? "who" : e.matches(".ac-glance") ? "boxes" : e.className)), C);
  check(`${tag} the order: guide and breakdown, why, about, unit (the person in its bar), boxes, progress, difficulty`, order.join() === "ac-guiderow,why,about,unit,boxes,record,difficulty", order.join());
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/order-${lang}-${width}-a.png` });
  await press('[data-ac-panel="status"]'); const t0 = Date.now();
  await page.waitForSelector(`${C} [data-ac-bars] [data-ac-bar]`, { state: "attached", timeout: 15000 }).catch(() => {}); const took = Date.now() - t0;
  const bars = () => page.evaluate((c) => [...document.querySelectorAll(`${c} [data-ac-bar]`)].map((e) => ({ sum: [...e.children].reduce((n, i) => n + parseFloat(i.style.height), 0), t: e.title })), C);
  for (const [lv, n] of [["surah", 114], ["juz", 30], ["hizb", 60]]) {
    if (lv !== "surah") { await press(`[data-ac-level="${lv}"]`, 900); await page.waitForSelector(`${C} [data-ac-bars]`, { state: "attached", timeout: 8000 }).catch(() => {}); }
    const r = await bars(); check(`${tag} ${lv}: ${n} bars, each adding up to 100%`, r.length === n && r.every((x) => Math.abs(x.sum - 100) < 0.2), JSON.stringify([r.length, r.find((x) => Math.abs(x.sum - 100) >= 0.2)]));
  }
  check(`${tag} the chart is there within 5 seconds`, took < 5000, String(took));
  const side = await page.evaluate((c) => { const e = document.querySelector(`${c} .ac-body`); return e.scrollWidth - e.clientWidth; }, C); check(`${tag} no sideways scroll`, side <= 0, String(side));
  await press('[data-ac-level="surah"]', 500); if (SHOTS) { await page.evaluate((c) => document.querySelector(`${c} [data-ac-chart]`).scrollIntoView(), C); await page.screenshot({ path: `${SHOTS}/order-${lang}-${width}-b.png` }); }
  const was = (await bars())[0].t, reads0 = await page.evaluate(() => (window.__fsLog ?? []).length);
  await press('[data-ac-level="juz"]', 600); await press('[data-ac-level="surah"]', 600); await press('[data-ac-act="next"]', 900); await press('[data-ac-act="prev"]', 900);
  const reads1 = await page.evaluate(() => (window.__fsLog ?? []).length);
  check(`${tag} the tabs and another Approach read nothing again`, reads0 > 0 && reads1 - reads0 <= 3, `${reads0} ${reads1}`);
  const stage = await page.evaluate((c) => { const e = [...document.querySelectorAll(`${c} [data-ac-stage]`)].find((x) => x.dataset.acStage === "mastered"); return e?.getAttribute("aria-pressed"); }, C);
  await press('[data-ac-stage="mastered"]', 1500);
  await page.waitForSelector(`${C} [data-ac-bars]`, { state: "attached", timeout: 8000 }).catch(() => {}); const now = (await bars())[0]?.t;
  const told = await page.evaluate((c) => !!document.querySelector(`${c} [data-ac-wholeonly]`), C);
  if (each) check(`${tag} the chart takes in the stage just recorded`, stage === "false" && !!now && now !== was && /14%|১৪%/.test(now) && !told, JSON.stringify([stage, was, now, told]));
  else check(`${tag} the card says this Approach counts whole units only`, told && now === was, JSON.stringify([was, now, told]));
  // a longer unit, read in the Mushaf and the printed page, and back
  await page.evaluate(() => { const u = document.getElementById("unitTypeSelect"); u.value = "page"; u.dispatchEvent(new Event("change", { bubbles: true })); }); await page.waitForTimeout(700);
  await page.evaluate((c) => { const h = document.querySelector(c); if (!h || h.style.display === "none") document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true })); }, C); await page.waitForTimeout(600);
  if (!(await page.evaluate((c) => document.querySelector(`${c} [data-ac-panel="action"]`)?.getAttribute("aria-expanded") === "true", C))) await press('[data-ac-panel="action"]');
  const st = () => page.evaluate((c) => { const h = document.querySelector(c); return { card: !!h && h.style.display !== "none", unit: document.getElementById("unitTypeSelect").value, label: h?.querySelector("[data-ac-unit]")?.textContent, mushaf: document.getElementById("mushafToggle").checked, printed: localStorage.getItem("qr_mushaf_printed"), action: h?.querySelector('[data-ac-panel="action"]')?.getAttribute("aria-expanded"), back: [...document.querySelectorAll("button,a")].filter((e) => e.getClientRects().length && /Back to the Approach Card|পদ্ধতি কার্ড/.test(e.textContent)).length }; }, C);
  const before = await st(); check(`${tag} a Page unit is on the card`, before.unit === "page" && before.card && before.action === "true", JSON.stringify(before));
  for (const go of ["mushaf", "printed"]) {
    await press(`[data-ac-act="go:${go}"]`, 2200); const inside = await st(); if (SHOTS) await page.screenshot({ path: `${SHOTS}/order-${lang}-${width}-${go}.png` });
    check(`${tag} Page ▸ ${go}: the Mushaf opens, the card steps aside, a way back shows`, !inside.card && inside.mushaf && inside.back > 0, JSON.stringify(inside));
    await page.evaluate(() => [...document.querySelectorAll("button,a")].find((e) => e.getClientRects().length && /Back to the Approach Card|পদ্ধতি কার্ড/.test(e.textContent))?.click()); await page.waitForTimeout(1200);
    const after = await st(); check(`${tag} back from ${go}: the same card, the same unit, the same reading choice`, after.card && after.unit === before.unit && after.label === before.label && after.mushaf === before.mushaf && after.printed === before.printed && after.action === "true", JSON.stringify([before, after]));
  }
  check(`${tag} no page errors`, !errors.filter((e) => !/ERR_|Failed to load/.test(e)).length, errors.join("|").slice(0, 300)); await ctx.close();
}
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) await one(j).catch((e) => check(`${j} ran to the end`, false, e.message.slice(0, 300))); }));
await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
