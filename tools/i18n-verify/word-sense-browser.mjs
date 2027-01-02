// The Owner, 2 Jan 2027 ("Progress A, Meaning C, Title B", "Title, with ring"), on the REAL Word card. Phone, tablet,
// computer, English and Bangla. Run from the repo root, serve.js on :8080. Each --mutate=NAME must make the suite FAIL:
//   twosense  two counts can be lit at once        -> (2)
//   dropmarks a tap drops the word's other marks   -> (1)
//   nochip    no tag under the word                -> (1)
//   noring    no ring on the word                  -> (4)
//   nosign    the stages lose their signs          -> (3)
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${String(detail).slice(0, 300)}`); }
};
const HTML = "app/quranrevival.html", MOD = "app/js/word-sense.js", CARD = "app/js/quran-word-card.js";
const MUT = {
  twosense: [MOD, "const rest = list.filter((k) => !SENSE_IDS.includes(k));", "const rest = list.filter((k) => k !== id);"],
  dropmarks: [MOD, "const rest = list.filter((k) => !SENSE_IDS.includes(k));", "const rest = [];"],
  nochip: [CARD, "${context.senseTag ? `", "${null ? `"],
  noring: [CARD, "return `${ring ? `", "return `${null ? `"],
  nosign: [HTML, 'content: "🔁 " / "";', 'content: "" / "";'],
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const SHOTS = process.env.SHOTS || "";

const SEED = `\nDATA.ayahKeyMarks = [{ _id: "t1__p1__1", tenantId: "t1", scope: "p1", surah: 1, entries: { "qword:1:1:1": ["done"] }, schemaVersion: 1, createdAt: "2026-11-10T00:00:00.000Z", updatedAt: "2026-11-10T00:00:00.000Z", createdBy: "test-uid" }];\nwindow.__stubApplyBatches = true;`;
const ids = (await import("../../app/js/ayah-keys.js")).SENSE_IDS, named = (await import("../../app/js/word-sense.js")).SENSE_IDS;
check("the three ids are the same in the saving check and in word-sense.js", ids.join() === named.join() && ids.join() === "sense-one,sense-two,sense-many", JSON.stringify([ids, named]));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ev = (page, f, a) => page.evaluate(f, a);
const settle = (page, ms = 500) => page.waitForTimeout(ms);
const writes = (page) => ev(page, () => (window.__stubWriteData || []).filter((x) => x.col === "ayahKeyMarks").map((x) => JSON.stringify(x)));
const state = (page) => ev(page, () => {
  const card = document.querySelector(".quran-word-card");
  const seen = (e) => e.getBoundingClientRect().width > 0;
  const btns = [...card.querySelectorAll("[data-word-sense-btn]")].filter(seen);
  const tag = card.querySelector("[data-word-sense-tag]"), ring = card.querySelector("[data-word-ring]");
  const prac = [...card.querySelectorAll('[data-word-progress-state="practising"]')].find(seen);
  return {
    names: btns.map((b) => b.textContent.trim()), on: btns.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.wordSenseBtn),
    h: btns.map((b) => Math.round(b.getBoundingClientRect().height)), tag: tag && seen(tag) ? tag.textContent.trim() : null,
    line: card.querySelector("[data-word-sense-line]")?.textContent.trim() ?? null,
    ring: ring && seen(ring) ? { stage: ring.dataset.wordRing, colour: getComputedStyle(ring).borderTopColor, px: getComputedStyle(ring).borderTopWidth } : null,
    sign: prac ? getComputedStyle(prac, "::before").content : null, edge: prac ? getComputedStyle(prac).borderTopColor : null,
    cut: btns.some((b) => b.scrollWidth > b.clientWidth + 1), wide: document.documentElement.scrollWidth - innerWidth,
  };
});

const WORDS = { en: { names: ["● Single", "●● Dual", "●●● Multiple"], two: "Dual meaning", line: "two meanings", many: "Multiple meanings" }, bn: { names: ["● একক", "●● দ্বৈত", "●●● একাধিক"], two: "দ্বৈত অর্থ", line: "দুটি অর্থ", many: "একাধিক অর্থ" } };
for (const [lang, width, height] of [["en", 360, 780], ["en", 820, 1180], ["en", 1440, 900], ["bn", 360, 780]]) {
  const tag = `[${lang} ${width}]`, W = WORDS[lang];
  console.log(`\n=== ${tag} ===`);
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height }, extraSeedJs: SEED });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (!src.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".js") ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8", body: src.split(a).join(b) }); });
  }
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await ev(page, () => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await settle(page, 1200);
  if (!(await ev(page, () => !document.getElementById("readView").hidden))) {
    if (!(await ev(page, () => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await page.click("#tabStudyBtn"); await settle(page, 200); }
    await page.click("#tabReadBtn");
    await page.waitForFunction(() => !document.getElementById("readView").hidden && document.getElementById("ayahPanels").textContent.trim().length > 20, null, { timeout: 8000 });
  }
  await ev(page, () => { const el = document.getElementById("ayahSelect"); el.value = "1"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await settle(page, 700);
  await ev(page, () => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
  const occ = "quran-word-occurrence:v1:1:1:1";
  await page.waitForFunction((i) => document.querySelector(`#readView [data-word-occurrence="${i}"]`), occ, { timeout: 8000 });
  await ev(page, (i) => document.querySelector(`#readView [data-word-occurrence="${i}"]`).click(), occ);
  await page.waitForSelector(".quran-word-card [data-word-sense-btn]", { timeout: 8000 });
  await settle(page, 1200);
  const tap = async (sel) => { await ev(page, (s) => [...document.querySelectorAll(`.quran-word-card ${s}`)].find((b) => b.getBoundingClientRect().width > 0)?.click(), sel); await settle(page, 900); };

  let s = await state(page);
  check(`${tag} (0) three meaning buttons in ${lang}, none lit, no tag`, s.names.join() === W.names.join() && s.on.length === 0 && !s.tag && s.h.every((h) => h >= 44), JSON.stringify(s));
  await tap('[data-word-sense-btn="sense-two"]');
  s = await state(page);
  let w = await writes(page);
  check(`${tag} (1) Dual: saved beside the word's other mark, lit, tag and line shown`, s.on.join() === "sense-two" && s.tag === W.two && s.line?.includes(W.line) && w.at(-1)?.includes('"entries.qword:1:1:1":["done","sense-two"]'), JSON.stringify([s, w]));
  await tap('[data-word-sense-btn="sense-many"]');
  s = await state(page); w = await writes(page);
  check(`${tag} (2) Multiple replaces Dual (one at a time)`, s.on.join() === "sense-many" && s.tag === W.many && w.at(-1)?.includes('["done","sense-many"]'), JSON.stringify([s, w.at(-1)]));
  await tap('[data-word-progress-state="practising"]');
  s = await state(page);
  check(`${tag} (3) the stage buttons carry their sign and colour`, /🔁/.test(s.sign ?? "") && !!s.edge, JSON.stringify(s));
  check(`${tag} (4) Practising: the word wears a 3px ring in that stage's colour`, s.ring?.stage === "practising" && s.ring.px === "3px" && s.ring.colour === s.edge, JSON.stringify(s));
  check(`${tag} (5) nothing cut, no sideways scroll, no page error`, !s.cut && s.wide <= 0 && errors.length === 0, JSON.stringify([s, errors]));
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/sense-${lang}-${width}.png` });
  await tap('[data-word-sense-btn="sense-many"]');
  s = await state(page); w = await writes(page);
  check(`${tag} (6) tapping the lit one takes it off; the other mark stays`, s.on.length === 0 && !s.tag && w.at(-1)?.includes('["done"]'), JSON.stringify([s, w.at(-1)]));
  await ctx.close();
}
await browser.close();
console.log(`word-sense-browser: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
