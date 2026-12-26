// The Owner, 26 Dec 2026 ("Enable the form card to open to full screen", Image 1): the Word card's Forms pop-up ("Forms of
// <root>", opened from "Forms ▸") gets the ⛶ every other pop-up has (minimise.js: full screen / back to normal size), on a
// phone, a tablet and a computer. Word 1:5:2. Run from the repository root with serve.js on :8080:
//   node tools/i18n-verify/word-card-forms-full-browser.mjs [--mutate=NAME]
//   nofull   the phone/tablet rule that shows the ⛶ is gone (minimise.js hides it below 900px)  -> "⛶ shows" FAILS at 360 and 768
//   (from 900px the – sits between ⛶ and ✕: allowed, nothing else may)
//   nolift   full screen is not lifted above the page on a computer                          -> "above the page" FAILS at 1280
import { routeGate } from "./stumble-gate-serve.mjs";
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const PAGE = "app/quranrevival.html";
const MUT = {
  nofull: ["  #quranWordCardMount .word-card-forms-tools .mm-full-btn { display: inline-flex;", "  #quranWordCardMount .word-card-forms-tools .mm-full-btn { display: none;"],
  nolift: ["  #quranWordCardMount:has(.word-card-forms-pop .word-card-dpop-box[data-mm-full]) { z-index: 1300; }", ""],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const width of [320, 360, 768, 1024, 1280]) {
  const tag = `[${width}]`;
  const ctx = await newContext(browser, { banner: false, viewport: { width, height: width >= 768 ? 900 : 780 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await routeGate(ctx, true);
  if (MUTATE) { const [a, b] = MUT[MUTATE]; const src = fs.readFileSync(PAGE, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await ctx.route("**/app/quranrevival.html*", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) })); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  if (!(await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; }))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(500);
  await page.evaluate(() => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForTimeout(500);
  await page.evaluate(() => { const s = document.getElementById("ayahSelect"); if (s && s.value !== "5") { s.value = "5"; s.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForFunction(() => !!document.querySelector('[data-word-occurrence$=":1:5:2"]'), null, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => document.querySelector('[data-word-occurrence$=":1:5:2"]')?.click());
  await page.waitForFunction(() => !!document.querySelector("#quranWordCardMount [data-word-card-meaning-bar]"), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(900);
  await page.click("#quranWordCardMount [data-word-card-forms] >> visible=true");
  await page.waitForFunction(() => { const p = document.querySelector("#quranWordCardMount [data-word-card-forms-pop]"); return !!p && !p.querySelector("[data-word-card-forms-loading]") && !!p.querySelector(".mm-full-btn"); }, null, { timeout: 12000 }).catch(() => {});
  await page.waitForTimeout(300);
  const read = () => page.evaluate(() => {
    const box = document.querySelector("#quranWordCardMount [data-word-card-forms-pop] .word-card-dpop-box");
    const f = box?.querySelector(".word-card-forms-head .mm-full-btn"), x = box?.querySelector(".word-card-dpop-close");
    const rb = box?.getBoundingClientRect(), rf = f?.getBoundingClientRect(), rx = x?.getBoundingClientRect();
    const hit = (px, py) => box?.contains(document.elementFromPoint(px, py)) ?? false;
    return { box: rb && { l: Math.round(rb.left), t: Math.round(rb.top), w: Math.round(rb.width), h: Math.round(rb.height) }, iw: innerWidth, ih: innerHeight,
      f: rf && { l: Math.round(rf.left), t: Math.round(rf.top), r: Math.round(rf.right), w: Math.round(rf.width), h: Math.round(rf.height) }, x: rx && { l: Math.round(rx.left), t: Math.round(rx.top), r: Math.round(rx.right) },
      fHit: !!rf?.width && document.elementFromPoint(rf.left + rf.width / 2, rf.top + rf.height / 2) === f, pressed: f?.getAttribute("aria-pressed"),
      // from 900px minimise.js's – shows between ⛶ and ✕ (the normal order of every pop-up): only a visible – may sit between them
      between: (() => { const out = []; for (let n = f?.nextElementSibling; n && n !== x; n = n.nextElementSibling) if (n.getBoundingClientRect().width > 0) out.push(n.className); return out; })(),
      corners: [hit(4, 4), hit(innerWidth - 4, 4), hit(4, innerHeight - 4), hit(innerWidth - 4, innerHeight - 4)] };
  });
  let r = await read();
  check(`${tag} POSITIVE CONTROL: the Forms pop-up is open with its ✕`, !!r.box && !!r.x, JSON.stringify(r));
  check(`${tag} ⛶ shows in the Forms pop-up's top bar, a 40px tap target the finger hits`, !!r.f && r.f.w >= 40 && r.f.h >= 40 && r.fHit, JSON.stringify(r.f));
  check(`${tag} ⛶ sits beside the ✕ (same row, just before it, inside the screen)`, !!r.f && !!r.x && Math.abs(r.f.t - r.x.t) <= 4 && r.f.r <= r.x.l && r.between.every((c) => /\bmm-min-btn\b/.test(c)) && r.x.l - r.f.r <= 16 + 48 * r.between.length && r.x.r <= r.iw, JSON.stringify({ f: r.f, x: r.x, between: r.between }));
  const before = r.box;
  if (r.f) await page.click("#quranWordCardMount .word-card-forms-head .mm-full-btn");
  await page.waitForTimeout(250);
  r = await read();
  check(`${tag} ⛶ fills the whole screen`, !!r.box && r.box.l <= 1 && r.box.t <= 1 && r.box.w >= r.iw - 2 && r.box.h >= r.ih - 2 && r.pressed === "true", JSON.stringify({ box: r.box, iw: r.iw, ih: r.ih, pressed: r.pressed }));
  check(`${tag} full screen is above the page (all four corners are the pop-up)`, r.corners.every(Boolean), JSON.stringify(r.corners));
  if (r.f) await page.click("#quranWordCardMount .word-card-forms-head .mm-full-btn");
  await page.waitForTimeout(250);
  r = await read();
  check(`${tag} ⛶ again goes back to the normal size`, !!r.box && !!before && Math.abs(r.box.w - before.w) <= 2 && Math.abs(r.box.h - before.h) <= 2 && Math.abs(r.box.l - before.l) <= 2 && r.pressed === "false", JSON.stringify({ before, after: r.box }));
  await page.click("#quranWordCardMount [data-word-card-forms-pop] .word-card-dpop-close");
  await page.waitForTimeout(250);
  check(`${tag} ✕ still closes the Forms pop-up`, !(await page.evaluate(() => !!document.querySelector("#quranWordCardMount [data-word-card-forms-pop]"))));
  await ctx.close();
}
await browser.close();
console.log(`\n==== word-card-forms-full: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
