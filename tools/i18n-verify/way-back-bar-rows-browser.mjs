// The Owner, 28 Dec 2026: after Āyah card → 📖 Ayah, the ← × way back shares the second line with the bar's buttons (it took a
// line of its own, so the bar ran to three). Needs `node serve.js`.
import { chromium, newContext, openPage } from "./harness.mjs";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const click = (page, sel) => page.evaluate((s) => document.querySelector(s).click(), sel);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
for (const [w, lang] of [[360,"en"],[375,"bn"],[380,"en"],[390,"en"],[393,"en"],[412,"en"],[412,"bn"],[430,"en"]]) {
  const ctx = await newContext(browser, { appLang: lang, viewport: { width: w, height: 860 } });
  await ctx.addInitScript(() => localStorage.setItem("mm_fatiha_bismillah_unnumbered", "0"));
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); if (!b.getBoundingClientRect().width) document.getElementById("tabStudyBtn").click(); });
  await page.waitForTimeout(150);
  await click(page, "#tabReadBtn");
  await page.waitForSelector('#readView [data-ayah-num-badge]', { timeout: 8000 });
  await click(page, '#readView [data-ayah-num-badge]');
  await page.waitForSelector("[data-ayah-sheet-noteview]", { timeout: 8000 });
  await click(page, "[data-ayah-sheet-noteview]");
  await page.waitForTimeout(900);
  const m = await page.evaluate(() => {
    const bar = document.getElementById("readBar").getBoundingClientRect();
    const b = [...document.querySelectorAll("#readBar button")].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect());
    return { rows: new Set(b.map((r) => Math.round((r.top + r.bottom) / 2 / 20))).size, over: b.some((r) => r.right > bar.right + 0.5),
      back: !!document.querySelector("#readBackSlot .ayah-card-back-btn"), small: b.filter((r) => r.width < 36 || r.height < 40).length };
  });
  check(`${w} ${lang}: the way back is on the bar, two lines, nothing past the edge, every button at least 36×40`, m.back && m.rows === 2 && !m.over && !m.small, JSON.stringify(m));
  await ctx.close();
}
await browser.close();
console.log(`\n==== way back on the Read bar: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
