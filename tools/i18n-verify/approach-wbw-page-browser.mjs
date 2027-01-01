// PCF MSA J167 (the Owner, 24 Dec 2026, Mastery Wheel ▸ Take an Approach ▸ Word by Word with the Study Unit on Page: "Enable Approach by page";
// ticked "Open the whole page"): on a Page unit the walk card offers "Study this page" (no āyah choice). It opens that page in Read on with the
// words under every āyah and a visible "Back to the walk" (the way-back law); back returns to the walk, which goes on over the page itself, and
// the reader's own view (the wheel, Read on off, their WbW choice) comes back. A Range still asks which āyah (5 Dec rule, unchanged).
// Updated in place for PCF MSA J198 (the one Approach Card replaced the walk sheet): the same abilities, checked on the card.
// "Skip to record" is gone (the stages are on the card from the start).
// Run from the repository root with serve.js on :8080:  node tools/i18n-verify/approach-wbw-page-browser.mjs [--mutate=NAME]
//   nopage     the page card is gone (the āyah choice again)   -> "a Page unit offers Study this page, with no āyah choice"
//   noreadon   the page opens without Read on                  -> "the page opens in Read on"
//   nowbw      the words are not turned on for the page        -> "every āyah of the page has its words under it"
//   noback     no way back to the walk                         -> "a visible Back to the walk"
//   nohold     the walk forgets the page study                 -> "back at the walk: the question, over the page"
//   norestore  the reader's WbW choice is not restored         -> "[en 834] the reader's own Read on is back: Word by Word off, as they left it"
//   allunits   a Range is offered the page card too            -> "[Range] still asks which āyah"
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MODF = "app/js/approach-tools.js", CARD = "app/js/approach-card.js";
const MUT = {
  nopage: [CARD, 'if (choose && i.unitType === "page") {', 'if (false) {'],
  noreadon: ["app/quranrevival.html", 'if (!readMeaningOn) { readMeaningOn = true; try { localStorage.setItem(READ_MEANING_KEY, "1"); } catch { /* per device only */ } paintReadMeaningBtn(); }\n        await navigateToAyah(s, a, "read");', 'await navigateToAyah(s, a, "read");'],
  nowbw: ["app/quranrevival.html", 'if (!readMeaningLayers.wbw) readMeaningLayers = { ...readMeaningLayers, wbw: true }; // not kept', 'void 0; // not kept'],
  noback: ["app/quranrevival.html", '      setAppReturn(t("Back to the Approach Card"), "", backToCard);\n', "\n"],
  nohold: [CARD, 'case "studypage": s.pageStudy = info().unitKey; s.saved = null;', 'case "studypage": s.saved = null;'],
  norestore: ["app/quranrevival.html", 'if (!!readMeaningLayers.wbw !== was.wbw) readMeaningLayers = { ...readMeaningLayers, wbw: was.wbw };', 'void 0;'],
  allunits: [CARD, 'if (choose && i.unitType === "page") {', 'if (choose) {'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 400)}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
// the fixture tenant's wheel has a "memorise" slice; it takes the Word by Word family here (approach_04 in approach-tools.js)
const fixtureAlias = (src) => { const a = 'approach_01: "recite",'; if (src.split(a).length !== 2) throw new Error("alias anchor"); return src.replace(a, `memorise: "wbw", ${a}`); };
async function start(lang, width, { wbwOff = false } = {}) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.route("**/gtaf_bangla_timestamps.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  const [mf, ma, mb] = MUTATE ? MUT[MUTATE] : [];
  const serve = (path) => ctx.route(`**/${path}*`, (r) => {
    let src = fs.readFileSync(path, "utf8");
    if (path === MODF) src = fixtureAlias(src);
    if (path === mf) { const n = src.split(ma).length - 1; if (n !== 1) throw new Error(`mutation text not found (or not unique: ${n}): ${MUTATE}`); src = src.replace(ma, mb); }
    return r.fulfill({ status: 200, contentType: path.endsWith(".html") ? "text/html; charset=utf-8" : "application/javascript", body: src });
  });
  await serve(MODF);
  if (mf && mf !== MODF) await serve(mf);
  if (wbwOff) await ctx.addInitScript(() => { try { localStorage.setItem("qr.readMeaningLayers", JSON.stringify({ en: true, bn: true, wbw: false })); } catch {} });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
  await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'), null, { timeout: 15000 });
  return { ctx, page, errors };
}
const setUnit = async (page, type, n) => {
  // the Owner's screenshot: page 3, Al-Baqara (the page numbers are those of the chosen sūrah)
  await page.evaluate(() => { const s = document.getElementById("surahSelect"); if (s.value !== "2") { s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForTimeout(800);
  await page.evaluate((type) => { const s = document.getElementById("unitTypeSelect"); s.value = type; s.dispatchEvent(new Event("change", { bubbles: true })); }, type);
  if (n) {
    await page.waitForFunction((n) => [...document.getElementById("unitNumSelect").options].some((o) => o.value === String(n)), n, { timeout: 10000 });
    await page.evaluate((n) => { const s = document.getElementById("unitNumSelect"); s.value = String(n); s.dispatchEvent(new Event("change", { bubbles: true })); }, n);
  }
  await page.waitForTimeout(600);
};
const openWalk = async (page) => { await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true }))); await page.waitForFunction(() => document.querySelector('[data-approach-card]:not(.ac-flow) .ac-q'), null, { timeout: 5000 });
  await page.evaluate(() => document.querySelector('[data-approach-card]:not(.ac-flow) [data-ac-panel="action"][aria-expanded="false"]')?.click()); await page.waitForTimeout(300); }; // the Owner, 1 Jan 2027: the tools are under Action
const walk = (page) => page.evaluate(() => { const h = document.querySelector('[data-approach-card]:not(.ac-flow)'), shown = !!h && h.style.display !== "none" && !!h.querySelector(".ac-q");
  return { open: shown, text: shown ? h.innerText : "", studyPage: !!h?.querySelector('[data-ac-choose]') && !!h?.querySelector('button.ac-go[data-ac-act="studypage"]'), ayahChoice: !!h?.querySelector("[data-ac-ayah]"), pageGo: !!h?.querySelector('[data-ac-tools] [data-ac-act="studypage"]'),
    unit: document.getElementById("unitTypeSelect").value, pageNum: document.getElementById("unitNumSelect").value, btnH: h?.querySelector('button.ac-go[data-ac-act="studypage"]')?.getBoundingClientRect().height ?? 0 }; });
for (const [lang, width] of [["en", 390], ["en", 834], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}]`;
  let o;
  try {
    o = await start(lang, width, { wbwOff: width === 834 }); const { page } = o;
    await setUnit(page, "page", 3);
    await openWalk(page);
    const w1 = await walk(page);
    check(`${tag} a Page unit offers Study this page, with no āyah choice`, w1.studyPage && !w1.ayahChoice, w1.text.slice(0, 200));
    check(`${tag} the button reads ${lang === "bn" ? "এই পৃষ্ঠা পড়ুন" : "Study this page"} and is a 40px target`, w1.text.includes(lang === "bn" ? "এই পৃষ্ঠা পড়ুন" : "Study this page") && w1.btnH >= 40, `${w1.btnH}`);
    await page.evaluate(() => document.querySelector('[data-approach-card]:not(.ac-flow) button.ac-go[data-ac-act="studypage"]')?.click());
    await page.waitForFunction(() => document.querySelectorAll("#pageViewContainer .meaning-ayah").length > 0, null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(800);
    const rd = await page.evaluate(() => { const ays = [...document.querySelectorAll("#pageViewContainer .meaning-ayah:not(.out)")];
      const back = [...document.querySelectorAll("button, a")].find((b) => /Back to the Approach Card|পদ্ধতি কার্ডে ফিরুন/.test(b.textContent) && b.getBoundingClientRect().height > 0);
      return { walkGone: !!document.querySelector('[data-approach-card]:not(.ac-flow)') && document.querySelector('[data-approach-card]:not(.ac-flow)').getClientRects().length === 0 /* drawn nowhere, in a block or over the page */, readOn: !document.getElementById("readBarHomeBtn")?.hidden && !document.body.classList.contains("one-ayah-plain"),
        n: ays.length, pages: [...new Set(ays.map((a) => a.dataset.meaningPage))], withWords: ays.filter((a) => a.querySelector(".wbw-strip")?.getBoundingClientRect().height > 0).length, back: !!back }; });
    check(`${tag} the walk steps aside and the page opens in Read on`, rd.walkGone && rd.readOn, JSON.stringify(rd));
    check(`${tag} it is the whole of page 3, every āyah of it`, rd.n >= 3 && rd.pages.length === 1 && rd.pages[0] === "3", JSON.stringify(rd));
    check(`${tag} every āyah of the page has its words under it`, rd.n > 0 && rd.withWords === rd.n, JSON.stringify(rd));
    check(`${tag} a visible Back to the Approach Card`, rd.back, JSON.stringify(rd));
    await page.evaluate(() => [...document.querySelectorAll("button, a")].find((b) => /Back to the Approach Card|পদ্ধতি কার্ডে ফিরুন/.test(b.textContent) && b.getBoundingClientRect().height > 0)?.click());
    await page.waitForFunction(() => { const h = document.querySelector('[data-approach-card]:not(.ac-flow)'); return h && h.style.display !== "none"; }, null, { timeout: 5000 }).catch(() => {});
    const w2 = await walk(page);
    check(`${tag} back at the card: over the page, with no choice asked`, w2.open && !w2.studyPage && !w2.ayahChoice && w2.unit === "page" && w2.pageNum === "3", w2.text.slice(0, 200));
    check(`${tag} the card keeps a 📖 Study this page button`, w2.pageGo);
    const vw = await page.evaluate(() => ({ wheel: !!document.querySelector("#wheelContainer .wheel-seg") && (document.querySelector("#wheelContainer").getBoundingClientRect().height > 0 || !!document.querySelector('body.pc-blocks [data-pcb="wheel"] .pcb-cover .ac')), // J199: on a PC the card lies over the wheel in block 3
      readOnStored: localStorage.getItem("qr.readMeaning"), wbw: JSON.parse(localStorage.getItem("qr.readMeaningLayers") || "{}").wbw }));
    check(`${tag} the reader's own view is back (the wheel; their WbW choice kept)`, vw.wheel && (width === 834 ? vw.wbw === false : vw.wbw !== false), JSON.stringify(vw));
    check(`${tag} the card offers the stages for the page`, await page.evaluate(() => document.querySelectorAll('[data-approach-card]:not(.ac-flow) [data-ac-stage]').length > 0));
    if (width === 834) {
      // this reader keeps Word by Word OFF in Read on: the page study turned it on for the walk only, so their own Read on shows no words again
      await page.evaluate(() => document.querySelector('[data-approach-card]:not(.ac-flow) [data-ac-act="leave"]')?.click()); await page.waitForTimeout(400);
      if (!(await page.evaluate(() => (document.getElementById("tabReadBtn")?.getBoundingClientRect().width ?? 0) > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
      await page.click("#tabReadBtn"); await page.waitForTimeout(1200);
      await page.evaluate(() => { const c = document.getElementById("readOnCheck"); if (!c.checked) { c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); } });
      await page.waitForFunction(() => document.querySelectorAll("#pageViewContainer .meaning-ayah").length > 0, null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(600);
      const own = await page.evaluate(() => ({ n: document.querySelectorAll("#pageViewContainer .meaning-ayah:not(.out)").length, words: [...document.querySelectorAll("#pageViewContainer .meaning-ayah:not(.out) .wbw-strip")].filter((e) => e.getBoundingClientRect().height > 0).length,
        box: document.querySelector('#readMeaningLayersSlot [data-meaning-layer="wbw"]')?.checked }));
      check(`${tag} the reader's own Read on is back: Word by Word off, as they left it`, own.n > 0 && own.words === 0 && own.box === false, JSON.stringify(own));
    }
    check(`${tag} no page errors`, o.errors.length === 0, o.errors.join(" | "));
  } catch (err) { check(`${tag} the run finished`, false, String(err)); }
  await o?.ctx.close();
}
{ // Unchanged: a Range still asks which āyah.
  let o;
  try {
    o = await start("en", 390); const { page } = o;
    await setUnit(page, "range"); await openWalk(page);
    const w = await walk(page);
    check("[Range] still asks which āyah", w.ayahChoice && !w.studyPage, w.text.slice(0, 200));
  } catch (err) { check("[Range] the run finished", false, String(err)); }
  await o?.ctx.close();
}
await browser.close();
console.log(`\n==== Word by Word by page (J167): ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
