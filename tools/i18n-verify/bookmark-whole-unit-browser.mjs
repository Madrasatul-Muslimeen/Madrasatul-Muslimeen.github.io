// PCF MSA J197 (the Owner, 28 Dec 2026: "Yes open and active the unit it was selected."): a bookmark of a page, sūrah, rukūʿ, juz, ḥizb
// or range opens that WHOLE unit, with the unit still chosen, instead of becoming one āyah. A single-āyah bookmark stays ONE āyah.
// Expected values are written by hand (the Madinah Mushaf: page 604 = sūrahs 112-114; Yā-Sīn's rukūʿ 1 = 36:1-12; juz 30 opens at 78:1,
// ḥizb 60 at 87:1). Run from the repository root with serve.js on :8080. --prove puts the old rule back: the unit checks must fail.
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";
const CASES = [
  // unit, surah, ayah, the āyah it must begin with, the last āyah that must be there too (null: too long to wait for)
  { id: "page", position: "page:madani:604", s: 112, a: 1, first: "112:1", last: "114:6", n: 15 },
  { id: "surah", position: "surah:112", s: 112, a: 1, first: "112:1", last: "112:4", n: 4 },
  { id: "ruku", position: "ruku:36:1", s: 36, a: 1, first: "36:1", last: "36:12", n: 12 },
  { id: "juz", position: "juz:30", s: 78, a: 1, first: "78:1", num: "30" },
  { id: "hizb", position: "hizb:60", s: 87, a: 1, first: "87:1", num: "60" },
  { id: "range", position: "range:2:255-257", s: 2, a: 255, first: "2:255", last: "2:257", from: 255, to: 257 },
  { id: "ayah", position: "ayah:36:8", s: 36, a: 8 },
];
const seed = `DATA.bookmarks[0].saved.push(${CASES.map((c) => JSON.stringify({ id: `j197-${c.id}`, moduleId: "quranrevival", name: `J197 ${c.id}`, position: c.position, unitLabel: c.id, createdAt: "2026-12-28T00:00:00Z",
  settings: { view: "read", unitType: c.id, surahNum: c.s, ayahNum: c.a, rangeFrom: c.from ?? null, rangeTo: c.to ?? null, mushafOn: false } })).join(",")});\n`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function run(record, html = null, combos = [[390, "en"], [390, "bn"], [820, "en"], [1366, "en"]]) {
  await Promise.all(combos.map(async ([w, lang]) => {
    const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width: w, height: 844 }, extraSeedJs: seed });
    if (html) await ctx.route("**/app/quranrevival.html*", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }));
    for (const c of CASES) {
      const at = `[${w} ${lang}] ${c.id}`;
      const { page, errors } = await openPage(ctx, `/app/quranrevival.html?bookmark=j197-${c.id}`);
      await page.waitForFunction(() => { const v = document.getElementById("readView"); return v && !v.hidden && v.getBoundingClientRect().height > 100; }, null, { timeout: 15000 }).catch(() => {});
      if (c.id !== "ayah") await page.waitForFunction(() => document.querySelectorAll("#readView .meaning-ayah").length > 1, null, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(500);
      const s = await page.evaluate(() => ({
        type: document.getElementById("unitTypeSelect").value, num: document.getElementById("unitNumSelect")?.value, surah: document.getElementById("surahSelect").value, ayah: document.getElementById("ayahSelect").value,
        rows: [...document.querySelectorAll("#readView .meaning-ayah")].filter((e) => e.getClientRects().length).map((e) => e.dataset.meaningKey),
        faint: [...document.querySelectorAll("#readView .meaning-ayah")].filter((e) => e.getClientRects().length && e.classList.contains("out")).length, sideways: document.documentElement.scrollWidth - innerWidth }));
      record(`${at}: the unit saved is the unit chosen`, s.type === c.id && s.surah === String(c.s) && (!c.num || s.num === c.num), JSON.stringify({ ...s, rows: s.rows.slice(0, 20) }));
      const has = (k) => s.rows.includes(k);
      if (c.id === "ayah") record(`${at}: still one āyah`, s.rows.length <= 1 && s.ayah === "8", JSON.stringify(s));
      else record(`${at}: the whole unit is on the page, from its first āyah`, s.rows.length > 1 && has(c.first) && (!c.last || has(c.last)) && (!c.n || s.rows.length - s.faint >= c.n), JSON.stringify({ n: s.rows.length, faint: s.faint, rows: s.rows.slice(0, 30) }));
      record(`${at}: no sideways scroll, no page error`, s.sideways <= 0 && errors.length === 0, JSON.stringify([s.sideways, errors]));
      await page.close();
    }
    await ctx.close();
  }));
}
let pass = 0, fail = 0;
if (process.argv.includes("--prove")) {
  const src = fs.readFileSync("app/quranrevival.html", "utf8"), a = 'if (position && ONE_AYAH_VIEW && currentUnitType !== "ayah" &&', failed = [];
  if (src.split(a).length !== 2) throw new Error("mutation anchor missing");
  await run((n, ok) => { if (!ok) failed.push(n); }, src.replace(a, 'if (position && ONE_AYAH_VIEW && currentUnitType === "range" &&'), [[390, "en"]]);
  const good = ["page", "surah", "ruku", "juz", "hizb"].every((u) => failed.some((f) => f.includes(`] ${u}: the unit saved`))) && !failed.some((f) => /\] (range|ayah):/.test(f));
  console.log(good ? "PROVEN" : "UNPROVEN", failed.join(" | ")); await browser.close(); process.exit(good ? 0 : 1);
}
await run((n, ok, d) => { if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } });
await browser.close();
console.log(`\n==== bookmark-whole-unit: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
