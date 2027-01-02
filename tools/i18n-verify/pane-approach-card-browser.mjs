// Decision 95, R3a (#725), updated in place for PCF MSA J198 (the one Approach Card): the landing wheel's slice and Explore's 🧭 Guide
// now open the Approach Card over the page (no longer the Notes pane), and ← Back returns where the reader was. The Notes pane's
// ✅ Track tab carries the same card, for the pane's unit (a Juz unit claims into subject_quran, D12). Run from the repository root,
// serve.js on :8080, at 390px Bangla and 1280px English. Expected values are written by hand from the fixture: the first Approach
// slice is "memorise"; its Guide is the fixture's guide ("What it is" / "How to do it" / "How to measure"); people p1 Ahsan, p2 Maryam.
//   --mutate=noslice    the wheel slice opens nothing                      -> the card checks fail
//   --mutate=ayahonly   the pane takes a Juz unit for an āyah              -> "the card then shows the claim" fails
//   --mutate=noback     ← Back does not call the way back                  -> the way-back checks fail
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  noslice: ["quranrevival.html", '        openApproachCard(key, t("Back to the Approach wheel"), openApproachWheel);\n', "\n"],
  ayahonly: ["quranrevival.html", 'const { unitType, parts } = parseUnitKey(u.unitKey);\n      const bySurah = ["ayah", "range", "surah", "ruku"].includes(unitType);', 'const unitType = "ayah", parts = [String(parseAyahUnitKey(u.unitKey).surah)];\n      const bySurah = true;'],
  noback: ["js/approach-card.js", "    back?.();\n  }\n\n  // ---------------------------------------------------------------- drawing", "  }\n\n  // ---------------------------------------------------------------- drawing"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

const SEED = `
DATA.records.push(
  { _id: TENANT_ID + "__p1__surah_1", tenantId: TENANT_ID, personId: "p1", chunkKey: "surah_1", entries: {} },
  { _id: TENANT_ID + "__p2__surah_1", tenantId: TENANT_ID, personId: "p2", chunkKey: "surah_1", entries: {} }
);`;
const L = {
  en: { backWheel: "← Back to the Approach wheel", backExplore: "← Back to Explore", guide: ["What it is", "How to do it", "How to measure"] },
  bn: { backWheel: "← পদ্ধতির চাকায় ফিরে যান", backExplore: "← অন্বেষণে ফিরে যান", guide: ["এটি কী", "কীভাবে করবেন", "কীভাবে মাপবেন"] },
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [lang, width, height] of [["bn", 390, 844], ["en", 1280, 800]]) {
  const W = L[lang];
  const open = async () => {
    const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height }, extraSeedJs: SEED });
    await ctx.route("**/archive.org/**", (r) => r.abort());
    if (MUTATE) {
      const [file, a, b] = MUT[MUTATE];
      await ctx.route(`**/app/${file}*`, async (r) => { const src = fs.readFileSync(`app/${file}`, "utf8"); if (!src.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".js") ? "application/javascript" : "text/html; charset=utf-8", body: src.split(a).join(b) }); });
    }
    const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
    await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay, .mm-splash-overlay').forEach((e) => e.remove()));
    return { ctx, page, errors };
  };
  const onCard = (page) => page.waitForSelector('[data-approach-card]:not(.ac-flow) .ac-q', { state: "attached", timeout: 8000 }).then(() => true, () => false);
  const ev = (page, f, a) => page.evaluate(f, a);

  // ---- from the landing wheel's slice ----
  {
    const tag = `[${lang} ${width} wheel]`;
    const { ctx, page, errors } = await open();
    await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'));
    await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    const got = await onCard(page);
    await page.waitForTimeout(300);
    const C = '[data-approach-card]:not(.ac-flow)';
    const m = await ev(page, (C) => ({ noteHidden: (document.getElementById("noteView") === null), chosen: document.querySelector(`${C} [data-ac-select]`)?.value, pane: !!document.getElementById("readNotePane") && !document.getElementById("readNotePane").hidden }), C);
    check(`${tag} the slice opens the Approach Card on memorise, over the page (no Notes pane, no Note view)`, got && m.chosen === "memorise" && m.pane === false && m.noteHidden === true, JSON.stringify(m));
    await page.click(`${C} [data-ac-panel="status"]`); await page.click(`${C} [data-ac-sub="guide"]`); await page.waitForTimeout(200);
    const guide = await ev(page, (C) => document.querySelector(`${C} .way-guide`)?.textContent ?? "", C);
    check(`${tag} the Guide shows the Approach's guide text`, W.guide.every((s) => guide.includes(s)), guide.slice(0, 200));
    await page.click(`${C} [data-assign-trigger]`); await page.waitForTimeout(150);
    await page.click(`${C} [data-assign-list] input[value="p2"]`);
    await page.click(`${C} [data-assign-trigger]`); await page.waitForTimeout(100);
    const n0 = await ev(page, () => (window.__stubWriteData || []).length);
    await page.click(`${C} [data-ac-fold="record"] > summary`); // a closed section since 1 Jan 2027
    await page.click(`${C} [data-ac-stage="learning"]`); await page.waitForTimeout(1200);
    const w = await ev(page, (k) => (window.__stubWriteData || []).slice(k).filter((x) => x.col === "records").map((x) => [x.id, Object.entries(x.data || {}).filter(([key]) => /::memorise/.test(key)).map(([, v]) => v?.claimedStatus ?? null)]), n0);
    check(`${tag} "Learning" with 👥 p1+p2 writes records for both`, w.some(([id, s]) => id === "t1__p1__surah_1" && s.includes("learning")) && w.some(([id, s]) => id === "t1__p2__surah_1" && s.includes("learning")), JSON.stringify(w));
    const title = await ev(page, (C) => document.querySelector(`${C} [data-ac-act="leave"]`)?.title ?? "", C);
    check(`${tag} ← Back says where it goes (${W.backWheel})`, `← ${title}` === W.backWheel, title);
    await page.click(`${C} [data-ac-act="leave"]`); await page.waitForTimeout(500);
    const after = await ev(page, () => ({ card: !!document.querySelector('[data-approach-card]:not(.ac-flow)'), wheel: (document.getElementById("wheelContainer")?.getBoundingClientRect().width ?? 0) > 0 }));
    check(`${tag} ← Back returns to the landing wheel`, !after.card && after.wheel, JSON.stringify(after));
    check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|net::|archive\.org|api\.quran|Failed to load resource/i.test(e)).length === 0, errors.slice(0, 2).join(" | "));
    await ctx.close();
  }

  // ---- from Explore's 🧭 Guide ----
  {
    const tag = `[${lang} ${width} explore]`;
    const { ctx, page } = await open();
    await page.click("#tabExploreBtn");
    await page.waitForFunction(() => !!document.querySelector("#exploreWheelContainer svg"), null, { timeout: 15000 });
    await page.evaluate(() => {
      const seg = [...document.querySelectorAll("#exploreWheelContainer .wheel-seg")].filter((s) => s.dataset.key === "1" && (!s.dataset.ringKind || s.dataset.ringKind === "surah"))[0];
      seg?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await page.waitForSelector('[data-aa-row="memorise"] .aa-take', { timeout: 15000 });
    await page.click('[data-aa-row="memorise"] .aa-take');
    await page.waitForSelector('.aa-sheet [data-aa-act="guide"]', { timeout: 8000 });
    await page.click('.aa-sheet [data-aa-act="guide"]');
    const got = await onCard(page);
    await page.waitForTimeout(300);
    const C = '[data-approach-card]:not(.ac-flow)';
    const m = await ev(page, (C) => ({ noteHidden: (document.getElementById("noteView") === null), chosen: document.querySelector(`${C} [data-ac-select]`)?.value, guide: document.querySelector(`${C} .way-guide`)?.textContent ?? "" }), C);
    check(`${tag} Guide opens the Approach Card on memorise, with its guide text already shown`, got && m.chosen === "memorise" && m.noteHidden === true && W.guide.every((s) => m.guide.includes(s)), JSON.stringify(m).slice(0, 300));
    const title = await ev(page, (C) => document.querySelector(`${C} [data-ac-act="leave"]`)?.title ?? "", C);
    check(`${tag} ← Back says where it goes (${W.backExplore})`, `← ${title}` === W.backExplore, title);
    await page.click(`${C} [data-ac-act="leave"]`); await page.waitForTimeout(700);
    const after = await ev(page, () => ({ card: !!document.querySelector('[data-approach-card]:not(.ac-flow)'), explore: (document.getElementById("exploreWheelContainer")?.getBoundingClientRect().width ?? 0) > 0 }));
    check(`${tag} ← Back returns to Explore`, !after.card && after.explore, JSON.stringify(after));
    await ctx.close();
  }
}
// ---- the Notes pane on a Juz, while the Read view is on an āyah: the card claims for the Juz, in subject_quran ----
{
  const tag = "[en 1280 juz]";
  const ctx = await newContext(browser, { appLang: "en", banner: false, viewport: { width: 1280, height: 800 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    await ctx.route(`**/app/${file}*`, async (r) => { const src = fs.readFileSync(`app/${file}`, "utf8"); if (!src.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".js") ? "application/javascript" : "text/html; charset=utf-8", body: src.split(a).join(b) }); });
  }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  const ev = (f, a) => page.evaluate(f, a);
  await ev(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay, .mm-splash-overlay').forEach((e) => e.remove()));
  if (!(await ev(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(600);
  // UPDATED IN PLACE 29 Dec 2026: the ONE Ayah view is locked to one āyah (the Owner, 14 Dec 2026), so the Read bar cannot be put on a Juz.
  // And a Unit card's 📝 Note opens the Note window now, not this pane. Today's route to the pane on a Juz is the pane's own Study Unit picker.
  await ev(() => document.getElementById("readNotesBtn").click());
  await page.waitForFunction(() => { const p = document.getElementById("readNotePane"); return p && !p.hidden; }, null, { timeout: 8000 }).catch(() => {});
  await ev(() => { const s = document.querySelector("[data-rnp-unit-select]"); if (s) { s.value = "juz"; s.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForTimeout(500);
  await ev(() => document.querySelector('[data-rnp-tab="track"]')?.click());
  await page.waitForTimeout(600);
  const on = await ev(() => [document.querySelector("#readNotePane .rnp-title")?.textContent ?? "", document.getElementById("unitTypeSelect").value]); // the page inside is told by message, so its address can name the first unit
  check(`${tag} the pane is on Juz 1 while the Read view is on an āyah`, /Juz 1$/.test(on[0]) && on[1] === "ayah", JSON.stringify(on));
  // The stub keeps its data still unless asked: apply writes, so the refreshed chunk carries the claim (harness lesson).
  await ev(() => { window.__stubApplyBatches = true; window.__stubRecordTxData = true; });
  const n0 = await ev(() => (window.__stubWriteData || []).length);
  await ev(() => document.querySelector('.rnp-track [data-ac-stage="learning"]')?.click());
  await page.waitForTimeout(1500);
  const w = await ev((k) => (window.__stubWriteData || []).slice(k).filter((x) => x.col === "records").map((x) => x.id), n0);
  check(`${tag} Recording writes to the Juz's own chunk (subject_quran, D12)`, w.length > 0 && w.every((id) => /__subject_quran$/.test(id)), JSON.stringify(w));
  // The write path picks its chunk from the key (records.js); the CARD reads and refreshes the chunk it is handed, so a
  // card handed a Surah's chunk shows "Not claimed yet" after a Juz claim. This is the check the review's fix is for.
  const state = await ev(() => document.querySelector(".rnp-track .ac-glance button")?.textContent.replace(/\s+/g, " ").trim() ?? "");
  check(`${tag} the card then shows the stage it just saved, not "Not started"`, /Learning/.test(state), state);
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
