// The Owner, 2 Jan 2027: the āyah header's 🔖 opens THAT bookmark on the Manage bookmarks page and its ★ opens the marked word's card (neither opens the
// Āyah card); the āyah's ⋮ offers ✎ Edit bookmark (and the "Already bookmarked" window an Edit button); ← Back returns to the reading place; and a saved
// bookmark opened while the bookmarks are still loading is found (no "That bookmark could not be found"), while a dead one says it once, and passes.
//   node tools/i18n-verify/ayah-header-links-browser.mjs [--mutate=NAME] [--width=390] [--lang=en]   (repository root, serve.js on :8080)
//   --mutate=oldchip  the chips open the Āyah card again          -> the 🔖 / ★ checks FAIL
//   --mutate=noedit   the ⋮ has no Edit tile                     -> the Edit check FAILS
//   --mutate=race     the second caller does not wait            -> "a bookmark opened while loading is found" FAILS
import { chromium, newContext, openPage, goReadOn } from "./harness.mjs";
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`); if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); } };
const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || "").slice(n.length + 3);
const MUTATE = arg("mutate"), F = "app/quranrevival.html";
const MUT = {
  oldchip: ["if (kind === \"note\") openLatestNoteFromMenu(buildUnitKey.ayah(ss, aa));", "if (kind === \"note\") openLatestNoteFromMenu(buildUnitKey.ayah(ss, aa)); else if (1) openAyahActionSheet(ayahStripeBtn.dataset.ayahStripeKey);"],
  noedit: ["bookmarkEdit: true, showWriting: true, showAsma: canAdminCatalogueClientSide(), unitBookmark: unitBookmarkOpt(), trTools", "showWriting: true, showAsma: canAdminCatalogueClientSide(), unitBookmark: unitBookmarkOpt(), trTools"],
  race: ["if (ayahNoteDataLoadedFor === selectedPersonId) return ayahNoteDataLoading ?? Promise.resolve();", "if (ayahNoteDataLoadedFor === selectedPersonId) return Promise.resolve();"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const WIDTHS = arg("width") ? [Number(arg("width"))] : [390, 800];
const LANGS = arg("lang") ? [arg("lang")] : ["en", "bn"];
const BM = (id, position) => ({ id, programId: "none", moduleId: "quranrevival", subjectId: "quran", name: id, position, folderId: null, removed: false, settings: { view: "read", surahNum: 2, ayahNum: 3, unitType: "ayah" }, createdAt: "2026-12-01T00:00:00.000Z" });
const SEED = `DATA.bookmarks = [{ _id: TENANT_ID + "__p1", tenantId: TENANT_ID, personId: "p1", resume: {}, folders: [], saved: ${JSON.stringify([BM("b-ayah", "ayah:2:3")])} }];
DATA.ayahKeyMarks = [{ _id: TENANT_ID + "__p1__2", tenantId: TENANT_ID, scope: "p1", surah: 2, entries: { "qword:2:3:2": ["done"] }, schemaVersion: 1, createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z", createdBy: "test-uid" }];`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const noCard = (p) => p.evaluate(() => !document.querySelector("#ayahActionSheetMount:not([hidden]) [data-ayah-sheet], .ayah-action-sheet:not([hidden])"));
async function open(lang, width, query = "", latencyMs = 0, waitUntil = null) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: width >= 768 ? 1000 : 844 }, extraSeedJs: SEED, latencyMs });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const [a, b] = MUT[MUTATE]; await ctx.route("**/app/quranrevival.html*", async (r) => { const res = await r.fetch(); const src = await res.text(); if (src.split(a).length !== 2) throw new Error(`mutation ${MUTATE}: anchor found ${src.split(a).length - 1} times, not 1`); r.fulfill({ response: res, body: src.split(a).join(b) }); }); }
  if (waitUntil) { const page = await ctx.newPage(), errors = []; await page.goto(`http://localhost:8080/app/quranrevival.html${query}`, { waitUntil }); return { ctx, page, errors }; }
  const { page, errors } = await openPage(ctx, `/app/quranrevival.html${query}`);
  return { ctx, page, errors };
}
async function readTo(page) {
  if (!(await page.evaluate(() => (document.getElementById("tabReadBtn")?.getBoundingClientRect().width ?? 0) > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(500);
  await page.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(1500);
  await goReadOn(page);
  await page.waitForFunction(() => !!document.querySelector('.meaning-ayah[data-meaning-key="2:3"] .ayah-stripe-chip.bm'), null, { timeout: 20000 }).catch(() => {});
}
const chip = (kind) => `.meaning-ayah[data-meaning-key="2:3"] .ayah-stripe-chip.${kind}`;
try {
  for (const lang of LANGS) for (const width of WIDTHS) {
    const tag = `[${lang} ${width}]`;
    const { ctx, page, errors } = await open(lang, width);
    try {
      await readTo(page);
      await page.waitForSelector(chip("wmark"), { timeout: 8000 }).catch(() => {});
      // 🔖
      await page.click(chip("bm"));
      await page.waitForURL(/bookmarks\.html/, { timeout: 8000 }).catch(() => {});
      check(`${tag} the 🔖 chip opens the Manage bookmarks page at that bookmark`, /bookmarks\.html\?person=p1&focus=b-ayah&back=1/.test(page.url()), page.url());
      await page.waitForSelector('.bm-row.bm-focus', { timeout: 8000 }).catch(() => {});
      const row = await page.evaluate(() => { const r = document.querySelector('.bm-row.bm-focus'); if (!r) return null; const b = r.getBoundingClientRect(); return { id: r.dataset.bmId, inView: b.top >= 0 && b.bottom <= innerHeight, scroll: document.documentElement.scrollWidth - innerWidth }; });
      check(`${tag} that bookmark's row is marked and in view`, row?.id === "b-ayah" && row.inView && row.scroll <= 0, JSON.stringify(row));
      await page.click("#bmBackBtn");
      await page.waitForURL(/quranrevival\.html/, { timeout: 8000 }).catch(() => {});
      await page.waitForFunction(() => !!document.querySelector('.meaning-ayah[data-meaning-key="2:3"]'), null, { timeout: 20000 }).catch(() => {});
      check(`${tag} ← Back returns to the reading place with no Āyah card over it`, await page.evaluate(() => !!document.querySelector('.meaning-ayah[data-meaning-key="2:3"]') && !new URL(location.href).searchParams.get("qpCard")), page.url());
      // ★
      // the sūrah's marks are read with the Word card (they are not asked for at startup): open one word once, close it, then the ★ chip is drawn
      if (!(await page.$(chip("wmark")))) {
        await page.locator('.meaning-ayah[data-meaning-key="2:3"] [data-word-occurrence]').first().click();
        await page.waitForSelector(chip("wmark"), { timeout: 20000 }).catch(() => {});
        await page.keyboard.press("Escape"); await page.waitForTimeout(300);
        await page.evaluate(() => { for (const b of document.querySelectorAll("#quranWordCardMount [data-word-card-close]")) if (b.getClientRects().length) b.click(); });
        await page.waitForTimeout(500);
      }
      await page.click(chip("wmark"), { timeout: 8000 });
      await page.waitForTimeout(1500);
      const card = await page.evaluate(() => { const c = document.getElementById("quranWordCardMount"); return c && !c.hidden && c.getClientRects().length ? c.textContent.replace(/\s+/g, " ").slice(0, 120) : null; });
      check(`${tag} the ★ chip opens the marked word's card, not the Āyah card`, !!card && (await noCard(page)), JSON.stringify(card));
      await page.keyboard.press("Escape"); await page.waitForTimeout(300);
      await page.evaluate(() => { for (const b of document.querySelectorAll("#quranWordCardMount [data-word-card-close]")) if (b.getClientRects().length) b.click(); });
      // ⋮ Edit
      await page.screenshot({ path: `${process.env.SHOTS || "/tmp"}/hdr-${lang}-${width}.png` });
      await page.click('.meaning-ayah[data-meaning-key="2:3"] [data-qm-toggle]');
      await page.waitForTimeout(500);
      const edit = await page.evaluate(() => { const b = [...document.querySelectorAll("[data-qm-bookmark-edit]")].find((e) => e.getClientRects().length); if (!b) return null; const r = b.getBoundingClientRect(); return { text: b.textContent.trim(), h: Math.round(r.height) }; });
      check(`${tag} the āyah's ⋮ has Edit bookmark (40px or more) beside Remove`, !!edit && edit.h >= 40 && (lang !== "bn" || /[ঀ-৿]/.test(edit.text)), JSON.stringify(edit));
      if (edit) {
        await page.evaluate(() => [...document.querySelectorAll("[data-qm-bookmark-edit]")].find((e) => e.getClientRects().length).click());
        await page.waitForURL(/bookmarks\.html/, { timeout: 8000 }).catch(() => {});
        check(`${tag} Edit opens that bookmark on the Manage bookmarks page`, /focus=b-ayah/.test(page.url()), page.url());
      }
      check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|archive\.org|quran\.com|favicon|net::/.test(e)).length === 0, errors.slice(0, 2).join(" | "));
    } catch (err) { check(`${tag} stopped early: ${String(err.message).split("\n")[0]}`, false); }
    await ctx.close();
  }
  for (const width of WIDTHS) {
    const a = await open("en", width, "?bookmark=b-ayah", 400, "commit");
    try {
      // The reader opens the top menu's Bookmarks while the page is still starting: that asks for the bookmarks first, and the link's own lookup must wait for the same read.
      await a.page.waitForFunction(() => !!document.getElementById("personSelect")?.value && !!document.querySelector("#topNav .nav-cat-bookmark"), null, { timeout: 30000, polling: 20 });
      await a.page.evaluate(() => { document.querySelector("#topNav .nav-cat-bookmark").open = true; });
      await a.page.waitForTimeout(12000);
      const s = await a.page.evaluate(() => ({ nf: document.getElementById("bmNotFound")?.textContent ?? null, read: /2:3|Surah 2|2\\b/.test(document.getElementById("ayahPosition")?.textContent ?? ""), pos: document.getElementById("ayahPosition")?.textContent, surah: document.getElementById("surahSelect")?.value, ayah: document.getElementById("ayahSelect")?.value }));
      check(`[${width}] a saved bookmark opened while its list is still loading is found`, s.nf === null && s.surah === "2" && s.ayah === "3", JSON.stringify(s));
    } catch (err) { check(`[${width}] race: ${String(err.message).split("\n")[0]}`, false); }
    await a.ctx.close();
    const m = await open("en", width, "?bookmark=nope");
    try {
      await m.page.waitForSelector("#bmNotFound", { timeout: 15000 });
      await m.page.waitForTimeout(1500);
      check(`[${width}] a dead bookmark leaves the address once the app has opened`, !/bookmark=/.test(m.page.url()), m.page.url());
      await m.page.waitForTimeout(8000);
      check(`[${width}] and the notice passes after a few seconds`, await m.page.evaluate(() => !document.getElementById("bmNotFound")));
    } catch (err) { check(`[${width}] dead bookmark: ${String(err.message).split("\n")[0]}`, false); }
    await m.ctx.close();
  }
} finally { await browser.close(); }
console.log(`\n==== Āyah header links: ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
