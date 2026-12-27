// The Owner, 27 Dec 2026: "Mark as read", and Home ▸ QuranRevival Knowledge with "Feature n Functions".
// Run from the repo root with serve.js on :8080. --mutate=NAME must FAIL:
//   nolink  the Home menu loses its link  -> (a)
//   nodata  the section is empty          -> (b)
//   oldname the button keeps the old name -> (c)
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${String(detail).slice(0, 300)}`); }
};
const MUT = {
  nolink: ["app/quranrevival.html", "data-qr-knowledge>📘", "hidden>📘"],
  nodata: ["app/js/features-data.js", "return FEATURES.map(", "return [].map("],
  oldname: ["app/quranrevival.html", 't("Mark as read"), t("Mark as read")', 't("Mark complete"), t("Mark complete")'],
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const lang of ["en", "bn"]) for (const width of [390, 1280]) {
  const tag = `[${lang} ${width}px]`;
  let ctx;
  try {
    ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 860 } });
    if (MUTATE) {
      const [file, a, b] = MUT[MUTATE];
      await ctx.route(`**/${file}*`, async (r) => { const s = fs.readFileSync(file, "utf8"); if (!s.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8", body: s.split(a).join(b) }); });
    }
    const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
    await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
    await page.waitForTimeout(2000);
    await page.evaluate(() => { document.querySelector("#topNav .nav-cat-home").open = true; });
    const link = await page.evaluate(() => { const a = document.querySelector("#topNav .nav-cat-home [data-qr-knowledge]"); return a ? { n: document.querySelectorAll("#topNav [data-qr-knowledge]").length, shown: a.getBoundingClientRect().height, text: a.textContent } : null; });
    check(`${tag} (a) Home holds one "QuranRevival Knowledge" link`, !!link && link.n === 1 && link.shown >= 30 && link.text.includes("QuranRevival Knowledge"), JSON.stringify(link));
    const names = await page.evaluate(() => ({ btn: document.getElementById("readCompleteBtn").title, tiles: [...document.querySelectorAll('[data-qm-act="complete"]')].map((b) => b.textContent.trim()) }));
    check(`${tag} (c) the ✓ button is "Mark as read" (in the reader's language)`, names.btn && !/complete|সম্পন্ন করুন/i.test(names.btn + names.tiles.join()), JSON.stringify(names));
    await page.click("#topNav .nav-cat-home [data-qr-knowledge]", { timeout: 4000 });
    await page.waitForURL(/knowledge\.html/, { timeout: 8000 }); await page.waitForTimeout(800);
    const k = await page.evaluate(() => ({ title: document.querySelector("h1").textContent, sec: document.querySelector("[data-kn-features-title]").textContent, body: document.getElementById("knList").innerText, over: document.documentElement.scrollWidth - innerWidth }));
    check(`${tag} (b) the page shows "Feature n Functions" with the Mark as read explanation, fitting the screen`, k.title === "QuranRevival Knowledge" && k.sec === "Feature n Functions" && /Mark as read/.test(k.body) && /Record Your Progress/.test(k.body) && k.over <= 0, JSON.stringify(k).slice(0, 200));
    await page.click("[data-kn-back]"); await page.waitForURL(/quranrevival\.html/, { timeout: 8000 });
    check(`${tag} (d) ← Back returns to Quran Study`, true);
    check(`${tag} no page errors`, errors.filter((e) => !/CERT/.test(e)).length === 0, errors.join("; "));
  } catch (error) { check(`${tag} run`, false, error.message); } finally { await ctx?.close(); }
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
