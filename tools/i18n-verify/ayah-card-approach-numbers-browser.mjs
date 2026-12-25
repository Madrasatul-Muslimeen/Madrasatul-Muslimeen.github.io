// J176 -- the Owner, 25 Dec 2026 (a photo of the Āyah card's Take an Approach list, marks before "Building Foundation /
// Learning Tools" and "Reading (with Tajweed)"): "Approach list in Ayah card. Should show the numbers of both sections
// and approaches." The list now shows the same numbers the landing list does: each section its badge ("S1" / "বি১",
// t("S{n}")) and each Approach its approachNo() ("1." / "১."), from buildCardApproachOptionsHtml.
// At 320/390/800/1280, en and bn, on the Āyah card of 2:255:
//   (a) every section heading in the list starts with S<its number> (Bangla digits in Bangla), 1, 2, 3 … in order;
//   (b) every Approach row starts with its number, 1 … N, in order, with no gap and no repeat, and N = the rows
//       (one running count across the sections, as approachNo() and the landing list number them);
//   (d) the row's name after the number is still the Approach's own name (nothing else lost), and nothing runs past the list;
//   (e) the closed pull-down shows the chosen Approach with its number too.
// Mutations rewrite the SERVED app/quranrevival.html by route (every occurrence; "mutation text not found" if none):
//   MUT=nosec   no section badge        -> "(a) section headings numbered" fails
//   MUT=noapp   no Approach number      -> "(b) Approach rows numbered" fails
//   MUT=pos     numbered by position in its section instead of approachNo() -> "(b) … in order" fails
// Run from the repository root with serve.js on :8080 (QR_BASE=http://localhost:8081 for a second copy).
import { chromium, newContext, openPage } from "./harness.mjs";
// The realistic tenant of catalogue-sections-browser.mjs: 8 OWNED sections, 40 Approaches, some filed by name only
// and three added later (order 38-40) into sections 1, 5 and 8, so a number by position or by `order` is wrong.
import { seedJs } from "./_seed-sections.mjs";
const MUT = process.env.MUT || "";
const MUTS = {
  nosec: [['const label = secName && sec.n != null ? `${t("S{n}", { n: num(sec.n) })} · ${secName}` : secName;', "const label = secName;"]],
  noapp: [['const name = `${no !== "" ? `${num(no)}. ` : ""}${langText(tr.name, getAppLang(), tr.id)}`;', "const name = langText(tr.name, getAppLang(), tr.id);"]],
  pos: [["        const options = sec.items.map((tr) => {\n          const statusId = statusOf(tr.id);\n          const no = approachNo(tr);", "        const options = sec.items.map((tr, ix) => {\n          const statusId = statusOf(tr.id);\n          const no = ix + 1;"]],
};
if (MUT && !MUTS[MUT]) throw new Error(`unknown mutation ${MUT}`);
let pass = 0, fail = 0, mutApplied = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const browser = await chromium.launch();
const BN = "০১২৩৪৫৬৭৮৯";
const toLatin = (s) => s.replace(/[০-৯]/g, (d) => String(BN.indexOf(d)));
async function open(lang, width, height) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height }, extraSeedJs: seedJs() });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUT) await ctx.route("**/app/quranrevival.html*", async (route) => {
    const res = await route.fetch(); let body = await res.text();
    for (const [a, b] of MUTS[MUT]) { const n = body.split(a).length - 1; if (!n) throw new Error(`mutation text not found: ${a}`); body = body.split(a).join(b); mutApplied += n; }
    await route.fulfill({ response: res, body });
  });
  const { page: P } = await openPage(ctx, "/app/quranrevival.html");
  const errors = [];
  P.on("pageerror", (e) => errors.push(e.message));
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(400);
  await P.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge^="2:"]'), null, { timeout: 15000 });
  await P.evaluate(() => { const el = document.getElementById("ayahSelect"); el.value = "255"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="2:255"]'), null, { timeout: 8000 }); await P.waitForTimeout(500);
  return { ctx, P, errors };
}
const openCard = async (P) => {
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await P.evaluate(() => document.querySelector('[data-ayah-num-badge="2:255"]')?.click());
  await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] [data-ayah-sec]"), null, { timeout: 8000 });
  await P.waitForTimeout(900);
};

for (const [width, height] of [[320, 640], [390, 844], [800, 1000], [1280, 900]]) for (const lang of ["en", "bn"]) {
  const tag = `${width} ${lang}`;
  let ctx;
  try {
    const o = await open(lang, width, height); ctx = o.ctx; const { P } = o;
    await openCard(P);
    await P.evaluate(() => { const h = document.querySelector('[data-ayah-sec-head="approach"] [data-ayah-sec-toggle]'); if (h?.getAttribute("aria-expanded") !== "true") h?.click(); });
    await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] [data-approach-list-open]")?.getBoundingClientRect().height > 0, null, { timeout: 8000 });
    await P.evaluate(() => document.querySelector("[data-ayah-sheet] [data-approach-list-open]").click());
    await P.waitForSelector(".gac-list .gac-list-row", { state: "visible" });
    const r = await P.evaluate(() => {
      const list = document.querySelector(".gac-list"), lb = list.getBoundingClientRect();
      const groups = [...list.querySelectorAll(".gac-list-group")].map((g) => g.textContent.trim());
      const rows = [...list.querySelectorAll(".gac-list-row")].map((b) => { const n = b.querySelector(".gac-list-name"), nb = n.getBoundingClientRect(); return { id: b.dataset.approachListPick, text: n.textContent.trim(), inside: nb.left >= lb.left - 0.5 && nb.right <= lb.right + 0.5 && n.scrollWidth <= n.clientWidth + 1 }; });
      return { groups, rows };
    });
    const secNums = r.groups.map((g) => { const m = toLatin(g).match(/^(?:S|বি)(\d+) · /); return m ? Number(m[1]) : null; });
    check(`(a) section headings numbered ${tag}`, r.groups.length > 1 && secNums.every((n) => n != null), JSON.stringify(r.groups.slice(0, 3)));
    check(`(a) section numbers 1, 2, 3 … in order ${tag}`, secNums.every((n, i) => n === i + 1), JSON.stringify(secNums));
    if (lang === "bn") check(`(a) Bangla digits in Bangla ${tag}`, r.groups.every((g) => !/\d/.test(g.replace(/[^0-9০-৯]/g, "")) || /[০-৯]/.test(g)) && !/^S\d/.test(r.groups[0] || ""), JSON.stringify(r.groups[0]));
    const appNums = r.rows.map((x) => { const m = toLatin(x.text).match(/^(\d+)\. (.+)$/); return m ? Number(m[1]) : null; });
    check(`(b) Approach rows numbered ${tag}`, r.rows.length > 5 && appNums.every((n) => n != null), JSON.stringify(r.rows.slice(0, 2).map((x) => x.text)));
    check(`(b) Approach numbers 1 … N in order, no gap, no repeat ${tag}`, appNums.every((n, i) => n === i + 1), JSON.stringify(appNums));
    check(`(d) names kept after the number ${tag}`, r.rows.every((x) => /^[0-9০-৯]+\. \S/.test(x.text)), "");
    check(`(d) every row's text inside the list ${tag}`, r.rows.every((x) => x.inside), JSON.stringify(r.rows.filter((x) => !x.inside).map((x) => x.text).slice(0, 2)));
    // (e) choose the third row; the closed pull-down then shows "3. …".
    const third = r.rows[2];
    await P.evaluate((id) => document.querySelector(`.gac-list [data-approach-list-pick="${id}"]`).click(), third.id);
    await P.waitForFunction(() => !document.querySelector(".gac-list"));
    const shown = await P.evaluate(() => { const s = document.querySelector("[data-ayah-sheet] [data-approach-stage-select]"); return s?.selectedOptions[0]?.textContent.trim() ?? ""; });
    check(`(e) the chosen Approach shows its number ${tag}`, toLatin(shown).startsWith("3. "), JSON.stringify(shown));
    if (process.env.SHOTS) {
      await P.evaluate(() => document.querySelector("[data-ayah-sheet] [data-approach-list-open]").click());
      await P.waitForSelector(".gac-list .gac-list-row", { state: "visible" });
      await P.screenshot({ path: `${process.env.SHOTS}/j176-${width}-${lang}.png` });
    }
  } catch (e) { check(`${tag} ran to the end`, false, String(e.message).split("\n")[0]); }
  await ctx?.close();
}
await browser.close();
if (MUT) { console.log(`mutation ${MUT}: ${mutApplied} replacement(s) served`); if (!mutApplied) { console.log("  FAIL  mutation text not found"); fail++; } }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
