// PCF MSA J172 (QR Lead larger-text audit, 25 Dec 2026; the MSA Architect's Option 2): Mapping My Journey's view row.
// With the phone's text set larger the Folders / Timeline / Path buttons cut their words ("Folde", "Timeli"). Now the three
// views sit in their own wrapper; only when a word would be cut do they take a line of their own, with ← and ⋯ left on
// line 1. At normal text nothing changes. Measured at 320, 390, 768 and 1280, text 16, 20, 22 and 24px, English and Bangla.
// Run from the repository root with serve.js on :8080 (or QR_BASE=...). Each mutation (env MUT=NAME) must fail by name:
//   nofit    fitViewRow never adds .vt-own-line               -> "(a) every view word whole" fails
//   eager    the views always take their own line             -> "(c) normal text: one row, as before" fails
//   nomenu   ⋯ no longer pushed to the right of line 1         -> "(b) ← and ⋯ on line 1, the views on their own line" fails
//   noshrink the views shrink below their words on their line -> "(a) every view word whole" fails
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "fs";

const F = "app/journey-map.html";
const MUT = process.env.MUT || "";
const MUTS = {
  nofit: [['      if (cut) viewToggle.classList.add("vt-own-line");\n', ""]],
  eager: [['      if (cut) viewToggle.classList.add("vt-own-line");\n', '      viewToggle.classList.add("vt-own-line");\n']],
  nomenu: [["  #viewToggle.vt-own-line .page-menu-wrap { margin-left: auto; }\n", ""]],
  noshrink: [["  #viewToggle.vt-own-line .view-toggle-btn { flex: 1 0 auto; }\n", ""]],
};
if (MUT && !MUTS[MUT]) throw new Error(`unknown mutation ${MUT}`);
let pass = 0, fail = 0, served = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const SHOTS = process.env.SHOTS || "";
const browser = await chromium.launch();

// The row as it is on screen: each view button's words (cut?), the line each item sits on, and finger sizes.
const measure = (P) => P.evaluate(() => {
  const row = document.getElementById("viewToggle"), rb = row.getBoundingClientRect();
  const back = document.getElementById("backLink").getBoundingClientRect();
  const menu = row.querySelector("[data-bar-palette-toggle='pageMenu']").getBoundingClientRect();
  const btns = [...row.querySelectorAll(".view-toggle-btn")].map((b) => {
    const r = b.getBoundingClientRect();
    return { t: b.textContent.trim(), w: r.width, h: r.height, top: r.top, left: r.left, right: r.right, cut: b.scrollWidth > b.clientWidth + 1 };
  });
  const all = [back, menu, ...btns];
  const overlap = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j];
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top) > 1) overlap.push(`${i}/${j}`);
  }
  return { own: row.classList.contains("vt-own-line"), rowL: rb.left, rowR: rb.right, vw: innerWidth,
    back: { top: back.top, w: back.width, h: back.height }, menu: { top: menu.top, right: menu.right, w: menu.width, h: menu.height }, btns, overlap };
});

for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1280, 900]]) {
  for (const lang of ["en", "bn"]) {
    for (const px of [16, 20, 22, 24]) {
      const tag = `${width} ${lang} ${px}px`;
      let ctx;
      try {
        ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height } });
        if (MUT) {
          let src = fs.readFileSync(F, "utf8");
          for (const [a, b] of MUTS[MUT]) { const n = src.split(a).length - 1; if (!n) throw new Error(`mutation text not found: ${a}`); src = src.split(a).join(b); served += n; }
          await ctx.route("**/app/journey-map.html*", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src }));
        }
        await ctx.addInitScript((p) => { if (p !== 16) document.addEventListener("DOMContentLoaded", () => { document.documentElement.style.fontSize = p + "px"; }); }, px);
        const { page: P, errors } = await openPage(ctx, "/app/journey-map.html#folders");
        await P.waitForFunction(() => document.getElementById("viewToggle")?.getBoundingClientRect().height > 0 && document.querySelector(".view-toggle-btn")?.getBoundingClientRect().width > 0, null, { timeout: 15000 });
        if (lang === "bn") await P.waitForFunction(() => !/Folders/.test(document.querySelector('.view-toggle-btn[data-view="folders"]').textContent), null, { timeout: 8000 });
        await P.evaluate(() => document.fonts.ready);
        await P.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const m = await measure(P);
        const bt = m.btns;
        check(`${tag}: (a) every view word whole (${bt.map((b) => b.t).join(" / ")})`, bt.every((b) => !b.cut && b.w > 0), bt.filter((b) => b.cut).map((b) => `${b.t} ${Math.round(b.w)}px`).join(", "));
        check(`${tag}: (a) nothing overlaps and nothing leaves the screen`, m.overlap.length === 0 && bt.every((b) => b.left >= -1 && b.right <= m.vw + 1) && m.menu.right <= m.vw + 1, JSON.stringify({ o: m.overlap, r: bt.map((b) => Math.round(b.right)), menu: Math.round(m.menu.right) }));
        check(`${tag}: (a) finger-sized (← and ⋯ 40px, each view 40px tall)`, m.back.w >= 39.5 && m.back.h >= 39.5 && m.menu.h >= 39.5 && m.menu.w >= 39.5 && bt.every((b) => b.h >= 39.5), JSON.stringify({ back: m.back, menu: m.menu, h: bt.map((b) => b.h) }));
        const sameLine = (a, b) => Math.abs(a - b) < 6;
        if (m.own) {
          const viewsTop = Math.min(...bt.map((b) => b.top));
          check(`${tag}: (b) ← and ⋯ on line 1, the views on their own line`, sameLine(m.back.top, m.menu.top) && viewsTop > m.back.top + m.back.h - 2 && m.menu.right >= m.rowR - 2, JSON.stringify({ back: m.back.top, menu: m.menu, viewsTop, rowR: m.rowR }));
        } else {
          check(`${tag}: (b) one row: ←, the three views and ⋯ on one line`, bt.every((b) => sameLine(b.top + b.h / 2, m.back.top + m.back.h / 2)) && sameLine(m.menu.top + m.menu.h / 2, m.back.top + m.back.h / 2), JSON.stringify({ back: m.back.top, tops: bt.map((b) => b.top), menu: m.menu.top }));
        }
        if (px === 16) check(`${tag}: (c) normal text: one row, as before`, !m.own);
        if (px >= 22 && width === 320) check(`${tag}: (c) the fix is in use here (the words would be cut on one row)`, m.own);
        if (SHOTS && (width === 320 || width === 390) && (px === 16 || px === 24)) { await P.evaluate(() => document.getElementById("viewToggle").scrollIntoView({ block: "center" })); const rb = await P.evaluate(() => { const b = document.getElementById("viewToggle").getBoundingClientRect(); return { y: b.top, h: b.height }; }); await P.screenshot({ path: `${SHOTS}/j172-${width}-${lang}-${px}.png`, clip: { x: 0, y: Math.max(0, rb.y - 30), width, height: rb.h + 60 } }); }
        check(`${tag}: (d) no page errors`, errors.length === 0, errors.join(" | ").slice(0, 300));
      } catch (e) {
        check(`${tag}: ran to the end`, false, String(e.message || e).slice(0, 300));
      } finally { await ctx?.close(); }
    }
  }
}
await browser.close();
if (MUT) { console.log(`mutation ${MUT}: ${served} replacement(s) served`); if (!served) { console.log("  FAIL  mutation text not found"); fail++; } }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
