// The Owner (19 Dec 2026): "there's no Hadith words opens the Hadith (Quran) word card, nor a Hadith WC." The Words switch lived only on
// HadeethEnc cards; the Books reader (Bukhari, Muslim, Musnad Ahmad ...) had none. Now a book hadith has the same Words switch:
// a word with a root in the Qur'an is a link into QR's Word card (with the way back), any other opens the Hadith Word Card.
// Marks on a book hadith's words (the Owner, 19 Dec 2026: "Musnad-Ahmad, Saheeh-Bukhari"): the key is hadithword:<book name>:<passage n>:<word place>;
// a book without a decided name has no marks row. No HadeethEnc meaning text on a book hadith.
// Run from the repository root with serve.js on :8080.   --mutate=<name> serves one deliberate break; --prove runs them all.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { chromium, newContext, openPage } from "./harness.mjs";

const MUT = {
  nowords: ["js/hadith-browser.js", 'if (h.kind === "hadith" || h.kind === "passage") card.appendChild(hadithWordsSection({', 'if (false) card.appendChild(hadithWordsSection({'],
  anybook: ["js/hadith-key-marks.js", "export const bookMarkName = (versionUri) => BOOK_MARK_NAMES[versionUri] ?? null;", "export const bookMarkName = () => \"saheeh-bukhari\";"],
  wrongname: ["js/hadith-key-marks.js", '"0241IbnHanbal.Musnad.Shamela0025794-ara1": "musnad-ahmad"', '"0241IbnHanbal.Musnad.Shamela0025794-ara1": "saheeh-bukhari"'],
  hesays: ["js/hadith-word-card.js", 'ctx.source !== "hadeethenc"', "false"],
  nopassage: ["js/hadith-browser.js", 'if (h.kind === "hadith" || h.kind === "passage") card.appendChild(hadithWordsSection({', 'if (h.kind === "hadith") card.appendChild(hadithWordsSection({'],
  hadithlabel: ["js/hadith-browser.js", 't(h.kind === "passage" ? "Passage {n}" : "Hadith {n}"', 't("Hadith {n}"'],
  nounit: ["js/hadith-browser.js", 'unit: h.kind === "passage" ? "passage" : "hadith"', 'unit: "hadith"'],
  nofrom: ["js/hadith-browser.js", 'id: `${h.kind === "passage" ? "passage" : "book"}-${h.n}`', 'id: `book-${h.n}`'],
  noback: ["js/hadith-word-card.js", "node.href = qrWordHref(hit.ref, id);", "node.href = qrWordHref(hit.ref, id).replace(\"&back=1\", \"\");"],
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
  console.log(`\n==== hadith-books-words mutations: ${caught} of ${caught + missed.length} caught ====`);
  process.exit(missed.length ? 1 : 0);
}
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const BOOKS = [["0241IbnHanbal.Musnad.Shamela0025794-ara1", "Musnad Ahmad", "hadith", "musnad-ahmad"], ["0256Bukhari.Sahih.JK000110-ara1", "Bukhari", "hadith", "saheeh-bukhari"], ["0261Muslim.Sahih.Shamela0001727-ara1", "Muslim", "passage", null]]; // [file, name, the kind its Books-reader cards have, the Owner's decided mark name]
const press = (p, sel) => p.$eval(sel, (e) => { e.scrollIntoView({ block: "center" }); e.click(); });
for (const [BOOK, name, KIND, MARK] of BOOKS) for (const [lang, width] of [["en", 1280], ["bn", 390]]) {
  const tag = `[${name} ${lang} ${width}]`;
  console.log(`\n===== ${tag} =====`);
  const extraSeedJs = `window.__stubApplyUpdates = true; DATA.hadithKeyMarks = [{ _id: "t1__p1__musnad-ahmad", tenantId: "t1", scope: "p1", collection: "musnad-ahmad", schemaVersion: 1, createdBy: "test-uid", entries: {} }, { _id: "t1__p1__saheeh-bukhari", tenantId: "t1", scope: "p1", collection: "saheeh-bukhari", schemaVersion: 1, createdBy: "test-uid", entries: {} }];`;
  const ctx = await newContext(browser, { appLang: lang, viewport: { width, height: 900 }, extraSeedJs });
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    if (!fs.readFileSync(`app/${file}`, "utf8").includes(a)) { console.log(`  FAIL  mutation anchor missing: ${MUTATE}`); process.exit(1); }
    await ctx.route(`**/app/${file}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: fs.readFileSync(`app/${file}`, "utf8").split(a).join(b) }));
  }
  const { page: P, errors } = await openPage(ctx, "/app/hadith-study.html");
  await P.waitForSelector(`[data-openiti-book="${BOOK}"]`, { state: "attached" });
  await P.click(`[data-openiti-book="${BOOK}"]`);
  await P.waitForSelector("[data-openiti-chapter]", { state: "attached" });
  await P.waitForTimeout(500);
  await P.$$eval("[data-openiti-chapter]", (ns) => { (ns[1] || ns[0]).scrollIntoView({ block: "center" }); (ns[1] || ns[0]).click(); }); // the first one is the title page, with no hadith
  const phone = width < 721;
  await P.waitForSelector("[data-openiti-row]", { state: "attached", timeout: 15000 }).catch(() => {});
  if (phone) { await press(P, '[data-reader-show="hadiths"]').catch(() => {}); await P.waitForTimeout(300); }
  // choose the first hadith row
  const row = await P.$(`[data-openiti-row][data-openiti-kind="${KIND}"]`);
  if (row) { await row.evaluate((e) => e.click()); }
  if (phone) { await press(P, '[data-reader-show="text"]').catch(() => {}); }
  await P.waitForSelector(".openiti-passage .hwc-switch", { timeout: 15000 }).catch(() => {});
  const sw = await P.$(".openiti-passage .hwc-switch");
  check(`${tag} the card is a ${KIND} card (the kind this book's reader gives)`, (await P.$eval(".openiti-passage", (e) => e.dataset.openitiKind)) === KIND);
  check(`${tag} a book ${KIND} has a Words switch`, !!sw);
  if (!sw) { await ctx.close(); continue; }
  await sw.evaluate((e) => e.click());
  await P.waitForSelector(".openiti-passage [data-hwc-kind]", { timeout: 20000 }).catch(() => {});
  const ks = await P.$$eval(".openiti-passage [data-hwc-kind]", (ns) => ns.map((n) => ({ k: n.dataset.hwcKind, href: n.getAttribute("href") || "", h: n.getBoundingClientRect().height })));
  check(`${tag} the words are buttons`, ks.length > 3, String(ks.length));
  check(`${tag} a Qur'an link names its origin as a ${KIND} (QR's pill says "Back to the hadith" only for a hadith)`, ks.filter((x) => x.k === "q").every((x) => KIND === "passage" ? /from=passage-/.test(x.href) : /from=hadith-/.test(x.href)));
  check(`${tag} every Qur'an link carries the way back`, ks.filter((x) => x.k === "q").every((x) => x.href.includes("&back=1")));
  check(`${tag} chips are at least 40px tall`, ks.every((x) => x.h >= 39.5), String(Math.min(...ks.map((x) => x.h))));
  const h = ks.findIndex((x) => x.k === "h");
  check(`${tag} some word opens the Hadith Word Card`, h >= 0);
  if (h >= 0) {
    await P.$$eval('.openiti-passage [data-hwc-kind="h"]', (ns) => ns[0].click());
    const opened = await P.waitForSelector("[data-hwc-sheet]", { timeout: 8000 }).then(() => true).catch(() => false);
    check(`${tag} the Hadith Word Card opens`, opened);
    if (opened) {
      check(`${tag} five levels`, (await P.$$(".hwc-tab")).length === 5);
      const lab = await P.$eval(".hwc-label", (e) => e.textContent.trim()).catch(() => "");
      const want = KIND === "passage" ? (lang === "bn" ? /অনুচ্ছেদ/ : /^Passage/) : (lang === "bn" ? /হাদীস/ : /^Hadith/);
      const lvl0 = await P.$eval(".hwc-host", (n) => n.textContent);
      const back = await P.$eval("[data-hwc-back]", (n) => n.textContent);
      check(`${tag} the sheet speaks of a ${KIND}, not the other one (meaning section and back button)`, KIND === "passage" ? (lang === "bn" ? /এই অনুচ্ছেদে অর্থ/.test(lvl0) && /অনুচ্ছেদে/.test(back) : /in this passage/.test(lvl0) && /passage/.test(back) && !/in this hadith/.test(lvl0)) : (lang === "bn" ? /এই হাদীসে অর্থ/.test(lvl0) : /in this hadith/.test(lvl0) && /hadith card/.test(back)), lvl0.slice(0, 60) + " | " + back);
      check(`${tag} the sheet's label says ${KIND}`, want.test(lab), lab);
      // A word with no meaning anywhere (no HadeethEnc list for a book hadith, and none in the dictionary): the sheet says so in the
      // book's own words, never "HadeethEnc gives no meaning". Looked for among the first words, because the dictionary now glosses many.
      await P.click("[data-hwc-back]");
      let nomean = "";
      for (let k = 0; k < 80 && !nomean; k++) {
        const chip = (await P.$$('.openiti-passage [data-hwc-kind="h"]'))[k];
        if (!chip) break;
        await chip.evaluate((e) => e.click());
        await P.waitForSelector("[data-hwc-sheet]", { timeout: 8000 }).catch(() => {});
        await P.waitForTimeout(250);
        nomean = await P.$eval(".hwc-host .hwc-nodata", (n) => n.textContent.trim()).catch(() => "");
        if (!nomean) await P.click("[data-hwc-back]");
      }
      check(`${tag} a word with no meaning anywhere says so without naming HadeethEnc`, /No meaning is listed|কোনো অর্থ/.test(nomean) && !/HadeethEnc/.test(nomean), nomean || "no such word found among the first 80");
      if (!nomean) { await P.click('.openiti-passage [data-hwc-kind="h"]'); await P.waitForSelector("[data-hwc-sheet]"); }
      check(`${tag} no HadeethEnc wording on a book hadith`, !/HadeethEnc/.test(await P.$eval(".hwc-host", (n) => n.textContent)), await P.$eval(".hwc-host", (n) => n.textContent.slice(0, 80)));
      const rows = (await P.$$(".hwc-sheet .hkm-row")).length;
      if (!MARK) check(`${tag} a book with no decided name has no marks row`, rows === 0, String(rows));
      else {
        check(`${tag} the sheet has the marks row`, rows === 1, String(rows));
        const n = await P.$eval(".openiti-passage", (e) => e.dataset.openitiPassage);
        const pos = await P.$eval("[data-hwc-sheet]", (e) => e.dataset.hwcSheet);
        check(`${tag} the row is this passage and word`, (await P.$eval(".hwc-sheet .hkm-row", (e) => e.dataset.hkmRow)) === `${n}:${pos}`);
        await P.click('.hwc-sheet [data-hkm-mark]'); await P.waitForTimeout(600);
        const ws = await P.evaluate(() => (window.__stubWriteData || []).filter((w) => w.col === "hadithKeyMarks"));
        const all = JSON.stringify(ws);
        check(`${tag} a mark is saved under hadithword:${MARK}:${n}:${pos}`, all.includes(`hadithword:${MARK}:${n}:${pos}`) && all.includes(MARK), all.slice(0, 200));
      }
      await P.click("[data-hwc-back]");
      check(`${tag} ← Back closes it`, (await P.$$("[data-hwc-sheet]")).length === 0);
    }
  }
  check(`${tag} no sideways scroll`, (await P.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|net::/.test(String(e))).length === 0, errors.join(" | ").slice(0, 120));
  await ctx.close();
}
await browser.close();
console.log(`\n==== hadith-books-words: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
