// The Owner, 5 Dec 2026: "Clicking on Text size [in the ⋮ menu] makes this mess, adjustable slide also not reachable."
// In the ⋮ sheet the A± sliders must open as ONE full-width row of the sheet (not inside a 74px tile column, which stretched the row above), and
// every slider must be on screen and reachable (inside the sheet's own visible box and the viewport) once opened.
//   node tools/i18n-verify/text-size-sheet-browser.mjs [--mutate=oldcss]   (repo root, a server on QR_BASE)
//   oldcss   the sheet's text-size wrapper is a block again (the 4 Dec behaviour) -> the width/reach checks FAIL
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (n, ok, d = "") => ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`));
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = { oldcss: ["app/quranrevival.html", ".quick-menu.qm-sheet .text-size-wrap { display: contents; }", ".quick-menu.qm-sheet .text-size-wrap { display: block; }"] };
if (MUTATE && !MUT[MUTATE]) throw new Error("unknown mutation " + MUTATE);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
for (const lang of ["en", "bn"]) for (const [w, h] of [[360, 740], [390, 844], [768, 1024]]) {
  const tag = `[${lang} ${w}]`;
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, viewport: { width: w, height: h } });
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE]; const text = fs.readFileSync(file, "utf8");
    if (!text.includes(a)) throw new Error("mutation target missing: " + MUTATE);
    await ctx.route("**/app/quranrevival.html", (r) => r.fulfill({ status: 200, contentType: "text/html", body: text.split(a).join(b) }));
  }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForTimeout(800);
  if (!(await page.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) await page.click("#tabStudyBtn");
  await page.click("#tabReadBtn"); await page.waitForTimeout(2000);
  await page.click('button[aria-label="Quick actions"], button[aria-label="দ্রুত কাজ"], #readMoreBtn').catch(async () => { await page.evaluate(() => document.querySelector("[data-quick-menu-toggle], #readQuickBtn")?.click()); });
  await page.waitForTimeout(600);
  const hasToggle = await page.evaluate(() => !!document.querySelector(".quick-menu.qm-sheet.open [data-text-size-toggle]"));
  check(`${tag} positive control: the ⋮ sheet is open and has the Text size tile`, hasToggle);
  if (!hasToggle) { await ctx.close(); continue; }
  await page.evaluate(() => document.querySelector(".quick-menu.qm-sheet.open [data-text-size-toggle]").click());
  await page.waitForTimeout(900);
  const m = await page.evaluate(() => {
    const menu = document.querySelector(".quick-menu.qm-sheet.open"), pop = menu.querySelector(".text-size-popover.open");
    const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; };
    const mb = box(menu), pb = pop ? box(pop) : null;
    const sliders = pop ? [...pop.querySelectorAll("input[type=range]")].map((i) => box(i)) : [];
    return { mb, pb, sliders, vw: innerWidth, vh: innerHeight };
  });
  check(`${tag} the sliders open as one full-width row of the sheet (not a narrow tile column)`, !!m.pb && m.pb.w >= m.mb.r - m.mb.l - 40, JSON.stringify(m.pb));
  check(`${tag} all five sliders are reachable: inside the sheet's visible box and the screen`, m.sliders.length === 5 && m.sliders.every((s) => s.w >= 60 && s.t >= m.mb.t - 1 && s.b <= m.mb.b + 1 && s.b <= m.vh && s.l >= 0 && s.r <= m.vw), JSON.stringify(m.sliders.map((s) => [Math.round(s.t), Math.round(s.b), Math.round(s.w)])));
  await ctx.close();
}
console.log(`\n==== Text size in the ⋮ sheet: ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
await browser.close();
process.exit(fail ? 1 : 0);
