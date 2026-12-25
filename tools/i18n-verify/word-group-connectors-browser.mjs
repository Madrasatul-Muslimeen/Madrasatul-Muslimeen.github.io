// PCF MSA J168 (the Owner, 24 Dec 2026, Learn next ▸ Word groups): a new "Connector words" list, "Joining + linking": wa, fa, thumma, aw, am,
// bal, lākin, ḥattā, idh, idhā, lammā, ammā, kay, ḥīna. The list is tools/quran-data-pull/output/word-groups/connectors.json (word-group:v1, built
// by tools/quran-data-pull/build-word-group-connectors.mjs). Part 1 checks the data against the Qur'an data itself; part 2 opens it in the app.
// Run from the repository root with serve.js on :8080 (or QR_BASE=...):  node tools/i18n-verify/word-group-connectors-browser.mjs [--mutate=NAME]
//   total      one count is changed                       -> "the total is the sum of the counts"
//   expos      an example points at the next word         -> "every example's word is the item itself"
//   key        thumma's key is not its dictionary word    -> "each word's mark key is its Word card's dictionary word"
//   oathkey    wa's key is the oath wa's key              -> "wa's mark is its own, not the oath wa's (Prepositions)"
//   pathgap    a path drops kay                           -> "each path holds all 14 words once"
//   nolist     the list is not in WORD_GROUPS             -> "the Connector words list is offered"
//   noname     its Bangla name is missing                 -> "[390 bn] the list button reads its Bangla name"
import { chromium, newContext, openPage, BASE } from "./harness.mjs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const JSONF = "**/word-groups/connectors.json", WGJS = "**/app/js/word-groups.js*";
const MUT = {
  total: [JSONF, '"n":338,', '"n":339,'],
  expos: [JSONF, '{"k":"78:5","p":1,', '{"k":"78:5","p":2,'],
  key: [JSONF, '"key":"ثُمّ"', '"key":"ثُمَّ"'],
  oathkey: [JSONF, '"key":"prefix:و:and"', '"key":"prefix:و"'],
  pathgap: [JSONF, '"ids":["kay"]', '"ids":[]'],
  nolist: [WGJS, '  { id: "connectors", en: "Connector words", bn: "সংযোজক শব্দ" },', ""],
  noname: [WGJS, 'en: "Connector words", bn: "সংযোজক শব্দ" }', 'en: "Connector words" }'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 400)}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function context(opts) {
  const ctx = await newContext(browser, opts);
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [glob, a, b] = MUT[MUTATE];
    await ctx.route(glob, async (r) => {
      const res = await r.fetch(); const src = await res.text(); const n = src.split(a).length - 1;
      if (n !== 1) throw new Error(`mutation text not found (or not unique: ${n}): ${MUTATE}`);
      r.fulfill({ response: res, body: src.split(a).join(b) });
    });
  }
  return ctx;
}
const OWNER = ["wa", "fa", "thumma", "aw", "am", "bal", "lakin", "hatta", "idh", "idha", "lamma", "amma", "kay", "hina"];
// ---- Part 1: the data, read through the page (so a mutation of the served file is seen) ----
{
  const ctx = await context({ banner: false, viewport: { width: 800, height: 900 } });
  const page = await ctx.newPage(); await page.goto(`${BASE}/app/about.html`, { waitUntil: "domcontentloaded" });
  const r = await page.evaluate(async (OWNER) => {
    const get = (u) => fetch(u).then((x) => x.json());
    const g = await get("/tools/quran-data-pull/output/word-groups/connectors.json"), prep = await get("/tools/quran-data-pull/output/word-groups/prepositions.json");
    const wgm = await import("/app/js/word-groups.js");
    const surahs = {}; const sur = async (s) => (surahs[s] ??= await get(`/tools/quran-data-pull/output/surahs/surah_${String(s).padStart(3, "0")}.json`));
    const strip = (x) => x.replace(/^۞\s*/, "").replace(/[\u064B-\u0652\u0670\u0640]/g, "").replace(/ى/g, "ي"); // كَى is written كي inside لِكَيْلَا
    const bad = { exWord: [], key: [], exAyah: [] };
    for (const it of g.items) for (const e of it.ex) {
      const [s, a] = e.k.split(":").map(Number), ay = (await sur(s)).ayahs.find((x) => x.ayah === a), w = ay?.words.find((x) => x.position === e.p);
      if (!g.ayahs[e.k] || g.ayahs[e.k].w[e.p - 1] !== w?.arabic) bad.exAyah.push(`${it.id} ${e.k}/${e.p}`);
      if (it.kind === "prefix") { if (!w || strip(w.arabic)[0] !== strip(it.ar)[0]) bad.exWord.push(`${it.id} ${e.k}/${e.p} ${w?.arabic}`); }
      else { if (w?.morphology?.lemma !== it.key) bad.key.push(`${it.id} ${e.k}/${e.p} ${w?.morphology?.lemma} vs ${it.key}`);
        if (!w || !strip(w.arabic).includes(strip(it.key))) bad.exWord.push(`${it.id} ${e.k}/${e.p} ${w?.arabic}`); }
    }
    return { format: g.format, id: g.id, ids: g.items.map((i) => i.id).sort().join(","), owner: [...OWNER].sort().join(","), total: g.total, sum: g.items.reduce((n, i) => n + i.n, 0),
      zero: g.items.filter((i) => !(i.n > 0)).map((i) => i.id), threeEx: g.items.every((i) => i.ex.length === 3),
      paths: g.paths.map((p) => ({ id: p.id, ids: p.steps.flatMap((s) => s.ids).sort().join(",") })), j30ok: g.paths.find((p) => p.id === "j30").steps[0].ids.every((id) => g.items.find((i) => i.id === id).j30 > 0),
      bad, wa: g.items.find((i) => i.id === "wa")?.key, oath: prep.items.find((i) => i.id === "wa")?.key, listed: wgm.WORD_GROUPS.some((x) => x.id === "connectors" && x.en === "Connector words"),
      bn: !!g.title.bn && !!g.about.bn && g.items.every((i) => i.bn) };
  }, OWNER);
  check("the file is word-group:v1, id connectors", r.format === "word-group:v1" && r.id === "connectors", JSON.stringify([r.format, r.id]));
  check("it holds exactly the Owner's 14 words", r.ids === r.owner, r.ids);
  check("every word has places in the Qur'an", r.zero.length === 0, r.zero.join());
  check("the total is the sum of the counts", r.total === r.sum, `${r.total} vs ${r.sum}`);
  check("each path holds all 14 words once", r.paths.every((p) => p.ids === r.owner), JSON.stringify(r.paths));
  check("'Short sūrahs first' step 1 has only words met in Juz ʿAmma", r.j30ok);
  check("every word has three examples, each the āyah's own words", r.threeEx && r.bad.exAyah.length === 0, r.bad.exAyah.join(" | "));
  check("every example's word is the item itself", r.bad.exWord.length === 0, r.bad.exWord.join(" | "));
  check("each word's mark key is its Word card's dictionary word", r.bad.key.length === 0, r.bad.key.join(" | "));
  check("wa's mark is its own, not the oath wa's (Prepositions)", !!r.wa && r.wa !== r.oath, `${r.wa} vs ${r.oath}`);
  check("the Connector words list is offered", r.listed);
  check("every name and meaning has its Bangla", r.bn);
  await ctx.close();
}
// ---- Part 2: the list in Learn next ----
const openSheet = (P) => P.evaluate(() => document.getElementById("tabVocabularyBtn")?.click())
  .then(() => P.waitForFunction(() => { const s = document.getElementById("learnNextSheet"); return s && !s.hidden && s.querySelectorAll(".ln-row").length > 0; }, null, { timeout: 15000 }));
for (const [width, lang] of [[320, "en"], [390, "en"], [390, "bn"], [800, "en"], [1280, "bn"]]) {
  const tag = `[${width} ${lang}]`;
  let ctx;
  try {
    ctx = await context({ appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 900 } });
    const { page } = await openPage(ctx, "/app/quranrevival.html");
    const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
    await openSheet(page);
    await page.evaluate(() => document.querySelector('[data-ln-blk-toggle="groups"]').click());
    await page.waitForFunction(() => document.querySelector('#learnNextSheet [data-wg="list"]'), null, { timeout: 10000 });
    const btn = await page.evaluate(() => { const b = document.querySelector('#learnNextSheet [data-wg="list"][data-wg-id="connectors"]'), s = document.getElementById("learnNextSheet").getBoundingClientRect(); if (!b) return null; const r = b.getBoundingClientRect(); return { text: b.textContent.trim(), inside: r.left >= s.left - 1 && r.right <= s.right + 1, h: r.height }; });
    check(`${tag} the Connector words list is offered`, !!btn, "no button");
    if (!btn) throw new Error("no list button");
    check(`${tag} the list button reads its ${lang === "bn" ? "Bangla" : "English"} name`, btn.text === (lang === "bn" ? "সংযোজক শব্দ" : "Connector words"), btn.text);
    check(`${tag} the list button sits inside the sheet`, btn.inside, JSON.stringify(btn));
    await page.click('#learnNextSheet [data-wg="list"][data-wg-id="connectors"]');
    await page.waitForFunction(() => document.querySelectorAll("#learnNextSheet .wg-item").length > 0 && document.querySelector('#learnNextSheet [data-wg="list"][data-wg-id="connectors"]')?.getAttribute("aria-pressed") === "true", null, { timeout: 10000 });
    const list = await page.evaluate(() => { const s = document.getElementById("learnNextSheet").getBoundingClientRect(); const items = [...document.querySelectorAll("#learnNextSheet .wg-item")];
      return { n: items.length, ids: items.map((b) => b.dataset.wgId), out: items.filter((b) => { const r = b.getBoundingClientRect(); return r.right > s.right + 1 || r.left < s.left - 1; }).length }; });
    check(`${tag} the list shows all 14 words`, list.n === 14 && new Set(list.ids).size === 14, list.ids.join());
    check(`${tag} every word row sits inside the sheet`, list.out === 0, list.out);
    await page.click('#learnNextSheet .wg-item[data-wg-id="wa"]');
    await page.waitForFunction(() => document.querySelectorAll("#learnNextSheet .wg-ex").length > 0, null, { timeout: 8000 });
    const one = await page.evaluate(() => ({ ex: document.querySelectorAll("#learnNextSheet .wg-ex").length, marks: document.querySelectorAll('#learnNextSheet [data-wg="mark"]').length, text: document.querySelector('#learnNextSheet [data-ln-blk-body="groups"]').textContent }));
    check(`${tag} wa opens with its three āyāt and the five marks`, one.ex === 3 && one.marks === 5, JSON.stringify({ ex: one.ex, marks: one.marks }));
    check(`${tag} no page errors`, errors.length === 0, errors.join(" | "));
  } catch (err) { check(`${tag} the run finished`, false, String(err)); }
  await ctx?.close();
}
await browser.close();
console.log(`\n==== Word groups: Connector words (J168): ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
