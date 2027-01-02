// J195 stage 4: the top bar (Home, Modules, Operation, Bookmark), its module menus and the module pages' headings take the
// Owner's words, on a phone and a computer, in English and Bangla. Run from the repo root with serve.js on :8080.
// Each --mutate=NAME must FAIL by name:
//   static   translateStatic no longer lays the titles over  -> (a) (b)
//   nav      the menu renderer keeps the app's words          -> (b)
//   noread   the other pages never read the saved words       -> (c)
//   restore  a redraw translates from the Owner's words       -> (e)
import { chromium, newContext, openPage, BASE } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${String(detail).slice(0, 400)}`); }
};
const MUT = {
  static: ["app/js/i18n.js", "  applyTitles(root, getAppLang());\n  return changed;", "  return changed;"],
  nav: ["app/js/nav.js", "const id = NAV_TITLE_IDS[l.href],", "const id = null,"],
  noread: ["app/js/titles-refresh.js", "if (!user) return;", "return;"],
  restore: ["app/js/i18n.js", "  restoreTitles(root);\n", ""],
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

const words = (en, bn) => ({ en: { text: en, was: "x", off: false }, bn: { text: bn, was: "x", off: false } });
const TITLES = {
  "bar.home": words("Start", "শুরু"), "bar.modules": words("Subjects", "বিষয়"), "bar.operation": words("Office", "অফিস"),
  "bar.bookmark": words("Saved", "রাখা"), "module.deen": words("Deen Lessons", "দ্বীন পাঠ"), "heading.hadith": words("Hadith Room", "হাদীস ঘর"),
  "module.records": words("Registers", "খাতা"),
  "tab.explore": { en: { text: "Browse", was: "Explore", off: false } }, // English only: Bangla keeps the app's word
};
const SEED = `\nDATA.appSettings = (DATA.appSettings || []).filter((d) => d._id !== "wording").concat([{ _id: "wording", titles: ${JSON.stringify(TITLES)} }]);\n`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function open(path, lang, width) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 860 }, extraSeedJs: SEED });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    await ctx.route(`**/${file}*`, async (r) => { const s = fs.readFileSync(file, "utf8"); if (!s.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: s.split(a).join(b) }); });
  }
  const { page, errors } = await openPage(ctx, path);
  await page.waitForTimeout(3500); // the one read runs 1.5 s after sign-in
  return { ctx, page, errors };
}
const read = (page) => page.evaluate(() => {
  const txt = (s) => document.querySelector(s)?.textContent.trim() ?? null;
  return {
    bar: [...document.querySelectorAll(".app-nav .nav-cat > summary:not(.nav-legacy-summary)")].map((e) => e.textContent.trim()),
    deen: txt('.nav-cat a[href^="deen-study.html"]'), records: txt('.nav-cat a[href^="records.html"]'), h1: txt("h1"),
    wide: document.documentElement.scrollWidth - innerWidth,
  };
});

for (const width of [360, 1280]) {
  for (const lang of ["en", "bn"]) {
    const L = (id) => TITLES[id][lang].text;
    const tag = `${width} ${lang}`;
    const q = await open("/app/quranrevival.html", lang, width);
    let r = await read(q.page);
    check(`(a) ${tag} Quran Study: the top bar is the Owner's`, [L("bar.home"), L("bar.modules"), L("bar.operation"), L("bar.bookmark")].every((w) => r.bar.includes(w)), JSON.stringify(r.bar));
    check(`(a) ${tag} Quran Study: no sideways scroll`, r.wide <= 0, r.wide);
    await q.ctx.close();
    const rec = await open("/app/records.html", lang, width);
    r = await read(rec.page);
    check(`(b) ${tag} Records: bar, menu items and heading`, r.bar.includes(L("bar.home")) && r.bar.includes(L("bar.modules")) && r.deen === L("module.deen") && r.records === L("module.records") && r.h1 === L("module.records"), JSON.stringify(r));
    check(`(b) ${tag} Records: no page error`, rec.errors.length === 0, rec.errors);
    // (e) translating the page again (a redraw) keeps the Owner's words and remembers the app's own.
    const again = await rec.page.evaluate(async () => {
      const m = await import("./js/i18n.js"); m.translateStatic();
      const h = document.querySelector("h1"); return { h1: h.textContent.trim(), orig: h.dataset.titleOriginal?.trim() };
    });
    check(`(e) ${tag} a redraw keeps the Owner's words over the app's`, again.h1 === L("module.records") && again.orig !== L("module.records"), JSON.stringify(again));
    await rec.ctx.close();
    for (const [path, id] of [["/app/deen-study.html", "module.deen"], ["/app/hadith-study.html", "heading.hadith"]]) {
      const p = await open(path, lang, width);
      r = await read(p.page);
      check(`(c) ${tag} ${path}: heading and Home are the Owner's, read on this page itself`, r.h1 === L(id) && r.bar.includes(L("bar.home")), JSON.stringify(r));
      await p.ctx.close();
    }
  }
}
// (f) Quran Study changes language in place (no reload), both ways: the Owner's words follow the language.
{
  const q = await open("/app/quranrevival.html", "en", 360);
  const to = async (lang) => { await q.page.evaluate((l) => { const s = document.querySelector('.nav-cat-home select'); s.value = l; s.dispatchEvent(new Event("change", { bubbles: true })); }, lang); await q.page.waitForTimeout(2500); return read(q.page); };
  const tabs = () => q.page.evaluate(() => ({ home: document.querySelector(".nav-cat-home > summary").textContent.trim(), tab: document.getElementById("tabExploreBtn").textContent.trim() }));
  await to("bn"); let tb = await tabs();
  check("(f) English page switched to Bangla in place: the Owner's Bangla words", tb.home === TITLES["bar.home"].bn.text && tb.tab === "অন্বেষণ", JSON.stringify(tb));
  await to("en"); tb = await tabs();
  check("(f) and back to English: the Owner's English words", tb.home === TITLES["bar.home"].en.text && tb.tab === "Browse", JSON.stringify(tb));
  await q.ctx.close();
}
await browser.close();
console.log(`titles-shell-browser: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
