// The Owner, 2 Dec 2026 (two phone screenshots, the Reading View and the Āyah card): (1) the Reading View's āyah header puts the number beside the ⋮, the other
// buttons (status stripe, translation switch) to its left; (2) the āyah's ⋮ carries Word by Word and Ayah Card tiles; (3) a 🏠 Home on the Reading View's bar;
// (4) the Āyah card: the Approach block first under the two top bars, a 🏠 beside ×, and the Word by Word section's on/off switch.
// Run from the repository root with serve.js on :8080:  node tools/i18n-verify/ayah-menu-card-browser.mjs [--mutate=NAME]
//   oldorder    the number goes back between the stripe and the switch      -> "number beside the ⋮" FAILS
//   nowbwtile   no Word by Word tile in the āyah's ⋮                          -> the tile checks FAIL
//   noaycard    no Ayah Card tile                                            -> the tile checks FAIL
//   nobarhome   no 🏠 on the Reading View bar (phones, under 600px)           -> the bar-home checks FAIL
//   cardorder   the Approach block is back below the status blocks            -> "Approach first" FAILS
//   nocardhome  no 🏠 on the card's header                                   -> the card-home checks FAIL
//   nowbwswitch the section has no switch                                    -> the switch checks FAIL
// UPDATED in place, QR A3 (the Owner via the Architect, 12 Dec 2026): Word by Word is now one of the card's titled sections. Its
// switch (the 44px row with the switch drawn on its right) starts OFF, like every section, and a reopened card starts closed
// again, so the old "on by default" and "kept on this device" checks now read "off at first" and "a reopened card starts closed".
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const PAGE = "app/quranrevival.html", SHEET = "app/js/ayah-action-sheet.js", REND = "app/js/ayah-note-renderer.js";
const MUT = {
  oldorder: [PAGE, "${ayahStripeHtml(g.surah, a.ayah)}${trSwitchHtml(g.surah, a.ayah)}${lifted.badge}${meaningQuickMenuHtml(g.surah, a.ayah)}", "${ayahStripeHtml(g.surah, a.ayah)}${lifted.badge}${trSwitchHtml(g.surah, a.ayah)}${meaningQuickMenuHtml(g.surah, a.ayah)}"],
  nowbwtile: [PAGE, "wbwTile: { on: !!readMeaningLayers.wbw }, ayahCardTile: true", "ayahCardTile: true"],
  noaycard: [PAGE, "trTools: ayahTrState(surahNum, ayahNum), wbwTile: { on: !!readMeaningLayers.wbw }, ayahCardTile: true", "trTools: ayahTrState(surahNum, ayahNum), wbwTile: { on: !!readMeaningLayers.wbw }"],
  nobarhome: [PAGE, '{ const h = document.getElementById("readBarHomeBtn"); if (h) h.hidden = view !== "meaning"; }', '{ const h = document.getElementById("readBarHomeBtn"); if (h) h.hidden = true; }'],
  cardorder: [SHEET, '      <div class="ayah-sheet-body">${pickerHtml}</div>\n      <div class="ayah-sheet-status" data-ayah-sheet-status>', '      <div class="ayah-sheet-status" data-ayah-sheet-status>', '        </div>${statusBlocksHtml}\n      </div>\n', '        </div>${statusBlocksHtml}\n      </div>\n      <div class="ayah-sheet-body">${pickerHtml}</div>\n'],
  nocardhome: [SHEET, '${intro?.opening ? "" : `<button type="button" class="ayah-sheet-homebtn"', '${true ? "" : `<button type="button" class="ayah-sheet-homebtn"'],
  nowbwswitch: [SHEET, '<span class="ayah-sec-switch" aria-hidden="true"><span></span></span>', ''],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [lang, width] of [["en", 320], ["en", 390], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}]`;
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: width >= 768 ? 900 : 780 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b, a2, b2] = MUT[MUTATE]; let src = fs.readFileSync(file, "utf8");
    if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
    if (a2) { if (src.split(a2).length !== 2) throw new Error(`second anchor missing or not unique: ${MUTATE}`); src = src.split(a2).join(b2); } // the block moves: out of the top, in below the status blocks
    const glob = file === PAGE ? "**/app/quranrevival.html*" : `**/${file.slice(4)}*`;
    await ctx.route(glob, (r) => r.fulfill({ status: 200, contentType: file === PAGE ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8", body: src.split(a).join(b) }));
  }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  if (!(await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; }))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(700);
  const homeVisiblePlain = await page.evaluate(() => { const h = document.getElementById("readBarHomeBtn"); return !!h && h.getBoundingClientRect().width > 0; });
  await page.evaluate(() => document.getElementById("readOnCheck").click()); await page.waitForTimeout(1800);
  check(`${tag} POSITIVE CONTROL: Read on draws the āyāt, each with a header, a number and a ⋮`, await page.evaluate(() => document.querySelectorAll(".meaning-ayah-head .ayah-num-badge").length >= 2), "");
  const hdr = await page.evaluate(() => { const h = document.querySelector('.meaning-ayah[data-meaning-key="1:3"] .meaning-ayah-head'); h.scrollIntoView({ block: "center" }); const r = (e) => { if (!e) return null; const x = e.getBoundingClientRect(); return { l: x.left, r: x.right, w: x.width, h: x.height }; };
    return { sw: r(h.querySelector(".ayah-tr-switch")), badge: r(h.querySelector(".ayah-num-badge")), menu: r(h.querySelector(".ayah-quick-wrap")), stripe: r(h.querySelector(".ayah-stripe")), vw: innerWidth }; });
  check(`${tag} the number sits right beside the ⋮ (gap under 24px) and the switch stands to its left`, !!hdr.badge && !!hdr.menu && !!hdr.sw && hdr.sw.r <= hdr.badge.l + 0.5 && hdr.badge.r <= hdr.menu.l + 0.5 && hdr.menu.l - hdr.badge.r < 24, JSON.stringify(hdr));
  check(`${tag} the whole header is inside the screen`, !!hdr.menu && hdr.menu.r <= hdr.vw + 0.5 && hdr.sw.l >= 0, JSON.stringify(hdr));
  // the bar's Home
  const home = await page.evaluate(() => { const h = document.getElementById("readBarHomeBtn"); if (!h) return null; const r = h.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { w: r.width, h: r.height, l: r.left, r: r.right, hit: !!e && (e === h || h.contains(e)), vw: innerWidth }; });
  if (width < 600) check(`${tag} the Reading View's bar has 🏠 Home (a 36px-wide, 40px-tall target inside the screen, hit by a finger)`, !!home && home.w >= 36 && home.h >= 40 && home.l >= 0 && home.r <= home.vw + 0.5 && home.hit, JSON.stringify(home));
  // Updated in place 25 Dec 2026 (J181, a stale check): the Owner, 14 Dec 2026, asked for 🏠 on wider screens too, so from 600px Read on's own 🏠
  // (#readBarHomeBtn) is on the bar (36x40, inside the screen, hit by a finger); it was written when it was phones-only.
  else check(`${tag} from 600px Read on's own 🏠 is on the bar (36px wide, 40px tall, inside the screen, hit by a finger; the Owner, 14 Dec 2026)`, !!home && home.w >= 36 && home.h >= 40 && home.l >= 0 && home.r <= home.vw + 0.5 && home.hit, JSON.stringify(home));
  check(`${tag} Home is not on the ONE Ayah view's bar (it was asked for the Reading View)`, homeVisiblePlain === false, String(homeVisiblePlain));
  // the ⋮ tiles
  await page.evaluate(() => document.querySelector('.meaning-ayah[data-meaning-key="1:3"] .ayah-quick-btn').click()); await page.waitForTimeout(500);
  const tiles = await page.evaluate(() => { const m = document.querySelector('.meaning-ayah[data-meaning-key="1:3"]'); return { wbw: !!m.querySelector("[data-qm-wbw]"), ay: !!m.querySelector("[data-qm-ayahcard]"), wbwOn: document.querySelector('#readMeaningLayersSlot [data-meaning-layer="wbw"]')?.checked }; });
  check(`${tag} the āyah's ⋮ has a Word by Word tile and an Ayah Card tile`, tiles.wbw && tiles.ay, JSON.stringify(tiles));
  if (tiles.wbw) {
    await page.evaluate(() => document.querySelector('.meaning-ayah[data-meaning-key="1:3"] [data-qm-wbw]').click()); await page.waitForTimeout(1200);
    const after = await page.evaluate(() => document.querySelector('#readMeaningLayersSlot [data-meaning-layer="wbw"]')?.checked);
    check(`${tag} the Word by Word tile flips the view's own Word by Word layer`, after === !tiles.wbwOn, JSON.stringify([tiles.wbwOn, after]));
    await page.evaluate(() => document.querySelector('.meaning-ayah[data-meaning-key="1:3"] .ayah-quick-btn')?.click()); await page.waitForTimeout(500);
  }
  if (tiles.ay) {
    await page.evaluate(() => document.querySelector('.meaning-ayah[data-meaning-key="1:3"] [data-qm-ayahcard]')?.click()); await page.waitForTimeout(1500);
  } else {
    await page.evaluate(() => document.querySelector(".ayah-stripe-chip.appr")?.click()); await page.waitForTimeout(1500);
  }
  const card = await page.evaluate(() => {
    const s = document.querySelector("[data-ayah-sheet]"); if (!s) return null; const r = (e) => { if (!e) return null; const x = e.getBoundingClientRect(); return { l: x.left, r: x.right, t: x.top, b: x.bottom, w: x.width, h: x.height }; };
    const body = s.querySelector(".ayah-sheet-body"), status = s.querySelector("[data-ayah-sheet-status]"), head = s.querySelector(".ayah-sheet-header"), tools = s.querySelector(".ayah-sheet-head-tools");
    return { up: s.hasAttribute("data-tools-up"), key: s.dataset.unitKey, body: r(body), status: r(status), home: r(s.querySelector("[data-ayah-sheet-home]")), close: r(s.querySelector(".ayah-sheet-close")), back: r(s.querySelector(".ayah-sheet-homeback")), tools: r(tools), head: r(head),
      sw: r(s.querySelector('[data-ayah-sec-head="wbw"] .ayah-sec-switch')), swOn: s.querySelector('[data-ayah-sec-head="wbw"] [data-ayah-sec-toggle]')?.getAttribute("aria-expanded"), wbwBodyHidden: s.querySelector('[data-ayah-sec-body="wbw"]')?.hidden, order: body && status ? !!(body.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING) : null };
  });
  check(`${tag} the Ayah Card tile opens the card of āyah 1:3`, !!card && /1:3/.test(card.key ?? ""), JSON.stringify(card?.key));
  if (card) {
    // UPDATED IN PLACE v17.45 (the Owner, 26 Dec 2026: on a PC "move all those menu buttons/ icons just above the Ayah"): on the two-column
    // card (data-tools-up) the controls sit in the Full text half, so the Approach block is under the card's top bar (the title), not under them.
    check(`${tag} the card: the Approach block comes first, under the top bar(s) (before the status blocks)`, card.order === true && !!card.body && !!card.tools && card.body.t >= (card.up ? card.head.b : card.tools.b) - 2 && card.body.t < card.status.t, JSON.stringify({ o: card.order, body: card.body, tools: card.tools, status: card.status }));
    // UPDATED v17.45: on the two-column card 🏠 and × are in the Full text row, where the compact row's buttons are 36px (approved by the Owner, 26 Dec 2026).
    check(`${tag} the card: 🏠 Home is beside ×, a ≥${card.up ? 36 : 40}px target, left of ×`, !!card.home && !!card.close && card.home.w >= (card.up ? 36 : 40) && card.home.h >= (card.up ? 36 : 40) && card.home.r <= card.close.l + 1 && Math.abs(card.home.t - card.close.t) < 6, JSON.stringify({ home: card.home, close: card.close, back: card.back }));
    check(`${tag} the card's Word by Word section has an on/off switch (a ≥40px target), off at first`, !!card.sw && card.sw.h >= 40 && card.sw.w >= 40 && card.swOn === "false" && card.wbwBodyHidden === true, JSON.stringify({ sw: card.sw, on: card.swOn, hidden: card.wbwBodyHidden }));
    if (card.sw) {
      await page.evaluate(() => document.querySelector('[data-ayah-sec-head="wbw"] .ayah-sec-switch').click()); await page.waitForTimeout(300);
      const on = await page.evaluate(() => ({ on: document.querySelector('[data-ayah-sec-head="wbw"] [data-ayah-sec-toggle]').getAttribute("aria-expanded"), vis: document.querySelector("[data-ayah-sheet-wbwbody]").getClientRects().length }));
      check(`${tag} switched on: the section's words show and the switch reads on`, on.on === "true" && on.vis > 0, JSON.stringify(on));
      await page.evaluate(() => document.querySelector('[data-ayah-sec-head="wbw"] .ayah-sec-switch').click()); await page.waitForTimeout(300);
      const off = await page.evaluate(() => ({ on: document.querySelector('[data-ayah-sec-head="wbw"] [data-ayah-sec-toggle]').getAttribute("aria-expanded"), hidden: document.querySelector('[data-ayah-sec-body="wbw"]').hidden, vis: document.querySelector("[data-ayah-sheet-wbwbody]").getClientRects().length }));
      check(`${tag} switched off: the section's words are hidden and the switch reads off`, off.on === "false" && off.hidden === true && off.vis === 0, JSON.stringify(off));
      await page.evaluate(() => document.querySelector('[data-ayah-sec-head="wbw"] .ayah-sec-switch').click()); await page.waitForTimeout(300);
      await page.evaluate(() => document.querySelector(".ayah-sheet-close").click()); await page.waitForTimeout(500);
      await page.evaluate(() => document.querySelector('.meaning-ayah[data-meaning-key="1:3"] .ayah-quick-btn').click()); await page.waitForTimeout(400);
      await page.evaluate(() => document.querySelector('.meaning-ayah[data-meaning-key="1:3"] [data-qm-ayahcard]')?.click()); await page.waitForTimeout(1500);
      const kept = await page.evaluate(() => document.querySelector('[data-ayah-sec-body="wbw"]')?.hidden);
      check(`${tag} a reopened card starts with the section closed again`, kept === true, String(kept));
    }
    await page.evaluate(() => document.querySelector("[data-ayah-sheet-home]")?.click()); await page.waitForTimeout(1200);
    const away = await page.evaluate(() => ({ sheet: !!document.querySelector("[data-ayah-sheet]")?.getClientRects().length, wheel: !!document.getElementById("wheelSection")?.getClientRects().length }));
    check(`${tag} 🏠 on the card closes it and shows the landing page`, !away.sheet && away.wheel, JSON.stringify(away));
  }
  await ctx.close();
}
await browser.close();
console.log(`\n==== āyah menu and card (2 Dec): ${pass} passed, ${fail} failed ${MUTATE ? `[MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
