// PCF MSA J177 (the Owner, 25 Dec 2026, a screenshot of the Āyah card with an arrow): "Move 'Status...' above the 'Take...'".
// The Āyah card's lower half now reads: Status of Approach, Take an Approach, Record Your Progress (+ Level of Difficulty),
// Word by Word, Related āyāt. Real card at 2:255, at 320, 390, 768 and 1280, in English and Bangla, text 16px and 22px.
// Run from the repository root with serve.js on :8080 (or QR_BASE=...). Each mutation (env MUT=NAME) must fail by name:
//   bottom   the Status block back at the bottom (where it was)   -> "(a) Status of Approach is above Take an Approach" fails
//   border   the top wrapper keeps .ayah-sheet-status's top line -> "(b) no dividing line above Status" fails
//   line     Take an Approach loses its dividing line            -> "(b) a dividing line between Status and Take" fails
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "fs";

const S = "app/js/ayah-action-sheet.js", H = "app/quranrevival.html";
const MUT = process.env.MUT || "";
const MUTS = {
  bottom: [[S, '${intro?.opening ? approachStatusBlockHtml : ""}${statusBlocksHtml}', "${approachStatusBlockHtml}${statusBlocksHtml}"], [S, "data-ayah-sheet-status-top>${approachStatusBlockHtml}", "data-ayah-sheet-status-top>"]],
  border: [[H, ".ayah-sheet-status.ayah-sheet-status-top { border-top: 0; margin-top: 0; padding-top: 0.15rem; }", ""]],
  line: [[H, ".ayah-sheet-status-top + .ayah-sheet-body { border-top: 1px solid var(--card-line); margin-top: 0.4rem; padding-top: 0.3rem; }", ""]],
};
if (MUT && !MUTS[MUT]) throw new Error(`unknown mutation ${MUT}`);
let pass = 0, fail = 0, served = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const SHOTS = process.env.SHOTS || "";
const browser = await chromium.launch();

async function open(lang, width, height, px) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUT) {
    const files = [...new Set(MUTS[MUT].map((m) => m[0]))];
    for (const file of files) {
      let src = fs.readFileSync(file, "utf8");
      for (const [f, a, b] of MUTS[MUT]) {
        if (f !== file) continue;
        const n = src.split(a).length - 1;
        if (!n) throw new Error(`mutation text not found: ${a}`);
        src = src.split(a).join(b); served += n;
      }
      await ctx.route(`**/${file}*`, (r) => r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8", body: src }));
    }
  }
  await ctx.addInitScript((p) => { if (p !== 16) document.addEventListener("DOMContentLoaded", () => { document.documentElement.style.fontSize = p + "px"; }); }, px);
  const { page: P, errors } = await openPage(ctx, "/app/quranrevival.html");
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn");
  await P.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge^="2:"]'), null, { timeout: 15000 });
  await P.evaluate(() => { const el = document.getElementById("ayahSelect"); el.value = "255"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="2:255"]'), null, { timeout: 8000 });
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await P.evaluate(() => document.querySelector('[data-ayah-num-badge="2:255"]')?.click());
  await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] [data-ayah-sec]"), null, { timeout: 8000 });
  return { ctx, P, errors };
}

for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1280, 900]]) {
  for (const lang of ["en", "bn"]) {
    for (const px of [16, 22]) {
      const tag = `${width} ${lang} ${px}px`;
      let ctx;
      try {
        const o = await open(lang, width, height, px); ctx = o.ctx; const { P, errors } = o;
        const m = await P.evaluate(() => {
          const sheet = document.querySelector("[data-ayah-sheet]");
          const top = sheet.querySelector("[data-ayah-sheet-status-top]");
          const statusSec = sheet.querySelector('[data-ayah-sec="status"]'), take = sheet.querySelector('[data-ayah-sec="approach"]');
          const rec = sheet.querySelector('[data-ayah-sec="record"]'), wbw = sheet.querySelector('[data-ayah-sec="wbw"]');
          const marks = sheet.querySelector("[data-ayah-sheet-marks]"), body = sheet.querySelector(".ayah-sheet-body");
          const before = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
          const ids = [...sheet.querySelectorAll("[data-ayah-sec]")].map((s) => s.dataset.ayahSec);
          return {
            ids: ids.join(","),
            inTop: !!(top && statusSec && top.contains(statusSec)),
            statusTopFirst: before(statusSec, take) && statusSec.getBoundingClientRect().bottom <= take.getBoundingClientRect().top + 1,
            topJustBeforeBody: !!(top && top.nextElementSibling === body),
            restOrder: before(take, rec) && (!marks || (before(rec, marks) && before(marks, wbw))) && before(rec, wbw),
            topBorder: top ? getComputedStyle(top).borderTopWidth : "none",
            bodyBorder: getComputedStyle(body).borderTopWidth,
            oneStatus: sheet.querySelectorAll('[data-ayah-sec="status"]').length,
          };
        });
        check(`${tag}: (a) Status of Approach is above Take an Approach (first in the card's lower half)`, m.inTop && m.statusTopFirst && m.topJustBeforeBody && m.ids.split(",")[0] === "status", JSON.stringify(m));
        check(`${tag}: (a) nothing else moved (Take, Record, Level of Difficulty, Word by Word, Related āyāt in their order; one Status)`, m.restOrder && m.oneStatus === 1 && m.ids === "status,approach,record,wbw,related", m.ids);
        check(`${tag}: (b) no dividing line above Status`, m.topBorder === "0px", m.topBorder);
        check(`${tag}: (b) a dividing line between Status and Take an Approach`, parseFloat(m.bodyBorder) >= 1, m.bodyBorder);
        // Open Status: its squares and See on the wheel are on screen, inside the card, and really reachable by a finger.
        await P.evaluate(() => document.querySelector('[data-ayah-sec-head="status"] [data-ayah-sec-toggle]').click());
        await P.waitForFunction(() => document.querySelector('[data-ayah-sec-body="status"]:not([hidden]) [data-ayah-sheet-see-wheel]')?.getBoundingClientRect().height > 0, null, { timeout: 5000 });
        await P.evaluate(() => document.querySelector("[data-ayah-sheet-see-wheel]").scrollIntoView({ block: "center" }));
        const r = await P.evaluate(() => {
          const sheet = document.querySelector("[data-ayah-sheet]"), sb = sheet.getBoundingClientRect();
          const w = sheet.querySelector("[data-ayah-sheet-see-wheel]"), wb = w.getBoundingClientRect();
          const hit = document.elementFromPoint(wb.left + wb.width / 2, wb.top + wb.height / 2);
          const body = sheet.querySelector('[data-ayah-sec-body="status"]');
          const kids = [...body.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().width > 0);
          const out = kids.filter((e) => { const b = e.getBoundingClientRect(); return b.left < sb.left - 1 || b.right > sb.right + 1; });
          return { reach: !!hit && (hit === w || w.contains(hit)), h: wb.height, inside: wb.left >= sb.left - 1 && wb.right <= sb.right + 1, out: out.length,
            open: [...sheet.querySelectorAll("[data-ayah-sec-body]")].filter((b) => !b.hidden).map((b) => b.dataset.ayahSecBody).join(",") };
        });
        check(`${tag}: (c) Status opens alone, See on the wheel inside the card and reachable (>= 40px)`, r.open === "status" && r.reach && r.inside && r.h >= 40 && r.out === 0, JSON.stringify(r));
        if (SHOTS && px === 22 && (width === 390 || width === 1280)) await P.screenshot({ path: `${SHOTS}/j177-${width}-${lang}-${px}.png` });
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
