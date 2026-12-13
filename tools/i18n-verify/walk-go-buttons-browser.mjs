// QR A2 (the Owner, 5 Dec 2026; the Architect OKed it 11 Dec 2026): the Approach walk card (seen on Hifz) on ONE āyah has three buttons beside its
// "Ayah N" pill: "Ayah Card" opens this āyah's card, "Read" opens it in the ONE Ayah View, "Mushaf" opens its Mushaf page. Each leaves a
// "Back to the walk" pill (the way-back law) that restores the view the reader was on and reopens the walk at the same screen.
//   paired: the same walk on a Whole Surah (ONE fact different, the unit) shows no such buttons.
// Widths 390, 800, 1280; en and bn. Run from the repository root with serve.js on :8080. The fixture's Hifz is "memorise" (see approach-walk-browser).
//
// Mutations (each makes named checks FAIL):
//   --mutate=nogo       the three buttons are not drawn
//   --mutate=noback     no "Back to the walk" pill is left
//   --mutate=nomushaf   "Mushaf" opens the ONE Ayah View instead
//   --mutate=norestore  the way back leaves the Mushaf tick as it was set
//   --mutate=everyunit  the buttons show on any unit, not only one āyah
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const SHOT = process.env.SHOT_DIR || "";
const PG = "app/quranrevival.html", MODF = "app/js/approach-walk.js";
const MUT = {
  nogo: ['function walkGoButtonsHtml() {', 'function walkGoButtonsHtml() { return "";'],
  noback: ['      setAppReturn(t("Back to the walk"), "", backToWalk);\n', "\n"],
  nomushaf: ['const wantMushaf = go === "mushaf";', "const wantMushaf = false;"],
  norestore: ['          if (mushafToggle.checked !== was.mushaf) { mushafToggle.checked = was.mushaf; mushafToggle.dispatchEvent(new Event("change")); }\n', "\n"],
  everyunit: ['${ay ? walkGoButtonsHtml() : ""}', "${walkGoButtonsHtml()}"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const fixtureAlias = (src) => { const a = "export function walkFor(approachId) {"; if (src.split(a).length !== 2) throw new Error("alias anchor"); return src.replace(a, `${a}\n  if (approachId === "memorise") approachId = "approach_02";`); };

for (const [lang, width] of [["en", 390], ["bn", 390], ["en", 800], ["bn", 800], ["en", 1280], ["bn", 1280]]) {
  try { await run(lang, width); } catch (err) { check(`[${lang} ${width}] the run went to the end`, false, String(err.message).split("\n")[0]); }
}
async function run(lang, width) {
  const tag = `[${lang} ${width}]`;
  const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width, height: width < 600 ? 860 : 1000 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.route(`**/${MODF}*`, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: fixtureAlias(fs.readFileSync(MODF, "utf8")) }));
  if (MUTATE) {
    const [a, b] = MUT[MUTATE];
    await ctx.route(`**/${PG}*`, async (r) => { const src = fs.readFileSync(PG, "utf8"); const n = src.split(a).length - 1; if (n !== 1) throw new Error(`mutation anchor found ${n} times: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.replace(a, b) }); });
  }
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'), null, { timeout: 20000 });
  await page.waitForTimeout(800);
  const openWalk = async () => { await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true }))); await page.waitForTimeout(500); };
  const press = async (sel) => { await page.evaluate((s) => document.querySelector(`#approachWalkHost ${s}`)?.click(), sel); await page.waitForTimeout(250); };
  const state = () => page.evaluate(() => {
    const h = document.getElementById("approachWalkHost"), sh = h?.querySelector(".aw-sheet");
    const r = (el) => { const b = el.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), h: Math.round(b.height), w: Math.round(b.width) }; };
    // Updated in place (QR B5, the Owner's tick 13 Dec 2026): the "Ayah N" chip became the card's Unit row of pull-downs; the three buttons sit as one group under it.
    const pill = h?.querySelector("[data-aw-unitpick]");
    const go = [...(h?.querySelectorAll("[data-aw-go]") ?? [])].map((b) => ({ go: b.dataset.awGo, text: b.textContent.trim(), label: b.getAttribute("aria-label"), ...r(b) }));
    const back = document.querySelector("#ayahCardBackPill:not([hidden]) [data-ayah-card-back]");
    return {
      open: !!sh && sh.getBoundingClientRect().height > 0, dots: h?.querySelectorAll(".aw-dots i.on").length ?? 0,
      pill: pill ? { text: pill.textContent.trim(), ...r(pill) } : null, go, sheet: sh ? r(sh) : null,
      back: back ? back.closest("#ayahCardBackPill").textContent.trim() : "",
      sheetOpen: !!document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"),
      sheetKey: document.querySelector("[data-ayah-sheet]")?.dataset.unitKey ?? "",
      mushaf: document.getElementById("mushafToggle").checked,
      readShown: !document.getElementById("readView").hidden && getComputedStyle(document.getElementById("readView")).display !== "none",
      oneAyah: document.getElementById("ayahPanels")?.dataset.ayahCollapsibleFor ?? "",
      ayahPanelsShown: (document.getElementById("ayahPanels")?.getBoundingClientRect().height ?? 0) > 0,
      mushafPage: (() => { const p = document.querySelector("#pageViewContainer .hifz-page"); return !!p && p.getBoundingClientRect().height > 0; })(),
      wheelShown: (() => { const wc = document.getElementById("wheelContainer"); return !!wc && wc.getBoundingClientRect().height > 0 && !document.getElementById("readView").checkVisibility?.(); })(),
      cur: `${document.getElementById("surahSelect").value}:${document.getElementById("ayahSelect").value}`,
      sw: document.documentElement.scrollWidth, iw: innerWidth,
    };
  });
  const tapBack = async () => { await page.evaluate(() => document.querySelector("#ayahCardBackPill [data-ayah-card-back]")?.click()); await page.waitForTimeout(900); };

  await openWalk();
  await press('[data-aw="next"]'); // stand on screen 2, so "the same screen" is a real fact to check
  let s = await state();
  check(`${tag} precondition: the Hifz walk is open on one āyah, on its 2nd screen`, s.open && s.dots === 2 && !!s.pill, JSON.stringify({ open: s.open, dots: s.dots, pill: s.pill }));
  const names = s.go.map((g) => g.go).join(",");
  check(`${tag} three buttons beside the "Ayah N" pill: Ayah Card, Read, Mushaf (in that order)`, names === "card,read,mushaf", names);
  const sameRow = s.go.length === 3 && s.go.every((g) => Math.abs(g.y - s.go[0].y) <= 1);
  const besidePill = s.go.length === 3 && !!s.pill && (Math.abs(s.go[0].y + s.go[0].h / 2 - (s.pill.y + s.pill.h / 2)) <= 2 || s.go[0].y >= s.pill.b);
  check(`${tag} the three keep one row together, beside the pill (or as one group under it)`, sameRow && besidePill, JSON.stringify({ pill: s.pill, go: s.go }));
  check(`${tag} each button is finger-sized (>= 44px tall) and inside the sheet`, s.go.length === 3 && s.go.every((g) => g.h >= 44 && g.x >= s.sheet.x - 0.5 && g.r <= s.sheet.r + 0.5), JSON.stringify(s.go));
  check(`${tag} the buttons are named in the reader's language`, s.go.length === 3 && (lang === "en" ? /Ayah Card/.test(s.go[0].text) && /Read/.test(s.go[1].text) && /Mushaf/.test(s.go[2].text) : !/[A-Za-z]{3}/.test(s.go.map((g) => g.text + g.label).join(""))), JSON.stringify(s.go.map((g) => [g.text, g.label])));
  check(`${tag} no sideways scroll`, s.sw <= s.iw + 1, `${s.sw} > ${s.iw}`);
  if (SHOT) { const sh = await page.$("#approachWalkHost .aw-sheet"); if (sh) await sh.screenshot({ path: `${SHOT}/a2-${lang}-${width}.png` }); }
  const here = s.cur, wasMushaf = s.mushaf;

  // 1. Ayah Card
  await press('[data-aw-go="card"]'); await page.waitForTimeout(500); s = await state();
  const [hs, ha] = here.split(":");
  check(`${tag} "Ayah Card" opens THIS āyah's card (${here}), the walk set aside`, s.sheetOpen && s.sheetKey === `ayah:${hs}:${ha}` && !s.open, JSON.stringify({ sheetOpen: s.sheetOpen, key: s.sheetKey, walk: s.open }));
  check(`${tag} ... and leaves a "Back to the walk" pill`, s.back.length > 0, JSON.stringify(s.back));
  await tapBack(); s = await state();
  check(`${tag} Back from the card closes it and reopens the walk at the same screen`, !s.sheetOpen && s.open && s.dots === 2, JSON.stringify({ sheetOpen: s.sheetOpen, open: s.open, dots: s.dots }));

  // 2. Read (ONE Ayah View)
  await press('[data-aw-go="read"]'); await page.waitForTimeout(800); s = await state();
  check(`${tag} "Read" opens the ONE Ayah View on this āyah (not the Mushaf), the walk set aside`, s.readShown && !s.mushaf && s.ayahPanelsShown && s.oneAyah === `ayah:${hs}:${ha}` && !s.open, JSON.stringify({ read: s.readShown, mushaf: s.mushaf, panels: s.ayahPanelsShown, one: s.oneAyah, walk: s.open }));
  check(`${tag} ... and leaves a "Back to the walk" pill`, s.back.length > 0, JSON.stringify(s.back));
  await tapBack(); s = await state();
  check(`${tag} Back from the Read view reopens the walk at the same screen, on the screen it came from`, s.open && s.dots === 2 && !s.readShown, JSON.stringify({ open: s.open, dots: s.dots, read: s.readShown }));

  // 3. Mushaf
  await press('[data-aw-go="mushaf"]'); await page.waitForTimeout(1500); s = await state();
  check(`${tag} "Mushaf" opens this āyah's Mushaf page, the walk set aside`, s.readShown && s.mushaf && s.mushafPage && !s.open, JSON.stringify({ read: s.readShown, mushaf: s.mushaf, page: s.mushafPage, walk: s.open }));
  check(`${tag} ... and leaves a "Back to the walk" pill`, s.back.length > 0, JSON.stringify(s.back));
  await tapBack(); s = await state();
  check(`${tag} Back from the Mushaf restores the Mushaf tick as it was and reopens the walk at the same screen`, s.open && s.dots === 2 && s.mushaf === wasMushaf && !s.readShown, JSON.stringify({ open: s.open, dots: s.dots, mushaf: s.mushaf, was: wasMushaf, read: s.readShown }));

  // paired: the same walk over a Whole Surah has no such buttons
  if (!(await state()).open) { await page.evaluate(() => document.querySelector("#ayahCardBackPill [data-ayah-card-back-dismiss]")?.click()); await page.evaluate(() => document.getElementById("tabApproachBtn")?.click()); await page.waitForTimeout(600); await openWalk(); } // a broken way back must not stop the paired check
  await page.evaluate(() => { const sel = document.querySelector('#approachWalkHost [data-aw-src="unitTypeSelect"]'); if (sel) { sel.value = "surah"; sel.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForTimeout(900); s = await state();
  check(`${tag} paired: on a Whole Surah the walk shows its pill and NO āyah buttons`, s.open && !!s.pill && s.go.length === 0, JSON.stringify({ open: s.open, pill: s.pill, go: s.go.length }));
  const real = errors.filter((e) => !/Failed to load resource|ERR_(TUNNEL_CONNECTION_FAILED|CERT_AUTHORITY_INVALID|FAILED)/.test(e));
  check(`${tag} no page errors`, real.length === 0, real.join("; "));
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}`);
process.exit(fail ? 1 : 0);
