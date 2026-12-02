// The Owner, 2 Dec 2026 (a marked-up screenshot of Al-Waaqia 56:1 in Read on): "Ayah1 title bar sits over the Surah, fix it." On a sūrah's first āyah the sūrah banner
// and the Aʿūdhu / Basmalah blocks come FIRST and the āyah's own title bar follows them, directly above the āyah. Real page. Run from the repository root, dev server on :8080.
//   node tools/i18n-verify/read-ayah1-title-bar-browser.mjs [--mutate=NAME]
//   --mutate=headfirst   the āyah's title bar is drawn ahead of the banner and the blocks again  -> "the title bar comes after ... " FAILS
import { chromium, newContext, openPage, goReadOn } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const F = "app/quranrevival.html";
const MUT = { headfirst: [F, "            ${introHtml}<div class=\"meaning-ayah-head\">", "            <div class=\"meaning-ayah-head\">"] };
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const width of [360, 390, 768, 1280]) {
  const tag = `[${width}]`;
  const ctx = await newContext(browser, { banner: false, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/html", body: src.replace(a, b) }); }); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "56"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(1500);
  await goReadOn(page); await page.waitForTimeout(1500);
  await page.waitForFunction(() => document.querySelector('#pageViewContainer [data-meaning-key="56:1"]'), null, { timeout: 15000 }).catch(() => {});
  const m = await page.evaluate(() => {
    const art = document.querySelector('#pageViewContainer [data-meaning-key="56:1"]'); if (!art) return null;
    const kids = [...art.children], idx = (sel) => kids.findIndex((k) => k.matches(sel));
    const head = art.querySelector(".meaning-ayah-head"), blocks = [...art.querySelectorAll("[data-opening-block]")], banner = art.querySelector(".surah-flow-heading, [data-surah-flow-heading]");
    const top = (e) => e ? Math.round(e.getBoundingClientRect().top) : null, bot = (e) => e ? Math.round(e.getBoundingClientRect().bottom) : null;
    const text = art.querySelector(".layout-a, .ayah-text, [data-layout-a]");
    const art2 = document.querySelector('#pageViewContainer [data-meaning-key="56:2"]'), head2 = art2?.querySelector(".meaning-ayah-head");
    return { n: kids.length, order: kids.map((k) => k.className.toString().split(" ")[0] || k.tagName).join(" > "), blocks: blocks.length, headTop: top(head), lastBlockBottom: blocks.length ? bot(blocks[blocks.length - 1]) : null, bannerBottom: bot(banner), head2First: !!head2 && art2.children[0] === head2 };
  });
  check(`${tag} Al-Waaqia 56:1 has the Aʿūdhu and Basmalah blocks in Read on`, !!m && m.blocks === 2, JSON.stringify(m));
  check(`${tag} the title bar comes after the sūrah banner and both blocks (it sits just above the āyah, not over the sūrah)`, !!m && m.blocks === 2 && m.headTop >= m.lastBlockBottom - 1 && (m.bannerBottom === null || m.headTop >= m.bannerBottom - 1), JSON.stringify(m));
  check(`${tag} 56:2 is unchanged: its title bar is its first row`, !!m && m.head2First, JSON.stringify(m));
  await page.screenshot({ path: `/tmp/ayah1-title-${width}.png` });
  await ctx.close();
}
await browser.close();
console.log(`\n==== Āyah 1 title bar (2 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
