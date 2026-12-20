// The Hadith word dictionary (the Owner, 19 Dec 2026): a Qur'an-rootless word that the dictionary holds shows its root, relatives and
// dictionary form on the Hadith Word Card, each marked a computer's suggestion; a word it does not hold still says plainly there is no data.
// Checked on HadeethEnc 65070: صلى (in the dictionary, root ص ل ي) and ويوشك (not in the commonest-5,000 list). Run from the repository root with serve.js on :8080.
// --mutate=<name> serves one deliberate break; --prove runs them all.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { chromium, newContext, openPage } from "./harness.mjs";
const MUT = {
  nodict: ["js/hadith-word-card.js", "loadHadithDictionary().then((d) => { ctx.dict = d;", "Promise.resolve({}).then((d) => { ctx.dict = d;"],
  nosuggest: ["js/hadith-word-card.js", 'const suggested = () => el("p", "hwc-src", t("A computer\'s suggestion (CAMeL Tools), not checked by a scholar."));', 'const suggested = () => el("span");'],
  alwaysdata: ["js/hadith-word-card.js", "const entry = dict?.[tok.norm] ?? null;", 'const entry = dict?.[tok.norm] ?? ["x", "ك.ت.ب", "noun", "book", 0];'],
};
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const MUTATE = arg("mutate");
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
if (process.argv.includes("--prove")) {
  const missed = []; let caught = 0;
  for (const name of Object.keys(MUT)) {
    const r = spawnSync(process.execPath, [process.argv[1], `--mutate=${name}`], { encoding: "utf8", timeout: 900000 });
    const ff = (r.stdout || "").split("\n").find((l) => l.startsWith("  FAIL  "));
    if (r.status !== 0 && ff && !/mutation anchor missing/.test(ff)) { caught++; console.log(`  CAUGHT  ${name}: ${ff.trim().slice(0, 130)}`); } else { missed.push(name); console.log(`  MISSED  ${name}`); }
  }
  console.log(`\n==== hadith-dictionary mutations: ${caught} of ${caught + missed.length} caught ====`);
  process.exit(missed.length ? 1 : 0);
}
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
{ // the data itself: no malformed root (Codex finding: a weak-letter placeholder once left empty segments, e.g. ك..ن)
  const entries = JSON.parse(fs.readFileSync("tools/hadith-data-pull/output/hadith-words/dictionary.json", "utf8")).entries;
  const bad = Object.entries(entries).filter(([, e]) => e[1] && (e[1].split(".").length < 3 || e[1].split(".").some((x) => !x || x === "#")));
  check("no malformed root in the dictionary data (every root is 3 or more letters, none empty or a placeholder)", bad.length === 0 && Object.keys(entries).length > 1000, JSON.stringify(bad.slice(0, 3)));
  check("every entry has exactly four fields: lemma, root, part of speech, gloss", Object.values(entries).every((e) => e.length === 4));
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [lang, width] of [["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}]`; console.log(`\n===== ${tag} =====`);
  const ctx = await newContext(browser, { appLang: lang, viewport: { width, height: 900 } });
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    if (!fs.readFileSync(`app/${file}`, "utf8").includes(a)) { console.log(`  FAIL  mutation anchor missing: ${MUTATE}`); process.exit(1); }
    await ctx.route(`**/app/${file}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: fs.readFileSync(`app/${file}`, "utf8").split(a).join(b) }));
  }
  let dictFetches = 0; ctx.on("request", (rq) => { if (rq.url().includes("hadith-words/dictionary.json")) dictFetches++; });
  const { page: P, errors } = await openPage(ctx, "/app/hadith-study.html?resume=hadith:hadeethenc:65070");
  await P.waitForSelector('[data-hwc-words="65070"]', { timeout: 25000 });
  await P.click(".hwc-switch"); await P.waitForSelector("[data-hwc-kind]", { timeout: 15000 });
  check(`${tag} the dictionary is not fetched until a word's sheet opens (I9)`, dictFetches === 0, String(dictFetches));
  const body = async (level) => { await P.click(`.hwc-tab[data-level="${level}"]`); await P.waitForTimeout(150); return P.$eval(".hwc-host", (n) => n.textContent.replace(/\s+/g, " ")); };
  await P.click('[data-hwc-kind="h"]:has-text("صلى")'); await P.waitForSelector("[data-hwc-sheet]");
  await P.waitForFunction(() => /ص ل ي/.test(document.querySelector(".hwc-host")?.textContent ?? "") || true); await P.waitForTimeout(800);
  check(`${tag} the dictionary was fetched once`, dictFetches === 1, String(dictFetches));
  const root = await body(1);
  check(`${tag} Root shows the dictionary root`, /ص ل ي/.test(root), root.slice(0, 100));
  check(`${tag} and says it is a computer's suggestion`, /CAMeL/.test(root), root.slice(0, 100));
  const forms = (await body(3)).replace(/[\u064B-\u0652\u0670]/g, "");
  check(`${tag} Forms shows the dictionary form and part of speech`, forms.includes("صلى") && /verb|ক্রিয়া/.test(forms), forms.slice(0, 120));
  await P.click("[data-hwc-back]");
  await P.click('[data-hwc-kind="h"]:has-text("ويوشك")'); await P.waitForSelector("[data-hwc-sheet]"); await P.waitForTimeout(500);
  const lack = await body(1);
  check(`${tag} a word the dictionary lacks still says there is no data`, (await P.$$(".hwc-host .hwc-nodata")).length > 0 && !/CAMeL/.test(lack), lack.slice(0, 100));
  check(`${tag} no sideways scroll`, (await P.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|net::/.test(String(e))).length === 0);
  await ctx.close();
}
await browser.close();
console.log(`\n==== hadith-dictionary: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
