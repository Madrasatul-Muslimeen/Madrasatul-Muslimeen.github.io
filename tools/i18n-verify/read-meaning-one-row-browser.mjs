// PCF MSA J75 (the Owner, 22 Oct 2026, two phone screenshots of the Read view's Meaning flow): "Organise this view in
// mob. Make one row of buttons. All fits easily. Page number twice. Fix. Tiny line, takes space." Measured before, at
// 412px: English · Bangla · WbW on one line and 🔖 📖 ⤢ ⋯ on the next (the switches 164px + the tools 228px > a 380px
// bar); "↑ Page 176" and "Page 177" both shown at the top of the flow with a dashed line between; a rule under the menus.
// (1) On a phone (412, 390, 360; Mushaf on, Meaning open), the switches and the tools are ONE row, inside the bar.
// (2) The flow's top button reads "↑ Previous page" (its page number only in its tip), the page number shows once.
// (3) No dashed line above the first page's label; no rule under the menu row below 600px.
// (4) A computer (1280) keeps 📖's word and the menu row's rule.
// Run from the repository root, serve.js on :8080 (QR_BASE for another port).
//   --mutate=noshow   the ⋮ sheet's Show group has no switches (17 Nov 2026) -> the "Show group" checks fail at 412/390/360
//   --mutate=prevnum  the button names the page number     -> (2) fails
//   --mutate=rule     the first label keeps its dashed line -> (3) fails
//   --mutate=longlabels  "Surah list" and "English" in full -> (5) fails
import { chromium, newContext, openPage, goReadOn } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  noshow: ['<div class="qm-show-row">${sw("en", t("English"))}${sw("bn", t("Bangla"))}${sw("wbw", t("Word by Word"))}</div>', ""],
  prevnum: ['">↑ ${escapeHtml(t("Previous page"))}</button>', '">↑ ${escapeHtml(t("Page {page}", { page: num(Math.max(1, first - 1)) }))}</button>'],
  rule: ["[data-meaning-pages] > .meaning-page-rule:first-child { border-top: 0; padding-top: 0; }", ""],
  longlabels: ["@media (max-width: 479px) { #readListBtn .rl-short, #readMeaningLayersSlot .ml-short { display: inline; } #readListBtn .rl-long, #readMeaningLayersSlot .ml-long { display: none; } }", ""],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const W = { en: { prev: "↑ Previous page", page: "Page" }, bn: { prev: "↑ আগের পৃষ্ঠা", page: "পৃষ্ঠা" } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const lang of ["en", "bn"]) for (const [width, height] of [[412, 900], [390, 844], [360, 780], [1280, 860]]) {
  const tag = `[${lang} ${width}]`;
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [a, b] = MUT[MUTATE];
    await ctx.route("**/app/quranrevival.html*", async (r) => { const src = fs.readFileSync("app/quranrevival.html", "utf8"); if (!src.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) }); });
  }
  const { page: P, errors } = await openPage(ctx, "/app/quranrevival.html");
  const ev = (f, a) => P.evaluate(f, a);
  await ev(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove())); await P.waitForTimeout(800);
  if (!(await ev(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(500);
  await ev(() => { const u = document.getElementById("unitTypeSelect"); u.value = "surah"; u.dispatchEvent(new Event("change", { bubbles: true })); const s = document.getElementById("surahSelect"); s.value = "8"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForTimeout(2000);
  // PCF MSA J99: 📜 left the bar; the same switch through Options ▸ "Mushaf view". Updated in place, reason recorded.
  if (!(await ev(() => document.getElementById("mushafToggle").checked))) { await ev(() => { const t = document.getElementById("mushafToggle"); t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); }); await P.waitForTimeout(2000); }
  // PCF MSA J99: 📖 cycles Āyah → Meaning → Mushaf, so from the Mushaf it takes two taps to Meaning (via the plain reading).
  for (let i = 0; i < 3 && !(await ev(() => !!document.querySelector("[data-meaning-pages] .meaning-page-rule"))); i++) { await goReadOn(P); await P.waitForTimeout(1500); }
  await P.waitForFunction(() => document.querySelector("[data-meaning-pages] .meaning-page-rule"), null, { timeout: 20000 });
  await P.waitForTimeout(600);
  const m = await ev(() => {
    const r = (e) => e?.getBoundingClientRect();
    const bar = r(document.getElementById("readBar")), slot = r(document.getElementById("readMeaningLayersSlot")), end = r(document.getElementById("readBarEnd"));
    const tools = [...document.querySelectorAll("#readBarEnd > button")].filter((b) => b.getBoundingClientRect().width > 0).map((b) => { const x = b.getBoundingClientRect(); return { w: x.width, h: x.height, mid: (x.top + x.bottom) / 2 }; });
    const prev = document.querySelector("[data-meaning-prev]");
    const rule = document.querySelector("[data-meaning-pages] > .meaning-page-rule");
    const cs = getComputedStyle(rule), nav = getComputedStyle(document.getElementById("topNav"));
    const word = document.querySelector("#readMeaningBtn .read-meaning-word");
    return { bar: [bar.left, bar.right], slot: [slot.left, slot.top, slot.bottom, slot.right], end: [end.left, end.top, end.bottom, end.right], tools, prev: prev.textContent.trim(), prevTip: prev.title, rule: rule.textContent.trim(), ruleBorder: cs.borderTopStyle === "none" || parseFloat(cs.borderTopWidth) === 0, navLine: nav.borderBottomStyle !== "none" && parseFloat(nav.borderBottomWidth) > 0, word: !!word && word.getBoundingClientRect().width > 0, sw: document.documentElement.scrollWidth, vw: innerWidth };
  });
  if (width < 900) {
    const mid = (a) => (a[1] + a[2]) / 2;
    // UPDATED IN PLACE (17 Nov 2026, the Owner: "Show items should be inside the 3 dots"): below 900px the English · Bangla · WbW switches are no longer
    // on the bar (they are the "Show" group of the ⋮ sheet), so the bar's tools are ONE row on their own, inside the bar.
    check(`${tag} English · Bangla · WbW are NOT on the bar below 900px (parked, 0 wide)`, m.slot[3] - m.slot[0] < 1, JSON.stringify({ slot: m.slot }));
    const oneRow = m.tools.every((t) => Math.abs(t.mid - mid(m.end)) < 4);
    check(`${tag} 📖 ⤢ ⋮ and the rest of the right-hand tools are one row`, oneRow, JSON.stringify({ end: m.end, tools: m.tools }));
    check(`${tag} ...inside the bar, no sideways scroll, the tools 40px`, m.end[3] <= m.bar[1] + 1 && m.sw <= m.vw && m.tools.every((t) => t.w >= 35.5 && t.h >= 39.5) /* UPDATED IN PLACE, 29 Dec 2026: 🏠 beside Read on is 36 x 40, the size of the bar's ◂ ▸ since 15 Nov */, JSON.stringify(m));
    // the ⋮ sheet carries the Show group, and pressing a switch there presses the real one
    await ev(() => document.querySelector("#readQuickMenuSlot .ayah-quick-btn")?.click()); await P.waitForTimeout(500);
    const grp = await ev(() => { const boxes = [...document.querySelectorAll('#readQuickMenuSlot .qm-tiles :is([data-qm-tr="en"], [data-qm-tr="bn"], [data-qm-wbw])')]; return { shown: boxes.length > 0 && boxes.every((b) => b.getClientRects().length > 0), keys: boxes.map((b) => b.dataset.qmTr ?? "wbw").sort().join(), bn: document.querySelector('#readMeaningLayersSlot [data-meaning-layer="bn"]')?.checked }; });
    check(`${tag} the ⋮ sheet has the English, Bangla and Word by Word tiles (UPDATED IN PLACE 29 Dec 2026: since 2 Dec, "remove duplicate Translation n WbW buttons", the tiles stand in place of a second Show group)`, grp.shown && grp.keys === "bn,en,wbw", JSON.stringify(grp));
    await ev(() => document.querySelector('#readQuickMenuSlot [data-qm-layer="bn"]')?.click()); await P.waitForTimeout(700);
    const after = await ev(() => ({ bn: document.querySelector('#readMeaningLayersSlot [data-meaning-layer="bn"]')?.checked }));
    check(`${tag} pressing Bangla in the ⋮ sheet turns the real Bangla switch off (and the flow with it)`, grp.bn === true && after.bn === false, JSON.stringify([grp.bn, after.bn]));
    check(`${tag} no rule under the menu row below 600px`, !m.navLine);
  } else {
    check(`${tag} a computer keeps 📖's word and the menu row's rule`, m.word && m.navLine, JSON.stringify({ word: m.word, nav: m.navLine }));
  }
  check(`${tag} the flow's top button reads "${W[lang].prev}" (no page number on it; the number in its tip)`, m.prev === W[lang].prev && new RegExp(W[lang].page).test(m.prevTip), JSON.stringify({ prev: m.prev, tip: m.prevTip }));
  check(`${tag} the page number shows once at the top: "${m.rule}"`, new RegExp(W[lang].page).test(m.rule) && !/\d|[০-৯]/.test(m.prev));
  check(`${tag} no dashed line above the first page's label`, m.ruleBorder);
  check(`${tag} no page errors`, errors.length === 0, errors.slice(0, 2).join(" | "));
  await ctx.close();
}
// (5) The Owner, 22 Oct 2026: "Write only 'Surah', discard ' list', For English, write only Eng. Mushaf only icon." --
// the Read view opened from the Surah list (full screen, ☰ Surah on the bar), Meaning open: ONE row at 412.
for (const lang of ["en", "bn"]) {
  const tag = `[${lang} 412 from the list]`;
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width: 412, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [a, b] = MUT[MUTATE];
    await ctx.route("**/app/quranrevival.html*", async (r) => { const src = fs.readFileSync("app/quranrevival.html", "utf8"); await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) }); });
  }
  const { page: P } = await openPage(ctx, "/app/quranrevival.html");
  const ev = (f, a) => P.evaluate(f, a);
  await ev(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove())); await P.waitForTimeout(800);
  await ev(() => document.getElementById("readContentsBtn")?.click()); // the landing screen's Read: the Surah list
  await P.waitForFunction(() => document.querySelectorAll("#readContentsBody .rc-row").length > 0, null, { timeout: 15000 });
  await P.click('#readContentsBody .rc-row[data-rc-kind="surah"][data-rc-n="8"]'); await P.waitForTimeout(2500);
  // PCF MSA J99: 📜 left the bar; the same switch through Options ▸ "Mushaf view". Updated in place, reason recorded.
  if (!(await ev(() => document.getElementById("mushafToggle").checked))) { await ev(() => { const t = document.getElementById("mushafToggle"); t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); }); await P.waitForTimeout(2000); }
  // PCF MSA J99: 📖 cycles Āyah → Meaning → Mushaf, so from the Mushaf it takes two taps to Meaning (via the plain reading).
  for (let i = 0; i < 3 && !(await ev(() => !!document.querySelector("[data-meaning-pages] .meaning-page-rule"))); i++) { await goReadOn(P); await P.waitForTimeout(1500); }
  await P.waitForFunction(() => document.querySelector("[data-meaning-pages] .meaning-page-rule"), null, { timeout: 20000 });
  await P.waitForTimeout(600);
  const m = await ev(() => {
    const vis = (e) => e.getBoundingClientRect().width > 0;
    // PCF MSA J110 A (the Owner ticked A, 2 Nov 2026): on a phone the switches are behind ONE "Show ▾" in the same slot, so
    // the row holds that button instead of the three. Updated in place, reason recorded: "one row" is what is checked.
    const items = [document.getElementById("readListBtn"), ...[...document.querySelectorAll("#readMeaningLayersSlot label, #readMeaningLayersSlot [data-ml-menu]")].filter(vis), ...[...document.querySelectorAll("#readBarEnd > button")].filter(vis)];
    const mids = items.map((e) => { const r = e.getBoundingClientRect(); return Math.round((r.top + r.bottom) / 2); });
    return { mids, surah: document.querySelector("#readListBtn .read-list-word")?.innerText.trim(), eng: document.querySelector('#readMeaningLayersSlot [data-meaning-layer="en"]')?.parentElement.innerText.trim(), mushafWord: document.querySelector("#readMeaningBtn .read-meaning-word")?.getBoundingClientRect().width ?? 0, sw: document.documentElement.scrollWidth };
  });
  check(`${tag} ☰ "${lang === "en" ? "Surah" : "সূরা"}" (no " list") and the English switch "${lang === "en" ? "Eng" : "ইংরেজি"}"; 📖 a tile with its name (UPDATED IN PLACE 13 Dec 2026: the Owner picked style C for the view button, icon above name, "for all of them", in place of 22 Oct's "Mushaf only icon")`, m.surah === (lang === "en" ? "Surah" : "সূরা") && m.eng === (lang === "en" ? "Eng" : "ইংরেজি") && m.mushafWord > 0, JSON.stringify(m));
  check(`${tag} ☰ Surah, the switches and the tools are ONE row, no sideways scroll`, m.mids.every((y) => Math.abs(y - m.mids[0]) < 6) && m.sw <= 412, JSON.stringify(m));
  await ctx.close();
}
await browser.close();
console.log(`\n==== Read view Meaning flow on a phone: one row, the page number once, no extra lines (J75): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
