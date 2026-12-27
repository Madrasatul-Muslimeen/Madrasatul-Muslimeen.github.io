// The Owner, 28 Dec 2026: the bar's ⋮ in Read on carries the same buttons as in the ONE Ayah view, each acting on the unit
// being read (QCR and Asma on the āyah at the top). Needs `node serve.js`.
import { chromium, newContext, openPage } from "./harness.mjs";

let pass = 0, fail = 0;
const check = (n, ok, d = "") => ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const click = (page, sel) => page.evaluate((s) => document.querySelector(s).click(), sel);
const menu = (page) => page.evaluate(() => {
  const m = document.querySelector("#readQuickMenuSlot .qm-sheet");
  return [...m.querySelectorAll(".qm-tile, .qm-sheet-row .qm-item")].filter((b) => b.getClientRects().length).map((b) => b.querySelector(".qm-label")?.textContent.trim() ?? b.textContent.trim());
});
const openMenu = async (page) => { await click(page, "#readQuickMenuSlot [data-qm-toggle]"); await page.waitForTimeout(350); };
const WANT = ["Play", "Writing sheet", "Take Note", "Copy", "Share", "Text size", "Collapse", "Mark as read", "English", "বাংলা", "Word by Word", "Root", "Derivatives", "Approach", "Asma ul Husna", "QCR", "Record", "Status"];

for (const [w, h] of [[360, 780], [1100, 800]]) {
  const ctx = await newContext(browser, { appLang: "en", viewport: { width: w, height: h } });
  await ctx.addInitScript(() => localStorage.setItem("mm_fatiha_bismillah_unnumbered", "0"));
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); if (!b.getBoundingClientRect().width) document.getElementById("tabStudyBtn").click(); });
  await page.waitForTimeout(150);
  await click(page, "#tabReadBtn");
  await page.waitForTimeout(600);

  await openMenu(page);
  const one = await menu(page);
  await page.keyboard.press("Escape");

  await click(page, "#readOnSwitch button, #readOnSwitch");
  await page.waitForSelector(".meaning-ayah[data-meaning-key]", { timeout: 8000 });
  await page.waitForTimeout(600);
  // the Owner's case: the Page unit while reading on
  await page.evaluate(() => { const s = document.getElementById("unitTypeSelect"); s.value = "page"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(1200);
  await openMenu(page);
  const on = await menu(page);
  const missing = WANT.filter((l) => !on.includes(l));
  check(`${w}: Read on's ⋮ has every button the ONE Ayah view's has`, !missing.length, `missing ${JSON.stringify(missing)}; one=${JSON.stringify(one)} on=${JSON.stringify(on)}`);
  await page.screenshot({ path: `/tmp/claude-0/s/984783642479/scratchpad/readon-${w}.png` });
  check(`${w}: and a card and a bookmark for what is being read`, on.some((l) => /card/i.test(l)) && on.some((l) => /ookmark/.test(l)), JSON.stringify(on));
  const fit = await page.evaluate(() => { const r = document.querySelector("#readQuickMenuSlot .qm-sheet").getBoundingClientRect(); return { l: r.left, r: r.right, w: innerWidth }; });
  check(`${w}: the sheet stays on the screen`, fit.l >= 0 && fit.r <= fit.w + 0.5, JSON.stringify(fit));

  const unit = await page.evaluate(() => document.querySelector("#readQuickMenuSlot .ayah-quick-wrap").dataset.unitKey);
  const n = await page.evaluate(() => document.querySelectorAll(".meaning-ayah:not(.out)").length);
  // Copy: every āyah of the unit
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  await click(page, '#readQuickMenuSlot [data-qm-sub-toggle="copy"]');
  await click(page, "#readQuickMenuSlot [data-qm-copy-go]");
  await page.waitForTimeout(600);
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  const refs = (copied.match(/^[^\n]*\d+:\d+[^\n]*$/gm) ?? []).length;
  check(`${w}: Copy copies every āyah being read (unit ${unit})`, n > 1 && refs >= n, `n=${n} refs=${refs} ${copied.slice(0, 80)}`);

  // Collapse: every āyah folds, and unfolds again
  await openMenu(page);
  await click(page, "#readQuickMenuSlot [data-qm-collapse]");
  const folded = await page.evaluate(() => [...document.querySelectorAll(".meaning-ayah-body")].filter((b) => b.classList.contains("collapsed")).length);
  check(`${w}: Collapse folds every āyah`, folded === await page.evaluate(() => document.querySelectorAll(".meaning-ayah-body").length), String(folded));
  await openMenu(page);
  await click(page, "#readQuickMenuSlot [data-qm-collapse]");
  check(`${w}: and Expand opens them again`, await page.evaluate(() => !document.querySelector(".meaning-ayah-body.collapsed")));

  // Card and Play
  await openMenu(page);
  await click(page, "#readQuickMenuSlot [data-qm-ayahcard]");
  await page.waitForTimeout(800);
  check(`${w}: the card opens for what is being read`, await page.evaluate((u) => !!document.querySelector(u.startsWith("ayah:") ? "[data-ayah-sheet]" : `[data-unit-card][data-unit-key="${u}"]`), unit));
  await page.evaluate(() => document.querySelector("[data-unit-card-close], [data-ayah-sheet-close]")?.click());
  await page.waitForTimeout(300);
  await openMenu(page);
  await click(page, "#readQuickMenuSlot [data-qm-play]");
  await page.waitForTimeout(300);
  const mode = await page.evaluate(() => document.querySelector("#ayahPlayMode")?.value);
  check(`${w}: Play offers the whole unit`, mode === (unit.startsWith("ayah:") ? "each" : "whole"), String(mode));
  await click(page, "#ayahPlayDlg [data-play-close]");

  const real = errors.filter((e) => !/ERR_(TUNNEL_CONNECTION_FAILED|CERT_AUTHORITY_INVALID|FAILED)/.test(e));
  check(`${w}: no page errors`, !real.length, real.join("; "));
  await ctx.close();
}
await browser.close();
console.log(`\n==== Read on menu: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
