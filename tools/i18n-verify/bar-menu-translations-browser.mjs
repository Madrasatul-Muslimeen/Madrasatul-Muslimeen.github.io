// The Owner, 3 Dec 2026 ("Why the WbW, Eng n Bang translations are missing in this menu card in this view?" -> "A"): the Read bar's ⋮ carries English, Bangla and
// Word by Word in EVERY view: the ONE Āyah view, Read on, and the Mushaf (where they were missing). Each tile is global and flips the same Study-options tick as
// anywhere else. Run from the repository root:  QR_BASE=http://localhost:8081 node tools/i18n-verify/bar-menu-translations-browser.mjs [--mutate=nomushaf]
//   --mutate=nomushaf  the Mushaf bar menu is built without the three tiles (as it was)  -> the Mushaf checks FAIL
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const FILE = "app/quranrevival.html";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
if (MUTATE === "nomushaf") {
  const src = fs.readFileSync(FILE, "utf8");
  const a = "trTools: { en: trEnToggle.checked, bn: trBnToggle.checked }, wbwTile: { on: wbwShowToggle.checked } });\n      attachAyahQuickMenus(readQuickMenuSlot);\n      reopenStudySheet();\n    }\n    // Issue #606";
  if (!src.includes(a)) throw new Error("mutation target not found");
}
const browser = await chromium.launch();
const ctx = await newContext(browser, { viewport: { width: 600, height: 1000 } });
if (MUTATE === "nomushaf") await ctx.route(/quranrevival\.html(\?.*)?$/, async (route) => {
  const r = await route.fetch(); let body = await r.text();
  body = body.replace("trTools: { en: trEnToggle.checked, bn: trBnToggle.checked }, wbwTile: { on: wbwShowToggle.checked } });\n      attachAyahQuickMenus(readQuickMenuSlot);\n      reopenStudySheet();\n    }\n    // Issue #606", "});\n      attachAyahQuickMenus(readQuickMenuSlot);\n      reopenStudySheet();\n    }\n    // Issue #606");
  await route.fulfill({ response: r, body });
});
const { page } = await openPage(ctx, "/app/quranrevival.html");
await page.waitForTimeout(800);
async function setup({ mushaf, readOn }) {
  await page.evaluate(({ mushaf, readOn }) => {
    const set = (id, v) => { const e = document.getElementById(id); if (!e) return; e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); };
    set("unitTypeSelect", "surah"); set("surahSelect", "83");
    const t = document.getElementById("mushafToggle"); if (t.checked !== mushaf) { t.checked = mushaf; t.dispatchEvent(new Event("change", { bubbles: true })); }
    const r = document.getElementById("readOnCheck"); if (r && !mushaf && r.checked !== readOn) { r.checked = readOn; r.dispatchEvent(new Event("change", { bubbles: true })); }
  }, { mushaf, readOn });
  await page.waitForTimeout(1500);
}
const tiles = () => page.evaluate(() => {
  document.querySelector("#readQuickMenuSlot .ayah-quick-btn")?.click();
  return [...document.querySelectorAll("#readQuickMenuSlot .qm-tile")].map((x) => x.textContent.replace(/\s+/g, " ").trim());
});
for (const [name, cfg] of [["the Mushaf", { mushaf: true }], ["Read on", { mushaf: false, readOn: true }], ["the ONE Āyah view", { mushaf: false, readOn: false }]]) {
  await setup(cfg);
  const labels = await tiles();
  const has = (w) => labels.some((l) => l.includes(w));
  check(`${name}: the bar's ⋮ has English, Bangla and Word by Word`, has("English") && has("বাংলা") && has("Word by Word"), JSON.stringify(labels));
}
// the tiles DO something, on the view that lacked them: they flip the Study-options ticks
await setup({ mushaf: true });
await tiles();
const before = await page.evaluate(() => ({ en: document.getElementById("trEnToggle")?.checked, bn: document.getElementById("trBnToggle")?.checked, wbw: document.getElementById("wbwShowToggle")?.checked }));
await page.evaluate(() => document.querySelector('#readQuickMenuSlot [data-qm-tr="en"]')?.click());
await page.waitForTimeout(500);
const afterEn = await page.evaluate(() => document.getElementById("trEnToggle")?.checked);
check("the Mushaf's English tile flips the English tick", afterEn === !before.en, JSON.stringify({ before, afterEn }));
await tiles();
await page.evaluate(() => document.querySelector("#readQuickMenuSlot [data-qm-wbw]")?.click());
await page.waitForTimeout(500);
const afterW = await page.evaluate(() => document.getElementById("wbwShowToggle")?.checked);
check("the Mushaf's Word by Word tile flips the Word by Word tick", afterW === !before.wbw, JSON.stringify({ before, afterW }));
await browser.close();
console.log(`==== bar ⋮ translations (3 Dec): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
