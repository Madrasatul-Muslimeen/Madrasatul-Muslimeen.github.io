// Stumble to Unlock: the Word Card's link "Study this āyah's grammar" under the word's facts (QR Lead, 5 Dec 2026). Run from the repository root, serve.js on :8080:
//   node tools/i18n-verify/stumble-word-card-link-browser.mjs [--gate=off] [--mutate=NAME]
// Gate ON is proved by serving app/js/stumble-gate.js with STUMBLE_PUBLIC = true (the real file stays false); --gate=off (also run by the default run) uses it untouched.
// Every mutation must make the run fail BY NAME (gate-off mutation: --mutate=leak --gate=off):
//   leak       the link ignores the gate                    -> "gate OFF: the Word Card has no link into Stumble"
//   nolesson   the link shows for every āyah                -> "no link on a word whose āyah has no live lesson (2:255 and 2:1 have none; 1:3 now has one)"
//   noback     the link has no back=1                       -> "the link carries the way back (back=1)"
//   noleave    the page does not write the word's place first -> "← Back reopens the Word Card"
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const GATE_OFF = process.argv.includes("--gate=off");
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const GATE = "app/js/stumble-gate.js", WC = "app/js/quran-word-card.js", PG = "app/quranrevival.html";
const MUT = {
  leak: [WC, "if (!isStumblePublic() || !hasStumbleLesson(Number(surah), Number(ayah))) return \"\";", "if (!hasStumbleLesson(Number(surah), Number(ayah))) return \"\";"],
  nolesson: [WC, "if (!isStumblePublic() || !hasStumbleLesson(Number(surah), Number(ayah))) return \"\";", "if (!isStumblePublic()) return \"\";"],
  noback: [GATE, "&back=1`; }", "`; }"],
  noleave: [PG, 'if (e.target.closest?.("[data-word-card-study-grammar]")) rememberWordPlace();', ""],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); if (MUTATE) { fs.writeSync(1, `\n==== stumble-word-card-link-browser: ${pass} passed, ${fail} failed [MUTATE=${MUTATE}] (stopped at the first failure: a mutation run stops there so it fails fast) ====\n`); process.exit(1); } } };
const src = (file) => {
  let s = fs.readFileSync(file, "utf8");
  if (MUTATE && MUT[MUTATE][0] === file) { const [, a, b] = MUT[MUTATE]; if (s.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); s = s.split(a).join(b); }
  if (file === GATE && !GATE_OFF) { if (s.split("export const STUMBLE_PUBLIC = false;").length !== 2) throw new Error("gate anchor"); s = s.replace("export const STUMBLE_PUBLIC = false;", "export const STUMBLE_PUBLIC = true;"); }
  return s;
};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [lang, width] of [["en", 320], ["en", 390], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}${GATE_OFF ? " gate off" : ""}]`;
  const ctx = await newContext(browser, { banner: false, appLang: lang === "bn" ? "bn" : null, viewport: { width, height: width >= 768 ? 900 : 780 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  for (const f of [GATE, WC, PG]) await ctx.route(`**/${f.replace("app/", "")}*`, (r) => r.fulfill({ status: 200, contentType: f.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8", body: src(f) }));
  const errors = [];
  const openWord = async (ayah, pos) => {
    const { page } = await openPage(ctx, "/app/quranrevival.html"); page.on("pageerror", (e) => errors.push(String(e)));
    if (!(await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; }))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
    await page.click("#tabReadBtn"); await page.waitForTimeout(500);
    await page.evaluate(() => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
    await page.evaluate((n) => { const s = document.getElementById("ayahSelect"); if (s) { s.value = String(n); s.dispatchEvent(new Event("change", { bubbles: true })); } }, ayah);
    await page.waitForFunction((sel) => !!document.querySelector(sel), `[data-word-occurrence$=":1:${ayah}:${pos}"]`, { timeout: 10000 }).catch(() => {});
    await page.evaluate((sel) => document.querySelector(sel)?.click(), `[data-word-occurrence$=":1:${ayah}:${pos}"]`);
    await page.waitForFunction(() => !!document.querySelector("#quranWordCardMount [data-word-card-meaning-bar]"), null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(900);
    return page;
  };
  const probe = (page) => page.evaluate(() => { const a = document.querySelector("#quranWordCardMount [data-word-card-study-grammar]"); return { href: a?.getAttribute("href") ?? null, text: a?.textContent.trim() ?? "", any: !!document.querySelector('#quranWordCardMount a[href*="stumble"]') }; });
  const w = await openWord(5, 2); const L = await probe(w);
  if (GATE_OFF) check(`${tag} gate OFF: the Word Card has no link into Stumble`, !L.any, JSON.stringify(L));
  else {
    check(`${tag} gate ON: word 1:5:2 (a live lesson) links to the 1:5 lesson`, L.href === "./stumble.html?surah=1&ayah=5&back=1", JSON.stringify(L));
    check(`${tag} the link carries the way back (back=1)`, /[?&]back=1$/.test(L.href ?? ""), JSON.stringify(L));
    check(`${tag} the link is worded in the reader's language`, lang === "bn" ? /ব্যাকরণ/.test(L.text) : /grammar/i.test(L.text), L.text);
    await Promise.all([w.waitForURL(/stumble\.html/, { timeout: 12000 }), w.evaluate(() => document.querySelector("#quranWordCardMount [data-word-card-study-grammar]").click())]);
    await w.waitForSelector("[data-back]", { timeout: 12000 }).catch(() => {});
    check(`${tag} the lesson opens at 1:5 with ← Back`, (await w.evaluate(() => document.querySelector('[data-ayah][aria-pressed="true"]')?.dataset.ayah)) === "5" && !!(await w.$("[data-back]")));
    await Promise.all([w.waitForURL(/quranrevival\.html/, { timeout: 12000 }), w.evaluate(() => document.querySelector("[data-back]").click())]);
    await w.waitForSelector("#tabReadBtn", { state: "attached", timeout: 20000 }); await w.waitForTimeout(2500);
    const wb = await w.evaluate(() => { const m = document.getElementById("quranWordCardMount"); const r = m?.getBoundingClientRect(); return { open: !!m && r.width > 0 && r.height > 0 && !!m.querySelector("[data-word-card-meaning-bar]"), occ: m?.querySelector("[data-word-card-occurrence]")?.dataset.wordCardOccurrence ?? document.querySelector("#quranWordCardMount [data-word-occurrence]")?.dataset.wordOccurrence ?? "", url: location.search }; });
    check(`${tag} ← Back reopens the Word Card (way-back law)`, wb.open, JSON.stringify(wb));
    check(`${tag} the reopen request leaves the address once used`, !/qpWord/.test(wb.url), JSON.stringify(wb));
    const L2 = await probe(w);
    check(`${tag} the reopened Word Card is the same word (the link is on it again)`, L2.href === "./stumble.html?surah=1&ayah=5&back=1", JSON.stringify(L2));
    // 5 Dec 2026: 1:3 has a live lesson now, so a word with NO lesson is probed through the module itself: Surah 2 has none.
    const probe2 = await w.evaluate(async () => { const m = await import("/app/js/quran-word-card.js"); return { none: m.wordGrammarLinkHtml(2, 255, { formMeaningLang: "en" }) + m.wordGrammarLinkHtml(2, 1, { formMeaningLang: "en" }), has: m.wordGrammarLinkHtml(1, 3, { formMeaningLang: "en" }) }; });
    check(`${tag} no link on a word whose āyah has no live lesson (2:255 and 2:1 have none; 1:3 now has one)`, probe2.none === "" && /stumble\.html\?surah=1&ayah=3&back=1/.test(probe2.has), JSON.stringify(probe2));
  }
  await w.close();
  check(`${tag} no page errors`, errors.length === 0, errors.join(" | "));
  await ctx.close();
}
await browser.close();
if (!GATE_OFF && !MUTATE) {
  const { spawnSync } = await import("node:child_process");
  const r = spawnSync(process.execPath, [process.argv[1], "--gate=off"], { encoding: "utf8" });
  check("gate OFF run: " + ((r.stdout.match(/==== .*/g) || ["(no summary)"]).pop()), r.status === 0, r.stdout.slice(-300));
}
console.log(`\n==== stumble word-card link: ${pass} passed, ${fail} failed ${MUTATE ? `[MUTATE=${MUTATE}]` : ""}${GATE_OFF ? " [gate off]" : ""} ====`);
process.exit(fail ? 1 : 0);
