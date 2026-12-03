// The Owner, 4 Dec 2026 ("Why many times I found the meaning of the ROOT word is missing?", a photo of 16:58:9 كَظِيم): a root with no Form I verb in the Qur'an had NO
// meaning line on the Root tab (only "The root is used 6 times ..."). It now says what the root's most frequent word means, and says so: "Its most frequent word means ...".
// A root WITH a Form I verb (the Basmalah's رحم? no: 1:5:2 عَبَدَ's root) still says "The root means ...". Run from the repository root:
//   QR_BASE=http://localhost:8081 node tools/i18n-verify/word-card-root-meaning-fallback-browser.mjs [--mutate=nofallback]
//   --mutate=nofallback  the old rule (Form I verbs only)  -> "a root with no Form I verb has a meaning line" FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = { nofallback: ["app/js/word-card-depth.js", "      if (!meaning) {\n        const byCount", "      if (false) {\n        const byCount"] };
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch();
async function rootText(surah, ayah, pos, lang) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width: 390, height: 800 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file.replace("app/", "")}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/javascript", body: src.replace(a, b) }); }); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  if (!(await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; }))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(500);
  await page.evaluate(() => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForTimeout(400);
  await page.evaluate(({ surah, ayah }) => { const set = (id, v) => { const e = document.getElementById(id); if (e && e.value !== String(v)) { e.value = String(v); e.dispatchEvent(new Event("change", { bubbles: true })); } }; set("surahSelect", surah); }, { surah, ayah });
  await page.waitForTimeout(1200);
  await page.evaluate(({ ayah }) => { const e = document.getElementById("ayahSelect"); if (e) { e.value = String(ayah); e.dispatchEvent(new Event("change", { bubbles: true })); } }, { ayah });
  const sel = `[data-word-occurrence$=":${surah}:${ayah}:${pos}"]`;
  await page.waitForFunction((s) => !!document.querySelector(s), sel, { timeout: 10000 }).catch(() => {});
  await page.evaluate((s) => document.querySelector(s)?.click(), sel);
  await page.waitForFunction(() => !!document.querySelector("#quranWordCardMount [data-word-card-meaning-bar]"), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(800);
  await page.click(`#quranWordCardMount [data-word-card-level="intermediate"]`).catch(() => {});
  await page.waitForTimeout(900);
  const out = await page.evaluate(() => { const p = document.querySelector("#quranWordCardMount [data-word-card-root-panel]"); return { text: (p?.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 260), mark: document.querySelector("#quranWordCardMount [data-word-card-root-meaning]")?.textContent ?? null }; });
  await ctx.close();
  return out;
}
const a = await rootText(16, 58, 9, "en");   // كَظِيم: root كظم, no Form I verb in the Qur'an
check("a root with no Form I verb has a meaning line (16:58:9, root ك ظ م)", !!a.mark, JSON.stringify(a));
check("...and it says it is the most frequent WORD's meaning, not the root's own", /Its most frequent word means/.test(a.text), JSON.stringify(a));
const b = await rootText(1, 5, 2, "en");      // نَعْبُدُ: root عبد, Form I verb عَبَدَ
check("a root WITH a Form I verb still says \"The root means\" (1:5:2)", /The root means/.test(b.text) && !!b.mark, JSON.stringify(b));
const c = await rootText(16, 58, 9, "bn");
check("Bangla: the fallback line is in Bangla, not English", !!c.mark && /এর সবচেয়ে বেশি ব্যবহৃত শব্দের অর্থ/.test(c.text) && !/Its most frequent word/.test(c.text), JSON.stringify(c));
await browser.close();
console.log(`==== Root meaning fallback (4 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
