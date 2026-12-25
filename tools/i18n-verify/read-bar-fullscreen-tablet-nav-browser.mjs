// PCF MSA J149 (the Owner, 19 Dec 2026, the full screen ⤢ on a tablet, ONE Ayah view): "Try placing NAV buttons in the marked space" -- the empty
// space on the full-screen bar between 📍 and Read on. From 600 to 1024px the bare full-screen bar keeps ⏮ ⏭ ▶ ■ there, 40px, the bar still ONE row;
// phones, computers, Read on and the bar outside the full screen are as before.
// Run from the repository root with serve.js on :8080 (or QR_BASE=...):  node tools/i18n-verify/read-bar-fullscreen-tablet-nav-browser.mjs [--mutate=NAME]
//   nonav      the tablet rule is gone                         -> "⏮ ⏭ ▶ ■ are on the full-screen bar"
//   bigrule    the bare-bar rule hides the four again           -> "⏮ ⏭ ▶ ■ are on the full-screen bar"
//   phones     the rule reaches phones too                      -> "[en 390 full screen] ⏮ ⏭ ▶ ■ stay hidden, as before"
//   everyview  the rule also reaches Read on                    -> "[Read on full screen] ⏮ ⏭ stay hidden; ▶ ■ show (J164)"
//   noplay     only ⏮ ⏭ come back                                -> "⏮ ⏭ ▶ ■ are on the full-screen bar"
//   onechoice  a reader's own "hide Prev/Next" choice alone brings them back -> "a reader's own hide choice still hides ⏮ ⏭"
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const HTML = "app/quranrevival.html";
const MUT = {
  nonav: ["body.one-ayah-plain.immersive-read.fs-hide-readbar.fs-hide-transport #readBar :is(#prevUnitBtn, #nextUnitBtn, #readPlayBtn, #readStopBtn) { display: inline-flex; }", "body.one-ayah-plain.immersive-read.fs-hide-readbar.fs-hide-transport #readBar :is(#prevUnitBtn, #nextUnitBtn, #readPlayBtn, #readStopBtn) { }"],
  bigrule: [":not(#prevUnitBtn):not(#nextUnitBtn):not(#readPlayBtn):not(#readStopBtn) { display: none; }", " { display: none; }"],
  phones: ["@media (min-width: 600px) and (max-width: 1024px) {\n    body.one-ayah-plain.immersive-read", "@media (min-width: 300px) and (max-width: 1024px) {\n    body.one-ayah-plain.immersive-read"],
  everyview: ["body.one-ayah-plain.immersive-read.fs-hide-readbar.fs-hide-transport #readBar :is(#prevUnitBtn, #nextUnitBtn, #readPlayBtn, #readStopBtn) { display: inline-flex; }", "body.immersive-read.fs-hide-readbar.fs-hide-transport #readBar :is(#prevUnitBtn, #nextUnitBtn, #readPlayBtn, #readStopBtn) { display: inline-flex; }"],
  noplay: ["body.one-ayah-plain.immersive-read.fs-hide-readbar.fs-hide-transport #readBar :is(#prevUnitBtn, #nextUnitBtn, #readPlayBtn, #readStopBtn) { display: inline-flex; }", "body.one-ayah-plain.immersive-read.fs-hide-readbar.fs-hide-transport #readBar :is(#prevUnitBtn, #nextUnitBtn) { display: inline-flex; }"],
  onechoice: ["body.one-ayah-plain.immersive-read.fs-hide-readbar.fs-hide-transport #readBar :is(#prevUnitBtn, #nextUnitBtn, #readPlayBtn, #readStopBtn) { display: inline-flex; }", "body.one-ayah-plain.immersive-read.fs-hide-readbar #readBar :is(#prevUnitBtn, #nextUnitBtn, #readPlayBtn, #readStopBtn) { display: inline-flex; }"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 400)}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function start(lang, width, readOn = false) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.route("**/gtaf_bangla_timestamps.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  if (MUTATE) {
    const [a, b] = MUT[MUTATE]; const src = fs.readFileSync(HTML, "utf8");
    if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
    await ctx.route("**/app/quranrevival.html*", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.split(a).join(b) }));
  }
  const opened = await openPage(ctx, "/app/quranrevival.html"); const { page } = opened;
  const errors = Array.isArray(opened.errors) ? opened.errors : []; if (!Array.isArray(opened.errors)) page.on("pageerror", (e) => errors.push(String(e))); // keep errors from the load too (Codex P2 on #2043)
  if (!(await page.evaluate(() => (document.getElementById("tabReadBtn")?.getBoundingClientRect().width ?? 0) > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(1400);
  if (readOn) { await page.evaluate(() => { const c = document.getElementById("readOnCheck"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); }); await page.waitForTimeout(1200); }
  // ⤢ steps through the full-screen states: the first keeps the bar's nav, the second is the BARE bar of the Owner's screenshot
  for (let i = 0; i < 2; i++) { await page.click("#hideChromeBtn"); await page.waitForTimeout(800); }
  return { ctx, page, errors };
}
const NAV = ["prevUnitBtn", "nextUnitBtn", "readPlayBtn", "readStopBtn"];
const bar = (page) => page.evaluate((NAV) => {
  const b = document.getElementById("readBar"), box = (e) => { const r = e?.getBoundingClientRect(); return r && r.width > 0 && r.height > 0 ? r : null; };
  const btns = [...b.querySelectorAll("button, label#readOnSwitch")].filter((e) => box(e) && !e.closest(".bar-palette, .quick-menu"));
  const nav = NAV.map((id) => box(document.getElementById(id)));
  return { bare: ["immersive-read", "fs-hide-readbar", "fs-hide-transport"].every((c) => document.body.classList.contains(c)), plain: document.body.classList.contains("one-ayah-plain"),
    nav: nav.map((r) => (r ? `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.left)}` : null)), navAll: nav.every(Boolean), navNone: nav.every((r) => !r),
    navSize: nav.every((r) => r && r.width >= 40 && r.height >= 40), rows: new Set(btns.map((e) => Math.round(e.getBoundingClientRect().top / 4))).size,
    afterLeft: Math.max(...["readLocBtn", "readNavBackBtn", "readNavHomeBtn", "readHomeBtn", "readListBtn"].map((id) => box(document.getElementById(id))?.right ?? 0)),
    readOnLeft: box(document.getElementById("readOnSwitch"))?.left ?? Infinity, navLeft: Math.min(...nav.filter(Boolean).map((r) => r.left)), navRight: Math.max(...nav.filter(Boolean).map((r) => r.right)),
    out: btns.filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.id), ids: btns.map((e) => e.id || e.className.split(" ")[0]).join(" ") };
}, NAV);
for (const [lang, width] of [["en", 600], ["en", 700], ["en", 768], ["en", 800], ["en", 1024], ["bn", 600], ["bn", 800]]) {
  const tag = `[${lang} ${width} full screen]`;
  let o;
  try {
    o = await start(lang, width); const { page } = o;
    const g = await bar(page);
    check(`${tag} the ONE Ayah view's bare full-screen bar is on`, g.bare && g.plain, JSON.stringify(g));
    check(`${tag} ⏮ ⏭ ▶ ■ are on the full-screen bar`, g.navAll, JSON.stringify(g.nav));
    check(`${tag} they are 40px finger targets`, g.navSize, JSON.stringify(g.nav));
    check(`${tag} they sit in the space after 📍 / ← and before Read on`, g.navLeft >= g.afterLeft - 0.5 && g.navRight <= g.readOnLeft + 0.5, JSON.stringify({ afterLeft: g.afterLeft, navLeft: g.navLeft, navRight: g.navRight, readOn: g.readOnLeft }));
    check(`${tag} the bar is one row`, g.rows === 1, g.ids);
    check(`${tag} nothing runs off the screen`, g.out.length === 0, g.out.join());
    const label = () => page.evaluate(() => document.getElementById("readUnitChip")?.textContent.trim() + "|" + (document.getElementById("readAyahSelect")?.value ?? ""));
    const before = await label();
    await page.click("#nextUnitBtn"); await page.waitForTimeout(900);
    const after = await label();
    check(`${tag} ⏭ moves to the next āyah, still in the full screen`, after !== before && (await bar(page)).bare, JSON.stringify([before, after]));
    check(`${tag} no page errors`, o.errors.length === 0, o.errors.join(" | "));
  } catch (err) { check(`${tag} the run finished`, false, String(err)); }
  await o?.ctx.close();
}
// As before: phones and the computer hide them in the bare full screen. Read on on a tablet: PCF MSA J164 (the Owner, 24 Dec 2026) now keeps
// ▶ ■ there (read-on-fullscreen-play-browser.mjs), so its check is updated in place: ⏮ ⏭ stay hidden, ▶ ■ show.
for (const [lang, width, readOn, name] of [["en", 390, false, "en 390 full screen"], ["en", 560, false, "en 560 full screen"], ["en", 1280, false, "en 1280 full screen"], ["en", 800, true, "Read on full screen"]]) {
  let o;
  try {
    o = await start(lang, width, readOn); const g = await bar(o.page);
    if (readOn) check(`[${name}] ⏮ ⏭ stay hidden; ▶ ■ show (J164)`, g.bare && !g.nav[0] && !g.nav[1] && !!g.nav[2] && !!g.nav[3], JSON.stringify(g));
    else check(`[${name}] ⏮ ⏭ ▶ ■ stay hidden, as before`, g.bare && g.navNone, JSON.stringify(g));
  } catch (err) { check(`[${name}] the run finished`, false, String(err)); }
  await o?.ctx.close();
}
// Codex P2 on #2043: a reader's own single hide choice (Pickers, Prev and Next only) is not overridden by the tablet rule.
{
  let o;
  try {
    o = await start("en", 800, false); const { page } = o;
    const v = await page.evaluate(() => { document.body.classList.add("fs-hide-readbar"); document.body.classList.remove("fs-hide-transport"); const w = (id) => document.getElementById(id)?.getBoundingClientRect().width ?? 0; return { prev: w("prevUnitBtn"), next: w("nextUnitBtn"), plain: document.body.classList.contains("one-ayah-plain"), fs: document.body.classList.contains("immersive-read") }; });
    check("[en 800 one hide choice] a reader's own hide choice still hides ⏮ ⏭", v.plain && v.fs && v.prev === 0 && v.next === 0, JSON.stringify(v));
  } catch (err) { check("[one hide choice] the run finished", false, String(err)); }
  await o?.ctx.close();
}
await browser.close();
console.log(`\n==== Full-screen tablet nav (J149): ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
