// J186 -- on a landscape phone with larger text the reading area must keep its height (the Owner's larger-text audit, QR Lead 20/21).
// At 844x390 and 915x412, root text 16 / 20 / 24 px, Quran Study's Read view for sūrah 2 in each of its three views:
//   ONE Ayah (the plain view): #ayahPanels keeps at least 80px (#2128's floor min(6rem, 22vh); it was 0px at 24px before);
//   Read on and Mushaf: the page area (#pageViewContainer) keeps at least 150px (measured 165-250px; #ayahPanels is hidden there, so its 0 is not a squeeze).
// A tall header/foot may make the PAGE scroll (that is allowed: the āyah is reached by scrolling); it must never squeeze the reading area to nothing.
// Each view has a POSITIVE CONTROL (the body class / tick that says which view is showing).
// Mutation (rewrites the SERVED page by route, every occurrence; "mutation text not found" if none):
//   --mutate=nofloor   the ONE Ayah floor rule is removed -> the 24px (and 20px) plain checks fail
// Run from the repository root with serve.js on :8080.
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUT = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUT && MUT !== "nofloor") throw new Error("unknown mutation " + MUT);
let pass = 0, fail = 0, mutHits = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const FLOOR = "body.read-sideways.one-ayah-plain #ayahPanels { min-height: min(6rem, 22vh); }";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const [w, h] of [[844, 390], [915, 412]]) for (const mode of ["plain", "readon", "mushaf"]) {
  const ctx = await newContext(browser, { appLang: "en", banner: false, viewport: { width: w, height: h }, extraSeedJs: "window.__stubApplyBatches = true;" });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUT) await ctx.route("**/app/quranrevival.html*", async (r) => {
    let s = fs.readFileSync("app/quranrevival.html", "utf8");
    if (s.includes(FLOOR)) mutHits++;
    await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: s.split(FLOOR).join("") });
  });
  const { page: P } = await openPage(ctx, "/app/quranrevival.html");
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(600);
  await P.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('#readView [data-word-occurrence^="quran-word-occurrence:v1:2:"]'), null, { timeout: 20000 });
  if (mode === "readon") { await P.evaluate(() => document.getElementById("readOnCheck").click()); await P.waitForTimeout(800); }
  if (mode === "mushaf") { await P.evaluate(() => document.getElementById("mushafToggle").click()); await P.waitForTimeout(1200); }
  for (const px of [16, 20, 24]) {
    const tag = `[${w}x${h} ${mode} ${px}px]`;
    await P.evaluate((px) => { document.documentElement.style.fontSize = px + "px"; }, px);
    await P.waitForTimeout(500);
    const r = await P.evaluate(() => {
      const hh = (id) => Math.round(document.getElementById(id)?.getBoundingClientRect().height ?? -1);
      return { panels: hh("ayahPanels"), page: hh("pageViewContainer"), plain: document.body.classList.contains("one-ayah-plain"), readOn: !!document.getElementById("readOnCheck")?.checked, mushaf: !!document.getElementById("mushafToggle")?.checked };
    });
    if (px === 16) check(`${tag} POSITIVE CONTROL: the view showing is ${mode}`, mode === "plain" ? r.plain && !r.readOn && !r.mushaf : mode === "readon" ? !r.plain && r.readOn : !r.plain && r.mushaf, JSON.stringify(r));
    if (mode === "plain") check(`${tag} the āyah area (#ayahPanels) keeps at least 80px`, r.panels >= 80, JSON.stringify(r));
    else check(`${tag} the page area (#pageViewContainer) keeps at least 150px`, r.page >= 150, JSON.stringify(r));
  }
  await ctx.close();
}
await browser.close();
if (MUT && !mutHits) { console.log("FAIL mutation text not found"); process.exit(1); }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
