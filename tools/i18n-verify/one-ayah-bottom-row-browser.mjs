// J193 (the Owner, 26 Dec 2026): the ONE Ayah view repeats its "ONE AYAH View | Surah - Ayah | ‹ ›" row at the bottom, after the note.
// Run from the repository root with serve.js on :8080. Every mutation must make the suite exit 1:
//   norow     the row is never shown                 -> "the bottom row is shown" fails
//   nomirror  the row is not kept up to date         -> "the bottom title follows the āyah" fails
//   noclick   the bottom ‹ › do nothing              -> "the bottom › goes to the next āyah" fails
//   readon    the row is shown outside ONE Ayah view -> "Read on: no bottom row" fails
//   nodisable the bottom ‹ › are never greyed         -> "the first āyah: the bottom ‹ is greyed like the top one" fails
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const HTML = "app/quranrevival.html";
const MUT = {
  norow: ['<div class="row" id="singleAyahBottomRow">', '<div class="row" id="singleAyahBottomRow" style="display:none!important">'],
  nomirror: ["    mirrorOavRow();\n    // A step", "    // A step"],
  noclick: ["const stepFromBottom = (btn) => { btn.click();", "const stepFromBottom = (btn) => { void btn;"],
  nodisable: ["      oavPrevBottom.disabled = oavPrevBtn.disabled; oavNextBottom.disabled = oavNextBtn.disabled;\n", ""],
  readon: [".oav-label, .oav-nav, #oneAyahFoot, #singleAyahBottomRow { display: none; }", ".oav-label, .oav-nav, #oneAyahFoot { display: none; }"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [w, h] of [[412, 860], [1280, 800]]) {
  console.log(`${w}x${h}`);
  const ctx = await newContext(browser, { viewport: { width: w, height: h }, banner: false });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [a, b] = MUT[MUTATE];
    const src = fs.readFileSync(HTML, "utf8");
    if (!src.includes(a)) throw new Error(`mutation text not found: ${MUTATE}`);
    // nomirror leaves only the observer, which fires on later changes: cut the observer too.
    const body = MUTATE === "nomirror" ? src.split(a).join(b).split("new MutationObserver(mirrorOavRow).observe(oavTopRow,").join("void (oavTopRow,") : src.split(a).join(b);
    await ctx.route(`**/${HTML}*`, (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body }));
  }
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => { if (!document.getElementById("tabReadBtn").getBoundingClientRect().width) document.getElementById("tabStudyBtn").click(); });
  await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById("tabReadBtn").click());
  await page.waitForTimeout(1200);
  const set = (id, v) => page.evaluate(([i, val]) => { const s = document.getElementById(i); s.value = val; s.dispatchEvent(new Event("change", { bubbles: true })); }, [id, v]);
  await set("surahSelect", "6"); await page.waitForTimeout(1500);
  await set("unitTypeSelect", "ayah"); await page.waitForTimeout(500);
  await set("ayahSelect", "6"); await page.waitForTimeout(800);
  const state = () => page.evaluate(() => {
    const row = document.getElementById("singleAyahBottomRow"), foot = document.getElementById("oneAyahFoot");
    const title = row.querySelector(".oav-title");
    return {
      shown: row.getClientRects().length > 0, title: title.textContent, top: document.getElementById("ayahPosition").textContent,
      afterFoot: !!(foot.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING),
      label: row.querySelector(".oav-label").textContent.trim(),
    };
  });
  let s = await state();
  check("the bottom row is shown, after the note, with its label", s.shown && s.afterFoot && /ONE AYAH/i.test(s.label), JSON.stringify(s));
  check("the bottom title follows the āyah", s.title === s.top && /6/.test(s.title), JSON.stringify(s));
  const reach = await page.evaluate(() => { const b = document.getElementById("oavNextBtnBottom"); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { hit: e === b, w: r.width, h: r.height }; });
  check("the bottom › can be reached and is 40px or more", reach.hit && reach.w >= 40 && reach.h >= 40, JSON.stringify(reach));
  await page.evaluate(() => document.getElementById("oavNextBtnBottom").click()); await page.waitForTimeout(800);
  s = await state();
  check("the bottom › goes to the next āyah", /7/.test(s.top) && s.title === s.top, JSON.stringify(s));
  await page.evaluate(() => document.getElementById("oavPrevBtnBottom").click()); await page.waitForTimeout(800);
  s = await state();
  check("the bottom ‹ goes back", /6/.test(s.top) && s.title === s.top, JSON.stringify(s));
  const ends = () => page.evaluate(() => Object.fromEntries(["oavPrevBtn", "oavNextBtn", "oavPrevBtnBottom", "oavNextBtnBottom"].map((i) => [i, document.getElementById(i).disabled])));
  await set("ayahSelect", "1"); await page.waitForTimeout(800);
  let e = await ends();
  check("the first āyah: the bottom ‹ is greyed like the top one, › is not", e.oavPrevBtn && e.oavPrevBtnBottom && !e.oavNextBtn && !e.oavNextBtnBottom, JSON.stringify(e));
  await set("ayahSelect", "165"); await page.waitForTimeout(800);
  e = await ends();
  check("the last āyah: the bottom › is greyed like the top one, ‹ is not", e.oavNextBtn && e.oavNextBtnBottom && !e.oavPrevBtn && !e.oavPrevBtnBottom, JSON.stringify(e));
  await set("ayahSelect", "6"); await page.waitForTimeout(800);
  await page.evaluate(() => document.getElementById("readOnCheck").click()); await page.waitForTimeout(1500);
  s = await state();
  check("Read on: no bottom row", !s.shown, JSON.stringify(s));
  check("no page errors", errors.length === 0, errors[0] || "");
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
