// The Owner, 3 Dec 2026 ("Enable Auju n Bism as Ayah Card", option A): the title of the Aʿūdhu / Bismillah block at a sūrah's start opens that item's Āyah card (with Record Your
// Progress), kept in Al-Fātiḥah's records. From another sūrah the reader is taken to Al-Fātiḥah and the card opens there, with a way back (the way-back law).
// UPDATED IN PLACE 26 Dec 2026 (J192): the blocks start closed behind chips, so each block is opened (openChips) before its title is tapped.
// Run from the repository root:  QR_BASE=http://localhost:8081 node tools/i18n-verify/opening-block-card-browser.mjs [--mutate=NAME]
//   --mutate=nohandler  the title does nothing                                 -> every "opens the card" check FAILS
//   --mutate=noback     no way back is set after the move to Al-Fātiḥah         -> the "way back" checks FAIL
import { chromium, newContext, openPage } from "./harness.mjs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  nohandler: ['openOpeningBlockCard(btn.dataset.openingCard, Number(sec?.dataset.openingSurah) || currentSurahNum);', 'void 0;'],
  noback: ['setAppReturn(t("Back to {ref}", { ref: `${surahDisplayName(was.surah)} ${was.ayah}` }), `${was.surah}:${was.ayah}`, async () => {\n        closeAyahActionSheet();', 'void ((a,b,c) => {})(0,0, async () => {\n        closeAyahActionSheet();'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const fs = await import("node:fs");
const browser = await chromium.launch();
const ctx = await newContext(browser, { viewport: { width: 700, height: 1000 } });
if (MUTATE) await ctx.route(/quranrevival\.html(\?.*)?$/, async (route) => {
  const r = await route.fetch(); let body = await r.text(); const [a, b] = MUT[MUTATE];
  if (body.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
  await route.fulfill({ response: r, body: body.replace(a, b) });
});
const { page } = await openPage(ctx, "/app/quranrevival.html");
page.on("pageerror", (e) => { if (process.env.DBG) console.log("PAGEERR", String(e).slice(0, 300)); });
await page.waitForTimeout(800);
const openSurah = async (n, readOn) => {
  await page.evaluate(({ n, readOn }) => {
    const set = (id, v) => { const e = document.getElementById(id); if (!e) return; e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); };
    set("unitTypeSelect", "surah"); set("surahSelect", String(n));
    const r = document.getElementById("readOnCheck"); if (r && r.checked !== readOn) { r.checked = readOn; r.dispatchEvent(new Event("change", { bubbles: true })); }
  }, { n, readOn });
  await page.evaluate(() => document.getElementById("tabReadBtn")?.click()); // the Read view
  await page.waitForTimeout(1800);
};
// J192: click every closed chip, reading the attribute one at a time (a click changes the others' state too).
const openChips = async (pg) => { for (;;) { const did = await pg.evaluate(() => { const c = [...document.querySelectorAll('[data-opening-toggle]')].find((e) => e.getAttribute("aria-expanded") === "false" && e.getClientRects().length > 0); c?.click(); return !!c; }); if (!did) return; } };
const state = () => page.evaluate(() => {
  const ov = document.getElementById("ayahActionSheetOverlay");
  const pill = document.getElementById("ayahCardBackPill");
  return { open: !!ov?.classList.contains("open"), text: (ov?.textContent ?? "").replace(/\s+/g, " ").slice(0, 400), unit: ov?.querySelector("[data-unit-key]")?.dataset.unitKey ?? null,
    surah: document.getElementById("surahSelect")?.value, pill: pill && !pill.hidden ? pill.textContent.replace(/\s+/g, " ").trim() : null };
});
const tapTitle = (id, surah) => page.evaluate(({ id, surah }) => {
  const b = [...document.querySelectorAll(`[data-opening-block="${id}"][data-opening-surah="${surah}"] [data-opening-card]`)].find((e) => e.getClientRects().length > 0);
  b?.scrollIntoView({ block: "center" }); b?.click(); return !!b;
}, { id, surah });
const waitFor = async (fn, ms = 6000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await fn(); if (v) return v; await page.waitForTimeout(150); } return v; };
// 1. Bismillah block of Al-Muṭaffifīn (83), in Read on
await openSurah(83, true);
check("the Bismillah block has a title button that names its card", await page.evaluate(() => !!document.querySelector('[data-opening-block="basmalah"][data-opening-surah="83"] button[data-opening-card]')));
await openChips(page);
check("a tap finds the visible title", await tapTitle("basmalah", 83));
let st = await waitFor(async () => { const s = await state(); return s.open && s.surah === "1" ? s : null; }) ?? await state();
check("the Bismillah card opens, in Al-Fātiḥah (its records live there)", st.open && st.surah === "1" && /Approach|Record|بِسْمِ/.test(st.text), JSON.stringify(st));
check("...with a way back that names where the reader was (83)", !!st.pill && /83|Mutaffif/.test(st.pill), JSON.stringify(st));
await page.evaluate(() => document.querySelector("#ayahCardBackPill [data-ayah-card-back]")?.click());
st = await waitFor(async () => { const s = await state(); return s.surah === "83" && !s.open ? s : null; }) ?? await state();
if (process.env.DBG) console.log("DBG", JSON.stringify(await state()), await page.evaluate(() => document.getElementById("ayahCardBackPill")?.outerHTML.slice(0, 300)));
check("the way back returns to Al-Muṭaffifīn with the card closed", st.surah === "83" && !st.open, JSON.stringify(st));
// 2. Aʿūdhu block of the same sūrah
await openChips(page);
check("a tap finds the Aʿūdhu title", await tapTitle("taawwudh", 83));
st = await waitFor(async () => { const s = await state(); return s.open && s.surah === "1" ? s : null; }) ?? await state();
check("the Aʿūdhu card opens on its own key, in Al-Fātiḥah", st.open && st.surah === "1" && /opening:taawwudh/.test(st.unit ?? "") , JSON.stringify(st));
check("...with a way back", !!st.pill && /83|Mutaffif/.test(st.pill), JSON.stringify(st));
// 3. In Al-Fātiḥah itself the card opens where the reader is: no move, no way-back pill (a fresh page: nothing carried over)
const ctx2 = await newContext(browser, { viewport: { width: 700, height: 1000 } });
const o2 = await openPage(ctx2, "/app/quranrevival.html");
const page1 = o2.page;
await page1.waitForTimeout(800);
await page1.evaluate(() => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }; set("unitTypeSelect", "surah"); set("surahSelect", "1"); document.getElementById("tabReadBtn")?.click(); const r = document.getElementById("readOnCheck"); if (!r.checked) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); } });
await page1.waitForTimeout(2000);
await openChips(page1);
const tapF = await page1.evaluate(() => { const b = [...document.querySelectorAll('[data-opening-block="taawwudh"][data-opening-surah="1"] [data-opening-card]')].find((e) => e.getClientRects().length > 0); b?.scrollIntoView({ block: "center" }); b?.click(); return !!b; });
check("a tap finds the Aʿūdhu title in Al-Fātiḥah", tapF);
await page1.waitForTimeout(1500);
st = await page1.evaluate(() => { const ov = document.getElementById("ayahActionSheetOverlay"), pill = document.getElementById("ayahCardBackPill"); return { open: !!ov?.classList.contains("open"), unit: ov?.querySelector("[data-unit-key]")?.dataset.unitKey ?? null, surah: document.getElementById("surahSelect")?.value, pill: pill && !pill.hidden ? pill.textContent.trim() : null }; });
check("in Al-Fātiḥah the Aʿūdhu card opens in place, no way-back pill", st.open && st.surah === "1" && !st.pill && /opening:taawwudh/.test(st.unit ?? ""), JSON.stringify(st));
await browser.close();
console.log(`==== Aʿūdhu / Bismillah block cards (3 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
