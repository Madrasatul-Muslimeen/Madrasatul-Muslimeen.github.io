// PCF MSA J196 stage 3 (the Owner approved the mock-up, 27 Dec 2026): the Unit card (Page, Rukuʿ, Ḥizb, Sūrah) is laid out like the
// Āyah card: titled sections, closed at first, one open at a time, with Mark as read under Record, the eight Levels of Understanding
// saved under the unit's own key, Inside, and Study Next. Run from the repository root with `node serve.js` running.
import { chromium, newContext, openPage } from "./harness.mjs";
let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name}${detail ? `\n        ${detail}` : ""}`); }
}
const SHOT = process.env.SHOTS || "";
const browser = await chromium.launch();
for (const lang of ["en", "bn"]) for (const [width, height] of [[320, 700], [390, 844], [1280, 900]]) {
  const tag = `${lang}/${width}`;
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  const { page: P, errors } = await openPage(ctx, "/app/quranrevival.html");
  await P.waitForTimeout(1200);
  const clear = () => P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await clear();
  if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(400);
  await P.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "22"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('#readView [data-word-occurrence^="quran-word-occurrence:v1:22:"]'), null, { timeout: 15000 });
  await P.evaluate(() => { const el = document.getElementById("ayahSelect"); el.value = "3"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="22:3"]'), null, { timeout: 8000 });
  await P.waitForTimeout(300); await clear();
  await P.evaluate(() => document.querySelector('[data-ayah-num-badge="22:3"]')?.click());
  await P.waitForFunction(() => document.querySelector("[data-unit-ladder-rung='ruku:22:1']"), null, { timeout: 8000 });
  await P.evaluate(() => document.querySelector("[data-unit-ladder-rung='ruku:22:1']").click());
  await P.waitForFunction(() => document.querySelector("[data-unit-card] [data-ayah-sec='understanding']"), null, { timeout: 8000 }).catch(() => {});
  await P.waitForTimeout(400);
  const secs = await P.evaluate(() => [...document.querySelectorAll("[data-unit-card] [data-ayah-sec]")].map((s) => `${s.dataset.ayahSec}:${s.querySelector("[data-ayah-sec-body]").hidden ? "shut" : "open"}`));
  // J196 (28 Dec 2026): "Related and Connected" sits after Inside.
  check(`${tag}: the sections are Status, Take, Record, Level, Word by Word, Inside, Related, all closed`, secs.join() === ["status:shut", "approach:shut", "record:shut", "understanding:shut", "wbw:shut", "inside:shut", "related:shut"].join(), secs.join());
  const tap = (id) => P.click(`[data-unit-card] [data-ayah-sec-toggle="${id}"]`);
  const open = () => P.evaluate(() => [...document.querySelectorAll("[data-unit-card] [data-ayah-sec].is-open")].map((s) => s.dataset.ayahSec).join());
  await tap("status"); await tap("approach");
  check(`${tag}: one section open at a time`, (await open()) === "approach", await open());
  // choose an Approach: Record opens, holding the four stages and Mark as read
  await P.evaluate(() => { const s = document.querySelector("[data-unit-card] [data-approach-stage-select]"); s.value = [...s.options].find((o) => o.value).value; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForTimeout(700);
  const rec = await P.evaluate(() => { const c = document.querySelector("[data-unit-card] [data-ayah-sec='record']"); return { open: c.classList.contains("is-open"), stages: c.querySelectorAll("[data-approach-stage-btn]").length, mark: !!c.querySelector("[data-unit-card-mark-read]") }; });
  check(`${tag}: choosing an Approach opens Record, with the stages and Mark as read`, rec.open && rec.stages >= 4 && rec.mark, JSON.stringify(rec));
  await tap("inside");
  await P.waitForFunction(() => document.querySelector("[data-unit-card] [data-unit-card-inside-block] .unit-card-inside-chip"), null, { timeout: 8000 }).catch(() => {});
  check(`${tag}: Inside lists the rukuʿ's āyāt as chips`, (await P.evaluate(() => document.querySelectorAll("[data-unit-card] .unit-card-inside-chip").length)) === 10);
  // the Level of Understanding saves under the unit's own key
  await tap("understanding");
  const before = await P.evaluate(() => (window.__stubWriteData || []).length);
  await P.click("[data-unit-card] [data-ayah-sec='understanding'] [data-mark-key='easy']");
  await P.waitForFunction(() => document.querySelector("[data-unit-card] [data-mark-key='easy'][aria-pressed='true']"), null, { timeout: 8000 }).catch(() => {});
  const wrote = await P.evaluate((n) => JSON.stringify((window.__stubWriteData || []).slice(n)), before);
  check(`${tag}: pressing a level saves it on ruku:22:1 in the sūrah's marks, and it shows pressed`, /ayahKeyMarks/.test(wrote) && /ruku:22:1/.test(wrote) && await P.evaluate(() => !!document.querySelector("[data-unit-card] [data-mark-key='easy'][aria-pressed='true']")), wrote.slice(0, 300));
  check(`${tag}: the section stays open after the save redraws the card`, (await open()) === "understanding", await open());
  const fit = await P.evaluate(() => { const c = document.querySelector("[data-unit-card]"); const r = c.getBoundingClientRect(); return { side: c.scrollWidth - c.clientWidth, left: r.left, right: r.right - innerWidth }; });
  check(`${tag}: the card does not run sideways or off screen`, fit.side <= 1 && fit.left >= -1 && fit.right <= 1, JSON.stringify(fit));
  if (SHOT && (width === 390 || width === 1280)) await P.screenshot({ path: `${SHOT}/unit-${lang}-${width}.png` });
  check(`${tag}: no page errors`, errors.filter((e) => !/net::|archive\.org|ERR_CERT/i.test(e)).length === 0, errors.slice(0, 2).join(" | "));
  await ctx.close();
}
await browser.close();
console.log(`\n==== Unit card sections (J196 stage 3): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
