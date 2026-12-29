// The Owner, 2 Dec 2026: "When app refreshes, is it possible to come back to the screen it was refreshed from?" ... "Restore: Simply restore the place it was."
// A REFRESH while reading returns to the Read screen at the same sūrah and āyah; a fresh open still opens on the wheel; a deep link wins over the remembered place.
// Real page, a real reload. Run from the repository root, dev server on :8080.
//   node tools/i18n-verify/reload-restores-place-browser.mjs [--mutate=NAME]
//   --mutate=noreload   the refresh restores nothing                                   -> "a refresh returns to the Read screen" FAILS
//   --mutate=always     a FRESH open restores the Read screen too                      -> "a fresh open still opens on the wheel" FAILS
//   --mutate=deeplink   the remembered place beats a ?goto= link                       -> "a link still wins" FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const F = "app/quranrevival.html";
const MUT = {
  noreload: [F, "      if (saved.stageView === \"read\" && isPageReload()) await restoreReadPlaceAfterReload(saved);", "      void 0;"],
  always: [F, "    function isPageReload() { try { return performance.getEntriesByType(\"navigation\")[0]?.type === \"reload\"; } catch { return false; } }", "    function isPageReload() { return true; }"],
  deeplink: [F, "      if (params.get(\"bookmark\") || params.get(\"goto\") || params.get(\"word\") || params.get(\"resume\") || params.get(\"last\") || params.get(\"keysFor\") || params.get(\"qpSurah\") || params.get(\"ayahCard\")) return;\n      const saved = getQuranLastSession();", "      const saved = getQuranLastSession();"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await newContext(browser, { banner: false, viewport: { width: 390, height: 900 } });
await ctx.route("**/archive.org/**", (r) => r.abort());
if (MUTATE) { const [file, a, b] = MUT[MUTATE]; await ctx.route(`**/${file}*`, async (r) => { const src = fs.readFileSync(file, "utf8"); if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src.replace(a, b) }); }); }
const { page } = await openPage(ctx, "/app/quranrevival.html");
const settle = async (p, ms = 2500) => { await p.waitForTimeout(ms); await p.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove())); };
const where = (p) => p.evaluate(() => ({ read: !document.getElementById("readView")?.hidden && getComputedStyle(document.getElementById("readView")).display !== "none", surah: document.getElementById("surahSelect")?.value, ayah: document.getElementById("ayahSelect")?.value, unit: document.getElementById("unitTypeSelect")?.value }));
await settle(page);
// read Sūrah 18, āyah 10, as one āyah
await page.evaluate(() => { const set = (id, v) => { const s = document.getElementById(id); s.value = v; s.dispatchEvent(new Event("change", { bubbles: true })); }; set("unitTypeSelect", "ayah"); set("surahSelect", "18"); });
await page.waitForTimeout(1500);
await page.evaluate(() => { const s = document.getElementById("ayahSelect"); s.value = "10"; s.dispatchEvent(new Event("change", { bubbles: true })); });
await page.waitForTimeout(800);
await page.evaluate(() => document.getElementById("tabReadBtn")?.click()); await page.waitForTimeout(1500);
let w = await where(page);
check("setup: reading Al-Kahf (18) āyah 10 on the Read screen", w.read && w.surah === "18" && w.ayah === "10", JSON.stringify(w));
await page.waitForTimeout(800);
await page.reload(); await settle(page, 3500);
w = await where(page);
check("a refresh returns to the Read screen at the same sūrah and āyah", w.read && w.surah === "18" && w.ayah === "10", JSON.stringify(w));
// Read on (the flowing view), scrolled down to āyah 30 of Al-Kahf: a refresh returns to the same view and the same place in it
// UPDATED IN PLACE, 29 Dec 2026: Read on first, then the sūrah; since 14 Dec 2026 the ONE Ayah view turns any longer unit back into its one āyah (the Owner's lock).
await page.evaluate(() => { const c = document.getElementById("readOnCheck"); if (c && !c.checked) c.click(); }); await page.waitForTimeout(1500);
await page.evaluate(() => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }; set("unitTypeSelect", "surah"); });
await page.waitForTimeout(2500);
await page.evaluate(() => document.querySelector('#pageViewContainer [data-meaning-key="18:30"]')?.scrollIntoView({ block: "center" })); await page.waitForTimeout(1500);
const flowPos = (p) => p.evaluate(() => { const a = document.querySelector('#pageViewContainer [data-meaning-key="18:30"]'); if (!a) return { onScreen: false }; const r = a.getBoundingClientRect(); return { onScreen: r.bottom > 0 && r.top < innerHeight, view: document.getElementById("readOnCheck")?.checked }; });
const f0 = await flowPos(page);
check("setup: Read on, scrolled to Al-Kahf āyah 30", f0.onScreen && f0.view, JSON.stringify(f0));
await page.reload(); await settle(page, 4500);
const f1 = await flowPos(page);
check("a refresh in Read on returns to the same āyah in the flow (18:30 on screen)", f1.onScreen && f1.view, JSON.stringify(f1));
// a fresh open (a new tab on the same page, same device) opens on the wheel as before
const fresh = await ctx.newPage(); await fresh.goto(page.url().split("?")[0]); await settle(fresh, 3500);
w = await where(fresh);
check("a fresh open still opens on the wheel (the Owner's earlier rule)", !w.read, JSON.stringify(w));
await fresh.close();
// leaving the Read screen, then refreshing, stays where it is (the wheel)
await page.evaluate(() => { document.querySelector("[data-read-back], #readBackBtn, #readBarBackBtn")?.click(); });
await page.evaluate(() => { const b = document.getElementById("readBarHomeBtn"); b?.click(); });
await page.waitForTimeout(1200);
// a deep link wins over the remembered place
const link = await ctx.newPage(); await link.goto(page.url().split("?")[0] + "?goto=2:5"); await settle(link, 3500); await link.reload(); await settle(link, 3500);
w = await where(link);
check("a link still wins: ?goto=2:5 after a refresh lands on Al-Baqarah, not the remembered Al-Kahf", w.surah === "2", JSON.stringify(w));
await browser.close();
console.log(`\n==== Refresh restores the place (2 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
