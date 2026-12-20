// MSA · QR PCF J154 (the MSA Architect, from two Codex points on release PR #2046 / #2037), app/js/stumble-page.js:
//   (1) a sūrah whose āyāt failed to load once was cached as empty and never tried again that session. Now the page says so in words
//       ("Couldn't load this unit's text just now.") with a Try again button (>= 40px), and Try again fetches afresh.
//       The allow, one fact changed (the fetch succeeds): the āyah's Arabic shows straight away, no Try again.
//   (2) switching Owner review on left a draft āyah on "No lesson for this āyah yet" although it now has a lesson. Now the āyah on screen is
//       chosen again under the new setting. The pair: with review still off, the same draft āyah shows "No lesson" (one fact: the switch).
// Run from the repo root, serve.js on :8080 (or QR_BASE). --mutate=NAME must FAIL by name:
//   cachefail   a failure is cached as an empty sūrah again           -> (1)
//   norechoose  switching review only redraws                          -> (2)
import { chromium, newContext, BASE } from "./harness.mjs";
import fs from "node:fs";
const JS = "app/js/stumble-page.js";
const MUT = {
  cachefail: [JS, ".catch(() => { failedSurahs.add(surah); render(); });", ".catch(() => { otherSurahs.set(surah, { ayahs: [], failed: true }); render(); });"],
  norechoose: [JS, "      if (S.other) { chooseAyah(S.other.surah, S.other.ayah); return; }\n", ""],
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); } };
const surahReal = JSON.parse(fs.readFileSync("data/stumble/surah-001.json", "utf8"));
const surahBefore = JSON.stringify({ ...surahReal, ayat: surahReal.ayat.map((a) => ({ ...a, status: [2, 5].includes(a.ayah) ? "live" : "draft" })) });
const T = { en: { fail: "Couldn't load this unit's text just now.", retry: "Try again" }, bn: { fail: "এই মুহূর্তে এই এককের লেখা আনা গেল না", retry: "আবার চেষ্টা করুন" } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function open(lang, width, role, { failFirst = false } = {}) {
  const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.route("**/data/stumble/surah-001.json*", (r) => r.fulfill({ status: 200, contentType: "application/json", body: surahBefore }));
  let n2 = 0;
  await ctx.route("**/surahs/surah_002.json*", (r) => { n2++; return failFirst && n2 === 1 ? r.abort() : r.continue(); });
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await ctx.route(`**/${file}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: src.split(a).join(b) })); }
  await ctx.addInitScript((role) => { try { localStorage.setItem("qr.sessionContext", JSON.stringify({ tenantId: "t", roles: [role] })); } catch { /* none */ } }, role);
  const P = await ctx.newPage(); const errors = []; P.on("pageerror", (e) => errors.push(String(e)));
  await P.goto(`${BASE}/app/stumble.html?back=1`, { waitUntil: "networkidle" }); await P.waitForSelector(".ayah", { timeout: 10000 });
  await P.waitForFunction(() => document.querySelectorAll("#pickSurah option").length > 1, null, { timeout: 10000 }).catch(() => {});
  return { ctx, P, errors, calls: () => n2 };
}
const view = (P) => P.evaluate(() => ({ failed: document.querySelector("[data-load-failed]")?.textContent.trim() ?? "", retry: (() => { const b = document.querySelector("[data-retry-surah]"); return b ? { text: b.textContent.trim(), h: b.getBoundingClientRect().height } : null; })(), noLesson: !!document.querySelector("[data-no-lesson]"), arabic: (document.querySelector("#noLesson .ayah")?.textContent ?? "").trim().length, chip: document.querySelector('[data-ayah][aria-pressed="true"]')?.dataset.ayah ?? null }));
for (const [lang, width] of [["en", 320], ["en", 390], ["bn", 390], ["en", 1280]]) {
  const tag = `[${lang} ${width}]`;
  // (1)
  let o;
  try {
    o = await open(lang, width, "student", { failFirst: true });
    await o.P.selectOption("#pickSurah", "2"); await o.P.waitForTimeout(800);
    let v = await view(o.P);
    check(`${tag} (1) a sūrah that fails to load says so in words, with Try again (>= 40px)`, v.failed.startsWith(T[lang].fail) && v.retry?.text === T[lang].retry && v.retry.h >= 40, JSON.stringify(v));
    await o.P.click("[data-retry-surah]"); await o.P.waitForTimeout(1200);
    v = await view(o.P);
    check(`${tag} (1) Try again fetches it afresh and shows āyah 2:1 (No lesson, with its Arabic)`, o.calls() >= 2 && v.noLesson && v.arabic >= 3 && !v.retry, JSON.stringify({ calls: o.calls(), v }));
    check(`${tag} no page errors`, o.errors.length === 0, o.errors.join(" | "));
  } catch (err) { check(`${tag} (1) the run finished`, false, String(err)); }
  await o?.ctx.close();
  try {
    o = await open(lang, width, "student");
    await o.P.selectOption("#pickSurah", "2"); await o.P.waitForTimeout(1000);
    const v = await view(o.P);
    check(`${tag} (1) the allow, one fact changed (the fetch works): the Arabic shows at once, no Try again`, v.noLesson && v.arabic >= 3 && !v.retry && o.calls() === 1, JSON.stringify({ calls: o.calls(), v }));
  } catch (err) { check(`${tag} (1) allow run finished`, false, String(err)); }
  await o?.ctx.close();
  // (2)
  try {
    o = await open(lang, width, "owner");
    await o.P.selectOption("#pickAyah", "3"); await o.P.waitForTimeout(200);
    let v = await view(o.P);
    check(`${tag} (2) with Owner review off, the draft āyah 1:3 shows "No lesson"`, v.noLesson && v.chip !== "3", JSON.stringify(v));
    await o.P.click("#rv"); await o.P.waitForTimeout(250);
    v = await view(o.P);
    check(`${tag} (2) switching Owner review on opens 1:3's lesson (not "No lesson")`, !v.noLesson && v.chip === "3", JSON.stringify(v));
    await o.P.click("#rv"); await o.P.waitForTimeout(250);
    v = await view(o.P);
    check(`${tag} (2) switching it off again leaves no draft lesson on screen`, v.chip !== "3", JSON.stringify(v));
  } catch (err) { check(`${tag} (2) the run finished`, false, String(err)); }
  await o?.ctx.close();
}
await browser.close();
console.log(`\nstumble-retry-review-browser${MUTATE ? ` --mutate=${MUTATE}` : ""}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
