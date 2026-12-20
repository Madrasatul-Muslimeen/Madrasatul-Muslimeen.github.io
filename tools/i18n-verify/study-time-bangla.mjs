// PCF MSA J155 (found by QR Lead 10 on v16.89; built by QR Lead 11 on the MSA Architect's yes, 20 Dec 2026): the Study time feature
// (v16.79, #2010) added about 170 words with no Bangla, so in Bangla the Home menu's Study time and Feedback, the sign-in notice, the
// Study time page (My time, Leagues, Boards, Feedback, the study profile) and the Privacy page all read in English.
//
// The word list is DERIVED from the source, never retyped, so a string added later joins the check by itself:
//   every t("…") literal in study-time-page.js, study-boards-page.js, study-time-profile.js, account-card.js; the words those pages pass
//   to t() through data (FEATURE_LABELS, deviceKind's three names, the LEAGUES' names and meanings, WORD_BOARDS' units, the boards'
//   EXPLAIN lines); the Home menu's STUDY_TIME_LINKS labels in nav.js; quranrevival.html's sign-in notice; and every text node of
//   study-time.html and privacy.html (as translateStatic reads them: trimmed, scripts and styles left out).
// Checks, ONE PER WORD, by name: (k) bn.js has it, its Bangla has Bengali letters, and every {placeholder} of the English is kept.
// Then, in a browser at 390px in Bangla (stub sign-in): (r1) privacy.html and (r2) study-time.html show none of these words in English,
// and (r3) Quran Study's Home menu shows Study time and Feedback in Bangla. Positive controls: the parser found 150+ words; the same
// pages in English DO show the English words (so "none in English" cannot pass on a page that drew nothing).
// Run from the repo root with serve.js on :8080.  --mutate=NAME must make the suite FAIL by name:
//   dropkey     "Show me in the leagues and boards" is gone from bn.js      -> (k) for that word, and (r2)
//   dropholder  "{n} days" loses its {n} in Bangla                          -> (k) "{n} days"
//   dropnav     "📊 Study time" is gone from bn.js                          -> (k) and (r3)
import fs from "node:fs";
import { chromium, newContext, openPage, BASE } from "./harness.mjs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) pass++; else { fail++; console.log(`  FAIL  ${name} ${String(detail).slice(0, 300)}`); }
  if (ok && process.env.VERBOSE) console.log(`  PASS  ${name}`);
};
const MUT = {
  dropkey: ['  "Show me in the leagues and boards": "লিগ ও বোর্ডে আমাকে দেখান",\n', ""],
  dropholder: ['"{n} days": "{n} দিন"', '"{n} days": "দিন"'],
  dropnav: ['  "📊 Study time": "📊 পড়াশোনার সময়",\n', ""],
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const BN_FILE = "app/js/i18n/bn.js";
let bnSrc = fs.readFileSync(BN_FILE, "utf8");
if (MUTATE) {
  const [a, b] = MUT[MUTATE];
  if (!bnSrc.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`);
  bnSrc = bnSrc.split(a).join(b);
}
const tmp = `${process.cwd()}/tools/i18n-verify/_bn-study-time-${process.pid}.mjs`;
fs.writeFileSync(tmp, bnSrc);
const { BN } = await import(tmp);
fs.unlinkSync(tmp);

// ---- the word list, read out of the source
const src = (f) => fs.readFileSync(f, "utf8");
const words = new Map(); // English -> where it was found
const add = (k, where) => { if (k && !words.has(k)) words.set(k, where); };
const literals = (s) => [...s.matchAll(/\bt\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`$\\]*`)/g)].map((m) => (m[1][0] === "`" ? m[1].slice(1, -1) : JSON.parse(m[1][0] === "'" ? `"${m[1].slice(1, -1).replace(/"/g, '\\"')}"` : m[1])));
for (const f of ["app/js/study-time-page.js", "app/js/study-boards-page.js", "app/js/study-time-profile.js", "app/js/account-card.js"]) literals(src(f)).forEach((k) => add(k, f.replace("app/js/", "")));
const fl = src("app/js/study-time.js").match(/FEATURE_LABELS = Object\.freeze\(\{([\s\S]*?)\}\);/);
if (!fl) throw new Error("FEATURE_LABELS no longer looks like itself in study-time.js");
for (const m of fl[1].matchAll(/:\s*"([^"]+)"/g)) add(m[1], "FEATURE_LABELS");
const dk = src("app/js/study-time.js").match(/export function deviceKind\(\)[\s\S]*?\n\}/);
if (!dk) throw new Error("deviceKind() no longer looks like itself in study-time.js");
for (const m of dk[0].matchAll(/return "([a-z]+)"/g)) add(m[1], "deviceKind");
for (const m of src("app/js/study-league.js").matchAll(/name: "([^"]+)", means: "([^"]+)"/g)) { add(m[1], "LEAGUES"); add(m[2], "LEAGUES.means"); }
for (const m of src("app/js/study-boards.js").matchAll(/unit: "([^"]+)"/g)) add(m[1], "WORD_BOARDS.unit");
const ex = src("app/js/study-boards-page.js").match(/const EXPLAIN = \{([\s\S]*?)\n\};/);
if (!ex) throw new Error("EXPLAIN no longer looks like itself in study-boards-page.js");
for (const m of ex[1].matchAll(/: "([^"]+)"/g)) add(m[1], "EXPLAIN");
const nav = src("app/js/nav.js").match(/const STUDY_TIME_LINKS = \[([\s\S]*?)\];/);
if (!nav) throw new Error("STUDY_TIME_LINKS no longer looks like itself in nav.js");
for (const m of nav[1].matchAll(/label: "([^"]+)"/g)) add(m[1], "nav.js");
const notice = src("app/quranrevival.html").match(/t\("(When you're signed in, the app records[^"]*)"\)/);
if (!notice) throw new Error("the sign-in notice is no longer in quranrevival.html");
add(notice[1], "quranrevival.html");
const staticText = (f) => [...src(f).replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").matchAll(/>([^<>]+)</g)]
  .map((m) => m[1].trim()).filter((x) => /[A-Za-z]{2}/.test(x) && !/&[a-z#0-9]+;/i.test(x));
const STATIC = { "privacy.html": staticText("app/privacy.html"), "study-time.html": staticText("app/study-time.html") };
for (const [f, list] of Object.entries(STATIC)) list.forEach((k) => add(k, f));
// Words that stay as they are in Bangla too (a name or brand, not a sentence).
const SAME = new Set(["MMSA", "QuranRevival", "MSA", "Legacy App"]);

check(`positive control: the parser found 150 or more Study time words (${words.size})`, words.size >= 150, words.size);
const holders = (s) => [...s.matchAll(/\{[a-z]+\}/gi)].map((m) => m[0]).sort().join(",");
for (const [en, where] of words) {
  if (SAME.has(en)) continue;
  const bn = BN[en];
  check(`(k) [${where}] "${en.slice(0, 70)}" has Bangla that keeps its {placeholders}`,
    typeof bn === "string" && /[\u0980-\u09FF]/.test(bn) && holders(bn) === holders(en), JSON.stringify(bn ?? "MISSING").slice(0, 120));
}

// ---- in a browser
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function open(lang, path) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width: 390, height: 844 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) await ctx.route(`**/${BN_FILE}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: bnSrc }));
  const { page } = await openPage(ctx, path);
  await page.waitForTimeout(2500);
  return { ctx, page };
}
// The visible text nodes that are exactly one of the words, still in English.
const english = (page, list) => page.evaluate((list) => {
  const want = new Set(list), found = new Set();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const s = n.nodeValue.trim();
    if (!s || !want.has(s)) continue;
    const el = n.parentElement;
    if (el && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden") found.add(s);
  }
  if (want.has(document.title)) found.add(document.title);
  return [...found];
}, list);
const list = [...words.keys()].filter((k) => !SAME.has(k));
try {
  for (const [tag, path] of [["(r1) privacy.html", "/app/privacy.html"], ["(r2) study-time.html", "/app/study-time.html"]]) {
    const en = await open("en", path);
    const shownEn = await english(en.page, list);
    check(`${tag} positive control: in English the page shows its English words (${shownEn.length})`, shownEn.length >= 3, shownEn.join(" | "));
    await en.ctx.close();
    const bn = await open("bn", path);
    const left = await english(bn.page, list);
    check(`${tag} in Bangla shows none of the Study time words in English`, left.length === 0, left.join(" | "));
    // study-time.html: also its other tabs (Leagues, Boards, Feedback), as a reader taps them
    if (path.includes("study-time")) {
      const tabs = await bn.page.$$eval("[data-tab], [role=tab]", (b) => b.filter((x) => x.getClientRects().length).map((x) => x.dataset.tab || x.textContent.trim()));
      for (const tb of tabs) {
        await bn.page.evaluate((tb) => [...document.querySelectorAll("[data-tab], [role=tab]")].find((x) => (x.dataset.tab || x.textContent.trim()) === tb)?.click(), tb);
        await bn.page.waitForTimeout(1200);
        const l2 = await english(bn.page, list);
        check(`${tag} tab "${tb}" in Bangla shows none of the Study time words in English`, l2.length === 0, l2.join(" | "));
      }
    }
    await bn.ctx.close();
  }
  const q = await open("bn", "/app/quranrevival.html");
  const home = await q.page.evaluate(() => [...document.querySelectorAll('#topNav a[href^="study-time.html"]')].map((a) => a.textContent.trim()));
  check(`(r3) Quran Study's Home menu shows Study time and Feedback in Bangla (${home.join(", ")})`, home.length === 2 && home.every((s) => /[\u0980-\u09FF]/.test(s) && !/[A-Za-z]{3}/.test(s)), home.join(" | "));
  await q.ctx.close();
} catch (e) { check("the browser part finished", false, e.message); }
await browser.close();
console.log(`\nstudy-time-bangla${MUTATE ? ` --mutate=${MUTATE}` : ""}: ${pass} passed, ${fail} failed (${words.size} words, ${BASE})`);
process.exit(fail ? 1 : 0);
