// J196 (4): the weekly and monthly attempt report, opened from "Your last reads". Run from the repository root, serve.js on :8080.
import { chromium, newContext, openPage } from "./harness.mjs";
let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name}${detail ? `\n        ${detail}` : ""}`); }
}
const SHOT = process.env.SHOTS || "";
// three Approach attempts and two word attempts today; one attempt from long ago (not this week or month)
const SEED = `
const now = new Date().toISOString(), old = "2020-01-05T10:00:00.000Z";
DATA.records = DATA.records.filter((r) => !/__p1__surah_2$/.test(r._id));
DATA.records.push({ _id: TENANT_ID + "__p1__surah_2", tenantId: TENANT_ID, personId: "p1", entries: {}, attempts: {
  "ayah:2:5::memorise": [{ at: now, how: "again" }, { at: now, how: "learning" }, { at: old, how: "again" }],
  "qword:2:5:1::learning": [{ at: now, how: "learning" }, { at: now, how: "again" }],
} });
DATA.records.push({ _id: TENANT_ID + "__p1__subject_quran", tenantId: TENANT_ID, personId: "p1", entries: {}, attempts: { "juz:1::memorise": [{ at: now, how: "again" }] } });
`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const lang of ["en", "bn"]) for (const [width, height] of [[320, 700], [390, 844], [1280, 900]]) {
  const tag = `${lang}/${width}`;
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height }, extraSeedJs: SEED });
  await ctx.route("**/archive.org/**", (x) => x.abort());
  const { page: P, errors } = await openPage(ctx, "/app/quranrevival.html");
  await P.waitForTimeout(2000);
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  const recordsReads = () => P.evaluate(() => (window.__fsLog || []).filter((r) => r.col === "records").length);
  await P.evaluate(() => document.getElementById("readContentsBtn").click());
  await P.waitForTimeout(500);
  await P.click("#readContentsLastBtn");
  const n0 = await recordsReads();
  check(`${tag}: "Your last reads" has the report button`, await P.evaluate(() => !!document.querySelector("#readContentsRecent [data-report-open]")));
  await P.click("#readContentsRecent [data-report-open]");
  await P.waitForSelector("#readContentsRecent table.rc-report", { timeout: 8000 }).catch(() => {});
  const read = () => P.evaluate(() => {
    const box = document.getElementById("readContentsRecent"), rows = [...box.querySelectorAll("tbody tr")].map((r) => [...r.children].map((c) => c.textContent));
    const card = document.getElementById("readContentsCard");
    return { rows, head: [...box.querySelectorAll("thead th")].map((c) => c.textContent), side: card.scrollWidth - card.clientWidth,
      small: Math.min(...[...box.querySelectorAll("button")].map((b) => b.getBoundingClientRect().height)) };
  });
  const w = await read();
  const digits = (s) => String(s).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));
  const total = w.rows.at(-1)?.map(digits).join("|") ?? "";
  check(`${tag}: it reads the records only when opened`, (await recordsReads()) > n0, `${n0} -> ${await recordsReads()}`);
  check(`${tag}: a week is seven rows and a Total of 3 Approaches, 2 words`, w.rows.length === 8 && /\|3\|2$/.test(total), `${w.rows.length} ${total}`);
  check(`${tag}: three columns named`, w.head.length === 3, w.head.join());
  if (SHOT && width !== 320) await (await P.$("#readContentsCard")).screenshot({ path: `${SHOT}/report-${lang}-${width}.png` });
  await P.click('#readContentsRecent [data-report-period="month"]');
  const m = await read();
  const mt = m.rows.at(-1)?.map(digits).join("|") ?? "";
  check(`${tag}: This month shows its weeks and the same totals`, m.rows.length >= 5 && m.rows.length <= 6 && /\|3\|2$/.test(mt), `${m.rows.length} ${mt}`);
  check(`${tag}: nothing runs sideways and buttons are at least 40px`, m.side <= 1 && m.small >= 39.5, JSON.stringify([m.side, m.small]));
  await P.click("#readContentsRecent [data-report-back]");
  check(`${tag}: ← goes back to Your last reads`, await P.evaluate(() => !!document.querySelector("#readContentsRecent [data-report-open]") && !document.querySelector("#readContentsRecent table")));
  check(`${tag}: no page errors`, errors.filter((e) => !/net::|archive\.org|ERR_CERT/i.test(e)).length === 0, errors.slice(0, 2).join(" | "));
  await ctx.close();
}
await browser.close();
console.log(`\n==== Attempt report (J196), browser: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
