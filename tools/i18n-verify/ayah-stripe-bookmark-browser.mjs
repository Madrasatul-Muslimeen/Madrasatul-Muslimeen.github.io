// The Owner, 3 Dec 2026 (Image 1): "When the first Ayah of the page is bookmarked as page, the bookmark sign should appear on the Ayah stripe." A 🔖 chip now draws on the
// āyah a saved bookmark STARTS at: the āyah itself, or the first āyah of its page / rukūʿ / juz / hizb / sūrah / range. Real page, Reading View, seeded bookmarks.
// Seed (the Reading View draws one printed page at a time, so the first page of Al-Baqarah, 2:1-5, is the one under test): page 2 bookmarked (it starts at 2:1), āyah 3 bookmarked,
// a range 2:4-5 (starts at 2:4), a removed āyah bookmark on 2:2 (must draw nothing).
//   node tools/i18n-verify/ayah-stripe-bookmark-browser.mjs [--mutate=NAME] [--width=390] [--lang=en]   (repository root, serve.js on :8080)
//   --mutate=nopage    a page bookmark never shows its chip         -> "the first āyah of the bookmarked page" FAILS
//   --mutate=noayah    an āyah bookmark never shows its chip        -> "a bookmarked āyah" FAILS
//   --mutate=everyayah the page bookmark marks every āyah of the page -> "only the first āyah" FAILS
//   --mutate=removed   a removed bookmark still draws its chip      -> "a removed bookmark" FAILS
import { chromium, newContext, openPage, goReadOn } from "./harness.mjs";
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`); if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); } };
const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || "").slice(n.length + 3);
const MUTATE = arg("mutate");
const F = "app/quranrevival.html";
const MUT = {
  nopage: ["if (info && info.fromSurah === surahNum && info.fromAyah === ayahNum) return unitType;", "if (false) return unitType;"],
  noayah: ["if (unitType === \"ayah\") { if (Number(parts[0]) === surahNum && Number(parts[1]) === ayahNum) return \"ayah\"; continue; }", "if (unitType === \"ayah\") continue;"],
  everyayah: ["if (info && info.fromSurah === surahNum && info.fromAyah === ayahNum) return unitType;", "if (info && info.fromSurah === surahNum && ayahNum >= info.fromAyah && ayahNum <= info.toAyah) return unitType;"],
  removed: ["(b) => !b.removed && b.moduleId === \"quranrevival\" && b.subjectId === \"quran\" && typeof b.position === \"string\"", "(b) => b.moduleId === \"quranrevival\" && b.subjectId === \"quran\" && typeof b.position === \"string\""],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const WIDTHS = arg("width") ? [Number(arg("width"))] : [390, 1280];
const LANGS = arg("lang") ? [arg("lang")] : ["en", "bn"];
const BM = (id, position, extra = {}) => ({ id, programId: "none", moduleId: "quranrevival", subjectId: "quran", name: id, position, folderId: null, removed: false, settings: {}, createdAt: "2026-12-01T00:00:00.000Z", ...extra });
const SEED = `DATA.bookmarks = [{ _id: TENANT_ID + "__p1", tenantId: TENANT_ID, personId: "p1", resume: {}, folders: [], saved: ${JSON.stringify([BM("b-page", "page:madani:2"), BM("b-ayah", "ayah:2:3"), BM("b-range", "range:2:4-5"), BM("b-gone", "ayah:2:2", { removed: true })])} }];`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const lang of LANGS) for (const width of WIDTHS) {
    const tag = `[${lang} ${width}]`;
    const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: width >= 768 ? 1000 : 844 }, extraSeedJs: SEED });
    await ctx.route("**/archive.org/**", (r) => r.abort());
    if (MUTATE) { const [a, b] = MUT[MUTATE]; await ctx.route("**/app/quranrevival.html*", async (r) => { const res = await r.fetch(); const src = await res.text(); if (src.split(a).length !== 2) throw new Error(`mutation ${MUTATE}: anchor found ${src.split(a).length - 1} times, not 1`); r.fulfill({ response: res, body: src.split(a).join(b) }); }); }
    const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
    try {
      if (!(await page.evaluate(() => (document.getElementById("tabReadBtn")?.getBoundingClientRect().width ?? 0) > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
      await page.click("#tabReadBtn"); await page.waitForTimeout(500);
      await page.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); });
      await page.waitForTimeout(1500);
      await goReadOn(page);
      await page.waitForFunction(() => !!document.querySelector('.meaning-ayah[data-meaning-key="2:5"]'), null, { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(2500); // the boundary tables load once, then the stripes are redrawn
      const bm = (k) => page.evaluate((key) => { const c = document.querySelector(`.meaning-ayah[data-meaning-key="${key}"] .ayah-stripe-chip.bm`); if (!c) return null; const b = c.getBoundingClientRect(); const i = c.querySelector("i").getBoundingClientRect(); return { label: c.getAttribute("aria-label"), h: Math.round(b.height), paint: Math.round(i.height), text: c.textContent.trim() }; }, k);
      const has = async (k) => !!(await bm(k));
      check(`${tag} POSITIVE CONTROL: the Reading View shows āyāt 2:1 to 2:5`, await page.evaluate(() => ["2:1", "2:2", "2:3", "2:4", "2:5"].every((k) => !!document.querySelector(`.meaning-ayah[data-meaning-key="${k}"]`))));
      const p1 = await bm("2:1");
      check(`${tag} the first āyah of the bookmarked page (2:1, page 2) shows the 🔖 chip`, !!p1 && p1.text === "🔖", JSON.stringify(p1));
      check(`${tag} only the first āyah of the page: 2:5 (its last) does not`, !(await has("2:5")));
      check(`${tag} a bookmarked āyah (2:3) shows it`, await has("2:3"));
      check(`${tag} a range bookmark shows it on its first āyah (2:4) and not its last (2:5)`, (await has("2:4")) && !(await has("2:5")));
      check(`${tag} a removed bookmark draws nothing (2:2)`, !(await has("2:2")));
      check(`${tag} the chip is 22px to see, 40px or more to press, and has a name`, !!p1 && Math.abs(p1.paint - 22) < 1 && p1.h >= 40 && (p1.label ?? "").length > 3, JSON.stringify(p1));
      if (lang === "bn") check(`${tag} the chip's name is in Bangla`, !!p1 && /[ঀ-৿]/.test(p1.label) && !/[A-Za-z]/.test(p1.label.replace(/ā/g, "")), JSON.stringify(p1));
      const fits = await page.evaluate(() => { const h = document.querySelector('.meaning-ayah[data-meaning-key="2:1"] .meaning-ayah-head'); const s = h?.querySelector(".ayah-stripe"), r = h?.getBoundingClientRect(); const sr = s?.getBoundingClientRect(); return h && sr ? { inside: sr.left >= r.left - 1 && sr.right <= r.right + 1, scroll: document.documentElement.scrollWidth - innerWidth } : null; });
      check(`${tag} the stripe still fits its row and nothing scrolls sideways`, !!fits && fits.inside && fits.scroll <= 0, JSON.stringify(fits));
      check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|archive\.org|quran\.com|favicon/.test(e)).length === 0, errors.slice(0, 2).join(" | "));
    } catch (err) { check(`${tag} stopped early: ${String(err.message).split("\n")[0]}`, false); }
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(`\n==== Ayah stripe bookmark (3 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
