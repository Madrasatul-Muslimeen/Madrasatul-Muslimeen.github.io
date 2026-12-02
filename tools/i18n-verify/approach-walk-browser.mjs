// The Approach Walk on the real page (the Owner, 3 Dec 2026, "build the full step-by-step walk"): tapping an Approach on the wheel walks it on the unit on screen:
// question, ways, check, record. Run from the repository root with a Range-capable dev server (QR_BASE), e.g. QR_BASE=http://localhost:8081.
// The fixture's Approach ids are not the live ones ("memorise" is its Hifz), so the page is given the walk module with "memorise" answering as approach_02; everything else is real.
//   node tools/i18n-verify/approach-walk-browser.mjs [--mutate=NAME]
//   --mutate=nohook     the wheel slice no longer opens the walk                       -> A FAILS
//   --mutate=nocover    the Hifz "cover the text" step shows the text                   -> C FAILS
//   --mutate=norecord   the stage buttons record nothing                                -> E FAILS
//   --mutate=noleave    ✕ does not go back to where the reader came from               -> F FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const PG = "app/quranrevival.html", MODF = "app/js/approach-walk.js";
const MUT = {
  nohook: [PG, 'if (walkFor(key)) { openApproachWalk(key,', 'if (false) { openApproachWalk(key,'],
  nocover: [PG, 'const covers = !!way?.coversText && w.covered;', 'const covers = false;'],
  norecord: [PG, 'const ok = await takeApproachForCurrentUnit(w.approachId, stageBtn.dataset.awStage).catch(() => false);', 'const ok = true;'],
  noleave: [PG, 'if (act === "leave") { const { back } = w; closeApproachWalk(); back?.(); return; }', 'if (act === "leave") { closeApproachWalk(); return; }'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const fixtureAlias = (src) => { const a = "export function walkFor(approachId) {"; if (src.split(a).length !== 2) throw new Error("alias anchor"); return src.replace(a, `${a}\n  if (approachId === "memorise") approachId = "approach_02";`); };
for (const [lang, width] of [["en", 390], ["en", 1280], ["bn", 390]]) {
  const tag = `[${lang} ${width}]`;
  const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width, height: 860 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.route(`**/${MODF}*`, (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: fixtureAlias(fs.readFileSync(MODF, "utf8")) }));
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html; charset=utf-8" : "application/javascript", body: src.split(a).join(b) }); }); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'));
  await page.waitForTimeout(800);
  const walk = () => page.evaluate(() => {
    const h = document.getElementById("approachWalkHost"), sh = h?.querySelector(".aw-sheet"), r = sh?.getBoundingClientRect();
    const btns = [...(h?.querySelectorAll("button") ?? [])].filter((b) => b.getBoundingClientRect().height > 0);
    return { open: !!sh && r.height > 0, text: sh?.innerText ?? "", covered: !!h?.querySelector(".aw-ar.aw-covered"), hasAr: !!h?.querySelector(".aw-ar"), inside: !!r && r.left >= -1 && r.right <= innerWidth + 1, scrollX: document.documentElement.scrollWidth > innerWidth + 1, minBtn: btns.length ? Math.min(...btns.map((b) => b.getBoundingClientRect().height)) : 0, stages: h?.querySelectorAll("[data-aw-stage]").length ?? 0, saved: !!h?.querySelector("[data-aw-saved]"), dots: h?.querySelectorAll(".aw-dots i.on").length ?? 0 };
  });
  const press = async (sel) => { await page.evaluate((s) => document.querySelector(`#approachWalkHost ${s}`)?.click(), sel); await page.waitForTimeout(150); };
  await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await page.waitForTimeout(500);
  let s = await walk();
  check(`A ${tag}: tapping a wheel slice opens the walk on its QUESTION, with the unit and its Arabic`, s.open && s.hasAr && (lang === "en" ? /Can I say this āyah from memory/.test(s.text) : /মুখস্থ/.test(s.text)) && s.dots === 1, JSON.stringify(s).slice(0, 300));
  check(`A ${tag}: the sheet fits the screen (no sideways scroll) and every button is finger-sized (44px)`, s.inside && !s.scrollX && s.minBtn >= 44, JSON.stringify({ inside: s.inside, scrollX: s.scrollX, minBtn: s.minBtn }));
  await press('[data-aw="next"]'); s = await walk();
  check(`B ${tag}: Next shows the first WAY, the progress moves on`, s.dots === 2 && (lang === "en" ? /Repeat it aloud in a loop/.test(s.text) : /লুপ/.test(s.text)), JSON.stringify(s).slice(0, 200));
  await press('[data-aw="next"]'); s = await walk();
  check(`C ${tag}: Hifz's second way COVERS the text, and a tap on it uncovers`, s.covered, JSON.stringify(s).slice(0, 160));
  await press('[data-aw="uncover"]'); s = await walk();
  check(`C ${tag}: ...tapping the text uncovers it`, !s.covered && s.hasAr);
  await press('[data-aw="next"]'); await press('[data-aw="next"]'); s = await walk();
  check(`D ${tag}: after the ways comes the CHECK, answered Yes / Not yet`, s.dots === 5 && (lang === "en" ? /start to finish without a mistake/.test(s.text) : /ভুল ছাড়া/.test(s.text)), JSON.stringify(s).slice(0, 200));
  await press('[data-aw="notyet"]'); s = await walk();
  check(`D ${tag}: "Not yet" goes back to the question`, s.dots === 1);
  await press('[data-aw="skip"]'); s = await walk();
  check(`E ${tag}: "Skip to record" goes straight to the stage buttons (at least four stages)`, s.stages >= 4 && s.dots === 6, JSON.stringify(s).slice(0, 200));
  const w0 = await page.evaluate(() => (window.__stubWriteData || []).length);
  await page.evaluate(() => document.querySelectorAll("#approachWalkHost [data-aw-stage]")[1]?.click()); await page.waitForTimeout(900);
  s = await walk();
  const writes = await page.evaluate((w0) => (window.__stubWriteData || []).slice(w0).map((x) => JSON.stringify(x.data || {})), w0);
  check(`E ${tag}: choosing a stage SAVES it for this Approach and unit, and says "Saved as"`, s.saved && writes.some((x) => /memorise/.test(x)), JSON.stringify({ saved: s.saved, writes: writes.map((x) => x.slice(0, 120)) }));
  await press('[data-aw="another"]'); s = await walk();
  check(`F ${tag}: "Another Approach" goes back to the wheel (the way back), the walk is gone`, !s.open && (await page.evaluate(() => !!document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'))));
  await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true }))); await page.waitForTimeout(400);
  // the wheel stays drawn behind the sheet, so "the wheel is there" proves nothing: mark a slice, and the way back (openApproachWheel) redraws the wheel, which removes the mark
  await page.evaluate(() => { document.querySelector("#wheelContainer .wheel-seg")?.setAttribute("data-probe", "1"); });
  await press('[data-aw="leave"]'); s = await walk();
  const redrawn = await page.evaluate(() => !document.querySelector("#wheelContainer [data-probe]"));
  check(`F ${tag}: ✕ leaves the walk and takes the way back (the wheel is opened again), exactly where the reader came from`, !s.open && redrawn, JSON.stringify({ open: s.open, redrawn }));
  await ctx.close();
}
await browser.close();
console.log(`\n==== Approach Walk in the page (3 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
