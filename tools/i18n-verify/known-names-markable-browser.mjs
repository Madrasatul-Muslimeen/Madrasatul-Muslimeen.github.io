// MSA · QR PCF J150 point 2 (the Owner, 20 Dec 2026, on the Word card's "Already Known" chips, asked why Allah's Names & Attributes,
// Prophet's Names and Well-Known Names were dashed: "Why can't i mark them when i need to mark for an word? Fix").
// Those three were fixed lists, shown only. Now any word can be marked into them, like the three own-list chips, in the same Admin's / Mine
// list (banglaWords, `kinds` -- the Rules bound only the map's size, so no Rules change). On the REAL Word card, 1:1:1 (بِسْمِ, in no
// Names list) and 1:1:3 (ٱلرَّحْمَٰنِ, in Allah's Names), at 320 / 390 / 1280px, English and Bangla:
//   (a) on 1:1:1 the three Names chips are real buttons, solid like the others, >= 40px -- the allow, one fact changed: "Words used in
//       My Language" (which follows from the others) stays shown-only;
//   (b) a tap on Allah's Names presses it and SAVES the word with kind "allah" in the account list; My Language stays unlit (not Bangla);
//       a second tap takes the mark away;
//   (c) on 1:1:3, a word IN the curated list, Allah's Names keeps its tick chip, as before;
//   (d) keep1116: a list saved with a Names mark (seeded) shows that chip pressed when the card opens.
// Run from the repo root, serve.js on :8080. Each --mutate=NAME must FAIL by name:
//   nonames   the Names kinds cannot be stored                        -> (b)
//   showonly  the Names chips are shown-only again                      -> (a)
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${String(detail).slice(0, 300)}`); }
};
const MUT = {
  nonames: ["app/js/bangla-words.js", "export const STORED_KINDS = Object.freeze([...BANGLA_KINDS, ...NAME_KINDS]);", "export const STORED_KINDS = Object.freeze([...BANGLA_KINDS]);"],
  showonly: ["app/js/known-groups-sync.js", "      return { k, on: mine.has(kind), member: mine.has(kind), kind };", "      return { k, on: inStatic, member: inStatic, kind: null };"],
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const NAMES = ["allah", "prophets", "people"];
const ev = (p, f, a) => p.evaluate(f, a);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function openCard(lang, width, seed = "") {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 860 }, extraSeedJs: seed });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    await ctx.route(`**/${file}*`, async (r) => { const s = fs.readFileSync(file, "utf8"); if (!s.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: s.split(a).join(b) }); });
  }
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await ev(page, () => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.waitForTimeout(1200);
  if (!(await ev(page, () => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(200); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(1500);
  await ev(page, () => { const el = document.getElementById("ayahSelect"); el.value = "1"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(700);
  await ev(page, () => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
async function wordChips(page, w) {
  await ev(page, () => document.querySelector("[data-word-card-close]")?.click()); await page.waitForTimeout(300);
  const occ = `quran-word-occurrence:v1:1:1:${w}`;
  await page.waitForFunction((i) => document.querySelector(`#readView [data-word-occurrence="${i}"]`), occ, { timeout: 8000 });
  await ev(page, (i) => document.querySelector(`#readView [data-word-occurrence="${i}"]`).click(), occ);
  // UPDATED v17.43 (the Owner, 26 Dec 2026): "How You Already Knew this Word" sits under a closed switch on the Word card, so it is opened
  // first: waitForSelector waits for a VISIBLE chip, and a chip under a closed switch is never visible (ABR: the step must come before the wait).
  await page.waitForSelector(".quran-word-card details[data-known-details]", { state: "attached", timeout: 8000 });
  await ev(page, () => { const d = document.querySelector(".quran-word-card details[data-known-details]"); if (d && !d.open) d.querySelector("summary")?.click(); });
  await page.waitForSelector("[data-known-marks] [data-known-group]", { timeout: 8000 });
  await page.waitForTimeout(1000);
  return chips(page);
}
const chips = (page) => ev(page, () => Object.fromEntries([...document.querySelectorAll("[data-known-marks] [data-known-group]")].map((c) => [c.dataset.knownGroup, { tag: c.tagName, kind: c.dataset.banglaKind ?? null, tick: !!c.dataset.knownTick, on: c.getAttribute("aria-pressed") === "true", disabled: !!c.disabled, border: getComputedStyle(c).borderTopStyle, h: Math.round(c.getBoundingClientRect().height) }])));
const savedKinds = (page, lemma) => ev(page, (l) => { const w = (window.__stubWriteData || []).filter((x) => x.col === "banglaWords").at(-1); return w ? (w.data?.kinds?.[l] ?? []) : null; }, lemma);

for (const lang of ["en", "bn"]) for (const width of [320, 390, 1280]) {
  const tag = `[${lang} ${width}px]`;
  let ctx;
  try {
    const o = await openCard(lang, width); ctx = o.ctx; const page = o.page;
    let c = await wordChips(page, 1);
    check(`${tag} (a) on 1:1:1 the three Names chips are tappable buttons, solid like the others, >= 40px`, NAMES.every((k) => c[k]?.tag === "BUTTON" && c[k].kind === k && !c[k].disabled && c[k].border === "solid" && c[k].h >= 40), JSON.stringify(NAMES.map((k) => c[k])));
    check(`${tag} (a) the allow, one fact changed: "Words used in My Language" stays shown-only`, c.language?.tag === "SPAN" && !c.language.kind, JSON.stringify(c.language));
    const lemma = await ev(page, () => document.querySelector("[data-known-marks]")?.dataset.banglaLemma);
    await ev(page, () => document.querySelector('[data-known-marks] [data-bangla-kind="allah"]')?.click()); await page.waitForTimeout(900);
    c = await chips(page);
    const kinds = await savedKinds(page, lemma);
    check(`${tag} (b) a tap on Allah's Names presses it and saves the word with kind "allah"`, c.allah?.on === true && Array.isArray(kinds) && kinds.includes("allah"), JSON.stringify({ on: c.allah?.on, kinds }));
    check(`${tag} (b) ...and it is not a Bangla word: My Language stays unlit`, c.language?.on === false, JSON.stringify(c.language));
    await ev(page, () => document.querySelector('[data-known-marks] [data-bangla-kind="allah"]')?.click()); await page.waitForTimeout(900);
    c = await chips(page);
    check(`${tag} (b) a second tap takes the mark away`, c.allah?.on === false && !((await savedKinds(page, lemma)) ?? []).includes("allah"), JSON.stringify(c.allah));
    c = await wordChips(page, 3);
    check(`${tag} (c) on 1:1:3, a word IN Allah's Names, its chip is the tick chip, as before`, c.allah?.tick === true && !c.allah.kind, JSON.stringify(c.allah));
    await ctx.close(); ctx = null;
    // (d) keep1116
    const seed = `\nDATA.banglaWords = [{ _id: "t1__madrasah", tenantId: "t1", scope: "madrasah", words: ["${lemma}"], kinds: { "${lemma}": ["people"] }, schemaVersion: 1, createdAt: "2026-12-20T00:00:00.000Z", updatedAt: "2026-12-20T00:00:00.000Z", createdBy: "test-uid" }];\n`;
    const o2 = await openCard(lang, width, seed); ctx = o2.ctx;
    c = await wordChips(o2.page, 1);
    check(`${tag} (d) keep1116: a saved Well-Known Names mark shows pressed when the card opens`, c.people?.on === true && c.allah?.on === false, JSON.stringify({ people: c.people, allah: c.allah }));
    check(`${tag} no page errors`, o2.errors.filter((e) => !/CERT|archive\.org|api\.quran/.test(e)).length === 0 && o.errors.filter((e) => !/CERT|archive\.org|api\.quran/.test(e)).length === 0, [...o.errors, ...o2.errors].join(" | "));
  } catch (e) { check(`${tag} the run finished`, false, e.message); }
  await ctx?.close().catch(() => {});
}
await browser.close();
console.log(`\nknown-names-markable-browser${MUTATE ? ` --mutate=${MUTATE}` : ""}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
