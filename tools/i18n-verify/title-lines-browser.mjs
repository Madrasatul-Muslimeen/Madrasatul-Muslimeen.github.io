// The Ayah card's difficulty line and the Word Card's step line (the Owner, 11 Nov 2026, the phone-layout demo, "yes build now").
//
// Run from the repository root with serve.js up:  node tools/i18n-verify/title-lines-browser.mjs
//   MUT=oldtitles ... mutation: the three old titles come back beside the line      -> "the three old titles are gone"
//   MUT=noline ...    mutation: the Āyah card has no difficulty line                  -> the line checks
//   MUT=notabline ... mutation: the Word Card has no step line                        -> the step-line checks
//   MUT=latinonly ... mutation: the title drops its Arabic                            -> the "transliteration and Arabic" check
//   MUT=small ...     (J183) the title is smaller than the card's other titles          -> the "size of the other titles" check
//   MUT=side ...      (J183) the transliteration and Arabic do not sit on the right      -> the "English left, Arabic right" check
//   MUT=cut ...       (J183) the title may not wrap                                       -> the "nothing runs past the card" checks, with larger text
//   MUT=oldheads ...  (J183) "Related hadith" is a small-capitals heading again          -> the headings check
// What it proves, rendered and measured at 320, 360, 390, 768 and 1280, English and Bangla, with the phone's text at 16px and
// (J157, 20 Dec 2026) larger, 20 and 24px, where the Āyah card's line was cut by up to 145px before the fix:
//   1. The Ayah card has ONE gold line "Mustawa al-Ṣuʿūbah · مستوى الصعوبة · Level of Difficulty" (Bangla: the English part is
//      Bangla, the title and the Arabic stay) directly over the Difficult / Need practice / Done chips, in one thin row,
//      inside the card, with nothing cut; "Status of this āyah", "Marks" and "Marks for this āyah" are gone.
//   2. The Word Card has ONE gold line "Tadarruj · تدرج · Step-by-Step Learning" directly above the five tabs, in one thin
//      row inside the card; the five tabs are still WbW, Root, Family, Taṣrīf, Depth and still 38px or more tall.
//   3. The line is a title, not a control (no button, no tab stop).
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
import path from "node:path";

let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (typeof ok === "function") throw new Error(`check "${name}" was handed a function; pass its value`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
}
const ROOT = process.cwd();
const MUT = process.env.MUT || "";
const restores = [];
function mutate(rel, re, to) {
  const f = path.join(ROOT, rel), keep = fs.readFileSync(f, "utf8");
  let n = 0;
  const next = keep.replace(re, (...a) => (n++, typeof to === "function" ? to(...a) : to));
  console.log(`MUTATION ${MUT}: ${n} replacement(s) in ${rel}`);
  if (!n) throw new Error("mutation matched nothing");
  fs.writeFileSync(f, next);
  restores.push(() => fs.writeFileSync(f, keep));
}
const restoreAll = () => { while (restores.length) restores.pop()(); };
process.on("exit", restoreAll);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { restoreAll(); process.exit(1); });
if (MUT === "oldtitles") mutate("app/js/ayah-action-sheet.js", /\$\{intro\?\.opening \? `<h3 class="ayah-sheet-section-title">\$\{escapeHtml\(t\("Status"\)\)\}<\/h3>` : ""\}/g, '<h3 class="ayah-sheet-section-title">${escapeHtml(t("Marks"))}</h3>');
else if (MUT === "noline") mutate("app/js/ayah-action-sheet.js", /\$\{sectionTitleHtml\(\{ key: "understanding"[^\n]*\n/g, "\n");
else if (MUT === "notabline") mutate("app/js/quran-word-card.js", /    \$\{titleLineHtml\(\{ key: "word-card-steps"[^\n]*\n/g, "");
else if (MUT === "latinonly") mutate("app/js/title-line.js", /<span class="st-ar"[^`]*?<\/span>/g, "");
else if (MUT === "small") mutate("app/js/title-line.js", /box-sizing: border-box; font-size: 0\.95rem; font-weight: 600;/g, "box-sizing: border-box; font-size: 0.7rem; font-weight: 600;");
else if (MUT === "side") mutate("app/js/title-line.js", /margin-inline-start: auto; min-width: 0; flex: 0 1 auto;/g, "min-width: 0; flex: 0 1 auto;");
else if (MUT === "cut") { mutate("app/js/title-line.js", /\.sec-title, \.ayah-sheet \.ayah-status-heading-title \{ display: flex; flex-wrap: wrap;/g, ".sec-title, .ayah-sheet .ayah-status-heading-title { display: flex; flex-wrap: nowrap;"); mutate("app/js/title-line.js", /\.sec-title \.st-en, \.ayah-status-heading-title \.st-en \{ flex: 0 1 auto; min-width: 0; overflow-wrap: anywhere; \}/g, ".sec-title .st-en, .ayah-status-heading-title .st-en { flex: 0 0 auto; white-space: nowrap; }"); }
else if (MUT === "oldheads") mutate("app/js/ayah-action-sheet.js", /\$\{iconHeadingHtml\(\{ icon: "📜", text: t\("Related hadith"\) \}\)\}/g, '<h4 class="ayah-status-heading">${escapeHtml(t("Related hadith"))}</h4>');

const TENANT = "t1";
const SEED = `\nDATA.ayahKeyMarks = [{ _id: "${TENANT}__p1__1", tenantId: "${TENANT}", scope: "p1", surah: 1, entries: { "ayah:1:2": ["hard"], "qword:1:1:1": ["done"], "qword:1:2:1": ["practice"] }, schemaVersion: 1, createdAt: "2026-11-04T00:00:00.000Z", updatedAt: "2026-11-04T00:00:00.000Z", createdBy: "test-uid" }];\n`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ev = (page, f, a) => page.evaluate(f, a);
const settle = (page, ms = 500) => page.waitForTimeout(ms);
async function open(ctx) {
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.waitForTimeout(1200);
  return page;
}
async function openRead(page) {
  if (await ev(page, () => !document.getElementById("readView").hidden)) return;
  if (!(await ev(page, () => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await page.click("#tabStudyBtn"); await settle(page, 200); }
  await page.click("#tabReadBtn");
  await page.waitForFunction(() => !document.getElementById("readView").hidden && document.getElementById("ayahPanels").textContent.trim().length > 20, null, { timeout: 8000 });
  await settle(page, 300);
}
const WIDTHS = process.env.ONE ? [[390, 844]] : [[320, 640], [360, 740], [390, 844], [768, 1024], [1280, 800]];
const LANGS = process.env.ONE ? ["en"] : ["en", "bn"];
// J157: the phone's text size, as the root font size (16 = normal). Larger text is where the Āyah card's line was cut.
const ROOTS = process.env.ROOTS ? process.env.ROOTS.split(",").map(Number) : [16, 20, 24];
try {
  for (const root of ROOTS) for (const lang of LANGS) for (const [width, height] of WIDTHS) {
    const tag = `[${lang} ${width}${root === 16 ? "" : ` text ${root}px`}]`;
    const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height }, extraSeedJs: SEED + "window.__stubApplyBatches = true;" });
    await ctx.route("**/archive.org/**", (r) => r.abort());
    const page = await open(ctx);
    if (root !== 16) await ev(page, (r) => { document.documentElement.style.fontSize = r + "px"; }, root);
    await openRead(page);
    await ev(page, () => { const el = document.getElementById("ayahSelect"); el.value = "2"; el.dispatchEvent(new Event("change", { bubbles: true })); });
    await settle(page, 900);
    await ev(page, () => document.querySelector('[data-ayah-num-badge="1:2"]')?.click());
    await page.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"), null, { timeout: 8000 });
    await page.waitForSelector("[data-ayah-sheet] [data-marks-row]", { timeout: 6000 }).catch(() => {});
    // J183 (the Owner, 26 Dec 2026): the Āyah card's difficulty line became "Mark Your Level of Understanding" -- a TITLE the size of the card's other
    // titles (icon + English on the left, transliteration and Arabic on the right), and the Related hadith / Connected āyāt headings the same size with an icon.
    // The J157 thin-line checks for this card were rewritten for it (a title that must never be cut, at 16/20/24px); the Word Card's step line is unchanged.
    const card = await ev(page, () => {
      const sheet = document.querySelector("[data-ayah-sheet]"), title = sheet.querySelector('[data-sec-title="understanding"]'), row = sheet.querySelector("[data-marks-row]");
      const R = (e) => e?.getBoundingClientRect(), sr = R(sheet), tr = R(title), rr = R(row);
      const ref = sheet.querySelector(".ayah-sec-toggle"), refIcon = sheet.querySelector(".ayah-sec-icon");
      const fsz = (e) => (e ? parseFloat(getComputedStyle(e).fontSize) : 0);
      const en = title?.querySelector(".st-en"), icon = title?.querySelector(".st-icon"), side = title?.querySelector(".st-side"), tl = title?.querySelector(".st-tr"), ar = title?.querySelector(".st-ar");
      const heads = ["📜", "🧵"].map((ic) => { const h = [...sheet.querySelectorAll(".ayah-status-heading-title")].find((x) => x.textContent.includes(ic)); return h ? { text: h.textContent.trim(), fs: fsz(h), iconFs: fsz(h.querySelector(".st-icon")), upper: getComputedStyle(h).textTransform, right: R(h).right, left: R(h).left } : null; });
      const parts = title ? [icon, en, tl, ar].filter(Boolean).map((e) => R(e)) : [];
      return { has: !!title, enText: en?.textContent.trim() ?? "", tlText: tl?.textContent.trim() ?? "", arText: ar?.textContent.trim() ?? "", fs: fsz(en), refFs: fsz(ref), iconFs: fsz(icon), refIconFs: fsz(refIcon),
        enLeft: R(en)?.left ?? 0, enBottom: R(en)?.bottom ?? 0, sideTop: R(side)?.top ?? 0, sideLeft: R(side)?.left ?? 0, sideRight: R(side)?.right ?? 0, tLeft: tr?.left ?? 0, tRight: tr?.right ?? 0, sLeft: sr.left, sRight: sr.right,
        partsOver: parts.length ? Math.max(...parts.map((q) => q.right)) - sr.right : 99, partsLeft: parts.length ? Math.min(...parts.map((q) => q.left)) - sr.left : -99,
        above: !!tr && !!rr && tr.bottom <= rr.top + 1 && rr.top - tr.bottom < 24, interactive: !!title?.querySelector("button, a, [tabindex]"), heads,
        headings: [...sheet.querySelectorAll("h3, h4, .marks-row-label")].map((h) => h.textContent.trim()) };
    });
    check(`${tag} MUTATION TARGET (noline): the Āyah card has the title "Mark Your Level of Understanding"`, card.has && card.enText === (lang === "bn" ? "আপনার বোঝার স্তর চিহ্নিত করুন" : "Mark Your Level of Understanding"), JSON.stringify(card).slice(0, 200));
    check(`${tag} MUTATION TARGET (latinonly): the transliteration "Mustawa al-Fahm" and the Arabic "مستوى الفهم" are on the card`, card.tlText === "Mustawa al-Fahm" && card.arText === "مستوى الفهم", JSON.stringify({ tl: card.tlText, ar: card.arText }));
    check(`${tag} MUTATION TARGET (small): the title is the size of the card's other titles (${card.fs}px, icon ${card.iconFs}px; the others ${card.refFs}px, icon ${card.refIconFs}px)`, card.has && card.refFs > 0 && Math.abs(card.fs - card.refFs) <= 0.1 && Math.abs(card.iconFs - card.refIconFs) <= 0.1, JSON.stringify({ fs: card.fs, ref: card.refFs, i: card.iconFs, ri: card.refIconFs }));
    check(`${tag} MUTATION TARGET (side): English is on the left, the transliteration and Arabic are on the right`, card.has && (card.enLeft < card.sideLeft || card.sideTop >= card.enBottom - 1) && card.sideRight >= card.tRight - 8, JSON.stringify({ enLeft: card.enLeft, enBottom: card.enBottom, sideTop: card.sideTop, sideLeft: card.sideLeft, sideRight: card.sideRight, tRight: card.tRight }));
    check(`${tag} MUTATION TARGET (cut): nothing of the title runs past the card, at any text size`, card.has && card.partsOver <= 1 && card.partsLeft >= -1, JSON.stringify({ over: Math.round(card.partsOver), left: Math.round(card.partsLeft) }));
    check(`${tag} it sits directly over the eight level chips`, card.above, JSON.stringify({ above: card.above }));
    check(`${tag} MUTATION TARGET (oldheads): "Related hadith" and "Connected āyāt" carry an icon and are the size of the card's other titles, not small capitals`, card.heads.every((h) => h && Math.abs(h.fs - card.refFs) <= 0.1 && Math.abs(h.iconFs - card.refIconFs) <= 0.1 && h.upper === "none" && h.right <= card.sRight + 1 && h.left >= card.sLeft - 1), JSON.stringify(card.heads));
    check(`${tag} MUTATION TARGET (oldtitles): "Status of this āyah", "Marks" and "Marks for this āyah" are gone`, !card.headings.some((h) => /^(Status of this āyah|Marks|Marks for this āyah|এই আয়াতের অবস্থা|চিহ্ন|এই আয়াতের চিহ্ন)$/i.test(h)), JSON.stringify(card.headings));
    check(`${tag} the title is a title, not a control`, card.has && !card.interactive);
    if (width === 390 && lang === "en") { await page.screenshot({ path: `${process.env.SHOTS || "/tmp"}/title-line-ayah-${lang}-${width}.png` }); }
    await ev(page, () => document.querySelector("[data-ayah-sheet-close]")?.click());
    await settle(page, 300);

    // ---- the Word Card
    await ev(page, () => { const el = document.getElementById("ayahSelect"); el.value = "1"; el.dispatchEvent(new Event("change", { bubbles: true })); });
    await settle(page, 700);
    await ev(page, () => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
    await settle(page, 500);
    const occ = "quran-word-occurrence:v1:1:1:1";
    await page.waitForFunction((i) => document.querySelector(`#readView [data-word-occurrence="${i}"]`), occ, { timeout: 8000 });
    await ev(page, (i) => document.querySelector(`#readView [data-word-occurrence="${i}"]`).click(), occ);
    await page.waitForSelector(`.quran-word-card[data-occurrence-id="${occ}"]`, { timeout: 8000 });
    await settle(page, 400);
    const wc = await ev(page, () => {
      const card = document.querySelector(".quran-word-card"), line = card.querySelector('[data-title-line="word-card-steps"]'), list = card.querySelector('[role="tablist"]');
      const R = (e) => e?.getBoundingClientRect(), cr = R(card), lr = R(line), tr = R(list);
      const tabs = list ? [...list.querySelectorAll("button, [role=tab]")].map((b) => ({ text: b.textContent.trim().split("\n")[0].trim(), h: R(b).height })) : [];
      return { has: !!line, text: line?.textContent ?? "", h: lr?.height ?? 0, left: lr?.left, right: lr?.right, cLeft: cr.left, cRight: cr.right, above: !!lr && !!tr && lr.bottom <= tr.top + 1 && tr.top - lr.bottom < 24, tabs, clip: line ? Math.max(line.scrollWidth - line.clientWidth, ...[...line.children].map((c) => c.scrollWidth - c.clientWidth)) : 0, interactive: !!line?.querySelector("button, a, [tabindex]"), partsOver: line ? Math.max(...[...line.children].map((c) => R(c).right)) - lr.right : 99 };
    });
    check(`${tag} MUTATION TARGET (notabline): the Word Card has ONE step line, all three scripts ("Tadarruj", "تدرج", "${lang === "bn" ? "ধাপে ধাপে শেখা" : "Step-by-Step Learning"}")`, wc.has && /Tadarruj/.test(wc.text) && /تدرج/.test(wc.text) && wc.text.includes(lang === "bn" ? "ধাপে ধাপে শেখা" : "Step-by-Step Learning"), wc.text);
    check(`${tag} the step line is one thin row inside the card (${Math.round(wc.h)}px), nothing cut, directly above the five tabs`, wc.has && wc.h > 0 && wc.h <= 30 && wc.left >= wc.cLeft - 1 && wc.right <= wc.cRight + 1 && wc.clip <= 1 && wc.partsOver <= 1 && wc.above, JSON.stringify({ h: wc.h, l: wc.left, r: wc.right, cl: wc.cLeft, cr: wc.cRight, clip: wc.clip, over: Math.round(wc.partsOver), above: wc.above }));
    check(`${tag} the five tabs are still WbW, Root, Family, Taṣrīf, Depth (five of them) and 38px or more tall`, wc.tabs.length === 5 && wc.tabs.every((x) => x.h >= 38), JSON.stringify(wc.tabs));
    check(`${tag} the step line is a title, not a control`, wc.has && !wc.interactive);
    if (width === 390 && lang === "en") { await page.screenshot({ path: `${process.env.SHOTS || "/tmp"}/title-line-word-${lang}-${width}.png` }); }
    await ctx.close();
  }
} finally {
  await browser.close();
  restoreAll();
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
