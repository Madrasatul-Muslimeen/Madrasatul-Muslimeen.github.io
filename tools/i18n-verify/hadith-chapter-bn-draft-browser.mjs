// The Owner, 26 Dec 2026 ("Show marked draft"): DRAFT Bangla chapter and bab names for Musnad Ahmad, shown to a Bangla reader only, each marked,
// never over a Bangla name the madrasah typed (Edit names wins). Run from the repository root; serve.js on :8080.
// --mutate=<name> serves one deliberate break; --prove runs them all.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { chromium, newContext, openPage } from "./harness.mjs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const MUT = {
  nomark: ["js/hadith-browser.js", 'e.append(" ", el("span", "hadith-draft-mark", t("draft, to be checked")));\n        return e;', "return e;"],
  overown: ["js/hadith-browser.js", 'row.querySelector("[data-hadith-own-name], [data-openiti-chapter-bn]")', 'row.querySelector("[data-openiti-chapter-bn]")'],
  allLangs: ["js/hadith-browser.js", 'if (versionUri && getAppLang() === "bn" && hasDraftChapterBn(versionUri))', "if (versionUri && hasDraftChapterBn(versionUri))"],
  nobab: ["js/hadith-browser.js", "const babNames = names.__babs ?? {};\n      for (const bb of list.querySelectorAll(\"[data-openiti-bab]\")) {\n        const bn", "const babNames = {};\n      for (const bb of list.querySelectorAll(\"[data-openiti-bab]\")) {\n        const bn"],
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) ?? "").slice(9) || null;
if (process.argv.includes("--prove")) {
  let caught = 0;
  for (const m of Object.keys(MUT)) {
    const r = spawnSync("node", [process.argv[1], `--mutate=${m}`], { encoding: "utf8" });
    const c = r.status !== 0;
    if (c) caught++;
    console.log(`  ${c ? "CAUGHT" : "UNPROVEN"}  ${m}`);
  }
  console.log(`\n==== hadith-chapter-bn-draft mutations: ${caught} of ${Object.keys(MUT).length} caught ====`);
  process.exit(caught === Object.keys(MUT).length ? 0 : 1);
}

const U = "0241IbnHanbal.Musnad.Shamela0025794-ara1";
const bnDoc = JSON.parse(fs.readFileSync(`tools/hadith-data-pull/output/chapter-bn-draft/${U}.json`, "utf8"));
const enDoc = JSON.parse(fs.readFileSync(`tools/hadith-data-pull/output/chapter-en-draft/${U}.json`, "utf8"));
const idx = JSON.parse(fs.readFileSync(`tools/hadith-data-pull/output/openiti-release/split/${U}/index.json`, "utf8")).chapters;
// ---- the data file
check(`status "draft" and the book is named`, bnDoc.status === "draft" && bnDoc.versionUri === U);
const chKeys = Object.keys(bnDoc.chapters), babKeys = Object.keys(bnDoc.babs);
check(`positive control: ${chKeys.length} chapters and ${babKeys.length} babs parsed`, chKeys.length >= 14 && babKeys.length === 1389);
check("every bab key is exactly one of the English draft's bab keys", babKeys.length === Object.keys(enDoc.babs).length && babKeys.every((k) => k in enDoc.babs));
check("every chapter key is a real chapter id; every chapter with an English draft has a Bangla one", chKeys.every((k) => idx.some((c) => c.id === k)) && Object.keys(enDoc.chapters).every((k) => bnDoc.chapters[k]));
const all = [...Object.values(bnDoc.chapters), ...Object.values(bnDoc.babs)];
check("every name is non-empty Bangla, no Arabic letters, no Latin letters", all.every((s) => typeof s === "string" && s.trim() && /[\u0980-\u09FF]/.test(s) && !/[\u0600-\u06FF]/.test(s) && !/[A-Za-z]/.test(s)), all.find((s) => /[A-Za-z\u0600-\u06FF]/.test(s)));
check(`the Owner's rule: no "God"/"Lord", never a short honorific`, all.every((s) => !/\b(God|Lord)\b/.test(s) && !/(সা\.|\(সা\)|ﷺ)/.test(s)));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const MK = U.replace(/\./g, "_");
const seed = `DATA.hadithNames = [{ _id: "t1", tenantId: "t1", schemaVersion: 1, createdBy: "test-uid", names: { "${MK}__ch-2": { en: "", bn: "নিজস্ব নাম", status: "active" } } }];`;
async function openBook(lang, width, extraSeedJs = null) {
  const ctx = await newContext(browser, { appLang: lang, viewport: { width, height: 900 }, extraSeedJs });
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    await ctx.route(`**/app/${file}*`, async (r) => {
      const s = fs.readFileSync(`app/${file}`, "utf8");
      if (!s.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`);
      await r.fulfill({ status: 200, contentType: "text/javascript", body: s.replace(a, b) });
    });
  }
  const { page: P, errors } = await openPage(ctx, "/app/hadith-study.html");
  await P.waitForSelector(`[data-openiti-book="${U}"]`, { state: "attached", timeout: 25000 });
  await P.$eval(`[data-openiti-book="${U}"]`, (e) => { e.scrollIntoView({ block: "center" }); e.click(); });
  await P.waitForSelector("[data-openiti-chapter]", { state: "attached", timeout: 20000 });
  await P.waitForTimeout(1500);
  return { ctx, P, errors };
}
for (const [lang, width] of [["bn", 390], ["bn", 1280], ["en", 390]]) {
  const tag = `[${lang} ${width}]`;
  const { ctx, P, errors } = await openBook(lang, width);
  const rows = await P.$$eval("[data-openiti-chapter]", (rs) => rs.map((r) => {
    const e = r.querySelector("[data-openiti-chapter-bn-draft]");
    return [r.dataset.openitiChapter, e ? e.firstChild.textContent.trim() : null, e?.querySelector(".hadith-draft-mark")?.textContent.trim() ?? null, e?.lang ?? null];
  }));
  const shown = rows.filter(([, bn]) => bn);
  if (lang === "bn") {
    const want = rows.filter(([id]) => bnDoc.chapters[id]);
    check(`${tag} every chapter row that has a draft name (${want.length} of ${rows.length}; ch-1 has no title) carries it, lang bn, and no other row does`, want.length >= 10 && want.every(([id, bn, , l]) => bn === bnDoc.chapters[id] && l === "bn") && shown.length === want.length, JSON.stringify(want[0]));
    check(`${tag} each draft name is visibly marked as a draft`, shown.length > 0 && shown.every(([, , m]) => m && m.length > 3 && !/[A-Za-z]/.test(m)), JSON.stringify(shown[0]));
    await P.$eval('[data-openiti-chapter="ch-2"]', (e) => { e.scrollIntoView({ block: "center" }); e.click(); });
    await P.waitForSelector("[data-openiti-bab]", { state: "attached", timeout: 20000 });
    await P.waitForTimeout(1500);
    const babs = await P.$$eval("[data-openiti-bab]", (bs) => bs.map((b) => {
      const e = b.querySelector("[data-openiti-bab-bn]");
      return [b.dataset.openitiBab, e ? e.firstChild.textContent.trim() : null, b.dataset.openitiBabTop ? 1 : 0, e?.querySelector(".hadith-draft-mark") ? 1 : 0];
    }));
    check(`${tag} each of the ${babs.length} bab rows of chapter 2 shows its Bangla draft name, marked`, babs.length >= 5 && babs.every(([p, bn, top, m]) => bn && m && bn === (top ? bnDoc.chapters["ch-2"] : bnDoc.babs[`ch-2:${p}`])), JSON.stringify(babs[0]));
  } else {
    check(`${tag} an English reader sees no Bangla draft name`, shown.length === 0 && (await P.$$("[data-openiti-chapter-bn-draft]")).length === 0, JSON.stringify(shown[0]));
  }
  const ov = await P.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(`${tag} no sideways overflow`, ov <= 0, String(ov));
  check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|net::|archive\.org|api\.quran|Failed to load resource/i.test(e)).length === 0, errors.slice(0, 2).join(" | "));
  await ctx.close();
}
{ // the madrasah's own Bangla name wins
  const { ctx, P } = await openBook("bn", 1280, seed);
  const r2 = await P.$eval('[data-openiti-chapter="ch-2"]', (r) => ({ own: [...r.querySelectorAll("[data-hadith-own-name]")].map((e) => e.textContent), draft: !!r.querySelector("[data-openiti-chapter-bn-draft]") }));
  const r3 = await P.$eval('[data-openiti-chapter="ch-3"]', (r) => !!r.querySelector("[data-openiti-chapter-bn-draft]"));
  check("[seeded] a chapter with the madrasah's own Bangla shows only that name, no draft beside it", r2.own.length === 1 && r2.own[0] === "নিজস্ব নাম" && !r2.draft, JSON.stringify(r2));
  check("[seeded] ...while the next chapter still shows its draft", r3);
  await ctx.close();
}
await browser.close();
console.log(`\n==== hadith-chapter-bn-draft: ${pass} pass, ${fail} fail ====`);
process.exit(fail ? 1 : 0);
