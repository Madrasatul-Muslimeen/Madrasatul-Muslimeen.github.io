// J147 (the Owner, 19 Dec 2026): Stumble to Unlock gets a Surah pull-down and an Āyah pull-down on the row "Lessons | Lists | ← Back".
// They list only the āyāt the reader may see (drafts only behind the Owner-review switch), choosing one opens that āyah's lesson (also from Lists),
// they stay in step with the "Āyah 1:n" chips, are 44px tall, and never push the page sideways: on the same row where it has room, their own line under the buttons where it does not.
// Run from the repository root with serve.js on :8080 (or QR_BASE=...):  node tools/i18n-verify/stumble-ayah-picker-browser.mjs [--mutate=NAME]
//   nochange   choosing an āyah does nothing                         -> "choosing Āyah 5 opens its lesson"
//   drafts     a draft āyah opens its lesson for an ordinary reader   -> "a draft āyah (1:3) is offered but shows \"No lesson\" to a reader"
//   nosurah    the Surah pull-down keeps Al-Fātiḥah only             -> "the Surah pull-down lists all 114 sūrahs"
//   nonote     the no-lesson note is gone                            -> "choosing 2:255 shows that āyah from the Qur'an file and \"No lesson for this āyah yet.\""
//   noclear    a lesson chip leaves the no-lesson āyah on screen      -> "from 2:255, tapping the chip 1:5 opens its lesson again"
// UPDATED IN PLACE 19 Dec 2026 (the Owner's tick, "Every sūrah and āyah"): the pull-downs now list every sūrah and āyah, so the old
// "lists only the āyāt the reader may see" check became "a draft āyah is offered but shows No lesson"; the draft gate is still proved.
//   nosync     the pull-down does not follow a chip                   -> "tapping the chip 1:5 moves the Āyah pull-down to 5"
//   tiny       the pull-downs shrink below finger size                -> "both pull-downs are at least 40px tall"
//   ownline    the pull-downs always take their own line              -> "on a wide screen the pull-downs sit on the same row as the buttons"
//   nolists    choosing from Lists stays on Lists                     -> "choosing an āyah from Lists opens the lesson"
//   wide       the Surah pull-down cannot shrink (min-width auto)     -> "no sideways scroll"
import { chromium, newContext, BASE } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const PAGE = "app/stumble.html", JS = "app/js/stumble-page.js";
const MUT = {
  nochange: [JS, 'if (e.target.id === "pickAyah") { chooseAyah(', 'if (e.target.id === "pickAyah") { return; chooseAyah('],
  drafts: [JS, 'if (surah === SURAH && lesson().ayat.some((a) => a.ayah === ayahN)) { S.other = null; S.ayahN = ayahN; render(); return; }', 'if (surah === SURAH) { S.other = null; S.review = true; S.ayahN = ayahN; render(); return; }'],
  nosurah: [JS, "const list = surahIdx ?? [", "const list = null ?? ["],
  nonote: [JS, '<p class="note" data-no-lesson><b>${esc(t("No lesson for this āyah yet."))}</b></p>', ""],
  noclear: [JS, 'const ay = q("[data-ayah]"); if (ay) { S.other = null;', 'const ay = q("[data-ayah]"); if (ay) {'],
  nosync: [JS, '${n === aNow ? "selected" : ""}', ""],
  tiny: [PAGE, ".pick select { min-height: 44px;", ".pick select { min-height: 20px; height: 22px;"],
  ownline: [PAGE, ".pick { display: flex; gap: 6px; flex: 1 1 auto;", ".pick { display: flex; gap: 6px; flex: 1 1 100%;"],
  nolists: [JS, '    S.tab = "lesson"; S.word = null; S.prompt = 0;\n    if (surah === SURAH', '    S.word = null; S.prompt = 0;\n    if (surah === SURAH'],
  wide: [PAGE, ".pick #pickSurah { flex: 0 1 auto; max-width: 14rem; }", ".pick #pickSurah { flex: 0 0 auto; min-width: 26rem; }"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); } };
// Serve the lesson as it stood with only 1:2 and 1:5 live, so the draft gate can be proved (as stumble-page-browser.mjs does).
const surahReal = JSON.parse(fs.readFileSync("data/stumble/surah-001.json", "utf8"));
const surahBefore = JSON.stringify({ ...surahReal, ayat: surahReal.ayat.map((a) => ({ ...a, status: [2, 5].includes(a.ayah) ? "live" : "draft" })) });
const q2 = JSON.parse(fs.readFileSync("tools/quran-data-pull/output/surahs/surah_002.json", "utf8"));
const AYAT_KURSI = q2.ayahs.find((a) => a.ayah === 255).words.map((w) => w.arabic).join(" ").replace(/\s+/g, " ").trim();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function open(lang, width, role, qs = "?back=1") {
  const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.route("**/data/stumble/surah-001.json*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: surahBefore }));
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await ctx.route(`**/${file}*`, (r) => r.fulfill({ status: 200, contentType: file.endsWith(".js") ? "text/javascript" : "text/html; charset=utf-8", body: src.split(a).join(b) })); }
  await ctx.addInitScript((role) => { try { localStorage.setItem("qr.sessionContext", JSON.stringify({ tenantId: "t", roles: [role] })); } catch { /* none */ } }, role);
  const P = await ctx.newPage(); const errors = []; P.on("pageerror", (e) => errors.push(String(e)));
  await P.goto(`${BASE}/app/stumble.html${qs}`, { waitUntil: "networkidle" }); await P.waitForSelector(".ayah", { timeout: 10000 });
  await P.waitForFunction(() => document.querySelectorAll("#pickSurah option").length > 1, null, { timeout: 10000 }).catch(() => { /* the Surah check below names it */ });
  return { ctx, P, errors };
}
const geo = (P) => P.evaluate(() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, h: b.height, w: b.width }; };
  return { set: r(".tabset"), back: r("[data-back]"), s: r("#pickSurah"), a: r("#pickAyah"), sw: document.documentElement.scrollWidth, iw: innerWidth,
    aOpts: [...document.querySelectorAll("#pickAyah option")].map((o) => o.value).join(), aText: [...document.querySelectorAll("#pickAyah option")].map((o) => o.textContent).join("|"), aVal: document.querySelector("#pickAyah")?.value, sVal: document.querySelector("#pickSurah")?.value, sCount: document.querySelectorAll("#pickSurah option").length,
    sText: document.querySelector("#pickSurah option")?.textContent ?? "", sLabel: document.querySelector("#pickSurah")?.getAttribute("aria-label"), aLabel: document.querySelector("#pickAyah")?.getAttribute("aria-label") };
});
const shown = (P) => P.evaluate(() => ({ noLesson: !!document.querySelector("[data-no-lesson]"), noText: document.querySelector("[data-no-lesson]")?.textContent.trim() ?? "", arabic: document.querySelector("#noLesson .ayah")?.textContent.replace(/\s+/g, " ").trim() ?? "", chip: document.querySelector('[data-ayah][aria-pressed="true"]')?.dataset.ayah, lesson: !!document.querySelector(".ayah [data-word]"), tab: document.querySelector('[data-tab][aria-pressed="true"]')?.dataset.tab }));
for (const [lang, width] of [["en", 320], ["en", 390], ["en", 600], ["en", 800], ["en", 1024], ["en", 1280], ["bn", 320], ["bn", 390], ["bn", 800]]) {
  const tag = `[${lang} ${width}]`;
  let o;
  try {
    o = await open(lang, width, "student");
    const { P } = o;
    let g = await geo(P);
    check(`${tag} the Surah and Āyah pull-downs are there, beside ← Back`, !!g.s && !!g.a && !!g.back, JSON.stringify(g));
    check(`${tag} both pull-downs are at least 40px tall`, g.s?.h >= 40 && g.a?.h >= 40, JSON.stringify([g.s?.h, g.a?.h]));
    check(`${tag} the Āyah pull-down lists every āyah of Al-Fātiḥah (1 to 7)`, g.aOpts === "1,2,3,4,5,6,7", g.aOpts);
    check(`${tag} the Surah pull-down lists all 114 sūrahs`, g.sCount === 114, String(g.sCount));
    const bnName = lang === "bn";
    check(`${tag} the Surah pull-down names Al-Fātiḥah with its number, in ${bnName ? "Bangla" : "English"}`, bnName ? /^১ · /.test(g.sText) && !/[A-Za-z]/.test(g.sText) : /^1 · Al-F/.test(g.sText), g.sText);
    check(`${tag} the pull-downs are named for a screen reader in ${bnName ? "Bangla" : "English"}`, bnName ? g.sLabel === "সূরা" && g.aLabel === "আয়াত" : g.sLabel === "Surah" && g.aLabel === "Ayah", JSON.stringify([g.sLabel, g.aLabel]));
    if (bnName) check(`${tag} the āyah numbers are in Bangla digits`, g.aText === "১|২|৩|৪|৫|৬|৭", g.aText);
    check(`${tag} no sideways scroll, and both pull-downs inside the screen`, g.sw <= g.iw && g.s.l >= 0 && g.a.r <= g.iw, JSON.stringify(g));
    const sameRow = Math.abs(g.s.t - g.set.t) < 2 && Math.abs(g.a.t - g.set.t) < 2;
    const needed = g.set.w + 6 + g.s.w + 6 + g.a.w;
    const room = width - (width >= 1280 ? 2 * g.set.l : 32);
    if (width >= 600) check(`${tag} on a wide screen the pull-downs sit on the same row as the buttons`, sameRow, JSON.stringify(g));
    else check(`${tag} on a phone the pull-downs share the row when it has room, else take their own line under it`, needed <= room ? sameRow : g.s.t >= g.set.t + g.set.h - 1 && Math.abs(g.s.t - g.a.t) < 2, JSON.stringify({ needed, room, g }));
    check(`${tag} the pull-downs never sit on top of the buttons`, g.s.l >= g.back.r - 0.5 || g.s.t >= g.back.t + g.back.h - 0.5, JSON.stringify(g));
    await P.selectOption("#pickAyah", "5"); await P.waitForTimeout(120);
    let s = await shown(P);
    check(`${tag} choosing Āyah 5 opens its lesson`, s.chip === "5" && s.lesson, JSON.stringify(s));
    check(`${tag} after choosing, the Āyah pull-down still shows 5`, (await geo(P)).aVal === "5", (await geo(P)).aVal);
    await P.click('[data-ayah="2"]'); await P.waitForTimeout(120);
    check(`${tag} tapping the chip 1:2 moves the Āyah pull-down to 2`, (await geo(P)).aVal === "2", (await geo(P)).aVal);
    await P.click('[data-ayah="5"]'); await P.waitForTimeout(120);
    check(`${tag} tapping the chip 1:5 moves the Āyah pull-down to 5`, (await geo(P)).aVal === "5", (await geo(P)).aVal);
    await P.selectOption("#pickAyah", "3"); await P.waitForTimeout(150);
    s = await shown(P);
    check(`${tag} a draft āyah (1:3) is offered but shows "No lesson" to a reader`, s.noLesson && !s.lesson, JSON.stringify(s));
    await P.selectOption("#pickSurah", "2"); await P.waitForTimeout(150);
    check(`${tag} choosing Al-Baqarah lists its 286 āyāt`, (await geo(P)).aOpts.split(",").length === 286, String((await geo(P)).aOpts.split(",").length));
    await P.selectOption("#pickAyah", "255"); await P.waitForFunction(() => !!document.querySelector("#noLesson .ayah"), null, { timeout: 15000 });
    s = await shown(P);
    const want = lang === "bn" ? "এই আয়াতের পাঠ এখনও তৈরি হয়নি।" : "No lesson for this āyah yet.";
    check(`${tag} choosing 2:255 shows that āyah from the Qur'an file and "No lesson for this āyah yet."`, s.noLesson && s.noText === want && s.arabic === AYAT_KURSI && !s.lesson, JSON.stringify(s).slice(0, 200));
    g = await geo(P);
    check(`${tag} the pull-downs show 2 and 255`, g.sVal === "2" && g.aVal === "255", JSON.stringify([g.sVal, g.aVal]));
    check(`${tag} with 2:255 open, still no sideways scroll`, g.sw <= g.iw && g.a.r <= g.iw, JSON.stringify(g));
    // Updated in place 1 Jan 2027 (the Owner: another sūrah shows its OWN āyāt): one button leads back to the lessons, then the chip.
    check(`${tag} at 2:255 the buttons are sūrah 2's own āyāt`, await P.evaluate(() => { const c = [...document.querySelectorAll("#noLesson [data-other-ayah]")]; return c.length >= 10 && document.querySelectorAll("#noLesson [data-ayah]").length === 1 && !document.querySelector('#noLesson [data-ayah="5"]'); }));
    await P.evaluate(() => document.querySelector("#noLesson [data-ayah]")?.click()); await P.waitForTimeout(150);
    await P.evaluate(() => document.querySelector('[data-ayah="5"]')?.click()); await P.waitForTimeout(150);
    s = await shown(P);
    check(`${tag} from 2:255, tapping the chip 1:5 opens its lesson again`, !s.noLesson && s.lesson && s.chip === "5" && (await geo(P)).sVal === "1", JSON.stringify(s));
    if (width === 390) {
      await P.click('[data-tab="lists"]'); await P.waitForTimeout(150);
      await P.selectOption("#pickAyah", "5"); await P.waitForTimeout(150);
      s = await shown(P);
      check(`${tag} choosing an āyah from Lists opens the lesson`, s.tab === "lesson" && s.chip === "5", JSON.stringify(s));
    }
    check(`${tag} no page errors`, o.errors.length === 0, o.errors.join(" | "));
  } catch (err) { check(`${tag} the run finished`, false, String(err)); }
  await o?.ctx.close();
}
// An owner with the review switch on: the drafts join the pull-down, marked ✎ (the paired allow for the draft gate).
{
  let o;
  try {
    o = await open("en", 390, "owner");
    await o.P.click("#rv"); await o.P.waitForTimeout(150);
    const g = await geo(o.P);
    check("[owner review] with the review switch on, the drafts in the Āyah pull-down are marked ✎", g.aOpts === "1,2,3,4,5,6,7" && /1 ✎/.test(g.aText) && !/2 ✎/.test(g.aText), JSON.stringify([g.aOpts, g.aText]));
    await o.P.selectOption("#pickAyah", "3"); await o.P.waitForTimeout(120);
    check("[owner review] choosing a draft āyah opens it", (await shown(o.P)).chip === "3");
  } catch (err) { check("[owner review] the run finished", false, String(err)); }
  await o?.ctx.close();
}
// Arriving from the Ayah Card (?surah=1&ayah=5): the pull-down shows 5.
{
  let o;
  try {
    o = await open("en", 390, "student", "?surah=1&ayah=5&back=1");
    check("[from the Ayah Card] arriving at 1:5 shows 5 in the Āyah pull-down", (await geo(o.P)).aVal === "5");
  } catch (err) { check("[from the Ayah Card] the run finished", false, String(err)); }
  await o?.ctx.close();
}
{
  let o;
  try {
    o = await open("en", 390, "student", "?surah=2&ayah=255&back=1");
    await o.P.waitForFunction(() => !!document.querySelector("#noLesson .ayah") && document.querySelectorAll("#pickSurah option").length > 1, null, { timeout: 15000 });
    const s = await shown(o.P), g = await geo(o.P);
    check("[arriving at 2:255] the page opens on 2:255 with the no-lesson note, the pull-downs on 2 and 255", s.noLesson && g.sVal === "2" && g.aVal === "255", JSON.stringify([s.noLesson, g.sVal, g.aVal]));
  } catch (err) { check("[arriving at 2:255] the run finished", false, String(err)); }
  await o?.ctx.close();
}
await browser.close();
console.log(`\n==== Stumble Āyah picker: ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
