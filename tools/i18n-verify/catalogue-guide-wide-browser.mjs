// Catalogue > Approaches: the Guide (What/How/Measure) opens as a wide row, not a one-word column (J166, the Owner, 24 Dec 2026).
// Run from the repository root with the server on :8080:  node tools/i18n-verify/catalogue-guide-wide-browser.mjs
import { chromium, newContext, openPage } from "./harness.mjs";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch();
for (const width of [1280, 768, 390, 320]) {
  try {
    const ctx = await newContext(browser, { appLang: null, banner: false, viewport: { width, height: 900 } });
    ctx.setDefaultTimeout(5000);
    const { page } = await openPage(ctx, "/app/catalogue.html");
    await page.waitForSelector("#trackablesBody .guideBtn", { state: "attached", timeout: 12000 });
    await page.click('[data-cat-tab="approaches"]');
    // Approaches sit under collapsible sections: open the first one that holds a Guide button.
    await page.evaluate(() => { for (const t of document.querySelectorAll(".trk-sec-toggle")) if (t.getAttribute("aria-expanded") !== "true") t.click(); });
    await page.waitForSelector("#trackablesBody .guideBtn", { state: "visible", timeout: 12000 });
    const btn = page.locator("#trackablesBody .guideBtn").first();
    const tableW = await page.evaluate(() => document.querySelector("#trackablesBody").closest("table").getBoundingClientRect().width);
    const wrapW = await page.evaluate(() => document.querySelector("#trackablesBody").closest(".table-wrap").clientWidth);
    await btn.click();
    const m = await page.evaluate(() => {
      const r = document.querySelector("#trackablesBody tr.guideRow .guideBoxWide");
      if (!r) return null;
      const b = r.getBoundingClientRect(), t = r.closest(".table-wrap").getBoundingClientRect();
      return { w: b.width, h: b.height, inside: b.left >= t.left - 1 && b.right <= t.right + 1, text: r.textContent.replace(/\s+/g, " ").trim() };
    });
    check(`${width}: opening Guide adds a full-width row`, !!m, "none");
    check(`${width}: it is as wide as what is visible (>= 90% of the table area), not one word`, !!m && m.w >= Math.min(tableW, wrapW) * 0.9 - 24, JSON.stringify(m) + " table " + tableW);
    check(`${width}: it holds What, How and Measure`, !!m && /What:/.test(m.text) && /How:/.test(m.text) && /Measure:/.test(m.text), m?.text);
    check(`${width}: it stays inside the visible table area`, !!m && m.inside, JSON.stringify(m));
    await btn.click();
    check(`${width}: a second tap closes it`, (await page.locator("#trackablesBody tr.guideRow").count()) === 0);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(`${width}: no sideways overflow of the page`, over <= 0, String(over));
    await ctx.close();
  } catch (e) { fail++; console.log(`  FAIL  [${width}] stopped: ${String(e?.message ?? e).split("\n")[0].slice(0, 200)}`); }
}
await browser.close();
console.log(`==== Catalogue Guide wide: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
