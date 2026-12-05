// The way-back law (decision 86) for the links into Stumble to Unlock: ← Back must put the reader back on the card they left, OPEN.
//   Ayah Card ("Study this āyah's grammar", 1:2) and Word Card (the ten-forms list's "Study the ten forms as a list →", word 1:5:2).
// Gate ON is proved by serving app/js/stumble-gate.js with STUMBLE_PUBLIC = true (the real file stays false). Run from the repo root, serve.js on :8080:
//   node tools/i18n-verify/stumble-way-back-reopens-card-browser.mjs [--mutate=NAME]
//   noleave    the Ayah Card does not write its place before leaving          -> "Ayah Card: ← Back reopens the card" FAILS
//   nocard     the page ignores qpCard when it reloads                        -> "Ayah Card: ← Back reopens the card" FAILS
//   noword     the page ignores qpWord when it reloads                         -> "Word Card: ← Back reopens the Word Card" FAILS
//   nowordleave the Word Card does not write its place before leaving         -> "Word Card: ← Back reopens the Word Card" FAILS
//   wrongword  the place written names word 1 of the āyah, not the open word  -> "Word Card: ...the SAME word" FAILS
//   nowalk     the page ignores qpWalk when it reloads                         -> "Grammar walk: ← Back reopens the walk" FAILS
//   nowalkleave the walk does not write its place before leaving              -> "Grammar walk: ← Back reopens the walk" FAILS
//   wrongstep  the place written names step 0, not the step the walk was on   -> "Grammar walk: ...on the SAME step" FAILS
//   wrongcard  the place written names a different āyah                       -> "Ayah Card: ... the SAME āyah" FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const GATE_OFF = process.argv.includes("--gate=off"); // the real gate file, untouched (false): none of the three links may exist
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MODF = "app/js/approach-walk.js", PG = "app/quranrevival.html", SHEET = "app/js/ayah-action-sheet.js", GATE = "app/js/stumble-gate.js";
const MUT = {
  noleave: [SHEET, 'addEventListener("click", () => callbacks.onLeave?.(unitKey));', 'addEventListener("click", () => {});'],
  nocard: [PG, "if (c.surah === surah && c.ayah === ayah) openAyahActionSheet(`${c.surah}:${c.ayah}`, c.half);", ""],
  noword: [PG, 'await openWordOccurrenceAt(surah, ayah, Number(word[3]), "read", level ? { level } : null);', ""],
  nowordleave: [PG, 'if (e.target.closest?.("[data-word-card-study-forms]")) rememberWordPlace();', ""],
  wrongword: [PG, 'u.searchParams.set("qpWord", `${m[1]}:${m[2]}:${m[3]}`);', 'u.searchParams.set("qpWord", `${m[1]}:${m[2]}:1`);'],
  nowalk: [PG, 'openApproachWalk(walkKey[1], t("Back"), openApproachWheel); approachWalk.at = Number(walkKey[2]); paintApproachWalk();', ""],
  nowalkleave: [PG, 'if (e.target.closest?.("[data-aw-stumble]")) rememberWalkPlace();', ""],
  wrongstep: [PG, 'u.searchParams.set("qpWalk", `${w.approachId}.${w.at}`);', 'u.searchParams.set("qpWalk", `${w.approachId}.0`);'],
  wrongcard: [PG, "onLeave: (unitKey) => rememberQuranPlace(unitKey),", 'onLeave: () => rememberQuranPlace("ayah:1:3"),'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [lang, width] of [["en", 390], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}]`;
  const ctx = await newContext(browser, { banner: false, appLang: lang === "bn" ? "bn" : null, viewport: { width, height: width >= 768 ? 900 : 780 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (!GATE_OFF) await ctx.route(`**/${GATE}*`, (r) => { const src = fs.readFileSync(GATE, "utf8"); if (src.split("export const STUMBLE_PUBLIC = false;").length !== 2) throw new Error("gate anchor"); r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: src.replace("export const STUMBLE_PUBLIC = false;", "export const STUMBLE_PUBLIC = true;") }); });
  // The fixture's Approach ids are not the live ones, so the walk module answers "memorise" as approach_06 (Grammar), as in stumble-grammar-walk-link-browser.
  await ctx.route(`**/${MODF}*`, (r) => { const src = fs.readFileSync(MODF, "utf8"), anchor = "export function walkFor(approachId) {"; if (src.split(anchor).length !== 2) throw new Error("alias anchor"); r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: src.replace(anchor, `${anchor}\n  if (approachId === "memorise") approachId = "approach_06";`) }); });
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8", body: src.split(a).join(b) }); }); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  const _unused = async () => { if (!(await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; }))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); } await page.click("#tabReadBtn"); await page.waitForTimeout(500); };
  const _unused2 = async (n) => { await page.evaluate((n) => { const s = document.getElementById("ayahSelect"); if (s && s.value !== String(n)) { s.value = String(n); s.dispatchEvent(new Event("change", { bubbles: true })); } }, n); await page.waitForTimeout(600); };
  const goStumbleAndBack = async (sel) => {
    await Promise.all([page.waitForURL(/stumble\.html/, { timeout: 12000 }), page.evaluate((s) => document.querySelector(s).click(), sel)]);
    await page.waitForSelector("[data-back]", { timeout: 12000 });
    await Promise.all([page.waitForURL(/quranrevival\.html/, { timeout: 12000 }), page.evaluate(() => document.querySelector("[data-back]").click())]);
    await page.waitForSelector("#tabReadBtn", { state: "attached", timeout: 20000 }); await page.waitForTimeout(1800);
  };
  // --- the Ayah Card, 1:2 (a live lesson)
  await page.waitForSelector("#readContentsBtn", { state: "attached", timeout: 20000 });
  await page.evaluate(() => document.getElementById("readContentsBtn").click());
  await page.waitForSelector('#readContentsMount [data-rc-kind="surah"][data-rc-n="1"]', { state: "attached", timeout: 15000 });
  await page.evaluate(() => document.querySelector('#readContentsMount [data-rc-kind="surah"][data-rc-n="1"]')?.click());
  await page.waitForFunction(() => !!document.querySelector('[data-ayah-marker="1:2"]'), null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => document.querySelector('[data-ayah-marker="1:2"]')?.click()); await page.waitForTimeout(900);
  const link = await page.evaluate(() => !!document.querySelector("#ayahActionSheetMount [data-ayah-sheet-stumble-link]"));
  if (GATE_OFF) check(`${tag} gate OFF: the 1:2 Ayah Card has no link into Stumble`, !link);
  else check(`${tag} POSITIVE CONTROL: the 1:2 Ayah Card offers the grammar link (gate on)`, link);
  if (link && !GATE_OFF) {
    const before = await page.evaluate(() => document.querySelector("#ayahActionSheetMount [data-ayah-sheet]")?.dataset.unitKey);
    check(`${tag} POSITIVE CONTROL: the card being left is 1:2`, before === "ayah:1:2", before);
    await page.evaluate(() => document.querySelector("#ayahActionSheetMount [data-ayah-sheet-stumble-link]").addEventListener("click", () => { window.__leftUrl = location.href; }, true));
    await goStumbleAndBack("#ayahActionSheetMount [data-ayah-sheet-stumble-link]");
    const back = await page.evaluate(() => { const m = document.getElementById("ayahActionSheetMount"); return { open: !!m?.closest(".open"), text: m?.querySelector("[data-ayah-sheet]")?.dataset.unitKey ?? "", qpCard: new URL(location.href).searchParams.get("qpCard") }; });
    check(`${tag} Ayah Card: ← Back reopens the card (way-back law)`, back.open, JSON.stringify(back));
    check(`${tag} Ayah Card: ...the SAME āyah (1:2)`, back.open && back.text === "ayah:1:2", JSON.stringify(back));
    check(`${tag} Ayah Card: ...and the reopen request leaves the address once used`, back.qpCard === null, JSON.stringify(back));
  }
  await page.close();
  // --- the Word Card, word 1:5:2, the ten-forms list
  const w = await openPage(ctx, "/app/quranrevival.html"); const wp = w.page;
  if (!(await wp.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; }))) { await wp.click("#tabStudyBtn"); await wp.waitForTimeout(150); }
  await wp.click("#tabReadBtn"); await wp.waitForTimeout(500);
  await wp.evaluate(() => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
  await wp.evaluate(() => { const s = document.getElementById("ayahSelect"); if (s) { s.value = "5"; s.dispatchEvent(new Event("change", { bubbles: true })); } });
  await wp.waitForFunction(() => !!document.querySelector('[data-word-occurrence$=":1:5:2"]'), null, { timeout: 10000 }).catch(() => {});
  await wp.evaluate(() => document.querySelector('[data-word-occurrence$=":1:5:2"]')?.click());
  await wp.waitForFunction(() => !!document.querySelector("#quranWordCardMount [data-word-card-meaning-bar]"), null, { timeout: 10000 }).catch(() => {});
  await wp.waitForTimeout(900);
  await wp.click("#quranWordCardMount [data-word-card-forms] >> visible=true");
  await wp.waitForFunction(() => { const p = document.querySelector("#quranWordCardMount [data-word-card-forms-pop]"); return !!p && !p.querySelector("[data-word-card-forms-loading]"); }, null, { timeout: 12000 }).catch(() => {});
  await wp.evaluate(() => { const d = document.querySelector("#quranWordCardMount [data-word-card-allforms]"); if (d) d.open = true; });
  const wl = await wp.evaluate(() => !!document.querySelector("#quranWordCardMount [data-word-card-study-forms]"));
  if (GATE_OFF) check(`${tag} gate OFF: the Word Card has no link into Stumble`, !wl);
  else check(`${tag} POSITIVE CONTROL: the Word Card for 1:5:2 offers the ten-forms link (gate on)`, wl);
  if (wl && !GATE_OFF) {
    await Promise.all([wp.waitForURL(/stumble\.html/, { timeout: 12000 }), wp.evaluate(() => document.querySelector("#quranWordCardMount [data-word-card-study-forms]").click())]);
    await wp.waitForSelector("[data-back]", { timeout: 12000 });
    await Promise.all([wp.waitForURL(/quranrevival\.html/, { timeout: 12000 }), wp.evaluate(() => document.querySelector("[data-back]").click())]);
    await wp.waitForSelector("#tabReadBtn", { state: "attached", timeout: 20000 }); await wp.waitForTimeout(2500);
    const wb = await wp.evaluate(() => { const m = document.getElementById("quranWordCardMount"); const r = m?.getBoundingClientRect(); return { open: !!m && r.width > 0 && r.height > 0 && !!m.querySelector("[data-word-card-meaning-bar]"), url: location.search, occ: m?.querySelector("[data-occurrence-id]")?.dataset.occurrenceId ?? null }; });
    check(`${tag} Word Card: ← Back reopens the Word Card (way-back law)`, wb.open, JSON.stringify(wb));
    check(`${tag} Word Card: ...the SAME word (1:5:2), and the reopen request leaves the address once used`, wb.open && wb.occ === "quran-word-occurrence:v1:1:5:2" && !/qpWord/.test(wb.url), JSON.stringify(wb));
  }
  await wp.close();
  // --- the Grammar walk (the Approach walk's link, on its first step)
  const g = await openPage(ctx, "/app/quranrevival.html"); const gp = g.page;
  await gp.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]')); await gp.waitForTimeout(800);
  await gp.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true }))); await gp.waitForTimeout(500);
  await gp.evaluate(() => document.querySelector('#approachWalkHost [data-aw="next"]')?.click()); await gp.waitForTimeout(300);
  const gl = await gp.evaluate(() => !!document.querySelector("#approachWalkHost [data-aw-stumble]"));
  if (GATE_OFF) check(`${tag} gate OFF: the Grammar walk has no link into Stumble`, !gl);
  else check(`${tag} POSITIVE CONTROL: the Grammar walk's first step offers the Stumble link (gate on)`, gl);
  if (gl && !GATE_OFF) {
    await Promise.all([gp.waitForURL(/stumble\.html/, { timeout: 12000 }), gp.evaluate(() => document.querySelector("#approachWalkHost [data-aw-stumble]").click())]);
    await gp.waitForSelector("[data-back]", { timeout: 12000 });
    await Promise.all([gp.waitForURL(/quranrevival\.html/, { timeout: 12000 }), gp.evaluate(() => document.querySelector("[data-back]").click())]);
    await gp.waitForSelector("#tabReadBtn", { state: "attached", timeout: 20000 }); await gp.waitForTimeout(2500);
    const gb = await gp.evaluate(() => { const sh = document.querySelector("#approachWalkHost .aw-sheet"); return { open: !!sh && sh.getBoundingClientRect().height > 0, dots: document.querySelectorAll("#approachWalkHost .aw-dots i.on").length, link: !!document.querySelector("#approachWalkHost [data-aw-stumble]"), url: location.search }; });
    check(`${tag} Grammar walk: ← Back reopens the walk (way-back law)`, gb.open, JSON.stringify(gb));
    check(`${tag} Grammar walk: ...on the SAME step (the Stumble link step), and the reopen request leaves the address once used`, gb.open && gb.dots === 2 && gb.link && !/qpWalk/.test(gb.url), JSON.stringify(gb));
  }
  await gp.close(); await ctx.close();
}
await browser.close();
if (!GATE_OFF && !MUTATE) {
  const { spawnSync } = await import("node:child_process");
  const r = spawnSync(process.execPath, [process.argv[1], "--gate=off"], { encoding: "utf8" });
  check("gate OFF run: " + ((r.stdout.match(/==== .*/g) || ["(no summary)"]).pop()), r.status === 0, r.stdout.slice(-300));
}
console.log(`\n==== Stumble way back reopens the card: ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
