// QR audit, PCF MSA J146 (14 Dec 2026): in the āyah's ⋮ tile sheet, the Copy and Share buttons under their tick lists are
// at least 40px tall (the app's finger-target rule; they were 25px), on screen and on top where a finger lands, at 320, 390
// and 1280 in English and at 390 in Bangla. Paired control: before its list is opened the button is not on screen.
// Run from the repository root, serve.js on :8080. Mutations (each must fail by name):
//   --mutate=norule   the 40px rule is gone           -> "[..] Copy is >= 40px tall", "[..] Share is >= 40px tall" fail
//   --mutate=short    the rule asks for 30px           -> the same two checks fail
//   --mutate=nolist   an opened list stays hidden      -> "[..] Copy is on screen and on top" fails
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const RULE = "  .qm-sheet .qm-go-btn { min-height: 40px; font-size: 0.85rem; font-weight: 600; }\n";
const MUT = {
  norule: [RULE, ""],
  short: [RULE, RULE.replace("min-height: 40px", "min-height: 30px")],
  nolist: ["  .qm-sub.open { display: block; }", "  .qm-sub.open { display: none; }"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [lang, width, height] of [["en", 390, 844], ["bn", 390, 844], ["en", 320, 640], ["en", 1280, 800]]) {
  const tag = `[${lang} ${width}]`;
  let ctx;
  try {
    ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height } });
    await ctx.route("**/archive.org/**", (r) => r.abort());
    if (MUTATE) {
      const [a, b] = MUT[MUTATE];
      await ctx.route("**/app/quranrevival.html*", async (r) => {
        const src = fs.readFileSync("app/quranrevival.html", "utf8");
        if (!src.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`);
        await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) });
      });
    }
    const { page: P, errors } = await openPage(ctx, "/app/quranrevival.html");
    await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
    if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
    await P.click("#tabReadBtn"); await P.waitForTimeout(400);
    await P.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); });
    await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="2:1"]'), null, { timeout: 15000 });
    await P.evaluate(() => { const el = document.getElementById("ayahSelect"); el.value = "255"; el.dispatchEvent(new Event("change", { bubbles: true })); });
    await P.waitForFunction(() => [...document.querySelectorAll(".ayah-quick-wrap")].some((w) => w.dataset.unitKey?.endsWith("2:255")), null, { timeout: 8000 });
    await P.waitForTimeout(400);
    await P.evaluate(() => [...document.querySelectorAll(".ayah-quick-wrap")].find((w) => w.dataset.unitKey?.endsWith("2:255")).querySelector("[data-qm-toggle]").click());
    await P.waitForFunction(() => document.querySelector('.qm-sheet [data-qm-sub-toggle="copy"]')?.getClientRects().length > 0, null, { timeout: 5000 });
    const go = (sel) => P.evaluate((sel) => {
      const b = document.querySelector(sel); if (!b) return { there: false };
      const r = b.getBoundingClientRect();
      const at = r.height > 0 ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
      return { there: true, h: Math.round(r.height * 10) / 10, w: Math.round(r.width), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, vw: innerWidth, l: r.left, r: r.right, onTop: !!at && (at === b || b.contains(at)) };
    }, sel);
    const before = await go("[data-qm-copy-go]");
    check(`${tag} (control) before its list opens, Copy is not on screen`, before.there && before.h === 0, JSON.stringify(before));
    for (const [key, sel, name] of [["copy", "[data-qm-copy-go]", "Copy"], ["share", "[data-qm-share-go]", "Share"]]) {
      await P.evaluate((k) => document.querySelector(`.qm-sheet [data-qm-sub-toggle="${k}"]`).click(), key);
      await P.waitForTimeout(600);
      const m = await go(sel);
      check(`${tag} ${name} is >= 40px tall`, m.h >= 39.5, JSON.stringify(m));
      check(`${tag} ${name} is on screen and on top`, m.h > 0 && m.top >= 0 && m.bottom <= m.vh && m.l >= 0 && m.r <= m.vw && m.onTop, JSON.stringify(m));
    }
    check(`${tag} no page errors`, errors.filter((e) => !/archive\.org|ERR_CERT|net::/.test(e)).length === 0, JSON.stringify(errors.slice(0, 2)));
  } catch (e) {
    check(`${tag} the run completed`, false, String(e).slice(0, 300));
  } finally {
    await ctx?.close().catch(() => {});
  }
}
await browser.close();
console.log(`\nqm-go-size-browser: ${pass} passed, ${fail} failed${MUTATE ? ` (mutation ${MUTATE})` : ""}`);
process.exit(fail ? 1 : 0);
