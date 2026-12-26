// Larger-text audit (J191): Know Your Status at root font 24px on a phone. The title was squeezed between
// Back, the unit button and x (one letter to a line at 320px, words cut in two at 390px), x ran off the screen,
// the list ran sideways (min-width 14rem = 336px at 24px) and the detail card's Approach pull-down showed a few letters.
// At 16px nothing changes (the card is wider than the 18em query, and 14rem fits).
// Run from the repository root with serve.js on :8080. Every mutation must make the suite exit 1:
//   noquery     the narrow-card header rule is gone          -> "title has its own row", "title words whole" fail
//   minwidth    the list is held at 14rem again              -> "the list does not run sideways" fails (320)
//   nodetail    the detail card's pull-down keeps its row    -> "the Approach pull-down is wide" fails
//   always      the query matches at every width             -> "16px: title between the buttons" fails
import { chromium, newContext, openPage } from "./harness.mjs";
import { SUBJECT_TEMPLATES, MODULE_TEMPLATES, APPROACH_TEMPLATES, TOPIC_TRACKABLE_TEMPLATES } from "../../app/js/catalogue-data.js";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || "").slice(k.length + 3);
const MUTATE = arg("mutate");
const HTML = "app/quranrevival.html";
const MUT = {
  noquery: ["#myStatusCard { container-type: inline-size; }", "#myStatusCard { container-type: normal; }"],
  minwidth: ["min-width: min(14rem, 100%); list-style", "min-width: 14rem; list-style"],
  nodetail: ["#myStatusDetailCard { container-type: inline-size; }", "#myStatusDetailCard { container-type: normal; }"],
  always: ["@container (max-width: 18em) {\n    #myStatusCard", "@container (max-width: 999em) {\n    #myStatusCard"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const YES = "approach_02";
const entry = (unitType, st) => `{ unitType: "${unitType}", subjectId: "quran", trackableId: "${YES}", claimedStatus: "${st}", claimedByPersonId: "p1", confirmedStatus: ${st === "learning" ? "null" : `"${st}"`}, confirmState: "${st === "learning" ? "pending" : "confirmed"}", domainIds: [], notes: "" }`;
const SEED = `
DATA.records.push(
  { _id: TENANT_ID + "__p1__surah_3", tenantId: TENANT_ID, personId: "p1", chunkKey: "surah_3", entries: { "surah:3::${YES}": ${entry("surah", "achieved")} } },
  { _id: TENANT_ID + "__p1__surah_112", tenantId: TENANT_ID, personId: "p1", chunkKey: "surah_112", entries: {
    "ayah:112:1::${YES}": ${entry("ayah", "learning")}, "ayah:112:2::${YES}": ${entry("ayah", "learning")},
    "ayah:112:3::${YES}": ${entry("ayah", "learning")}, "ayah:112:4::${YES}": ${entry("ayah", "learning")} } },
  { _id: TENANT_ID + "__p1__subject_quran", tenantId: TENANT_ID, personId: "p1", chunkKey: "subject_quran", entries: { "juz:1::${YES}": ${entry("juz", "achieved")} } }
);`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function start(lang, width, size) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: width >= 768 ? 900 : 760 },
    seedTemplates: { SUBJECT_TEMPLATES, MODULE_TEMPLATES, APPROACH_TEMPLATES, TOPIC_TRACKABLE_TEMPLATES }, extraSeedJs: SEED });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.addInitScript((size) => { try { localStorage.setItem("kysWheelUnit", "all"); } catch { /* none */ }
    if (size !== 16) document.addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = `html{font-size:${size}px!important}`; document.head.append(s); }); }, size);
  if (MUTATE) {
    const [a, b] = MUT[MUTATE];
    const src = fs.readFileSync(HTML, "utf8");
    if (!src.includes(a)) throw new Error(`mutation text not found: ${MUTATE}`);
    await ctx.route(`**/${HTML}*`, (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) }));
  }
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForTimeout(700);
  await page.evaluate(() => { const b = ["myStatusBtn", "myStatusWideBtn"].map((id) => document.getElementById(id)).find((e) => e && e.getBoundingClientRect().width > 0); (b ?? document.getElementById("myStatusWideBtn"))?.click(); });
  await page.waitForFunction(() => document.querySelectorAll("#myStatusBody [data-ms-row]").length > 0, null, { timeout: 15000 });
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
const measure = (page) => page.evaluate(() => {
  const R = (id) => document.getElementById(id).getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const t = document.getElementById("myStatusTitle");
  const split = [];
  const n = t.firstChild, re = /\S+/g; let m;
  while ((m = re.exec(n.textContent))) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); if (new Set([...g.getClientRects()].map((q) => Math.round(q.top))).size > 1) split.push(m[0]); }
  const body = document.getElementById("myStatusBody");
  return {
    split, titleW: Math.round(R("myStatusTitle").width),
    titleBelow: R("myStatusTitle").top >= R("myStatusBackBtn").bottom - 1,
    titleBetween: R("myStatusTitle").left >= R("myStatusBackBtn").right - 1 && R("myStatusTitle").right <= R("myStatusCloseBtn").left + 1,
    inside: ["myStatusBackBtn", "myStatusUnitBtn", "myStatusCloseBtn"].every((id) => R(id).left >= -0.5 && R(id).right <= vw + 0.5),
    sideways: body.scrollWidth - body.clientWidth,
  };
});
for (const lang of ["en", "bn"]) {
  for (const width of [320, 390]) {
    console.log(`${lang} ${width} 24px`);
    const { ctx, page, errors } = await start(lang, width, 24);
    const m = await measure(page);
    check("title has its own row", m.titleBelow && m.titleW > width * 0.6, JSON.stringify(m));
    check("title words whole", m.split.length === 0, JSON.stringify(m.split));
    check("Back, unit button and x are on screen", m.inside, JSON.stringify(m));
    check("the list does not run sideways", m.sideways <= 1, `by ${m.sideways}`);
    await page.click("#myStatusBody [data-my-status-open]");
    await page.waitForSelector("#myStatusDetailApproachSelect", { state: "visible" });
    await page.waitForTimeout(500);
    const d = await page.evaluate(() => { const s = document.getElementById("myStatusDetailApproachSelect").getBoundingClientRect(), x = document.getElementById("myStatusDetailCloseBtn").getBoundingClientRect(), vw = document.documentElement.clientWidth; return { w: Math.round(s.width), in: x.right <= vw + 0.5, vw }; });
    check("the Approach pull-down is wide", d.w > d.vw * 0.7, JSON.stringify(d));
    check("the detail card's x is on screen", d.in);
    check("no page errors", errors.length === 0, errors[0] || "");
    await ctx.close();
  }
  console.log(`${lang} 320 16px`);
  const { ctx, page } = await start(lang, 320, 16);
  const m = await measure(page);
  check("16px: title between the buttons, as before", m.titleBetween && !m.titleBelow, JSON.stringify(m));
  check("16px: the list does not run sideways", m.sideways <= 1, `by ${m.sideways}`);
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
