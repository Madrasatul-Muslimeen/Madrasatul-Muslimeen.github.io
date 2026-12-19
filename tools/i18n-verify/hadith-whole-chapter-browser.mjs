// The Owner (19 Dec 2026): "Look at the Hadith Card. It shows only 4 Hadith from a book which has 94 Hadith." The Hadith pane listed only the sub-chapter (bab)
// one had landed in. Now it lists the WHOLE chapter (kitab) with each sub-chapter as a heading inside the list; choosing a sub-chapter selects its first
// hadith and scrolls there; ‹ › step through the whole chapter. Checked on Bukhari's Kitab al-At'ima (ch-74: 101 passages in several sub-chapters).
// Run from the repository root with serve.js on :8080.   --mutate=<name> serves one deliberate break; --prove runs them all.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { chromium, newContext, openPage } from "./harness.mjs";

const MUT = {
  filterbab: ["js/hadith-browser.js", "    passages = loaded.hadiths;\n", "    passages = babs.length > 1 && onBab ? loaded.hadiths.filter((h) => onBab.ps.includes(h.p)) : loaded.hadiths;\n"],
  noheads: ["js/hadith-browser.js", "    if (bab && bab !== lastBab) {", "    if (false) {"],
  noscroll: ["js/hadith-browser.js", "on.scrollIntoView({ block: \"center\" });", "void 0;"],
  nosync: ["js/hadith-browser.js", "if (curP && babs.length > 1) oi.bab = babOfP(curP.p);", ""],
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
  console.log(`\n==== hadith-whole-chapter mutations: ${caught} of ${caught + missed.length} caught ====`);
  process.exit(missed.length ? 1 : 0);
}
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const BUK = "0256Bukhari.Sahih.JK000110-ara1";
const idx = JSON.parse(fs.readFileSync(`tools/hadith-data-pull/output/openiti-release/split/${BUK}/index.json`, "utf8"));
const CH = idx.chapters.find((c) => /كتاب الأطعمة/.test(c.title));
async function open(lang, width) {
  const ctx = await newContext(browser, { appLang: lang, viewport: { width, height: 900 }, extraSeedJs: "window.__stubApplyUpdates = true;" });
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    if (!fs.readFileSync(`app/${file}`, "utf8").includes(a)) { console.log(`  FAIL  mutation anchor missing: ${MUTATE}`); process.exit(1); }
    await ctx.route(`**/app/${file}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: fs.readFileSync(`app/${file}`, "utf8").split(a).join(b) }));
  }
  const { page, errors } = await openPage(ctx, "/app/hadith-study.html");
  await page.waitForSelector(`[data-openiti-book="${BUK}"]`, { state: "attached" });
  await page.click(`[data-openiti-book="${BUK}"]`);
  await page.waitForSelector("[data-openiti-chapter]", { state: "attached" });
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
const settle = (p, ms = 300) => p.waitForTimeout(ms);
const press = (p, sel) => p.$eval(sel, (e) => { e.scrollIntoView({ block: "center" }); e.click(); }).catch(() => console.log(`  note: could not press ${sel}`));

for (const [lang, width] of [["en", 1280], ["en", 390], ["bn", 820]]) {
  const tag = `[${lang} ${width}]`;
  const { ctx, page: P } = await open(lang, width);
  await press(P, `[data-openiti-chapter="${CH.id}"]`);
  await P.waitForSelector("[data-openiti-bab]", { timeout: 10000 }).catch(() => {});
  await settle(P, 500);
  if (width < 721) { await press(P, '[data-reader-show="hadiths"]'); await settle(P); }
  const babs = await P.$$eval("[data-openiti-bab]", (n) => n.map((x) => x.dataset.openitiBab));
  check(`${tag} Kitab al-At'ima has several sub-chapters (the case in the Owner's screenshot)`, babs.length >= 3, String(babs.length));
  const rows = await P.$$eval("[data-openiti-row]", (n) => n.length);
  check(`${tag} the Hadith pane lists the WHOLE chapter: all ${CH.passageCount} passages, not one sub-chapter's`, rows === CH.passageCount, `${rows} of ${CH.passageCount}`);
  const heads = await P.$$eval("[data-openiti-bab-head]", (n) => n.map((x) => x.dataset.openitiBabHead));
  check(`${tag} every sub-chapter is a heading inside the list, in order`, JSON.stringify(heads) === JSON.stringify(babs), `${heads.length} heads vs ${babs.length} sub-chapters`);
  // choose the last sub-chapter: its first hadith is selected and brought into view
  const last = babs[babs.length - 1];
  await P.evaluate(() => { for (let e = document.querySelector("[data-openiti-row]"); e; e = e.parentElement) if (e.scrollTop) e.scrollTop = 0; }); // the list starts at its top
  await P.evaluate((l) => document.querySelector(`[data-openiti-bab="${l}"]`).click(), last); await settle(P, 600);
  if (width < 721) { await press(P, '[data-reader-show="hadiths"]'); await settle(P); }
  const sel = await P.evaluate(() => { const on = document.querySelector("[data-openiti-row][aria-current]"); if (!on) return null; let sc = on.parentElement; while (sc && !(sc.scrollHeight > sc.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement; sc = sc ?? document.documentElement; const r = on.getBoundingClientRect(); const cr = sc === document.documentElement ? { top: 0, bottom: innerHeight } : sc.getBoundingClientRect(); return { n: on.dataset.openitiRow, visible: r.bottom > cr.top && r.top < cr.bottom, rows: document.querySelectorAll("[data-openiti-row]").length, headOn: document.querySelector(".hadith-reader-bab.on")?.dataset.openitiBabHead, scrolled: sc !== document.documentElement && sc.scrollTop > 0 }; });
  check(`${tag} choosing the last sub-chapter keeps the whole list, selects a hadith in it and highlights its heading`, !!sel && sel.rows === CH.passageCount && sel.headOn === last, JSON.stringify(sel));
  check(`${tag} ...and the selected hadith is scrolled into view`, !!sel && sel.visible, JSON.stringify(sel));
  // ‹ crosses into the previous sub-chapter
  await press(P, '[data-reader-step="-1"]'); await settle(P, 500);
  const after = await P.evaluate(() => ({ headOn: document.querySelector(".hadith-reader-bab.on")?.dataset.openitiBabHead, n: document.querySelector("[data-openiti-row][aria-current]")?.dataset.openitiRow }));
  check(`${tag} ‹ from the first hadith of the last sub-chapter steps into the previous one, and the highlighted heading follows`, !!after.headOn && after.headOn !== last && after.headOn === babs[babs.length - 2], JSON.stringify(after));
  await P.screenshot({ path: `${process.env.SHOT_DIR || "/tmp"}/whole-${lang}-${width}.png` });
  await ctx.close();
}
await browser.close();
console.log(`\n==== Hadith whole chapter: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
