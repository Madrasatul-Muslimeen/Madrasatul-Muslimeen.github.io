// PCF MSA J03 K2 (QR Lead, 4 Nov 2026) -- the three marks (Difficult / Need practice / Done) on the Āyah card and the
// Word card, and the Marks wheel's three views.
// (1) The Āyah card shows the three marks for its āyah, the saved ones pressed; names in English and Bangla.
// (2) A tap saves the right unit key with the right list (createDocument/updateDocument), shows pressed, and a second tap removes it.
// (3) The Word card shows the three marks for its word and saves under qword:<s>:<a>:<pos>.
// (4) The Marks wheel: 3 views (āyāt of the sūrah; words of this āyah; words of every āyah), the right piece count, three
//     bands per piece, the saved marks lit on the right piece, the centre counts, and a tap opens that card.
// (5) Fit: every mark button is at least 40px tall, the card and wheel stay inside the screen, no sideways scroll.
// Run from the repository root, serve.js on :8080 (QR_BASE for another port). --mutate=NAME must make the suite FAIL:
//   nocard    the Āyah card shows no marks                          -> (1)
//   nosave    a tap saves nothing                                   -> (2)
//   wrongkey  an āyah mark is saved under the word's unit key       -> (2)
//   noword    the Word card shows no marks                          -> (3)
//   noinner   the wheel draws no Done band                          -> (4)
//   nogo      a wheel piece opens nothing                           -> (4)
//   small     a mark button is only 26px tall                       -> (5)
//   bnleak    one Bangla string is missing                          -> (1)
//   noalias   a saved Done is no longer read as Easy (J183)         -> "a saved Done is read as Easy"
//   keepdone  turning Easy off leaves the old done behind (J183)    -> "turning Easy off removes the old done"
//   swaporder the levels run in the wrong order (J183)              -> "(1) the eight levels, in order"
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const HTML = "app/quranrevival.html", UI = "app/js/marks-ui.js", BN = "app/js/i18n/bn.js";
const MUT = {
  nocard: [HTML, 'marksHtml: isOpeningSheet ? "" :', 'marksHtml: "" && '],
  nosave: [HTML, "      if (!c || marksBusy.has(unitKey)) return;", "      return;"],
  wrongkey: [HTML, "let res = type === \"qword\" ? await setWordKey(db, c, { ...base, position: Number(w) }) : await setAyahKey(db, c, base);", "let res = await setAyahKey(db, c, { ...base, ayah: Number(a) + 1 });"],
  noword: [HTML, "marksHtml: wordMarksRowFor(`qword:", "marksHtml: '' && wordMarksRowFor(`qword:"], // re-anchored J136: the row is built by wordMarksRowFor
  noinner: [UI, 'const bands = levels ? LEVEL_IDS.map((id, i) => [id, 176 - i * 8.5 - 7.2, 176 - i * 8.5]) : [["hard", 150, 174], ["practice", 126, 148], ["done", 104, 124]];', 'const bands = levels ? LEVEL_IDS.map((id, i) => [id, 176 - i * 8.5 - 7.2, 176 - i * 8.5]).slice(0, 7) : [["hard", 150, 174], ["practice", 126, 148]];'],
  wordeight: [HTML, 'levels: marksWheelView === "ayat", title: marksWheelView === "ayat" ?', 'levels: true, title: marksWheelView === "ayat" ?'],
  nogo: [UI, "const go = () => { const p = pieces[Number(g.dataset.mkGo)]; if (p) onGo?.(p); };", "const go = () => {};"],
  small: [UI, ".mk-btn { min-height:40px;", ".mk-btn { min-height:26px; padding:0 .8rem; line-height:1;"],
  // J183: the levels of understanding on the Āyah card
  noalias: ["app/js/ayah-keys.js", '|| (m === "easy" && have.includes("done"))', "|| false"],
  keepdone: [HTML, 'if (res?.ok && type !== "qword" && keyId === "easy" && !on && res.keys.includes("done")) res = await setAyahKey(db, c, { ...base, keyId: "done", on: false }) ?? res;', ""],
  swaporder: ["app/js/ayah-keys.js", '["easy", "little-hard", "hard", "practice",', '["easy", "little-hard", "practice", "hard",'],
  // RE-ANCHORED IN PLACE (Lead 21): "Marks for this āyah" is used only by the Hadith row, so removing it never failed; the Āyah card's own heading is used.
  bnleak: [BN, '  "Mark Your Level of Understanding": "আপনার বোঝার স্তর চিহ্নিত করুন",', '  "Mark Your Level of Understanding": "Mark Your Level of Understanding",'],
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

const TENANT = "t1";
const s1 = JSON.parse(fs.readFileSync("tools/quran-data-pull/output/surahs/surah_001.json", "utf8"));
const a2 = s1.ayahs.find((a) => a.ayah === 2);
const SEED = `\nDATA.ayahKeyMarks = [{ _id: "${TENANT}__p1__1", tenantId: "${TENANT}", scope: "p1", surah: 1, entries: { "ayah:1:2": ["hard"], "ayah:1:3": ["done"], "qword:1:1:1": ["done"], "qword:1:2:1": ["practice"] }, schemaVersion: 1, createdAt: "2026-11-04T00:00:00.000Z", updatedAt: "2026-11-04T00:00:00.000Z", createdBy: "test-uid" }];\n`;
const NAMES = { en: ["Difficult", "Need practice", "Done"], bn: ["কঠিন", "অনুশীলন দরকার", "সম্পন্ন"] };
// J183 (the Owner, 26 Dec 2026): the Āyah card shows EIGHT levels of understanding (the Word card still shows the three marks until its own step).
const LEVELS = { en: ["Easy", "A little hard", "Difficult", "Need practice", "Didn't understand", "Need Reconciliation", "Need Clarification", "Have questions"], bn: ["সহজ", "একটু কঠিন", "কঠিন", "অনুশীলন দরকার", "বুঝিনি", "সমন্বয় দরকার", "ব্যাখ্যা দরকার", "প্রশ্ন আছে"] };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ev = (page, f, a) => page.evaluate(f, a);
const settle = (page, ms = 500) => page.waitForTimeout(ms);
async function open(ctx) {
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.waitForTimeout(1200);
  return { page, errors };
}
async function openRead(page) {
  if (await ev(page, () => !document.getElementById("readView").hidden)) return;
  if (!(await ev(page, () => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await page.click("#tabStudyBtn"); await settle(page, 200); }
  await page.click("#tabReadBtn");
  await page.waitForFunction(() => !document.getElementById("readView").hidden && document.getElementById("ayahPanels").textContent.trim().length > 20, null, { timeout: 8000 });
  await settle(page, 300);
}
const marksState = (page) => ev(page, () => [...document.querySelectorAll("[data-marks-row] [data-mark-key]")].filter((b) => b.getBoundingClientRect().width > 0).map((b) => ({ id: b.dataset.markKey, on: b.getAttribute("aria-pressed") === "true", text: b.textContent, h: Math.round(b.getBoundingClientRect().height), dis: b.disabled })));
const writesOf = (page) => ev(page, () => (window.__stubWriteData || []).filter((x) => x.col === "ayahKeyMarks").map((x) => JSON.stringify(x)));

const QUICK = process.argv.includes("--quick"); // mutation runs: en 1440 and bn 390 only
for (const lang of ["en", "bn"]) for (const [width, height] of [[1440, 900], [390, 844]]) {
  if (QUICK && !((lang === "en" && width === 1440) || (lang === "bn" && width === 390))) continue;
  const tag = `[${lang} ${width}]`;
  console.log(`\n=== Marks K2 ${tag} ===`);
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height }, extraSeedJs: SEED + "window.__stubApplyBatches = true;" });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    await ctx.route(`**/${file}*`, async (r) => {
      const src = fs.readFileSync(file, "utf8");
      if (!src.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`);
      await r.fulfill({ status: 200, contentType: file.endsWith(".js") ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8", body: src.split(a).join(b) });
    });
  }
  const { page, errors } = await open(ctx);
  const want = NAMES[lang];

  // go to 1:2 and open its card from the number badge
  await openRead(page);
  await ev(page, () => { const el = document.getElementById("ayahSelect"); el.value = "2"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await settle(page, 900);
  await ev(page, () => document.querySelector('[data-ayah-num-badge="1:2"]')?.click());
  await page.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"), null, { timeout: 8000 });
  // UPDATED v17.43 (the Owner, 26 Dec 2026): "Mark Your Level of Understanding" starts closed under its switch; it is tapped open first,
  // before the wait (waitForSelector waits for a VISIBLE row).
  await page.waitForSelector('[data-ayah-sheet] [data-ayah-sec-toggle="understanding"]', { state: "attached", timeout: 6000 }).catch(() => {});
  await ev(page, () => { const b = document.querySelector('[data-ayah-sheet] [data-ayah-sec-toggle="understanding"]'); if (b && b.getAttribute("aria-expanded") !== "true") b.click(); });
  await page.waitForSelector("[data-ayah-sheet] [data-marks-row]", { timeout: 6000 }).catch(() => {});

  // (1)
  let m = await marksState(page);
  check(`${tag} (1) the Āyah card shows the eight levels of understanding, in order, in ${lang}`, m.length === 8 && m.map((x) => x.text).join("|") === LEVELS[lang].join("|"), JSON.stringify(m));
  check(`${tag} (1) only the saved mark (Difficult) is pressed`, m.length === 8 && m.map((x) => x.on).join() === [false, false, true, false, false, false, false, false].join(), JSON.stringify(m));
  // 11 Nov 2026 (phone-layout PR, Owner "yes build now"): the three titles became ONE line, "Mustawa al-Ṣuʿūbah · مستوى الصعوبة · Level of Difficulty".
  // Its transliteration is the title itself and stays Latin in Bangla (data-i18n-skip), so it is taken out before "all Bangla" is asked.
  const blockText = await ev(page, () => { const c = document.querySelector("[data-ayah-sheet-marks]")?.cloneNode(true); c?.querySelectorAll(".tl-tr, .st-side").forEach((e) => e.remove()); return c?.innerText ?? ""; });
  // ADDED (Lead 21): the `bnleak` mutation (one Bangla string removed) had never failed: the group's name is an aria-label, which innerText does not carry.
  const labels = await ev(page, () => [...(document.querySelector("[data-ayah-sheet-marks]")?.querySelectorAll("[aria-label]") ?? [])].map((e) => e.getAttribute("aria-label")));
  check(`${tag} (1) the marks block's accessible names are ${lang === "bn" ? "all Bangla" : "present"}`, labels.length > 0 && (lang === "bn" ? labels.every((l) => /[ঀ-৿]/.test(l) && !/[A-Za-z]/.test(l)) : true), JSON.stringify(labels));
  check(`${tag} (1) the marks block (heading, label, buttons) is ${lang === "bn" ? "all Bangla, no English" : "English"}`, lang === "bn" ? /[ঀ-৿]/.test(blockText) && !/[A-Za-z]/.test(blockText) : /Mark Your Level of Understanding/.test(blockText), JSON.stringify(blockText));
  check(`${tag} (5) every mark button is at least 40px tall`, m.length === 8 && m.every((x) => x.h >= 40), JSON.stringify(m.map((x) => x.h)));
  const fitCard = await ev(page, () => { const row = document.querySelector("[data-marks-row]"); if (!row) return { inside: false, over: 0, none: true }; const r = row.getBoundingClientRect(); const sh = document.querySelector("[data-ayah-sheet]").getBoundingClientRect(); return { inside: r.left >= sh.left - 1 && r.right <= sh.right + 1, over: document.documentElement.scrollWidth - innerWidth }; });
  check(`${tag} (5) the marks row sits inside the card, no sideways scroll`, fitCard.inside && fitCard.over <= 0, JSON.stringify(fitCard));
  if (lang === "en" && width === 390) await page.screenshot({ path: "/tmp/marks-k2-card-390.png" }).catch(() => {});

  // (2)
  const before = (await writesOf(page)).length;
  await ev(page, () => document.querySelector('[data-ayah-sheet] [data-mark-key="practice"]').click());
  await page.waitForFunction((n) => (window.__stubWriteData || []).filter((x) => x.col === "ayahKeyMarks").length > n, before, { timeout: 5000 }).catch(() => {});
  let w = (await writesOf(page)).slice(before);
  check(`${tag} (2) Need practice saves entries.ayah:1:2 = [hard, practice]`, w.length === 1 && w[0].includes("ayah:1:2") && w[0].includes('"hard","practice"'), JSON.stringify(w));
  await settle(page, 400);
  m = await marksState(page);
  check(`${tag} (2) the card shows Difficult and Need practice pressed`, m.length === 8 && m[2].on && m[3].on && m.filter((x) => x.on).length === 2, JSON.stringify(m));
  // The stub never mutates its data, so the next read is the seed ([hard]) again: tapping Need practice off writes the shorter list [hard].
  await ev(page, () => document.querySelector('[data-ayah-sheet] [data-mark-key="practice"]').click());
  await page.waitForFunction((n) => (window.__stubWriteData || []).filter((x) => x.col === "ayahKeyMarks").length > n, before + 1, { timeout: 5000 }).catch(() => {});
  w = (await writesOf(page)).slice(before + 1);
  check(`${tag} (2) a tap on a pressed mark writes the shorter list (the list without it, never a delete)`, w.length === 1 && w[0].includes('"entries.ayah:1:2":["hard"]') && w[0].includes('"kind":"update"'), JSON.stringify(w));
  // J183: a new level saves under its own permanent id, in the right place in the list.
  const before2 = (await writesOf(page)).length;
  await ev(page, () => document.querySelector('[data-ayah-sheet] [data-mark-key="clarify"]').click());
  await page.waitForFunction((n) => (window.__stubWriteData || []).filter((x) => x.col === "ayahKeyMarks").length > n, before2, { timeout: 5000 }).catch(() => {});
  w = (await writesOf(page)).slice(before2);
  check(`${tag} (J183) Need Clarification saves under its own id: entries.ayah:1:2 = [hard, clarify]`, w.length === 1 && w[0].includes('"entries.ayah:1:2":["hard","clarify"]'), JSON.stringify(w));
  await ev(page, () => document.querySelector("[data-ayah-sheet-close]")?.click());
  await settle(page, 300);

  // J183: 1:3 was saved as Done long ago; the card READS it as Easy (pressed), and turning Easy off removes the old `done` (never a delete).
  await ev(page, () => { const el = document.getElementById("ayahSelect"); el.value = "3"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await settle(page, 900);
  await ev(page, () => document.querySelector('[data-ayah-num-badge="1:3"]')?.click());
  await page.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"), null, { timeout: 8000 });
  // UPDATED v17.43 (the Owner, 26 Dec 2026): "Mark Your Level of Understanding" starts closed under its switch; it is tapped open first,
  // before the wait (waitForSelector waits for a VISIBLE row).
  await page.waitForSelector('[data-ayah-sheet] [data-ayah-sec-toggle="understanding"]', { state: "attached", timeout: 6000 }).catch(() => {});
  await ev(page, () => { const b = document.querySelector('[data-ayah-sheet] [data-ayah-sec-toggle="understanding"]'); if (b && b.getAttribute("aria-expanded") !== "true") b.click(); });
  await page.waitForSelector("[data-ayah-sheet] [data-marks-row]", { timeout: 6000 }).catch(() => {});
  m = await marksState(page);
  check(`${tag} (J183) a saved Done is read as Easy: only Easy is pressed on 1:3`, m.length === 8 && m[0].on && m.filter((x) => x.on).length === 1, JSON.stringify(m));
  const before3 = (await writesOf(page)).length;
  await ev(page, () => document.querySelector('[data-ayah-sheet] [data-mark-key="easy"]').click());
  await page.waitForFunction((n) => (window.__stubWriteData || []).filter((x) => x.col === "ayahKeyMarks").length > n, before3, { timeout: 5000 }).catch(() => {});
  w = (await writesOf(page)).slice(before3);
  check(`${tag} (J183) turning Easy off removes the old done: entries.ayah:1:3 = [] (an update, never a delete)`, w.length >= 1 && w[w.length - 1].includes('"entries.ayah:1:3":[]') && w.every((x) => x.includes('"kind":"update"')), JSON.stringify(w));
  await ev(page, () => document.querySelector("[data-ayah-sheet-close]")?.click());
  await settle(page, 300);

  // (3) Word card 1:1:1 (seeded Done)
  await ev(page, () => { const el = document.getElementById("ayahSelect"); el.value = "1"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await settle(page, 700);
  await ev(page, () => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
  await settle(page, 500);
  const occ = "quran-word-occurrence:v1:1:1:1";
  await page.waitForFunction((i) => document.querySelector(`#readView [data-word-occurrence="${i}"]`), occ, { timeout: 8000 });
  await ev(page, (i) => document.querySelector(`#readView [data-word-occurrence="${i}"]`).click(), occ);
  await page.waitForSelector(`.quran-word-card[data-occurrence-id="${occ}"]`, { timeout: 8000 });
  // UPDATED IN PLACE (MSA · QR J136, 10 Nov 2026): the Word card's row is the five "Mark the Word" buttons (js/word-effort.js), not the
  // three marks of the Āyah card; the seeded Done mark reads as Learned Easy, and Difficult is its own button. The saved keys are unchanged.
  await page.waitForSelector(".quran-word-card [data-word-marks-row]", { timeout: 6000 }).catch(() => {});
  m = await ev(page, () => [...document.querySelectorAll(".quran-word-card [data-word-mark]")].filter((b) => b.getBoundingClientRect().width > 0).map((b) => ({ id: b.dataset.wordMark, on: b.getAttribute("aria-pressed") === "true" })));
  check(`${tag} (3) the Word card shows the six marks (Little Difficult added 12 Nov 2026; in the Owner's order of 13 Nov 2026: Already Known, Learned Easy, Little, Difficult, Very Hard, Learn), Learned Easy (the old Done) pressed`, m.length === 6 && m.map((x) => x.id).join() === "known,easy,little,difficult,very,learn" && m.filter((x) => x.on).map((x) => x.id).join() === "easy", JSON.stringify(m));
  const wb = (await writesOf(page)).length;
  await ev(page, () => [...document.querySelectorAll('.quran-word-card [data-word-mark="difficult"]')].find((b) => b.getBoundingClientRect().width > 0)?.click());
  await page.waitForFunction((n) => (window.__stubWriteData || []).filter((x) => x.col === "ayahKeyMarks").length > n, wb, { timeout: 5000 }).catch(() => {});
  w = (await writesOf(page)).slice(wb);
  check(`${tag} (3) Difficult on a word saves entries.qword:1:1:1 = [done, hard]`, w.length === 1 && w[0].includes("qword:1:1:1") && w[0].includes('"done","hard"'), JSON.stringify(w));
  await ev(page, () => document.querySelector("[data-word-card-close]")?.click());
  await settle(page, 300);

  // (4) the Marks wheel
  await ev(page, () => document.getElementById("tabApproachBtn")?.click());
  await settle(page, 500);
  if (width < 900) { await page.click('#wbStatus').catch(() => {}); await settle(page, 300); }
  await ev(page, () => document.querySelector('[data-wheel-kind="marks"]')?.click());
  await page.waitForSelector("#wheelContainer svg[data-mk-wheel]", { timeout: 6000 }).catch(() => {});
  const wi = (page) => ev(page, () => { const gs = [...document.querySelectorAll("#wheelContainer .mk-piece")]; return { n: gs.length, bands: gs[0]?.querySelectorAll(".mk-band").length ?? 0, marks: gs.map((g) => g.dataset.mkMarks), centre: [...document.querySelectorAll("#wheelContainer svg text")].map((t) => t.textContent).join(" | "), views: [...document.querySelectorAll("[data-mk-view]")].map((b) => [b.dataset.mkView, b.getAttribute("aria-pressed")]) }; });
  let wh = await wi(page);
  check(`${tag} (4) āyāt view: one piece per āyah (${s1.ayahs.length}), eight bands each (J183 step 3: the eight levels, was three)`, wh.n === s1.ayahs.length && wh.bands === 8, JSON.stringify({ n: wh.n, b: wh.bands }));
  check(`${tag} (4) three views offered, āyāt pressed`, wh.views.length === 3 && wh.views[0][1] === "true", JSON.stringify(wh.views));
  check(`${tag} (4) the saved marks (Difficult, and Need Clarification pressed above in this run) are lit on piece 2 only`, wh.marks[1] === "hard clarify" && wh.marks.filter(Boolean).length === 1, JSON.stringify(wh.marks));
  const dones = await ev(page, () => document.querySelectorAll("#wheelContainer .mk-band-easy.on").length);
  check(`${tag} (4) the Easy band is drawn (and lit nowhere in the āyāt view)`, wh.bands === 8 && dones === 0);
  // J183 step 3 (the Owner, 26 Dec 2026): the wheel is titled "My Level of Understanding"; the eight levels' counts are in the legend under it.
  const lg = await ev(page, () => { const w = document.querySelector("#wheelLegendContainer"); const r = w?.getBoundingClientRect(); const items = [...(w?.querySelectorAll("[data-mk-level]") ?? [])]; return { title: document.querySelector("[data-mk-wheel-title]")?.textContent.trim() ?? null, ids: items.map((i) => i.dataset.mkLevel).join(), texts: items.map((i) => i.textContent.replace(/\s+/g, " ").trim()), l: r?.left, r: r?.right, over: document.documentElement.scrollWidth - innerWidth }; });
  check(`${tag} (J183) the wheel is titled "My Level of Understanding"`, lang === "bn" ? lg.title === "আমার বোঝার স্তর" : lg.title === "My Level of Understanding", String(lg.title));
  check(`${tag} (J183) the legend names the eight levels in order, each with its count`, lg.ids === "easy,little-hard,hard,practice,not-understood,reconcile,clarify,questions" && lg.texts.length === 8 && lg.texts.every((x) => /[0-9০-৯]$/.test(x)), JSON.stringify(lg.texts));
  const nums = await ev(page, () => [...document.querySelectorAll("#wheelContainer .mk-num")].map((t) => { const b = t.getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { id: t.classList[1], txt: t.textContent, vis: b.width > 0, hit: !!e?.closest("#wheelContainer"), bottom: Math.round(b.bottom), tabs: Math.round(document.querySelector("#tabApproachBtn")?.getBoundingClientRect().top ?? 9999) }; }));
  check(`${tag} (J183) the wheel's centre shows the eight counts, none hidden under the tabs`, nums.length === 8 && nums.every((n) => n.vis && n.hit && n.bottom <= n.tabs), JSON.stringify(nums.slice(0, 2)));
  check(`${tag} (J183) the legend stays on screen, no sideways scroll`, lg.l >= -1 && lg.r <= width + 1 && lg.over <= 0, JSON.stringify({ l: lg.l, r: lg.r, over: lg.over }));
  await ev(page, () => document.querySelector("#wheelLegendContainer")?.scrollIntoView({ block: "center" }));
  if (lang === "en") await page.screenshot({ path: `/tmp/marks-k2-legend-${width}.png` }).catch(() => {});
  if (lang === "en") await page.screenshot({ path: `/tmp/marks-k2-wheel-${width}.png` }).catch(() => {});
  await ev(page, () => document.querySelector('[data-mk-view="all-words"]').click());
  await settle(page, 400);
  wh = await wi(page);
  const totalWords = s1.ayahs.reduce((n, a) => n + (a.words?.length ?? 0), 0);
  check(`${tag} (4) all-words view: one piece per word (${totalWords}); 1:1:1 is Difficult + Done (a WORD keeps the three old marks: the Owner, 26 Dec 2026), 1:2:1 Need practice`, wh.n === totalWords && wh.marks[0] === "hard done" && /practice/.test(wh.marks.join("|")), JSON.stringify({ n: wh.n, first: wh.marks.slice(0, 2) }));
  // the Owner, 26 Dec 2026: the eight levels are only for the Ayah card and the Hadith card; the WORD views of the wheel keep three bands, the three old counts and no new title.
  const wv = await ev(page, () => ({ bands: document.querySelector("#wheelContainer .mk-piece")?.querySelectorAll(".mk-band").length ?? 0, counts: ["hard", "practice", "done"].map((k) => !!document.querySelector(`#wheelContainer .mk-count-${k}`)), nums: document.querySelectorAll("#wheelContainer .mk-num").length, title: !!document.querySelector("[data-mk-wheel-title]"), legend: [...document.querySelectorAll("#wheelLegendContainer [data-mk-level]")].map((i) => i.dataset.mkLevel).join() }));
  check(`${tag} (J183) a WORD view keeps three bands, the three old counts, no eight-level title`, wv.bands === 3 && wv.counts.every(Boolean) && wv.nums === 0 && !wv.title && wv.legend === "hard,practice,done", JSON.stringify(wv));
  await ev(page, () => document.querySelector('[data-mk-view="ayah-words"]').click());
  await settle(page, 400);
  wh = await wi(page);
  const curWords = s1.ayahs.find((a) => a.ayah === 1).words.length;
  check(`${tag} (4) words-of-this-āyah view: ${curWords} pieces`, wh.n === curWords || wh.n === a2.words.length, String(wh.n));
  const geo = await ev(page, () => { const r = document.querySelector("#wheelContainer svg").getBoundingClientRect(); return { l: r.left, r: r.right, over: document.documentElement.scrollWidth - innerWidth, w: r.width }; });
  check(`${tag} (5) the wheel stays on screen, no sideways scroll`, geo.l >= -1 && geo.r <= (width + 1) && geo.over <= 0 && geo.w > 150, JSON.stringify(geo));
  // a tap on a piece opens its card
  await ev(page, () => document.querySelector('[data-mk-view="ayat"]').click());
  await settle(page, 400);
  await ev(page, () => document.querySelectorAll("#wheelContainer .mk-piece")[1].dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await page.waitForFunction(() => document.querySelector("[data-ayah-sheet]")?.dataset.unitKey === "ayah:1:2", null, { timeout: 5000 }).catch(() => {});
  const opened = await ev(page, () => document.querySelector("[data-ayah-sheet]")?.dataset.unitKey ?? null);
  check(`${tag} (4) tapping piece 2 opens the Āyah card of 1:2`, opened === "ayah:1:2", String(opened));
  const real = errors.filter((e) => !/ERR_CERT|ERR_TUNNEL|net::|archive\.org|api\.quran|Failed to load resource/i.test(e));
  check(`${tag} no page errors`, real.length === 0, real.slice(0, 2).join(" | "));
  await ctx.close();
}
await browser.close();
console.log(`\n==== Marks K2: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
