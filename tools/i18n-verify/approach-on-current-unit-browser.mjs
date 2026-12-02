// The Owner, 2 Dec 2026, answering the Approach questions: "Take it on the unit already on screen n let user change it. First few times." Taking an Approach goes
// straight on the unit on screen (no asking), a note names the unit with a Change button for the first 7 times on a device, and Change opens Choose a Unit.
// (Replaces approach-asks-unit-browser.mjs, whose "asks first" rule the Owner's answer retired; kept under a new name rather than deleted.) Real page, repo root, dev server :8080.
//   node tools/i18n-verify/approach-on-current-unit-browser.mjs [--mutate=NAME]
//   --mutate=nonote    no note is ever shown                              -> "names the unit" FAILS
//   --mutate=always    the note is shown every time                       -> "only the first few" FAILS
//   --mutate=nochange  the Change button does nothing                     -> "Change opens" FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const F = "app/quranrevival.html";
const MUT = {
  nonote: [F, "          if (!label) return;\n          const note", "          return;\n          const note"],
  always: [F, "if (approachNoteCount(true) >= APPROACH_NOTE_TIMES) return;", "if (approachNoteCount(true) >= 1e9) return;"],
  nochange: [F, 'chg.addEventListener("click", () => { note.remove(); setPanel("unit"); });', 'chg.addEventListener("click", () => { note.remove(); });'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const width of [390, 1280]) {
  const tag = `[${width}]`;
  const ctx = await newContext(browser, { banner: false, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/html", body: src.replace(a, b) }); }); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForTimeout(1800);
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  const st = () => page.evaluate(() => ({
    unitOpen: !document.getElementById("wbPanelUnit")?.hidden,
    note: (() => { const h = document.getElementById("wbApproachUnitNote"); return h && h.getBoundingClientRect().height > 0 ? h.textContent : null; })(),
    veiled: document.getElementById("wheelStageWrap")?.classList.contains("wheel-veiled"),
  }));
  await page.click("#wbApproach"); await page.waitForTimeout(700);
  let s = await st();
  check(`${tag} Take an Approach goes straight on (no asking; Choose a Unit stays closed)`, !s.unitOpen && !s.veiled, JSON.stringify(s));
  check(`${tag} a note names the unit it is taken on`, !!s.note && /\S/.test(s.note) && /Change unit/.test(s.note), JSON.stringify(s));
  await page.click("#wbApproachChangeUnit"); await page.waitForTimeout(500);
  s = await st();
  check(`${tag} Change opens Choose a Unit (and the note goes)`, s.unitOpen && !s.note, JSON.stringify(s));
  for (let i = 0; i < 6; i++) { await page.click("#wbApproach"); await page.waitForTimeout(400); } // taps 2 to 7: the note still shows on the seventh
  s = await st();
  check(`${tag} the note still shows on the 7th tap (first few times = 7, the Owner, 3 Dec 2026)`, !!s.note, JSON.stringify(s));
  await page.click("#wbApproach"); await page.waitForTimeout(400); // tap 8
  s = await st();
  check(`${tag} only the first 7 times: the eighth tap shows no note`, !s.note && !s.unitOpen, JSON.stringify(s));
  await ctx.close();
}
await browser.close();
console.log(`\n==== Approach on the unit on screen (2 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
