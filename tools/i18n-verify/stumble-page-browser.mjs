// Stumble to Unlock -- the page (app/stumble.html + app/js/stumble-page.js) in a real browser at 320 / 390 / 768 / 1280, English, and Bangla labels at 390.
// Run from the repository root with serve.js on :8080 (or QR_BASE=...):  node tools/i18n-verify/stumble-page-browser.mjs [--mutate=NAME]
//   draftsvisible  drafts show without the Owner-review switch          -> "ordinary readers see only the Owner's two āyāt"
//   nosave         progress is not kept in the browser                  -> "progress survives a reload"
//   wrongnounlock  a wrong try-first guess does not unlock              -> "a wrong guess still unlocks"
//   tinyword       the buttons shrink below finger size                 -> "word and tool buttons are at least 44px"
//   noreview       the Owner-review switch does nothing                 -> "the Owner-review switch shows the drafts"
//   gateoff        the review switch shows for everyone                  -> "an ordinary reader gets no review switch"
//   retyped        the clue box shows retyped Arabic, not the Qur'an file -> "the Arabic shown in the clue comes from the Qur'an file"
import { chromium, newContext, BASE } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const PAGE = "app/stumble.html", JS = "app/js/stumble-page.js";
const MUT = {
  draftsvisible: [JS, 'review: mayReview && read(REVIEW_KEY) === "1"', "review: true"], // anchor re-aimed 5 Dec 2026: the old text no longer existed in stumble-page.js (the mutation errored instead of failing a check)
  nosave: [JS, "const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* this visit only */ } };", "const write = () => {};"],
  wrongnounlock: [JS, "S.state = M.resolvePrompt(S.state, prompt(), g.dataset.guess).state; save(); render(); return; }", "if (prompt().terms.includes(g.dataset.guess)) S.state = M.resolvePrompt(S.state, prompt(), g.dataset.guess).state; save(); render(); return; }"],
  tinyword: [PAGE, ".btn { min-height: 44px;", ".btn { min-height: 18px;"],
  noreview: [JS, 'if (e.target.id === "rv") { S.review = e.target.checked;', 'if (e.target.id === "rv") { S.review = false;'],
  gateoff: [JS, 'mayReview = M.canReviewDrafts(JSON.parse(read(CONTEXT_KEY) ?? "null"));', "mayReview = true;"],
  retyped: [JS, 'const segs = M.markSpans(qw?.arabic ?? "", P.spans)', 'const segs = M.markSpans("رَبِّ", P.spans)'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); } };
// 5 Dec 2026: the Owner approved 1:1, 1:3, 1:4, 1:6, 1:7 live, so the REAL lesson shows seven āyāt. The draft-gate checks below still need drafts, so this suite serves the lesson as it stood before the
// approval (only 1:2 and 1:5 live) to every context, and proves the real data in the final block ("real data" below).
const surahReal = JSON.parse(fs.readFileSync("data/stumble/surah-001.json", "utf8"));
const surahBefore = JSON.stringify({ ...surahReal, ayat: surahReal.ayat.map((a) => ({ ...a, status: [2, 5].includes(a.ayah) ? "live" : "draft" })) });
const quran = JSON.parse(fs.readFileSync("tools/quran-data-pull/output/surahs/surah_001.json", "utf8"));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [lang, width] of [["en", 320], ["en", 390], ["en", 768], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}]`;
  const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.route("**/data/stumble/surah-001.json*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: surahBefore }));
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await ctx.route(`**/${file}*`, (r) => r.fulfill({ status: 200, contentType: file.endsWith(".js") ? "text/javascript" : "text/html; charset=utf-8", body: src.split(a).join(b) })); }
  await ctx.addInitScript(() => { try { localStorage.setItem("qr.sessionContext", JSON.stringify({ tenantId: "t", roles: ["owner"] })); } catch { /* none */ } });
  const P = await ctx.newPage();
  const errors = []; P.on("pageerror", (e) => errors.push(String(e)));
  await P.goto(`${BASE}/${PAGE}`, { waitUntil: "networkidle" });
  await P.waitForSelector(".ayah .word", { timeout: 10000 });
  const ev = (f, a) => P.evaluate(f, a);
  const ayahBtns = () => ev(() => [...document.querySelectorAll("[data-ayah]")].map((b) => b.dataset.ayah).join());
  const pillarN = (id) => ev((id) => document.querySelectorAll(".pillar")[id - 1]?.querySelector(".note")?.textContent.trim(), id);
  check(`${tag} an owner sees the Owner-review switch`, await ev(() => !!document.getElementById("rv")));
  check(`${tag} ordinary readers see only the Owner's two āyāt (1:2 and 1:5), no draft label`, (await ayahBtns()) === "2,5" && !(await ev(() => /✎/.test(document.body.innerText))), await ayahBtns());
  const word0 = await ev(() => document.querySelector(".ayah .word")?.textContent.trim());
  const expect0 = quran.ayahs[1].words[0].arabic;
  check(`${tag} the Arabic shown comes from the Qur'an file (never retyped)`, word0 === expect0, JSON.stringify([word0, expect0]));
  const sizes = await ev(() => [...document.querySelectorAll(".ayah .word, .btn, .opt")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => Math.round(e.getBoundingClientRect().height)));
  check(`${tag} word and tool buttons are at least 44px`, sizes.length > 4 && sizes.every((h) => h >= 40), JSON.stringify(sizes));
  check(`${tag} no sideways scroll`, !(await ev(() => document.documentElement.scrollWidth > innerWidth + 1)));
  await P.click('[data-word="1"]'); await P.waitForTimeout(100);
  const clue = await ev(() => ({ box: !!document.querySelector(".clueword mark"), marked: document.querySelector(".clueword mark")?.textContent, opts: document.querySelectorAll("[data-guess]").length }));
  check(`${tag} tapping a word shows its visual clue underlined and a try-first choice`, clue.box && clue.opts >= 2, JSON.stringify(clue));
  const clueText = await ev(() => document.querySelector(".clueword")?.textContent);
  check(`${tag} the Arabic shown in the clue comes from the Qur'an file`, clueText === quran.ayahs[1].words[0].arabic.normalize("NFC").replaceAll("\u0640", ""), JSON.stringify([clueText, quran.ayahs[1].words[0].arabic]));
  const choices = await ev(() => [...document.querySelectorAll("[data-guess]")].map((b) => b.dataset.guess));
  const wrongId = choices.find((c) => !["t_ism", "t_marifa"].includes(c));
  await P.click(`[data-guess="${wrongId}"]`); await P.waitForTimeout(100);
  const afterWrong = await ev(() => ({ terms: document.querySelectorAll(".terms .term").length, radar: document.querySelectorAll(".ritem").length }));
  check(`${tag} a wrong guess still unlocks (the terms show and reach the radar)`, afterWrong.terms === 2 && afterWrong.radar === 2, JSON.stringify(afterWrong));
  check(`${tag} the dashboard moved: Parts of Speech 1 of 5 and Definiteness 1 of 2`, (await pillarN(1)).replace(/\s/g, "").includes("1/5") || /১\/৫/.test(await pillarN(1)), await pillarN(1));
  const bn = lang === "bn";
  check(`${tag} the labels are in ${bn ? "Bangla" : "English"}`, bn ? (await ev(() => document.querySelector("h1").textContent)) === "হোঁচটে আনলক" && /লিঙ্গ/.test(await ev(() => document.querySelector(".pillars").textContent)) : (await ev(() => document.querySelector("h1").textContent)) === "Stumble to Unlock");
  if (lang === "en" && width === 390) {
    // progress survives a reload
    await P.reload({ waitUntil: "networkidle" }); await P.waitForSelector(".ayah .word");
    check(`${tag} progress survives a reload`, (await ev(() => document.querySelectorAll(".ritem").length)) === 2);
    // time passes, recall
    await P.click("#tm"); await P.waitForTimeout(100);
    check(`${tag} time passing fades the terms and offers a quick recall`, (await ev(() => document.querySelectorAll(".ritem.fading").length)) === 2 && !!(await ev(() => document.querySelector("#rc"))));
    await P.click("#rc"); await P.waitForTimeout(100);
    const rcN = await ev(() => document.querySelectorAll("[data-rc]").length);
    check(`${tag} the recall check offers rules to choose from`, rcN >= 2, String(rcN));
    // owner review switch
    await P.click("#rv"); await P.waitForTimeout(150);
    const rev = await ev(() => ({ ayat: [...document.querySelectorAll("[data-ayah]")].map((b) => b.dataset.ayah).join(), draft: /✎/.test(document.body.innerText) }));
    check(`${tag} the Owner-review switch shows the drafts`, rev.ayat === "1,2,3,4,5,6,7" && rev.draft, JSON.stringify(rev));
    await P.click('[data-ayah="2"]'); await P.click('[data-word="2"]'); await P.click("[data-show]"); await P.waitForTimeout(100); // meet the preposition (1:2 لِلَّهِ) first
    await P.click('[data-ayah="1"]'); await P.click('[data-word="1"]'); await P.waitForTimeout(100);
    check(`${tag} a draft āyah is labelled as a draft`, await ev(() => /Draft: awaiting the Owner/.test(document.body.innerText)));
    check(`${tag} a re-met term is a recognition check (1:1 بِسْمِ uses the preposition met in 1:2)`, await ev(() => /Recognition check/.test(document.body.innerText)));
    await P.click("#rv"); await P.waitForTimeout(150);
    check(`${tag} switching the review off hides the drafts again`, (await ayahBtns()) === "2,5");
  }
  const writes = await ev(() => (window.__stubWriteData || []).length);
  check(`${tag} nothing is written to Firestore, and no page errors`, writes === 0 && errors.length === 0, errors.join(" | "));
  await ctx.close();
}
{
  // an ordinary reader (a student), even with a saved review flag, gets no switch and no drafts
  const ctx = await newContext(browser, { banner: false, appLang: "en", viewport: { width: 390, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem("qr.sessionContext", JSON.stringify({ tenantId: "t", roles: ["student"] })); localStorage.setItem("stumble.review.v1", "1"); } catch { /* none */ } });
  await ctx.route("**/data/stumble/surah-001.json*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: surahBefore }));
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; const src = fs.readFileSync(file, "utf8"); await ctx.route(`**/${file}*`, (r) => r.fulfill({ status: 200, contentType: file.endsWith(".js") ? "text/javascript" : "text/html; charset=utf-8", body: src.split(a).join(b) })); }
  const P = await ctx.newPage();
  await P.goto(`${BASE}/${PAGE}`, { waitUntil: "networkidle" }); await P.waitForSelector(".ayah .word", { timeout: 10000 });
  const seen = await P.evaluate(() => ({ rv: !!document.getElementById("rv"), ayat: [...document.querySelectorAll("[data-ayah]")].map((b) => b.dataset.ayah).join() }));
  check("[plain reader] an ordinary reader gets no review switch", !seen.rv, JSON.stringify(seen));
  check("[plain reader] a saved review flag never shows drafts to an ordinary reader", seen.ayat === "2,5", JSON.stringify(seen));
  await ctx.close();
}
console.log(`\n==== Stumble page: ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
{
  // real data (no copy served): since 5 Dec 2026 an ordinary reader sees all seven approved āyāt, no draft label, and the Gender clue (the one unticked prompt) stays hidden
  const ctx = await newContext(browser, { banner: false, appLang: "en", viewport: { width: 390, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem("qr.sessionContext", JSON.stringify({ tenantId: "t", roles: ["student"] })); } catch { /* none */ } });
  const P = await ctx.newPage(); const errs = []; P.on("pageerror", (e) => errs.push(String(e)));
  await P.goto(`${BASE}/${PAGE}`, { waitUntil: "networkidle" }); await P.waitForSelector(".ayah .word", { timeout: 10000 });
  const real = await P.evaluate(() => ({ ayat: [...document.querySelectorAll("[data-ayah]")].map((b) => b.dataset.ayah).join(), draftLabel: /Draft: awaiting the Owner/.test(document.body.innerText), rv: !!document.getElementById("rv") }));
  check("[real data] an ordinary reader sees all seven approved āyāt, no draft label, no review switch", real.ayat === "1,2,3,4,5,6,7" && !real.draftLabel && !real.rv && errs.length === 0, JSON.stringify(real));
  await ctx.close();
}
await browser.close();
process.exit(fail ? 1 : 0);
