// QR B5 (the Owner, 13 Dec 2026, ticked "B: pull-downs in place"): the "Take an Approach" walk card opened from the wheel has its TITLE as the
// Approach pull-down, and a row of Unit pull-downs (Study Unit, its number, Surah, Ayah / From / To) where the unit chip was. Choosing any of them
// re-draws the card (its question and steps) for that choice. Real page; the fixture's "recite"/"memorise" Approaches are aliased onto walks 01/02.
// Run from the repository root with the dev server on :8080.
//   node tools/i18n-verify/walk-unit-pickers-browser.mjs [--mutate=NAME]
//   --mutate=notitle    the title is plain text again                -> "the title IS the Approach pull-down" FAILS
//   --mutate=nounitrow  no Unit row (the chip's place is empty)       -> "a Unit row of pull-downs sits where the chip was" FAILS
//   --mutate=noforward  a Unit choice is not passed to the page        -> "choosing Range in the card sets the page's Study Unit" FAILS
//   --mutate=noredraw   the card is not re-drawn after a Unit choice  -> "the card re-draws for the new unit" FAILS
//   --mutate=nofocus    focus is not put back on the changed pull-down -> "focus stays on the pull-down just changed" FAILS
//   --mutate=nolatesync the late Juz list never reaches the card     -> "a Juz shows its number pull-down ... filled" FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const PG = "app/quranrevival.html", MODF = "app/js/approach-walk.js";
const MUT = {
  notitle: ['<div class="aw-head"><select class="aw-title" data-aw-approach aria-label="${escapeHtml(t("Approach"))}">${approachOpts}</select>', '<div class="aw-head"><h4>${escapeHtml(tr ? exploreApproachName(tr) : "")}</h4>'],
  nounitrow: ["const unitPickersHtml = walkUnitPickersHtml();", 'const unitPickersHtml = "";'],
  noforward: ['src.value = want; src.dispatchEvent(new Event("change", { bubbles: true }));', "void want;"],
  noredraw: ["w.at = 0; w.saved = null; w.covered = true; paintApproachWalk();\n        approachWalkHost.querySelector(`[data-aw-src", "w.at = 0; w.saved = null; w.covered = true;\n        approachWalkHost.querySelector(`[data-aw-src"],
  nolatesync: ["      syncWalkUnitPickers(); // QR B5", "      // QR B5"],
  nofocus: ["approachWalkHost.querySelector(`[data-aw-src=\"${srcId}\"]`)?.focus();", "void srcId;"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 500)}`); } };
const SHOTS = process.env.B5_SHOTS || "";
const fixtureAlias = (src) => { const a = "export function walkFor(approachId) {"; if (src.split(a).length !== 2) throw new Error("alias anchor"); return src.replace(a, `${a}\n  if (approachId === "recite") approachId = "approach_01";\n  if (approachId === "memorise") approachId = "approach_02";`); };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [width, lang] of [[320, "en"], [390, "en"], [390, "bn"], [800, "en"], [1280, "en"], [1280, "bn"]]) {
  const tag = `[${lang} ${width}]`;
  try {
    const ctx = await newContext(browser, { banner: false, appLang: lang === "bn" ? "bn" : null, viewport: { width, height: 900 } });
    await ctx.route("**/archive.org/**", (r) => r.abort());
    await ctx.route(`**/${MODF}*`, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: fixtureAlias(fs.readFileSync(MODF, "utf8")) }));
    if (MUTATE) { const [a, b] = MUT[MUTATE]; await ctx.route(`**/${PG}*`, async (r) => { const src = fs.readFileSync(PG, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) }); }); }
    const { page } = await openPage(ctx, "/app/quranrevival.html");
    await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="recite"]'));
    await page.waitForTimeout(800);
    await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
    // Start on a single āyah, 1:1.
    await page.evaluate(() => { const s = document.getElementById("unitTypeSelect"); s.value = "ayah"; s.dispatchEvent(new Event("change", { bubbles: true })); });
    await page.waitForTimeout(400);
    await page.$eval('#wheelContainer .wheel-seg[data-key="recite"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await page.waitForFunction(() => document.querySelector("#approachWalkHost .aw-sheet"), null, { timeout: 5000 });
    await page.waitForTimeout(300);
    const state = () => page.evaluate(() => {
      const h = document.getElementById("approachWalkHost"), sheet = h.querySelector(".aw-sheet"), head = h.querySelector(".aw-head");
      const sb = sheet.getBoundingClientRect();
      const title = head?.querySelector("select[data-aw-approach]"), tcs = title && getComputedStyle(title);
      const row = h.querySelector("[data-aw-unitpick]");
      const sels = [...(row?.querySelectorAll("select[data-aw-src]") ?? [])].map((s) => { const b = s.getBoundingClientRect(), cs = getComputedStyle(s), cv = document.createElement("canvas").getContext("2d"); cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const txt = s.options[s.selectedIndex]?.textContent ?? ""; const inner = b.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth) - 20; return { src: s.dataset.awSrc, v: s.value, l: b.left, r: b.right, h: b.height, w: b.width, cut: cv.measureText(txt).width > inner + 0.5, txt }; });
      const tb = title?.getBoundingClientRect();
      return {
        h4: !!head?.querySelector("h4"), title: !!title, titleVal: title?.value, titleH: tb?.height ?? 0, titleW: tb?.width ?? 0, titleIn: !!tb && tb.left >= sb.left - 0.5 && tb.right <= sb.right + 0.5,
        titleWeight: tcs ? Number(tcs.fontWeight) : 0, titleOpts: title?.options.length ?? 0,
        rowAfterHead: !!row && head?.nextElementSibling === row, chip: !!h.querySelector(".aw-unit"), sels,
        selsIn: sels.every((s) => s.l >= sb.left - 0.5 && s.r <= sb.right + 0.5),
        sideways: sheet.scrollWidth > sheet.clientWidth + 1, q: h.querySelector(".aw-q")?.textContent ?? "", ar: h.querySelector(".aw-ar")?.textContent ?? "",
        dot0: [...h.querySelectorAll(".aw-dots i")].map((i) => i.classList.contains("on")).join(","), focus: document.activeElement?.dataset?.awSrc ?? document.activeElement?.tagName,
        page: { type: document.getElementById("unitTypeSelect").value, surah: document.getElementById("surahSelect").value, ayah: document.getElementById("ayahSelect").value },
      };
    });
    const choose = async (sel, value) => { await page.evaluate(([sel, value]) => { const s = document.querySelector(`#approachWalkHost ${sel}`); s.value = value; s.dispatchEvent(new Event("change", { bubbles: true })); }, [sel, value]); await page.waitForTimeout(900); };
    let s = await state();
    if (SHOTS) await (await page.$("#approachWalkHost .aw-sheet")).screenshot({ path: `${SHOTS}/b5-${lang}-${width}-ayah.png` });
    check(`${tag} the title IS the Approach pull-down (no plain title), 44px tall, bold, inside the card`, s.title && !s.h4 && s.titleH >= 44 && s.titleWeight >= 700 && s.titleIn && s.titleOpts >= 2, JSON.stringify(s));
    check(`${tag} a Unit row of pull-downs sits where the chip was (right under the title; no chip)`, s.rowAfterHead && !s.chip && s.sels.map((x) => x.src).join() === "unitTypeSelect,surahSelect,ayahSelect", JSON.stringify(s.sels.map((x) => x.src)));
    check(`${tag} every Unit pull-down at least 40px tall, inside the card, its choice not cut; no sideways scroll`, s.sels.length >= 3 && s.sels.every((x) => x.h >= 40 && !x.cut) && s.selsIn && !s.sideways, JSON.stringify(s.sels));
    // Approach: re-draws the question.
    const q0 = s.q;
    await choose("[data-aw-approach]", "memorise");
    s = await state();
    check(`${tag} choosing another Approach re-draws the card's question`, s.titleVal === "memorise" && s.q && s.q !== q0 && s.title, JSON.stringify({ q0, q: s.q, v: s.titleVal }));
    // Ayah: the page moves to that āyah and the card shows it.
    const ar0 = s.ar;
    await page.evaluate(() => document.querySelector('#approachWalkHost [data-aw="next"]')?.click()); await page.waitForTimeout(250); // off the first screen
    await choose('[data-aw-src="ayahSelect"]', "3");
    s = await state();
    check(`${tag} choosing Ayah 3 moves the page to 1:3 and the card re-draws on it, back at its first screen`, s.page.ayah === "3" && s.ar && s.ar !== ar0 && s.dot0.startsWith("true,false"), JSON.stringify({ page: s.page, dots: s.dot0, ar: s.ar.slice(0, 30) }));
    check(`${tag} focus stays on the pull-down just changed`, s.focus === "ayahSelect", s.focus);
    // Study Unit: Range shows From and To.
    await choose('[data-aw-src="unitTypeSelect"]', "range");
    s = await state();
    check(`${tag} choosing Range in the card sets the page's Study Unit`, s.page.type === "range", JSON.stringify(s.page));
    check(`${tag} the card re-draws for the new unit: From and To replace Ayah in the Unit row`, s.sels.map((x) => x.src).join() === "unitTypeSelect,surahSelect,rangeFromSelect,rangeToSelect" && s.selsIn && !s.sideways, JSON.stringify(s.sels.map((x) => x.src)));
    if (SHOTS) await (await page.$("#approachWalkHost .aw-sheet")).screenshot({ path: `${SHOTS}/b5-${lang}-${width}-range.png` });
    // Surah: a new Surah loads, then the card re-draws on it.
    await choose('[data-aw-src="surahSelect"]', "18");
    await page.waitForFunction(() => document.querySelector('#approachWalkHost [data-aw-src="surahSelect"]')?.value === "18", null, { timeout: 8000 }).catch(() => {});
    s = await state();
    const surahSel = s.sels.find((x) => x.src === "surahSelect");
    check(`${tag} choosing Surah 18 loads it and the card shows Al-Kahf in its Unit row, nothing cut`, s.page.surah === "18" && surahSel?.v === "18" && !surahSel.cut && s.title, JSON.stringify({ page: s.page, surahSel }));
    // Juz: its number pull-down joins the row.
    await choose('[data-aw-src="unitTypeSelect"]', "juz");
    await page.waitForTimeout(1200); // the Juz boundary table arrives after the change; the card must then show its numbers
    s = await state();
    const juz = s.sels.find((x) => x.src === "unitNumSelect");
    const juzOpts = await page.evaluate(() => document.querySelector('#approachWalkHost [data-aw-src="unitNumSelect"]')?.options.length ?? 0);
    check(`${tag} a Juz shows its number pull-down in the Unit row, filled (30 Juz) and on the page's Juz (${juz?.txt})`, s.page.type === "juz" && !!juz && juzOpts === 30 && juz.v !== "" && juz.v === (await page.evaluate(() => document.getElementById("unitNumSelect").value)) && !juz.cut && s.selsIn, JSON.stringify({ juz, juzOpts }));
    if (SHOTS) await (await page.$("#approachWalkHost .aw-sheet")).screenshot({ path: `${SHOTS}/b5-${lang}-${width}-juz.png` });
    // ✕ still leaves.
    await page.evaluate(() => document.querySelector('#approachWalkHost [data-aw="leave"]')?.click()); await page.waitForTimeout(300);
    check(`${tag} ✕ still closes the card`, !(await page.evaluate(() => !!document.querySelector("#approachWalkHost .aw-sheet"))));
    await ctx.close();
  } catch (e) { check(`${tag} flow ran`, false, e.message); }
}
await browser.close();
console.log(`\n==== Walk card: Approach title + Unit pull-downs (B5)${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
