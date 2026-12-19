// Hadith audit (14 Dec 2026), first finding: a bab (sub-chapter) that crosses a shard boundary was listed TWICE in the
// Hadith reader. A chapter over 200 passages is split into several files (openiti-split.mjs), each with its own `paths`,
// so the next file repeats the same heading path under a new index and chapterBabs() (grouping by path index) made two
// rows. Riyad al-Salihin has 5 such babs. Fixed in app/js/hadith-browser.js: consecutive entries with an identical
// heading path are ONE bab (`p` its first index, `ps` every index), its hadith list holds both parts, and a jump to a
// hadith in the second part opens that one bab.
// Run from the repository root; serve.js on :8080. --mutate=<name> serves one deliberate break; --prove runs them all.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { chromium, newContext, openPage, ensureGoto } from "./harness.mjs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const MUT = {
  nomerge: ["js/hadith-browser.js", "if (last && JSON.stringify(loaded.paths[last.p] ?? []) === JSON.stringify(path)) {", "if (false) {"],
  onepart: ["js/hadith-browser.js", "loaded.hadiths.filter((h) => onBab.ps.includes(h.p))", "loaded.hadiths.filter((h) => h.p === onBab.p)"],
  nojump: ["js/hadith-browser.js", "const babOfP = (p) => babs.find((b) => b.ps.includes(p))?.p ?? p;", "const babOfP = (p) => p;"],
  nocount: ["js/hadith-browser.js", "last.ps.push(h.p); last.count += add;", "last.ps.push(h.p);"],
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
  console.log(`\n==== hadith-bab-shard-merge mutations: ${caught} of ${Object.keys(MUT).length} caught ====`);
  process.exit(caught === Object.keys(MUT).length ? 0 : 1);
}
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

// ---- the data: the babs of Riyad al-Salihin that cross a shard boundary (positive control: there are some).
const RS = "0676Nawawi.RiyadSalihin.Shamela0012014-ara1";
const SPLIT = `tools/hadith-data-pull/output/openiti-release/split/${RS}/`;
const idx = JSON.parse(fs.readFileSync(`${SPLIT}index.json`, "utf8"));
const loadCh = (c) => { const paths = [], hs = []; for (const f of c.shardFiles) { const d = JSON.parse(fs.readFileSync(`${SPLIT}${f}`, "utf8")); const off = paths.length; paths.push(...d.paths); for (const h of d.hadiths) hs.push({ ...h, p: h.p + off }); } return { paths, hs }; };
const split = [];
for (const c of idx.chapters) {
  if (c.shardFiles.length < 2) continue;
  const { paths, hs } = loadCh(c);
  const order = [...new Set(hs.map((h) => h.p))];
  for (let i = 1; i < order.length; i++) if (JSON.stringify(paths[order[i]]) === JSON.stringify(paths[order[i - 1]])) split.push([c.id, order[i - 1], order[i]]);
}
check(`Riyad al-Salihin has babs that cross a shard boundary (${split.length}; positive control)`, split.length >= 5, JSON.stringify(split));
const ch1 = loadCh(idx.chapters.find((c) => c.id === "ch-1"));
const [, P1, P2] = split.find(([c]) => c === "ch-1");
const want = ch1.hs.filter((h) => h.p === P1 || h.p === P2);
const wantHadith = want.filter((h) => h.kind === "hadith" || h.kind === "passage").length;
const second = ch1.hs.find((h) => h.p === P2 && h.kind === "hadith" && h.number != null);
const distinct = (() => { let n = 0, prev = null; for (const p of [...new Set(ch1.hs.map((h) => h.p))]) { const k = JSON.stringify(ch1.paths[p]); if (k !== prev) n++; prev = k; } return n; })();
check(`ch-1's split bab (${P1}+${P2}) holds ${want.length} passages, ${wantHadith} of them hadith, and a numbered hadith in its second part (${second?.number})`, want.length >= 3 && second, "");

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const width of [390, 800, 1400]) {
  const tag = `[${width}]`;
  const ctx = await newContext(browser, { appLang: "en", viewport: { width, height: 900 } });
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    await ctx.route(`**/app/${file}*`, async (r) => { const s = fs.readFileSync(`app/${file}`, "utf8"); if (!s.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: s.split(a).join(b) }); });
  }
  const { page: P, errors } = await openPage(ctx, "/app/hadith-study.html");
  await P.waitForSelector(`[data-openiti-book="${RS}"]`, { state: "attached", timeout: 25000 });
  await P.$eval(`[data-openiti-book="${RS}"]`, (e) => { e.scrollIntoView({ block: "center" }); e.click(); });
  await P.waitForSelector('[data-openiti-chapter="ch-1"]', { state: "attached", timeout: 20000 });
  await P.$eval('[data-openiti-chapter="ch-1"]', (e) => { e.scrollIntoView({ block: "center" }); e.click(); });
  await P.waitForSelector("[data-openiti-bab]", { state: "attached", timeout: 20000 });
  await P.waitForTimeout(800);
  const babs = await P.$$eval("[data-openiti-bab]", (bs) => bs.map((b) => [b.dataset.openitiBab, b.querySelector(".openiti-ar, [lang=ar]")?.textContent.trim() ?? b.textContent.trim(), b.querySelector(".hadith-row-meta")?.textContent.trim() ?? ""]));
  const titles = babs.map(([, t]) => t);
  const dupNext = titles.filter((t, i) => i > 0 && t === titles[i - 1]);
  check(`${tag} chapter 1 lists ${babs.length} babs, one per heading (${distinct} expected), none twice in a row`, babs.length === distinct && dupNext.length === 0, `${babs.length} ${dupNext.slice(0, 2).join(" | ")}`);
  check(`${tag} the split bab's second part has no row of its own`, babs.some(([p]) => p === String(P1)) && !babs.some(([p]) => p === String(P2)), babs.map(([p]) => p).join());
  const row = babs.find(([p]) => p === String(P1));
  check(`${tag} the split bab's row counts both parts: ${wantHadith}`, row && row[2].replace(/\D/g, "") === String(wantHadith), JSON.stringify(row));
  await P.$eval(`[data-openiti-bab="${P1}"]`, (e) => { e.scrollIntoView({ block: "center" }); e.click(); });
  await P.waitForTimeout(800);
  const rows = await P.$$eval("[data-openiti-row]", (rs) => rs.map((r) => Number(r.dataset.openitiRow)));
  // UPDATED IN PLACE 19 Dec 2026 (the Owner: the Hadith pane lists the WHOLE chapter, each bab a heading inside it): the split bab's passages from BOTH files are all
  // in the list, under ONE heading (and none for the second part), rather than the list being only that bab.
  const heads1 = await P.$$eval("[data-openiti-bab-head]", (hs) => hs.map((h) => h.dataset.openitiBabHead));
  check(`${tag} opening it lists all ${want.length} of its passages, from both files, under one heading`, want.every((h) => rows.includes(h.n)) && heads1.includes(String(P1)) && !heads1.includes(String(P2)), `${rows.length}: heads ${heads1.length}`);
  // A jump to a hadith in the SECOND part opens the one bab, highlighted.
  const step = await P.$('[data-reader-show="chapters"]');
  if (step && await step.isVisible()) await step.click();
  await ensureGoto(P);
  await P.waitForSelector("[data-openiti-goto-input]", { state: "attached" });
  // Leave the bab first so the jump has to find it.
  await P.fill("[data-openiti-goto-input]", String(ch1.hs.find((h) => h.kind === "hadith" && h.number != null && h.p !== P1 && h.p !== P2).number));
  await P.click("[data-openiti-goto-btn]");
  await P.waitForTimeout(1000);
  if (step && await step.isVisible()) await step.click();
  await ensureGoto(P);
  await P.fill("[data-openiti-goto-input]", String(second.number));
  await P.click("[data-openiti-goto-btn]");
  const landed = await P.waitForSelector(`[data-openiti-passage="${second.n}"]`, { state: "attached", timeout: 15000 }).then(() => true, () => false);
  await P.waitForTimeout(600);
  const cur = await P.$$eval("[data-openiti-bab][aria-current=true]", (bs) => bs.map((b) => b.dataset.openitiBab));
  const rows2 = await P.$$eval("[data-openiti-row]", (rs) => rs.map((r) => Number(r.dataset.openitiRow)));
  check(`${tag} going to hadith ${second.number} (in the second file) marks the one bab and lists both parts`, landed && cur.join() === String(P1) && want.every((h) => rows2.includes(h.n)), `landed=${landed} ${cur.join()} ${rows2.length}`);
  const ov = await P.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(`${tag} no sideways overflow`, ov <= 0, String(ov));
  check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|net::|archive\.org|api\.quran|Failed to load resource/i.test(e)).length === 0, errors.slice(0, 2).join(" | "));
  await ctx.close();
}
await browser.close();
console.log(`\n==== hadith bab shard merge: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
