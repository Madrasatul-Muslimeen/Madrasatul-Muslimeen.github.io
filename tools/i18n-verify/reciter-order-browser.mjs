// The Owner, 2 Dec 2026: "How to set the Order of play as to who to play after who?" The Listening card shows each ticked reciter's place (1, 2, 3) with ▲ ▼ to play it
// earlier / later; an Arabic reciter ticked after a translation still goes first by default. Real page, the real Listening card. Run from the repository root, dev server on :8080.
//   node tools/i18n-verify/reciter-order-browser.mjs [--mutate=NAME]
//   --mutate=noorder  the place numbers and ▲ ▼ are never drawn          -> "each ticked reciter shows its place" FAILS
//   --mutate=nomove   a ▲ ▼ press does nothing                           -> "▼ moves" and "▲ moves it back" FAIL
//   --mutate=append   ticking always appends (Arabic no longer goes first) -> "Waqiah ticked after the English is placed first" FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const F = "app/quranrevival.html", A = "app/js/audio-player.js";
const MUT = {
  noorder: [F, "      if (at < 0 || order.length < 2) return \"\";", "      return \"\";"],
  nomove: [F, "        drillSelectedReciterIds = moveReciter(drillSelectedReciterIds, b.dataset.reciterMove, Number(b.dataset.dir));", "        void 0;"],
  append: [A, "  if (RECITERS[id]?.lang !== \"ar\") return [...rest, id];", "  if (true) return [...rest, id];"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const width of [320, 390, 1280]) {
  const tag = `[${width}]`;
  const ctx = await newContext(browser, { banner: false, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".js") ? "text/javascript" : "text/html; charset=utf-8", body: src.replace(a, b) }); }); }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "56"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById("tabStudyOptionsBtn")?.click()); await page.waitForTimeout(900);
  const tick = async (id, on) => { await page.evaluate(([i, v]) => { const c = document.querySelector(`#drillReciterChecks .drill-reciter-check[value="${i}"]`); if (c && c.checked !== v) c.click(); }, [id, on]); await page.waitForTimeout(400); };
  const state = () => page.evaluate(() => [...document.querySelectorAll("#drillReciterChecks .reciter-row")].map((r) => ({ id: r.querySelector("input")?.value, on: r.querySelector("input")?.checked, n: r.querySelector(".reciter-order-n")?.textContent.trim() ?? null, up: r.querySelector('[data-dir="-1"]') ? !r.querySelector('[data-dir="-1"]').disabled : null, down: r.querySelector('[data-dir="1"]') ? !r.querySelector('[data-dir="1"]').disabled : null, h: Math.round(r.getBoundingClientRect().height), inView: r.getBoundingClientRect().right <= innerWidth + 1 })));
  await tick("ar", false); await tick("en_ibraheemwalk", true); await tick("waqiah", true);
  let st = await state();
  const NUM = { "٠": 0, "١": 1, "٢": 2, "٣": 3, "০": 0, "১": 1, "২": 2, "৩": 3 };
  const n2 = (x) => Number([...String(x)].map((c) => NUM[c] ?? c).join(""));
  const placed = (s) => s.filter((r) => r.on).sort((a, b) => n2(a.n) - n2(b.n)).map((r) => r.id).join(",");
  check(`${tag} each ticked reciter shows its place`, st.filter((r) => r.on).every((r) => /^[\d٠-٩০-৯]+$/.test(r.n ?? "")) && st.filter((r) => r.on).length === 2, JSON.stringify(st));
  check(`${tag} Waqiah ticked after the English is placed first (Arabic goes first by default)`, placed(st) === "waqiah,en_ibraheemwalk", JSON.stringify(st));
  check(`${tag} every row stays inside the screen`, st.every((r) => r.inView), JSON.stringify(st));
  await page.evaluate(() => document.querySelector('#drillReciterChecks [data-reciter-move="waqiah"][data-dir="1"]')?.click()); await page.waitForTimeout(500);
  st = await state();
  check(`${tag} ▼ moves Waqiah after the English`, placed(st) === "en_ibraheemwalk,waqiah", JSON.stringify(st));
  await page.evaluate(() => document.querySelector('#drillReciterChecks [data-reciter-move="waqiah"][data-dir="-1"]')?.click()); await page.waitForTimeout(500);
  st = await state();
  check(`${tag} ▲ moves it back before the English`, placed(st) === "waqiah,en_ibraheemwalk", JSON.stringify(st));
  check(`${tag} the first one's ▲ and the last one's ▼ are off (never past either end)`, st.filter((r) => r.on).length === 2 && st.find((r) => r.id === "waqiah").up === false && st.find((r) => r.id === "en_ibraheemwalk").down === false, JSON.stringify(st));
  await tick("en_ibraheemwalk", false);
  st = await state();
  check(`${tag} with only one ticked there is no order to show`, st.every((r) => r.n === null), JSON.stringify(st));
  if (width === 390) await page.screenshot({ path: "/tmp/reciter-order-390.png" });
  await ctx.close();
}
await browser.close();
console.log(`\n==== Order of play (2 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
