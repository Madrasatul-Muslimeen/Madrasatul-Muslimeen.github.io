// The Owner, 3 Dec 2026 ("Both Auju n Bism should get the standard word card"): a tap on a word of the BISMILLAH block at a sūrah's start opens the standard Word card of that word at 1:1
// (the Basmalah's words ARE 1:1's). From another sūrah the reader is taken to Al-Fātiḥah with a way back. Aʿūdhu's words are not an āyah: each opens the standard Word card at its FIRST place in the Qur'an
// (the Owner's Choice A, 4 Dec 2026; AUDHU_WORD_PLACES).  Run from the repository root:  QR_BASE=http://localhost:8081 node tools/i18n-verify/opening-block-wordcard-browser.mjs [--mutate=nowordcard]
//   --mutate=nowordcard  the block's words are not made tappable (as before)  -> the "tappable" and "opens" checks FAIL
import { chromium, newContext, openPage } from "./harness.mjs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = { nowordcard: ['wordCardInteractive: true, surahNumber: null', 'wordCardInteractive: false, surahNumber: null'] };
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch();
const ctx = await newContext(browser, { viewport: { width: 700, height: 1000 } });
if (MUTATE) await ctx.route(/quranrevival\.html(\?.*)?$/, async (route) => {
  const r = await route.fetch(); const body = await r.text(); const [a, b] = MUT[MUTATE];
  if (body.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
  await route.fulfill({ response: r, body: body.replace(a, b) });
});
const { page } = await openPage(ctx, "/app/quranrevival.html");
await page.waitForTimeout(800);
await page.evaluate(() => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }; set("unitTypeSelect", "surah"); set("surahSelect", "83"); document.getElementById("tabReadBtn")?.click(); const r = document.getElementById("readOnCheck"); if (!r.checked) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); } });
await page.waitForTimeout(2000);
// J192: the blocks start closed behind chips; open every closed one, one at a time.
const openChips = async () => { for (;;) { const did = await page.evaluate(() => { const c = [...document.querySelectorAll('[data-opening-toggle]')].find((e) => e.getAttribute("aria-expanded") === "false" && e.getClientRects().length > 0); c?.click(); return !!c; }); if (!did) return; } };
await openChips();
const sel = (id, s) => `[data-opening-block="${id}"][data-opening-surah="${s}"]`;
const words = (id, s) => page.evaluate(({ id, s, q }) => [...document.querySelectorAll(`${q} [data-word-occurrence]`)].filter((e) => e.getClientRects().length > 0).map((e) => e.dataset.wordOccurrence), { id, s, q: sel(id, s) });
const w = await words("basmalah", 83);
check("the Bismillah block's words are tappable and name 1:1's words", w.length >= 4 && w.every((x) => /:1:1:\d+$/.test(x)), JSON.stringify(w.slice(0, 5)));
const wa = await words("taawwudh", 83);
const wantA = ["2:67:15", "2:8:6", "2:4:8", "2:36:2", "3:36:24"];
check("Aʿūdhu's five words are tappable and each names its FIRST place in the Qur'an (the Owner's Choice A, 4 Dec 2026)", wantA.every((r) => wa.some((x) => x.endsWith(`:${r}`))) && wa.every((x) => wantA.some((r) => x.endsWith(`:${r}`))), JSON.stringify([...new Set(wa)]));
const tap = await page.evaluate((q) => { const b = [...document.querySelectorAll(`${q} [data-word-occurrence]`)].find((e) => e.getClientRects().length > 0 && /:1:1:2$/.test(e.dataset.wordOccurrence)); b?.scrollIntoView({ block: "center" }); b?.click(); return !!b; }, sel("basmalah", 83));
check("a tap finds a word of the block", tap);
const waitFor = async (fn, ms = 6000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await fn(); if (v) return v; await page.waitForTimeout(150); } return v; };
const st = () => page.evaluate(() => ({ surah: document.getElementById("surahSelect")?.value, card: !!document.querySelector("[data-word-card-close]"), text: (document.querySelector(".quran-word-card")?.textContent ?? "").replace(/\s+/g, " ").slice(0, 400), pill: (() => { const p = document.getElementById("ayahCardBackPill"); return p && !p.hidden ? p.textContent.replace(/\s+/g, " ").trim() : null; })() }));
const s1 = await waitFor(async () => { const s = await st(); return s.card && s.surah === "1" ? s : null; }) ?? await st();
check("the standard Word card opens, on Al-Fātiḥah's 1:1 word (the tapped word 2, Allah)", s1.card && s1.surah === "1" && /ٱللَّه|Allah/.test(s1.text), JSON.stringify(s1));
check("...with a way back to Al-Muṭaffifīn", !!s1.pill && /83|Mutaffif/.test(s1.pill), JSON.stringify(s1));
await page.evaluate(() => document.querySelector("#ayahCardBackPill [data-ayah-card-back]")?.click());
const s2 = await waitFor(async () => { const s = await st(); return s.surah === "83" && !s.card ? s : null; }) ?? await st();
check("the way back returns to Al-Muṭaffifīn with the Word card closed", s2.surah === "83" && !s2.card, JSON.stringify(s2));
await openChips();
// Aʿūdhu word 1 (أَعُوذُ): the card opens on 2:67:15, with a way back to where the reader was
const tapA = await page.evaluate((q) => { const b = [...document.querySelectorAll(`${q} [data-word-occurrence]`)].find((e) => e.getClientRects().length > 0 && /:2:67:15$/.test(e.dataset.wordOccurrence)); b?.scrollIntoView({ block: "center" }); b?.click(); return b ? b.getAttribute("title") ?? "" : null; }, sel("taawwudh", 83));
check("Aʿūdhu's first word has a tooltip saying where it opens (2:67)", typeof tapA === "string" && /2:67/.test(tapA), String(tapA));
const sA = await waitFor(async () => { const s = await st(); return s.card && s.surah === "2" ? s : null; }) ?? await st();
check("the standard Word card opens on that word at 2:67, with a way back to Al-Muṭaffifīn", sA.card && sA.surah === "2" && /83|Mutaffif/.test(sA.pill ?? ""), JSON.stringify(sA));
await page.evaluate(() => document.querySelector("#ayahCardBackPill [data-ayah-card-back]")?.click());
const sB = await waitFor(async () => { const s = await st(); return s.surah === "83" && !s.card ? s : null; }) ?? await st();
check("and the way back returns to Al-Muṭaffifīn", sB.surah === "83" && !sB.card, JSON.stringify(sB));
await browser.close();
console.log(`==== Bismillah block Word card (3 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
