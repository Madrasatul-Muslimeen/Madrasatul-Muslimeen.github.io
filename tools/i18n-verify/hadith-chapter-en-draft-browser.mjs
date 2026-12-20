// PCF MSA J106 n106k part 1 (the Owner's "A, Draft them", 11 Dec 2026): DRAFT English chapter names for the Hadith books (Sahih
// al-Bukhari from 20 Dec 2026, kitabs 5 onward), translated from the Arabic titles, each marked "draft, to be checked", shown only where the madrasah
// typed no English name (Hadith Books > Actions > Edit names wins). Stage 1: the top-level titles of 8 books.
// J106 n106l (the Owner: "In stages", 11 Dec 2026), bab-level stage 1: every titled chapter of Nasa'i's and Ibn al-Sunni's
// 'Amal al-Yawm wa'l-Layla (271 + 439 names).
// J106 n106l stage 3 (13 Dec 2026): every titled chapter of al-Darimi's Sunan (1373 names; 12 books, about 3029 names).
// J106 n106l stage 3 (13 Dec 2026): every titled chapter of Ibn Majah's Sunan (1536 names; 13 books, about 4565 names).
// J106 n106l stage 3 (13 Dec 2026): every titled chapter of Abu Dawud's Sunan (1880 names; 14 books, about 6445 names).
// J106 n106m stage 2 (14 Dec 2026): the bab names inside the chapters of Malik's Muwatta (701 bab rows, 700 titles).
// J106 n106m stage 3 (14 Dec 2026): the bab names inside the chapters of Ibn Hanbal's Musnad (1389 bab rows, 1083 titles).
// J106 n106m stage 4 (14 Dec 2026): the bab names inside the chapters of Sahih Muslim (1434 bab rows, 1388 titles).
// J106 n106m stage 5 (14 Dec 2026): the bab names inside the chapters of Tirmidhi's Sunan (2223 bab rows; untitled babs named by their book, "min-hu" babs as the one before, continued).
// J106 n106m stage 6 (17 Dec 2026): the bab names inside the chapters of Nasa'i's Sunan al-Sughra (2529 bab rows; "another form" babs numbered after the one before, untitled babs named by their book; "Rasulullah Sallallahu A'laihi Wa Sallam" per the Owner's wording rule).
// J106 n106m stage 7 (17 Dec 2026): the 81 "another form" babs inside Ibn al-Sunni's 'Amal al-Yawm wa'l-Layla, named after their chapter. A short book, so its floor is 50 bab rows (BABS_MIN), not 300.
// Run from the repository root; serve.js on :8080. --mutate=<name> serves one deliberate break; --prove runs them all.
import fs from "node:fs";
import { spawnSync, execSync } from "node:child_process";
import { chromium, newContext, openPage } from "./harness.mjs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const MUT = {
  nomark: ["js/hadith-browser.js", 'e.append(" ", mark);', ""],
  overown: ["js/hadith-browser.js", 'if (!en || !row || row.querySelector("[data-openiti-chapter-en]")) continue;\n        const e = el("span", "hadith-row-en hadith-row-en-draft"', 'if (!en || !row) continue;\n        const e = el("span", "hadith-row-en hadith-row-en-draft"'],
  nodraft: ["js/hadith-browser.js", "if (versionUri && hasDraftChapterEn(versionUri)) {", "if (false) {"],
  eager: ["js/hadith-chapter-en-draft.js", "export const hasDraftChapterEn = (versionUri) => DRAFT_EN_BOOKS.has(versionUri);", "export const hasDraftChapterEn = (versionUri) => DRAFT_EN_BOOKS.has(versionUri);\nfor (const u of DRAFT_EN_BOOKS) fetch(`${BASE_URL}${encodeURIComponent(u)}.json`);"],
  nobab: ["js/hadith-browser.js", "babNames[`${oi.chapterId}:${bb.dataset.openitiBab}`];", "undefined;"],
  babmark: ["js/hadith-browser.js", 'e.append(" ", el("span", "hadith-draft-mark", t("draft, to be checked")));\n        bb.insertBefore', 'bb.insertBefore'],
  firstonly: ["js/hadith-browser.js", ' || !sameKitab(c.title, b.ar)) continue;', ") continue;"],
  bukhari: ["js/hadith-chapter-en-draft.js", '  "0256Bukhari.Sahih.JK000110-ara1",\n', ""],
};
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const MUTATE = arg("mutate");
if (process.argv.includes("--prove")) {
  let caught = 0;
  for (const name of Object.keys(MUT)) {
    const r = spawnSync("node", [process.argv[1], `--mutate=${name}`], { encoding: "utf8", timeout: 900000 });
    const failed = /FAIL/.test(r.stdout) && r.status === 1 && !/anchor missing/.test(r.stdout + r.stderr);
    if (failed) caught++;
    console.log(`  ${failed ? "CAUGHT " : "MISSED "} ${name}: ${(r.stdout.match(/FAIL .*/) || [r.stderr.split("\n")[0]])[0].slice(0, 110)}`);
  }
  console.log(`\n==== hadith-chapter-en-draft mutations: ${caught} of ${Object.keys(MUT).length} caught ====`);
  process.exit(caught === Object.keys(MUT).length ? 0 : 1);
}
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

// ---- the data files, on disk
const DIR = "tools/hadith-data-pull/output/chapter-en-draft/";
const SPLIT = "tools/hadith-data-pull/output/openiti-release/split/";
const src = fs.readFileSync("app/js/hadith-chapter-en-draft.js", "utf8");
const listed = [...src.matchAll(/^\s+"([^"]+-ara1)",$/gm)].map((m) => m[1]).sort();
const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
// UPDATED IN PLACE 20 Dec 2026 (the Owner: "Do necessary PR1810"): Sahih al-Bukhari joined with PR #1810's kitab names, because the
// Owner's MyIndex names only 5 of its kitabs in the app; the draft leaves those out so MyIndex's own words always show there.
check(`the 15 books listed in the module are exactly the 15 draft files (positive control: ${listed.length} parsed)`, listed.length === 15 && listed.join() === files.join(), `${listed} | ${files}`);
// The kitab rows the Owner's MyIndex names in the app (matched by first hadith number, as hadith-browser.js does).
const MYIDX_FIRSTS = new Set(Object.values(JSON.parse(fs.readFileSync("tools/hadith-data-pull/output/myindex/bukhari.json", "utf8")).books ?? {}).filter((b) => b.en).map((b) => b.first));
// ...and only when the Arabic kitab names agree too (20 Dec 2026: ch-53 Kitab al-Shirka shares its first number with MyIndex's "Distribution of Water").
const MYIDX_BY_FIRST = new Map(Object.values(JSON.parse(fs.readFileSync("tools/hadith-data-pull/output/myindex/bukhari.json", "utf8")).books ?? {}).filter((b) => b.en).map((b) => [b.first, b]));
const kitabName = (s) => String(s ?? "").replace(/[\d٠-٩()\s]+/g, " ").trim().replace(/^(كتاب|باب|أبواب)\s+/, "").trim();
const BUK_OWN = JSON.parse(fs.readFileSync(`${SPLIT}0256Bukhari.Sahih.JK000110-ara1/index.json`, "utf8")).chapters.filter((c) => MYIDX_FIRSTS.has(c.firstNumber) && kitabName(c.title) === kitabName(MYIDX_BY_FIRST.get(c.firstNumber)?.ar)).map((c) => c.id);
{ const bk = JSON.parse(fs.readFileSync(`${DIR}0256Bukhari.Sahih.JK000110-ara1.json`, "utf8")).chapters ?? {};
  check(`Sahih al-Bukhari's draft leaves out the ${BUK_OWN.length} kitabs MyIndex names (${BUK_OWN.join(" ")}) and names the other ${Object.keys(bk).length}`, BUK_OWN.length >= 4 && BUK_OWN.every((k) => !(k in bk)) && Object.keys(bk).length >= 90, String(Object.keys(bk).length)); }
let total = 0;
for (const uri of files) {
  const d = JSON.parse(fs.readFileSync(`${DIR}${uri}.json`, "utf8"));
  const ids = new Set(JSON.parse(fs.readFileSync(`${SPLIT}${uri}/index.json`, "utf8")).chapters.map((c) => c.id));
  const names = Object.entries(d.chapters ?? {});
  total += names.length;
  check(`${uri}: status "draft", every name is a real chapter id with non-empty English, no Arabic letters`, d.status === "draft" && d.versionUri === uri && names.length > 0 && names.every(([id, en]) => ids.has(id) && typeof en === "string" && en.trim() && !/[؀-ۿ]/.test(en)), String(names.length));
}
check(`the draft files hold about 6541 names: 416 top-level + 6125 bab-level (${total})`, total >= 6521 && total <= 6561, String(total));
// Bab-level books: EVERY chapter with an Arabic title has its draft name (a half-done book would look finished).
const BAB = ["0303Nasai.CamalYawmWaLayla.JK000735-ara1", "0364IbnSunniDinawari.CamalYawmWaLayl.JK000943-ara1", "0256Bukhari.AdabMufrad.JK000011-ara1", "0255CabdAllahDarimi.Sunan.JK000842-ara1", "0273IbnMaja.Sunan.JK000141-ara1", "0275AbuDawudSijistani.Sunan.JK000142-ara1"];
for (const uri of BAB) {
  const titled = JSON.parse(fs.readFileSync(`${SPLIT}${uri}/index.json`, "utf8")).chapters.filter((c) => c.title.trim()).map((c) => c.id);
  const have = JSON.parse(fs.readFileSync(`${DIR}${uri}.json`, "utf8")).chapters ?? {};
  const missing = titled.filter((id) => !have[id]);
  check(`${uri}: every one of its ${titled.length} titled chapters has a draft name`, titled.length > 200 && missing.length === 0, missing.slice(0, 5).join());
}

// J106 n106m (the Owner: "A, Draft them in stages", 13 Dec 2026): bab names INSIDE the chapter files, keyed
// "<chapter id>:<path index>" by tools/hadith-data-pull/list-bab-titles.mjs. A book that has them has ALL of them.
const BABS_IN = ["0676Nawawi.RiyadSalihin.Shamela0012014-ara1", "0179MalikIbnAnas.Muwatta.Shamela0028107-ara1", "0241IbnHanbal.Musnad.Shamela0025794-ara1", "0261Muslim.Sahih.Shamela0001727-ara1", "0279Tirmidhi.Sunan.JK000140-ara1", "0303Nasai.SunanSughra.JK000130-ara1", "0364IbnSunniDinawari.CamalYawmWaLayl.JK000943-ara1"];
const BABS_MIN = { "0364IbnSunniDinawari.CamalYawmWaLayl.JK000943-ara1": 50 };
for (const uri of BABS_IN) {
  const want = execSync(`node tools/hadith-data-pull/list-bab-titles.mjs ${uri}`, { encoding: "utf8" }).trim().split("\n").map((l) => l.split("|"));
  const have = JSON.parse(fs.readFileSync(`${DIR}${uri}.json`, "utf8")).babs ?? {};
  const missing = want.filter(([k]) => !have[k]).map(([k]) => k);
  const extra = Object.keys(have).filter((k) => !want.some(([w]) => w === k));
  const bad = Object.entries(have).filter(([, en]) => typeof en !== "string" || !en.trim() || /[\u0600-\u06FF]/.test(en));
  check(`${uri}: every one of its ${want.length} bab titles has a draft name, no extra key, no Arabic letters`, want.length > (BABS_MIN[uri] ?? 300) && !missing.length && !extra.length && !bad.length, `${missing.slice(0, 3)} ${extra.slice(0, 3)} ${bad.length}`);
  const byAr = new Map(); for (const [k, ar] of want) byAr.set(have[k], (byAr.get(have[k]) ?? new Set()).add(ar));
  const clash = [...byAr].filter(([, ars]) => ars.size > 1).map(([en]) => en);
  check(`${uri}: no two different bab titles share one English name`, clash.length === 0, clash.slice(0, 3).join(" | "));
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const MUS = "0261Muslim.Sahih.Shamela0001727-ara1", BUK = "0256Bukhari.Sahih.JK000110-ara1";
const MK = MUS.replace(/\./g, "_");
const DRAFT = JSON.parse(fs.readFileSync(`${DIR}${MUS}.json`, "utf8")).chapters;
const seed = `DATA.hadithNames = [{ _id: "t1", tenantId: "t1", schemaVersion: 1, createdBy: "test-uid", names: { "${MK}__ch-2": { en: "Own Faith Name", bn: "", status: "active" } } }];`;

async function openBook(lang, width, uri, extraSeedJs = null) {
  const ctx = await newContext(browser, { appLang: lang, viewport: { width, height: 900 }, extraSeedJs });
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    await ctx.route(`**/app/${file}*`, async (r) => { const s = fs.readFileSync(`app/${file}`, "utf8"); if (!s.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: s.split(a).join(b) }); });
  }
  const fetched = [];
  ctx.on("request", (r) => { if (r.url().includes("/output/chapter-en-draft/")) fetched.push(decodeURIComponent(r.url().replace(/^.*\/chapter-en-draft\//, ""))); });
  const { page: P, errors } = await openPage(ctx, "/app/hadith-study.html");
  await P.waitForSelector(`[data-openiti-book="${uri}"]`, { state: "attached", timeout: 25000 });
  await P.waitForTimeout(500);
  const before = fetched.length;
  await P.$eval(`[data-openiti-book="${uri}"]`, (e) => { e.scrollIntoView({ block: "center" }); e.click(); });
  await P.waitForSelector("[data-openiti-chapter]", { state: "attached", timeout: 20000 });
  await P.waitForTimeout(1200);
  return { ctx, P, errors, fetched, before };
}

for (const [lang, width] of [["en", 390], ["bn", 390], ["en", 1280]]) {
  const tag = `[${lang} ${width}]`;
  const { ctx, P, errors, fetched, before } = await openBook(lang, width, MUS);
  check(`${tag} I9: no draft file is read before a book is opened`, before === 0, String(before));
  check(`${tag} opening Sahih Muslim reads its one draft file, once`, fetched.join() === `${MUS}.json`, fetched.join());
  const rows = await P.$$eval("[data-openiti-chapter]", (rs) => rs.map((r) => { const e = r.querySelector("[data-openiti-chapter-en-draft]"); const m = e?.querySelector(".hadith-draft-mark"); return [r.dataset.openitiChapter, e ? e.firstChild.textContent.trim() : null, m ? m.textContent : null, e?.lang ?? null]; }));
  const want = rows.filter(([id]) => DRAFT[id]);
  check(`${tag} every chapter row shown (${rows.length}) carries its draft English name, in English`, want.length === rows.length && want.length >= 10 && want.every(([id, en, , l]) => en === DRAFT[id] && l === "en"), JSON.stringify(rows.slice(0, 2)));
  const mark = lang === "bn" ? "খসড়া, যাচাই করা হবে" : "draft, to be checked";
  check(`${tag} each draft name is visibly marked "${mark}"`, want.length > 0 && want.every(([, , m]) => m === mark), JSON.stringify(want[0]));
  const ov = await P.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(`${tag} no sideways overflow`, ov <= 0, String(ov));
  check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|net::|archive\.org|api\.quran|Failed to load resource/i.test(e)).length === 0, errors.slice(0, 2).join(" | "));
  await ctx.close();
}
// The madrasah's own English name wins: no draft beside it.
{
  const { ctx, P } = await openBook("en", 1280, MUS, seed);
  const r2 = await P.$eval('[data-openiti-chapter="ch-2"]', (r) => ({ en: [...r.querySelectorAll("[data-openiti-chapter-en]")].map((e) => e.textContent), draft: !!r.querySelector("[data-openiti-chapter-en-draft]") }));
  const r3 = await P.$eval('[data-openiti-chapter="ch-3"]', (r) => !!r.querySelector("[data-openiti-chapter-en-draft]"));
  check("[seeded] a chapter with the madrasah's own English shows only that name, no draft beside it", r2.en.length === 1 && r2.en[0] === "Own Faith Name" && !r2.draft, JSON.stringify(r2));
  check("[seeded] ...while the next chapter still shows its draft", r3);
  await ctx.close();
}
// A bab-level book: Nasa'i's 'Amal al-Yawm wa'l-Layla shows its draft names too, on a phone.
{
  const NA = BAB[0], ND = JSON.parse(fs.readFileSync(`${DIR}${NA}.json`, "utf8")).chapters;
  const { ctx, P, fetched } = await openBook("en", 390, NA);
  const rows = await P.$$eval("[data-openiti-chapter]", (rs) => rs.map((r) => { const e = r.querySelector("[data-openiti-chapter-en-draft]"); return [r.dataset.openitiChapter, e ? e.firstChild.textContent.trim() : null]; }));
  const shown = rows.filter(([id]) => ND[id]);
  check(`[Nasa'i Amal 390] its one draft file is read and its ${shown.length} titled rows show their draft names`, fetched.join() === `${NA}.json` && shown.length >= 50 && shown.every(([id, en]) => en === ND[id]), `${fetched.join()} ${JSON.stringify(rows.slice(0, 2))}`);
  const ov = await P.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("[Nasa'i Amal 390] no sideways overflow", ov <= 0, String(ov));
  await ctx.close();
}
// Riyad al-Salihin on a phone: open a chapter; each of its bab rows shows its draft English, marked.
{
  const RS = BABS_IN[0], RB = JSON.parse(fs.readFileSync(`${DIR}${RS}.json`, "utf8")).babs;
  const { ctx, P } = await openBook("en", 390, RS);
  await P.$eval('[data-openiti-chapter="ch-1"]', (e) => { e.scrollIntoView({ block: "center" }); e.click(); });
  await P.waitForSelector("[data-openiti-bab]", { state: "attached", timeout: 20000 });
  await P.waitForTimeout(1500);
  const babs = await P.$$eval("[data-openiti-bab]", (bs) => bs.map((b) => { const e = b.querySelector("[data-openiti-bab-en]"); return [b.dataset.openitiBab, e ? e.firstChild.textContent.trim() : null, e?.querySelector(".hadith-draft-mark")?.textContent.trim() ?? null, !!b.dataset.openitiBabTop]; }));
  const CH = JSON.parse(fs.readFileSync(`${DIR}${RS}.json`, "utf8")).chapters;
  check(`[Riyad 390] each of the ${babs.length} bab rows of chapter 1 shows its draft English name (the chapter\'s own opening row: the chapter\'s name)`, babs.length >= 10 && babs.some(([, , , top]) => !top) && babs.every(([p, en, , top]) => en && en === (top ? CH["ch-1"] : RB[`ch-1:${p}`])), JSON.stringify(babs.slice(0, 2)));
  check("[Riyad 390] each bab draft name is marked \"draft, to be checked\"", babs.length > 0 && babs.every(([, , m]) => m === "draft, to be checked"), JSON.stringify(babs[0]));
  const ov = await P.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("[Riyad 390] no sideways overflow with the bab names", ov <= 0, String(ov));
  await ctx.close();
}
// Bukhari: the Owner's MyIndex English stays on the kitabs it truly names (1-4), unmarked; every later kitab shows its draft, marked (UPDATED IN PLACE 20 Dec 2026).
// MUT 'firstonly' (below) drops the Arabic-name agreement, so MyIndex's wrong label returns to ch-53.
for (const width of [1280, 390]) {
  const { ctx, P, fetched } = await openBook("en", width, BUK);
  await P.waitForTimeout(800);
  const r = await P.$$eval("[data-openiti-chapter]", (rs) => rs.map((row) => ({ id: row.dataset.openitiChapter, en: [...row.querySelectorAll("[data-openiti-chapter-en]")].map((e) => ({ draft: e.dataset.openitiChapterEnDraft === "true", text: e.textContent })) })));
  const by = Object.fromEntries(r.map((x) => [x.id, x.en]));
  const own = BUK_OWN.every((id) => by[id]?.length === 1 && !by[id][0].draft);
  const later = r.filter((x) => Number(x.id.slice(3)) >= 6 && !BUK_OWN.includes(x.id));
  check(`[Bukhari ${width}] reads its one draft file, once`, fetched.join() === `${BUK}.json`, fetched.join());
  check(`[Bukhari ${width}] the kitabs MyIndex names keep its English, with no draft beside it`, own, JSON.stringify(by["ch-2"]));
  check(`[Bukhari ${width}] each of the ${later.length} other kitabs (Ghusl onward) shows ONE English name, marked draft`, later.length >= 90 && later.every((x) => x.en.length === 1 && x.en[0].draft) && /Full Bath/.test(by["ch-6"]?.[0]?.text ?? ""), JSON.stringify(later.find((x) => !(x.en.length === 1 && x.en[0].draft))));
  const ov = await P.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(`[Bukhari ${width}] ch-53 (Kitab al-Shirka) shows "Book of Partnership", not MyIndex's "Distribution of Water"`, by["ch-53"]?.length === 1 && /Partnership/.test(by["ch-53"][0].text), JSON.stringify(by["ch-53"]));
  check(`[Bukhari ${width}] no sideways overflow`, ov <= 0, String(ov));
  if (width === 390) await P.screenshot({ path: `${process.env.SHOT_DIR || "/tmp"}/bukhari-draft-390.png` });
  await ctx.close();
}
await browser.close();
console.log(`\n==== hadith chapter English drafts: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
