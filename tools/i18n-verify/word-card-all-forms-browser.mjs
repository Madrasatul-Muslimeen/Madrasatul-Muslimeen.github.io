// The Owner, 1 Dec 2026 (option A, via the Architect): on the Word Card's Forms card, a root that has only some of the 10 Arabic verb forms keeps the
// card as it is, and UNDER it a collapsed "All 10 form patterns" lists all ten, the root's own lit and the rest greyed and said plainly ("not found in the
// Qur'an"). No fetch: the patterns are FORM_NAMES, the root's forms are its verbs. Word 1:5:2 (root of عَبَدَ); what must show is read from verb-forms.json.
// Run from the repository root with serve.js on :8080:  node tools/i18n-verify/word-card-all-forms-browser.mjs [--mutate=NAME]
//   closed      the section opens by itself                          -> "closed by default" FAILS
//   alllit      every pattern is shown as present                    -> the lit/grey checks FAIL
//   nonenone    a missing form carries no "not found" words          -> "says plainly" FAILS
//   fewrows     only nine patterns listed                            -> "all ten" FAILS
//   smalltap    the toggle is 20px tall                              -> the tap-target check FAILS
//   nobn        Bangla falls back to English                         -> the Bangla check FAILS
//   smallar     the pattern Arabic is back at 1.32rem (the 4 Dec size)  -> "the pattern Arabic is 30% smaller" FAILS (the Owner, 5 Dec 2026)
//   boxwide     the pop-up box may grow wider than the screen        -> "the pop-up sits inside the screen" FAILS (the Owner's Image 2, 3 Dec 2026)
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const MUTATE = arg("mutate");
// The Stumble gate (app/js/stumble-gate.js) is false in the real file. Gate ON is proved by serving it as true; gate OFF (--gate=off) by serving it untouched.
const GATE_OFF = process.argv.includes("--gate=off");
const CARD = "app/js/quran-word-card.js", PAGE = "app/quranrevival.html";
const MUT = {
  closed: [CARD, '<details class="word-card-allforms" data-word-card-allforms>', '<details open class="word-card-allforms" data-word-card-allforms>'],
  alllit: [CARD, "const on = have.has(n);", "const on = true;"],
  nonenone: [CARD, "${escapeHtml(on ? ft.has : ft.hasNot)}", "${escapeHtml(ft.has)}"],
  fewrows: [CARD, "Object.keys(FORM_NAMES).map(Number).filter((n) => n >= 1 && n <= 10).sort((x, y) => x - y).map((n) => {", "Object.keys(FORM_NAMES).map(Number).filter((n) => n >= 1 && n <= 10).sort((x, y) => x - y).slice(0, 9).map((n) => {"],
  smalltap: [PAGE, "  .word-card-allforms > summary { min-height: 44px;", "  .word-card-allforms > summary { min-height: 20px;"],
  boxwide: [PAGE, "  .word-card-dpop-box { position: relative; min-width: 0; max-width: 100%; box-sizing: border-box; width: min(28rem, 100%);", "  .word-card-dpop-box { position: relative; width: min(28rem, 100%);"],
  smallar: [PAGE, "  .word-card-pat-ar { font-size: 0.92rem;", "  .word-card-pat-ar { font-size: 1.32rem;"],
  bigfc: [PAGE, "font-family: var(--quran-font); font-size: 2.03rem;", "font-family: var(--quran-font); font-size: 2.9rem;"],
  leak: [CARD, '(isStumblePublic() ? `<p class="word-card-forms-note"><a class="word-card-study-forms"', '(true ? `<p class="word-card-forms-note"><a class="word-card-study-forms"'],
  nostudy: [CARD, 'data-word-card-study-forms href="${studyHref}"', 'data-word-card-study-forms'],
  noback: [CARD, '&back=1`;\n  const allForms', '`;\n  const allForms'],
  nobn: [CARD, 'allForms: "১০টি রূপের সব ছাঁচ"', 'allForms: "All 10 form patterns"'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const VF = JSON.parse(fs.readFileSync("tools/quran-data-pull/output/verb-forms.json", "utf8")).values;
const root = VF["عَبَدَ"].r;
const have = new Set(Object.values(VF).filter((e) => e.r === root).map((e) => e.f));
if (!have.size || have.size >= 10) throw new Error(`fixture: root ${root} should hold some but not all forms (has ${[...have]})`);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const lang of ["en", "bn"]) for (const width of [320, 360, 390, 768, 1280]) {
  const tag = `[${lang} ${width}]`;
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: width >= 768 ? 900 : 780 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (!GATE_OFF) await ctx.route("**/js/stumble-gate.js*", (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: "export const STUMBLE_PUBLIC = true; export function isStumblePublic() { return true; }" }));
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await ctx.route(file === CARD ? "**/js/quran-word-card.js*" : "**/app/quranrevival.html*", (r) => r.fulfill({ status: 200, contentType: file === CARD ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8", body: src.split(a).join(b) })); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  if (!(await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; }))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(500);
  await page.evaluate(() => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForTimeout(500);
  await page.evaluate((n) => { const s = document.getElementById("ayahSelect"); if (s && s.value !== String(n)) { s.value = String(n); s.dispatchEvent(new Event("change", { bubbles: true })); } }, 5);
  await page.waitForFunction(() => !!document.querySelector('[data-word-occurrence$=":1:5:2"]'), null, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => document.querySelector('[data-word-occurrence$=":1:5:2"]')?.click());
  await page.waitForFunction(() => !!document.querySelector("#quranWordCardMount [data-word-card-meaning-bar]"), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(900);
  await page.click("#quranWordCardMount [data-word-card-forms] >> visible=true");
  await page.waitForFunction(() => { const p = document.querySelector("#quranWordCardMount [data-word-card-forms-pop]"); return !!p && !p.querySelector("[data-word-card-forms-loading]"); }, null, { timeout: 12000 }).catch(() => {});
  const q = () => page.evaluate(() => {
    const pop = document.querySelector("#quranWordCardMount [data-word-card-forms-pop]"), d = pop?.querySelector("[data-word-card-allforms]");
    const rows = [...(d?.querySelectorAll("[data-word-card-pattern]") ?? [])];
    const sum = d?.querySelector("summary"), sr = sum?.getBoundingClientRect(), box = pop?.querySelector(".word-card-dpop-box")?.getBoundingClientRect();
    const vis = rows.map((r) => { const b = r.getBoundingClientRect(); return { n: Number(r.dataset.wordCardPattern), has: r.dataset.wordCardPatternHas === "1", text: r.textContent, w: b.width, l: b.left, r: b.right, bg: getComputedStyle(r).backgroundColor, h: b.height }; });
    return { exists: !!d, open: !!d?.open, title: sum?.textContent.trim(), sumH: sr?.height ?? 0, sumHit: sr?.width ? (document.elementFromPoint(sr.left + sr.width / 2, sr.top + sr.height / 2)?.closest("summary") === sum) : false, rows: vis, boxL: box?.left, boxR: box?.right, verbs: pop?.querySelectorAll("[data-word-card-forms-verb]").length ?? 0 };
  });
  await page.evaluate(() => { document.querySelector("#quranWordCardMount [data-word-card-allforms] summary")?.scrollIntoView({ block: "center" }); });
  await page.waitForTimeout(200);
  let r = await q();
  check(`${tag} POSITIVE CONTROL: the existing Forms card is still there (verbs listed: ${r.verbs}) and the new section exists`, r.exists && r.verbs === have.size - 0 || (r.exists && r.verbs >= 1), JSON.stringify({ verbs: r.verbs, exists: r.exists }));
  // The Owner, 3 Dec 2026 (Image 2: "Fix the edge of 10 forms in word card"): the Forms pop-up box was wider than a phone, so its right edge, the ✕ and the patterns were cut off.
  const fit = await page.evaluate(() => { const b = document.querySelector("#quranWordCardMount .word-card-dpop-box"); const r = b?.getBoundingClientRect(); const x = b?.querySelector(".word-card-dpop-close")?.getBoundingClientRect(); return b ? { l: Math.round(r.left), r: Math.round(r.right), iw: innerWidth, closeR: Math.round(x?.right ?? 0), sw: b.scrollWidth, cw: b.clientWidth } : null; });
  check(`${tag} the pop-up sits inside the screen (box, its ✕, and nothing scrolls sideways inside it)`, !!fit && fit.l >= 0 && fit.r <= fit.iw && fit.closeR <= fit.iw && fit.sw <= fit.cw + 4, JSON.stringify(fit));
  check(`${tag} closed by default`, r.exists && !r.open, JSON.stringify({ open: r.open }));
  const wantTitle = lang === "bn" ? "১০টি রূপের সব ছাঁচ" : "All 10 form patterns";
  check(`${tag} the toggle says "${wantTitle}"`, r.title === wantTitle, r.title);
  check(`${tag} the toggle is a ≥40px tap target the finger actually hits`, r.sumH >= 40 && r.sumHit, JSON.stringify({ h: r.sumH, hit: r.sumHit }));
  await page.evaluate(() => { document.querySelector("#quranWordCardMount [data-word-card-allforms] summary").scrollIntoView({ block: "center" }); });
  await page.click("#quranWordCardMount [data-word-card-allforms] summary"); await page.waitForTimeout(250);
  r = await q();
  check(`${tag} a tap opens it`, r.open, "");
  const study = await page.evaluate(() => { const a = document.querySelector("#quranWordCardMount [data-word-card-study-forms]"); if (!a) return null; const b = a.getBoundingClientRect(), box = document.querySelector("#quranWordCardMount [data-word-card-allforms]").getBoundingClientRect(); return { href: a.getAttribute("href"), inside: b.width > 0 && b.left >= box.left - 1 && b.right <= box.right + 1 }; });
  if (GATE_OFF) check(`${tag} gate OFF: no link into Stumble to Unlock anywhere on the Word Card`, !study && (await page.evaluate(() => !document.querySelector('#quranWordCardMount a[href*="stumble"]'))), JSON.stringify(study));
  else check(`${tag} gate ON: the forms list links to Stumble's verb-form list with a way back (way-back law)`, !!study && /^\.\/stumble\.html\?list=9(&form=\d+)?&back=1$/.test(study.href) && study.inside, JSON.stringify(study));
  const arPx = await page.evaluate(() => { const e = document.querySelector("#quranWordCardMount .word-card-pat-ar"); return e ? parseFloat(getComputedStyle(e).fontSize) : 0; });
  // UPDATED IN PLACE (5 Dec 2026, "Too big. Reduce the size of Arabic text by 30%"): 1.32rem (21.1px after the 4 Dec +20%) x 0.7 = 0.92rem = 14.72px.
  check(`${tag} the pattern Arabic is 30% smaller than 21.1px (the Owner, 5 Dec 2026): about 14.7px`, arPx >= 14 && arPx <= 15.5, String(arPx));
  const bigPx = await page.evaluate(() => { const e = document.querySelector("#quranWordCardMount .word-card-forms-pop .word-card-fv-ar, #quranWordCardMount .word-card-forms-pop .word-card-fc b"); return e ? parseFloat(getComputedStyle(e).fontSize) : 0; });
  check(`${tag} the Forms card's big Arabic is 30% smaller than 46.4px (the Owner, 5 Dec 2026): about 32.5px`, bigPx >= 31 && bigPx <= 34, String(bigPx));
  check(`${tag} all ten patterns are listed, 1..10`, r.rows.length === 10 && r.rows.every((x, i) => x.n === i + 1), JSON.stringify(r.rows.map((x) => x.n)));
  check(`${tag} the root's own forms (${[...have].sort((a, b) => a - b).join(",")}) are lit and every other is greyed, read from verb-forms.json`, r.rows.length === 10 && r.rows.every((x) => x.has === have.has(x.n)), JSON.stringify(r.rows.map((x) => [x.n, x.has])));
  const notWords = lang === "bn" ? "কুরআনে পাওয়া যায়নি" : "not found in the Qur'an";
  check(`${tag} a missing form says "${notWords}" in words and a present one does not`, r.rows.filter((x) => !have.has(x.n)).every((x) => x.text.includes(notWords)) && r.rows.filter((x) => have.has(x.n)).every((x) => !x.text.includes(notWords)), "");
  const lit = r.rows.find((x) => x.has), grey = r.rows.find((x) => !x.has);
  check(`${tag} lit and greyed rows look different (background)`, !!lit && !!grey && lit.bg !== grey.bg, JSON.stringify([lit?.bg, grey?.bg]));
  check(`${tag} every row sits inside the card box (nothing cut at ${width}px)`, r.rows.every((x) => x.l >= r.boxL - 0.5 && x.r <= r.boxR + 0.5 && x.w > 100), JSON.stringify(r.rows.map((x) => [Math.round(x.l), Math.round(x.r)])));
  if (lang === "bn") check(`${tag} Bangla: the hint and rows use no English fallback`, !r.rows.some((x) => /found in the Qur/.test(x.text)), "");
  await page.click("#quranWordCardMount [data-word-card-allforms] summary"); await page.waitForTimeout(200);
  check(`${tag} a second tap closes it again`, !(await q()).open, "");
  await page.click("#quranWordCardMount .word-card-forms-back"); await page.waitForTimeout(400);
  check(`${tag} the way back: ← Back to the word returns to the Word Card`, await page.evaluate(() => !document.querySelector("#quranWordCardMount [data-word-card-forms-pop]") && !!document.querySelector("#quranWordCardMount .quran-word-card")), "");
  await ctx.close();
}
await browser.close();
if (!GATE_OFF && !MUTATE) {
  const { spawnSync } = await import("node:child_process");
  const r = spawnSync(process.execPath, [process.argv[1], "--gate=off"], { encoding: "utf8" });
  const line = (r.stdout.match(/==== .*/g) || ["(no summary)"]).pop();
  check("gate OFF run: " + line, r.status === 0, r.stdout.slice(-300));
}
console.log(`\n==== all 10 form patterns: ${pass} passed, ${fail} failed ${MUTATE ? `[MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
