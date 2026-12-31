// The Notes tab's notebook is kept while another Note window opens and closes (ABR's follow-up on #2274, v18.20). A page opened for one thing
// (a new Note, a unit, a named Note) used to save over the kept state on closing: the Note left open was dropped and the 30 minutes began again.
//   node tools/i18n-verify/journey-notes-kept-browser.mjs [--mutate]   (serve.js running; --mutate takes the guard out: the four checks marked * FAIL)
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";
const MUTATE = process.argv.includes("--mutate"), GUARD = 'if (openedForOneThing && currentView !== "notes") return; ';
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error("promise"); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await newContext(browser, { banner: false, viewport: { width: 390, height: 844 } });
if (MUTATE) await ctx.route("**/app/journey-map.html*", async (r) => { const src = fs.readFileSync("app/journey-map.html", "utf8"); if (src.split(GUARD).length !== 2) throw new Error("mutation anchor"); await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.replace(GUARD, "") }); });
const { page } = await openPage(ctx, "/app/journey-map.html?embed=1");
const base = page.url().split("?")[0];
const at = Date.now() - 10 * 60 * 1000;
const seed = { sort: "az", q: "sabr", open: "n1", view: "notes", at };
const read = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("qr.journeyNotesTab") || "null"));
const visit = async (q, wait = 2500) => { await page.goto(base + q); await page.waitForTimeout(wait); };
await page.waitForTimeout(1500);
for (const [name, q] of [["a new Note", "?embed=1&new=1"], ["a new Note, blank and waiting (The Map on a computer)", "?embed=1&new=1&lazy=1"], ["a named Note", "?embed=1&note=n1#folders"], ["a unit", `?embed=1&unit=${encodeURIComponent("ayah:2:255")}`]]) {
  await visit(q);
  await page.evaluate((v) => sessionStorage.setItem("qr.journeyNotesTab", JSON.stringify(v)), seed);
  await page.goto(base.replace("journey-map.html", "version-history.html")); await page.waitForTimeout(600); // the window closes: the page unloads
  const s = await read();
  check(`* closing ${name} leaves the notebook as it was: its Note, sort, search and time`, JSON.stringify(s) === JSON.stringify(seed), JSON.stringify(s));
}
// POSITIVE CONTROL: the notebook itself is still saved on closing.
await visit("?embed=1#folders");
await page.evaluate(() => { sessionStorage.removeItem("qr.journeyNotesTab"); document.querySelector('[data-view="notes"]').click(); }); await page.waitForTimeout(800);
await page.goto(base.replace("journey-map.html", "version-history.html")); await page.waitForTimeout(600);
const own = await read();
check("POSITIVE CONTROL: closing The Map on the Notes tab saves it", own?.view === "notes" && Date.now() - own.at < 60000, JSON.stringify(own));
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
