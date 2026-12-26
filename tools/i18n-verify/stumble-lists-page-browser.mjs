// Stumble to Unlock -- the LISTS tab in a real browser at 320 / 390 / 768 / 1280 (English) and 390 (Bangla labels).
// Run from the repository root with serve.js on :8080 (or QR_BASE=...):  node tools/i18n-verify/stumble-lists-page-browser.mjs [--mutate=NAME]
//   draftsshown    ordinary readers see the draft lists                  -> "an ordinary reader sees no lists, only the review note"
//   noprefsave     the on/off switches are not kept                      -> "a switched-off category stays off after a reload"
//   wrongstudy     'Study this list' opens pillar 1 whatever the term    -> "'Study this list' opens the term's own pillar list at its entry"
//   noback         the way back is not offered                           -> "the way back returns to the exact lesson place"
//   quizalways     the quiz calls every answer right                     -> "a wrong quiz answer is marked wrong and the right one shown"
//   nosticky       an open entry's detail runs with the wide table     -> "the open entry's hint and buttons stay on screen"
//   nostudy        no 'Study this list' on term cards                    -> "an unlocked term offers 'Study this list'"
import { chromium, newContext, BASE } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const JS = "app/js/stumble-page.js", VIEW = "app/js/stumble-lists-view.js";
const MUT = {
  draftsshown: [JS, "const listsNow = () => Lm.visibleLists(listsData, { includeDraft: S.review });", "const listsNow = () => Lm.visibleLists(listsData, { includeDraft: true });"],
  noprefsave: [JS, "const saveLists = () => write(LISTS_KEY, JSON.stringify(S.listPrefs));", "const saveLists = () => {};"],
  wrongstudy: [JS, "const p = +sl.dataset.studyList, list = Lm.listForPillar(listsNow(), p);", "const p = 1, list = Lm.listForPillar(listsNow(), p);"],
  noback: [JS, "S.back = { kind: \"lesson\", ayahN: S.ayahN, word: S.word, prompt: S.prompt };", "S.back = null;"],
  quizalways: [VIEW, "quiz.picked === q.answer ? t(\"Right: that is it.\")", "true ? t(\"Right: that is it.\")"],
  formscopy: [JS, "formNames: FORM_NAMES,", "formNames: Object.fromEntries(Object.entries(FORM_NAMES).slice(0, 9)),"],
  nodeeplink: [JS, 'if (qs.get("back") === "1") S.back = { kind: "page" };', ''],
  nosticky: ["app/stumble.html", "tr.more td > * { position: sticky; inset-inline-start: 8px; max-width: calc(100cqw - 16px); }", ""],
  nostudy: [JS, "return l ? `<button class=\"btn small\" data-study-list", "return false ? `<button class=\"btn small\" data-study-list"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ev0 = (P, f) => P.evaluate(f);
// 5 Dec 2026: the Owner approved all nine lists live. The draft gate is proved on a copy with every list and entry set back to draft; the real data is proved separately ("real data" below).
const listsReal = JSON.parse(fs.readFileSync("data/stumble/pillar-lists.json", "utf8"));
const listsDrafted = JSON.stringify({ ...listsReal, lists: listsReal.lists.map((l) => ({ ...l, status: "draft", entries: l.entries.map((e) => ({ ...e, status: "draft" })) })) });
const mk = async (lang, width, roles, { draftedLists = false } = {}) => {
  const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width, height: 900 } });
  if (draftedLists) await ctx.route("**/data/stumble/pillar-lists.json*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: listsDrafted }));
  await ctx.addInitScript((r) => { try { localStorage.setItem("qr.sessionContext", JSON.stringify({ tenantId: "t", roles: r })); } catch { /* none */ } }, roles);
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await ctx.route(`**/${file}*`, (r) => r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript", body: src.split(a).join(b) })); }
  const P = await ctx.newPage(); const errors = []; P.on("pageerror", (e) => errors.push(String(e)));
  await P.goto(`${BASE}/app/stumble.html`, { waitUntil: "networkidle" }); await P.waitForSelector(".ayah .word", { timeout: 10000 });
  return { ctx, P, errors };
};
for (const [lang, width] of [["en", 320], ["en", 390], ["en", 768], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}]`;
  const { ctx, P, errors } = await mk(lang, width, ["owner"]);
  const ev = (f, a) => P.evaluate(f, a);
  await P.click("#rv"); await P.waitForTimeout(150);                      // the Owner-review switch (drafts)
  await P.click('[data-tab="lists"]'); await P.waitForTimeout(150);
  const shown = () => ev(() => [...document.querySelectorAll(".plist")].map((e) => e.dataset.list).join());
  check(`${tag} the Lists tab shows all nine pillar lists behind the review switch`, (await shown()) === "1,2,3,4,5,6,7,8,9", await shown());
  check(`${tag} the lists page has no sideways scroll`, !(await ev(() => document.documentElement.scrollWidth > innerWidth + 1)));
  const sizes = await ev(() => [...document.querySelectorAll(".chip, .entry, .btn")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => Math.round(e.getBoundingClientRect().height)));
  check(`${tag} switches, entries and buttons are finger-sized (44px)`, sizes.length > 20 && sizes.every((h) => h >= 40), JSON.stringify([...new Set(sizes)]));
  const own = await ev(() => document.querySelectorAll("#pl-9 .tbl:first-of-type tbody tr:not(.more)").length);
  const forms = await ev(() => [...document.querySelectorAll("#pl-9 table.forms tbody tr[data-form]")].map((r) => r.querySelector("th").textContent.trim().split(" ")[0]));
  check(`${tag} the Roots & Patterns list reads forms I-X from the Word Card's table`, forms.join(",") === "I,II,III,IV,V,VI,VII,VIII,IX,X" && own === 5, JSON.stringify({ forms, own }));
  const tapForm = await ev(() => { const b = document.querySelector('#pl-9 [data-entry="form:4"]'); if (!b) return false; b.click(); return true; });
  await P.waitForTimeout(150);
  const formAyat = await ev(() => document.querySelectorAll('#pl-9 .more [data-goto-ayah], #pl-9 .more .note').length);
  check(`${tag} tapping a form that has a lesson term shows where it was met`, tapForm && formAyat > 0, String(formAyat));
  // A wide table scrolls sideways on a phone: what an open entry shows must still be wholly on screen, at normal and 150% text.
  for (const px of [16, 24]) {
    await ev((p) => { document.documentElement.style.fontSize = `${p}px`; document.querySelector('#pl-1 .entry[aria-expanded="false"]')?.click(); }, px);
    await P.waitForTimeout(150);
    const cut = await ev(() => { const more = document.querySelector("#pl-1 tr.more"); if (!more) return ["no open entry"]; const box = more.closest(".tbl").getBoundingClientRect(); return [...more.querySelectorAll("p, a, button")].filter((e) => { const r = e.getBoundingClientRect(); return r.right > box.right + 1 || r.left < box.left - 1; }).map((e) => e.textContent.trim().slice(0, 30)); });
    check(`${tag} text ${px}px: the open entry's hint and buttons stay on screen`, cut.length === 0, JSON.stringify(cut));
    await ev(() => document.querySelector('#pl-1 .entry[aria-expanded="true"]')?.click()); await P.waitForTimeout(100);
  }
  await ev(() => { document.documentElement.style.fontSize = ""; });
  if (lang === "bn") check(`${tag} the labels are in Bangla`, (await ev(() => document.querySelector('[data-tab="lists"]').textContent)) === "তালিকা");
  if (lang === "en" && width === 390) {
    // switches: off, then it stays off after a reload
    await P.click('[data-list-toggle="3"]'); await P.waitForTimeout(100);
    check(`${tag} switching a category off hides its list, the other eight stay`, (await shown()) === "1,2,4,5,6,7,8,9", await shown());
    await P.reload({ waitUntil: "networkidle" }); await P.waitForSelector(".ayah .word"); await P.click('[data-tab="lists"]'); await P.waitForTimeout(150);
    check(`${tag} a switched-off category stays off after a reload`, (await shown()) === "1,2,4,5,6,7,8,9", await shown());
    await P.click('[data-list-toggle="3"]'); await P.waitForTimeout(100);
    // tap an entry: the āyāt where it was met
    await P.click('#pl-7 [data-entry="pe_p7_majrur"]'); await P.waitForTimeout(100);
    const met = await ev(() => [...document.querySelectorAll("#pl-7 [data-goto-ayah]")].map((b) => b.dataset.gotoAyah + ":" + b.dataset.gotoWord));
    check(`${tag} tapping an entry shows the āyāt where it was met (1:1 word 1 and 1:2 word 2 among them)`, met.includes("2:2") && met.includes("1:1"), JSON.stringify(met));
    await P.click('#pl-7 [data-goto-ayah="2"][data-goto-word="2"]'); await P.waitForTimeout(150);
    const there = await ev(() => ({ lesson: document.querySelector('[data-tab="lesson"]').getAttribute("aria-pressed"), word: document.querySelector(".word.sel")?.getAttribute("aria-label"), back: !!document.querySelector("[data-back]") }));
    check(`${tag} the link opens that āyah and word in the lesson, with a way back`, there.lesson === "true" && /lillah/i.test(there.word ?? "") && there.back, JSON.stringify(there));
    await P.click("[data-back]"); await P.waitForTimeout(150);
    check(`${tag} the way back returns to the list with the entry still open`, await ev(() => document.querySelector('[data-tab="lists"]').getAttribute("aria-pressed") === "true" && !!document.querySelector('#pl-7 [data-entry="pe_p7_majrur"][aria-expanded="true"]')));
    // quiz
    await P.click('[data-quiz-start="5"]'); await P.waitForTimeout(100);
    const quiz = await ev(() => [...document.querySelectorAll("#pl-5 [data-quiz-opt]")].map((b) => b.dataset.quizOpt));
    check(`${tag} the quick quiz offers two or three entries of that list`, quiz.length >= 2 && quiz.length <= 3 && quiz.every((id) => id.startsWith("pe_p5_")), JSON.stringify(quiz));
    const wrongId = await ev(() => { const q = [...document.querySelectorAll("#pl-5 [data-quiz-opt]")].map((b) => b.dataset.quizOpt); return q; });
    // find the answer by trying the first option; if it is right, the test of "wrong" uses the next quiz
    await P.click(`#pl-5 [data-quiz-opt="${wrongId[0]}"]`); await P.waitForTimeout(100);
    let fb = await ev(() => document.querySelector("#pl-5 .feedback")?.textContent ?? "");
    let guard = 0;
    while (/Right/.test(fb) && guard++ < 6) { await P.click("#pl-5 [data-quiz-next]"); await P.waitForTimeout(80); const o = await ev(() => document.querySelector("#pl-5 [data-quiz-opt]")?.dataset.quizOpt); await P.click(`#pl-5 [data-quiz-opt="${o}"]`); await P.waitForTimeout(80); fb = await ev(() => document.querySelector("#pl-5 .feedback")?.textContent ?? ""); if (!/Right/.test(fb)) break; }
    const marks = await ev(() => ({ right: document.querySelectorAll("#pl-5 .opt.right").length, miss: document.querySelectorAll("#pl-5 .opt.miss").length }));
    check(`${tag} a wrong quiz answer is marked wrong and the right one shown`, /Not that one/.test(fb) && marks.right === 1 && marks.miss === 1, JSON.stringify([fb, marks]));
    // study this list from a term card
    await P.click('[data-tab="lesson"]'); await P.click('[data-ayah="2"]'); await P.click('[data-word="2"]'); await P.click("[data-show]"); await P.waitForTimeout(150);
    const hasStudy = await ev(() => [...document.querySelectorAll("[data-study-list]")].map((b) => b.dataset.studyList + ":" + b.dataset.studyTerm));
    check(`${tag} an unlocked term offers 'Study this list'`, hasStudy.includes("7:t_majrur"), JSON.stringify(hasStudy));
    await P.click('[data-study-term="t_majrur"]'); await P.waitForTimeout(200);
    const at = await ev(() => ({ tab: document.querySelector('[data-tab="lists"]').getAttribute("aria-pressed"), open: document.querySelector('[data-entry][aria-expanded="true"]')?.dataset.entry, top: Math.round(document.getElementById("pl-7").getBoundingClientRect().top) }));
    check(`${tag} 'Study this list' opens the term's own pillar list at its entry`, at.tab === "true" && at.open === "pe_p7_majrur" && at.top < 200, JSON.stringify(at));
    const offered = await ev(() => !!document.querySelector("[data-back]"));
    check(`${tag} the way back is offered after 'Study this list'`, offered);
    if (offered) { await P.click("[data-back]"); await P.waitForTimeout(150); }
    const back = await ev(() => ({ tab: document.querySelector('[data-tab="lesson"]').getAttribute("aria-pressed"), word: document.querySelector(".word.sel")?.getAttribute("aria-label"), terms: document.querySelectorAll(".terms .term").length }));
    check(`${tag} the way back returns to the exact lesson place`, back.tab === "true" && /lillah/i.test(back.word ?? "") && back.terms === 3, JSON.stringify(back));
  }
  const writes = await ev(() => (window.__stubWriteData || []).length);
  check(`${tag} nothing is written to Firestore, and no page errors`, writes === 0 && errors.length === 0, errors.join(" | "));
  await ctx.close();
}
{
  const { ctx, P } = await mk("en", 390, ["student"], { draftedLists: true });
  await P.click('[data-tab="lists"]'); await P.waitForTimeout(150);
  const seen = await P.evaluate(() => ({ lists: document.querySelectorAll(".plist").length, note: /still being reviewed/.test(document.body.innerText) }));
  check("[plain reader] an ordinary reader sees no lists, only the review note", seen.lists === 0 && seen.note, JSON.stringify(seen));
  await ctx.close();
}
{
  const { ctx, P } = await mk("en", 390, ["student"]);
  await P.click('[data-tab="lists"]'); await P.waitForTimeout(150);
  const real = await P.evaluate(() => ({ lists: document.querySelectorAll(".plist").length, note: /still being reviewed/.test(document.body.innerText) }));
  check("[real data] an ordinary reader sees all nine approved lists and no review note", real.lists === 9 && !real.note, JSON.stringify(real));
  await ctx.close();
}
{
  // Deep link from another page (the Word Card): ?list=9&form=4&back=1 opens that list at that form, with a way back.
  const { ctx, P, errors } = await mk("en", 390, ["owner"]);
  await ctx.addInitScript(() => { try { localStorage.setItem("stumble.review.v1", "1"); } catch { /* none */ } });
  await P.goto(`${BASE}/app/stumble.html?list=9&form=4&back=1`, { waitUntil: "networkidle" }); await P.waitForSelector(".plist", { timeout: 10000 });
  const d = await ev0(P, () => ({ tab: document.querySelector('[data-tab="lists"]').getAttribute("aria-pressed"), open: !!document.querySelector('#pl-9 [data-entry="form:4"][aria-expanded="true"]'), back: !!document.querySelector("[data-back]") }));
  check("[deeplink] ?list=9&form=4&back=1 opens the Roots & Patterns list at form IV with a way back", d.tab === "true" && d.open && d.back, JSON.stringify(d));
  check("[deeplink] no page errors", errors.length === 0, errors.join(" | "));
  await ctx.close();
}
console.log(`\n==== Stumble lists page: ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
await browser.close();
process.exit(fail ? 1 : 0);
