// The Owner, 11 Dec 2026 (a phone screenshot of the ONE Ayah view, the empty gap right after "☰ Surah" circled): a 🏠 Home there, before the unit chip.
// Phones from 360px to 599px; every tile stays 40x40 (audit J29 fix 3), ☰ gives up its "Surah" word only where the line is still short. The Read on flow keeps its own 🏠 (#readBarHomeBtn) and the Mushaf shows #readHomeBtn, so no view carries two.
// Run from the repository root with serve.js on :8080:  node tools/i18n-verify/one-ayah-home-browser.mjs [--mutate=NAME]
//   nohome   the ONE Ayah view never marks its 🏠                     -> "the ONE Ayah view's bar has 🏠 right after ☰" FAILS
//   nogap    the bar keeps its 6px gap                               -> "☰ keeps its word" FAILS at 390
//   twohome  the ONE Ayah view also shows the Read on 🏠              -> "exactly one 🏠" FAILS (plain)
// (fitReadListWord's new ■ check guards a load-time race at 360px: in two full runs without it ■ dropped to the second line. It has no mutation here
//  because the race does not come up on demand; the 360 one-line check covers it.)
//   nofit    🏠 never steps aside                                     -> "the bare full-screen bar stays ONE row" FAILS
//   noslim   ☰ keeps its wide padding                                -> "☰ keeps its word" FAILS at 390
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const PAGE = "app/quranrevival.html";
const MUT = {
  nohome: ['h.classList.toggle("read-home-oneayah", view === "plain");', 'h.classList.toggle("read-home-oneayah", false);'],
  nogap: ["#readBar:has(#readHomeBtn.read-home-oneayah:not(.fit-off)) { column-gap: 4px; }", "#readBar:has(#readHomeBtn.read-home-oneayah:not(.fit-off)) { }"],
  nofit: ['home.classList.add("fit-off");', '/* no fit */'],
  noslim: ["> #readListBtn { margin-right: 0; padding-inline: 0.45rem; }", "> #readListBtn { margin-right: 0; }"],
  twohome: ['if (h) h.hidden = view !== "meaning"; }', 'if (h) h.hidden = view === "mushaf"; }'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const homes = () => [...document.querySelectorAll("#readHomeBtn, #readBarHomeBtn")].filter((h) => h.getBoundingClientRect().width > 0).map((h) => h.id);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ONLY = process.env.WIDTHS ? process.env.WIDTHS.split(",").map(Number) : null; // e.g. WIDTHS=360 for a quick repeat
for (const [lang, width] of [["en", 320], ["en", 360], ["en", 390], ["bn", 390], ["en", 800], ["bn", 800], ["en", 1280]].filter(([, w]) => !ONLY || ONLY.includes(w))) {
  const tag = `[${lang} ${width}]`, phone = width >= 360 && width < 600;
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: width >= 768 ? 900 : 780 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [a, b, a2, b2] = MUT[MUTATE]; let src = fs.readFileSync(PAGE, "utf8");
    for (const [x, y] of [[a, b], ...(a2 ? [[a2, b2]] : [])]) { if (src.split(x).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); src = src.split(x).join(y); }
    await ctx.route("**/app/quranrevival.html*", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src }));
  }
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  if (!(await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; }))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(900);
  // step on to an āyah so the chip reads "Ayah N" (the Owner's screenshot), not the opening's "Bismillah"
  await page.evaluate(() => document.getElementById("nextUnitBtn")?.click()); await page.waitForTimeout(500);
  const m = await page.evaluate(() => {
    const r = (id) => { const e = document.getElementById(id); if (!e) return null; const x = e.getBoundingClientRect(); return x.width > 0 ? { l: x.left, r: x.right, t: Math.round(x.top), w: x.width, h: x.height } : null; };
    const h = document.getElementById("readHomeBtn"), hr = h.getBoundingClientRect(), hit = document.elementFromPoint(hr.left + hr.width / 2, hr.top + hr.height / 2);
    return { list: r("readListBtn"), home: r("readHomeBtn"), chip: r("readUnitChip"), stop: r("readStopBtn"), prev: r("prevUnitBtn"), hit: !!hit && (hit === h || h.contains(hit)), vw: innerWidth, chipText: document.getElementById("readUnitChip").textContent.trim() };
  });
  const shown = await page.evaluate(homes);
  check(`${tag} POSITIVE CONTROL: the ONE Ayah view's bar is drawn (the chip and ■ are on screen; chip "${m.chipText}")`, !!m.chip && !!m.stop, JSON.stringify(m));
  if (phone) {
    check(`${tag} the ONE Ayah view's bar has 🏠 right after ☰ (same line, left of the chip, a 40x40 target a finger hits)`,
      !!m.home && !!m.chip && (!m.list || (m.home.t === m.list.t && m.home.l >= m.list.r - 0.5)) && m.home.r <= m.chip.l + 0.5 && m.home.w >= 40 && m.home.h >= 40 && m.hit, JSON.stringify(m));
    check(`${tag} ☰, 🏠, the chip and ⏮ ⏭ ▶ ■ stay on ONE line, inside the screen`,
      !!m.home && !!m.stop && !!m.chip && m.stop.t === m.home.t && m.chip.t === m.home.t && m.stop.r <= m.vw + 0.5, JSON.stringify(m));
    check(`${tag} ⏮ ⏭ ▶ ■ stay 40x40`, await page.evaluate(() => ["prevUnitBtn", "nextUnitBtn", "readPlayBtn", "readStopBtn"].every((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.width >= 40 && r.height >= 40; })), "");
    if (width === 390) check(`${tag} ☰ keeps its word (chip "${m.chipText}")`, !(await page.evaluate(() => document.getElementById("readListBtn").classList.contains("word-off"))), JSON.stringify(m));
  } else if (width < 360) check(`${tag} under 360px the ONE Ayah view's bar keeps its one line and carries no 🏠 (no room at 40px)`, shown.length === 0 && !!m.stop && !!m.chip && m.stop.t === m.chip.t, JSON.stringify({ shown, m }));
  else check(`${tag} from 600px (the Owner, 14 Dec 2026) the ONE Ayah view's bar has 🏠 right after ☰, on ☰'s line, 40x40, a target the pointer hits`,
    shown.length === 1 && shown[0] === "readHomeBtn" && !!m.home && (!m.list || (m.home.t === m.list.t && m.home.l >= m.list.r - 0.5)) && m.home.w >= 40 && m.home.h >= 40 && m.hit, JSON.stringify({ shown, m }));
  if (width === 390 && lang === "en") { // the window narrows to 360 after drawing: no new row comes, only ■ would drop, so ☰'s word must give way
    await page.setViewportSize({ width: 360, height: 780 }); await page.waitForTimeout(700);
    const n = await page.evaluate(() => { const t = (id) => Math.round(document.getElementById(id).getBoundingClientRect().top); return { home: t("readHomeBtn"), stop: t("readStopBtn"), wordOff: document.getElementById("readListBtn").classList.contains("word-off") }; });
    check(`${tag} narrowed to 360 after drawing: ■ stays on 🏠's line (☰ gives up its word)`, n.home === n.stop, JSON.stringify(n));
    await page.setViewportSize({ width: 390, height: 780 }); await page.waitForTimeout(700);
  }
  if (phone) { // the bare full-screen bar (read-bar-asks (3)): ☰, Read on, 🔍 and 📜 fill the line, so 🏠 steps aside rather than cost a second row; it comes back after
    const BARE = ["immersive-read", "fs-hide-banner", "fs-hide-topnav", "fs-hide-dock", "fs-hide-readbar", "fs-hide-transport"];
    await page.evaluate((c) => { document.body.classList.add(...c); document.getElementById("readMushafBtn").hidden = false; }, BARE); await page.waitForTimeout(900);
    const b = await page.evaluate(() => ({ barH: Math.round(document.getElementById("readBar").getBoundingClientRect().height), home: document.getElementById("readHomeBtn").getBoundingClientRect().width }));
    check(`${tag} the bare full-screen bar stays ONE row (🏠 steps aside there)`, b.barH <= 41 && b.home === 0, JSON.stringify(b));
    await page.evaluate((c) => { document.body.classList.remove(...c); }, BARE); await page.waitForTimeout(900);
    const back = await page.evaluate(() => document.getElementById("readHomeBtn").getBoundingClientRect().width);
    check(`${tag} leaving full screen, 🏠 is back after ☰`, back >= 40, String(back));
  }
  check(`${tag} exactly one 🏠 at most in the ONE Ayah view (plain)`, shown.length === (width >= 360 ? 1 : 0) && (width < 360 || shown[0] === "readHomeBtn"), JSON.stringify(shown));
  if (width >= 360 && m.home) {
    await page.click("#readHomeBtn"); await page.waitForTimeout(600);
    check(`${tag} 🏠 goes Home (the Approach wheel)`, await page.evaluate(() => document.getElementById("tabApproachBtn")?.getAttribute("aria-pressed") === "true"), "");
    await page.click("#tabReadBtn").catch(async () => { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); await page.click("#tabReadBtn"); }); await page.waitForTimeout(800);
  }
  // Read on: its own 🏠 only, at every width (from 600px since the Owner's 14 Dec 2026 PC ask)
  await page.evaluate(() => document.getElementById("readOnCheck").click()); await page.waitForTimeout(1500);
  const ro = await page.evaluate(homes);
  check(`${tag} Read on: exactly one 🏠 (its own)`, ro.length === 1 && ro[0] === "readBarHomeBtn", JSON.stringify(ro));
  await page.evaluate(() => document.getElementById("readOnCheck").click()); await page.waitForTimeout(800);
  // Mushaf: its 🏠, once
  await page.evaluate(() => { const t = document.getElementById("mushafToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.waitForFunction(() => document.getElementById("mushafPageRef")?.hidden === false, null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(400);
  const mu = await page.evaluate(homes);
  check(`${tag} Mushaf: exactly one 🏠`, mu.length === 1 && mu[0] === "readHomeBtn", JSON.stringify(mu));
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed${MUTATE ? ` (mutation: ${MUTATE})` : ""}`);
process.exit(fail ? 1 : 0);
