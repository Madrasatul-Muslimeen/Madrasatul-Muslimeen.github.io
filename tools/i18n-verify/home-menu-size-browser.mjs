// The Owner, 27 Dec 2026 (a phone screenshot of the home screen: "Enlarge the Home menu to open as shown with a mobile-size full screen
// button for all devices n both MSA n QR"). Proves, on the Quran Study home at 360 / 390 (normal and 24px text) / 768 / 1280, English and
// Bangla, and on one other page (about.html):
//   * open, the Home menu runs from Home's left edge to Operation's right edge (±2px), never wider than a phone (420px: the Owner,
//     "same size of a full-screen-mobile-size everywhere"), and down to just above the bottom tab bar
//     (or the screen's foot where the page has none), never off the screen;
//   * a 40 x 40 ⛶ sits at its top right; a tap makes the menu fill the screen with a centred column at most 420px wide, ✕ Close
//     shows, ⛶ again restores the size;
//   * Escape closes it, and it reopens at the measured size (not full screen).
//   --mutate=nowidth  the width rule is removed       -> the "Home to Operation" check FAILS by name
//   --mutate=noheight the height rule is removed      -> the "down to the tab bar" check FAILS by name
//   --mutate=nofull   the full-screen rule is removed -> the "fills the screen" check FAILS by name
// The Owner's pick from the demo ("Go with 2,3,4", 27 Dec 2026): on a phone (under 600px wide, or under 500px tall) it OPENS full screen;
// the panel checks below run after ⛶ switches it to the panel. On a tablet or computer it opens as the panel.
//   --mutate=nophone  phones open as the panel        -> the "phone opens full screen" check FAILS by name
// Also (ABR, 27 Dec 2026): a phone held sideways (844 x 390) keeps the menu above the bottom bar, the size is right in the first
// frame after the tap, and a resize while open re-measures it.
// Run from the repository root with serve.js up:  node tools/i18n-verify/home-menu-size-browser.mjs [--mutate=NAME]
import { chromium, newContext, openPage, BASE } from "./harness.mjs";
import fs from "node:fs";
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => { if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); } };
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const CSS = "app/css/shell.css";
const MUT = {
  nowidth: ["width: var(--nav-home-w, auto); height: var(--nav-home-h, auto); max-height: var(--nav-home-h, min(max(calc(100vh - 22rem), 14rem), 38rem));", "height: var(--nav-home-h, auto); max-height: var(--nav-home-h, min(max(calc(100vh - 22rem), 14rem), 38rem));"],
  noheight: ["width: var(--nav-home-w, auto); height: var(--nav-home-h, auto); max-height: var(--nav-home-h, min(max(calc(100vh - 22rem), 14rem), 38rem));", "width: var(--nav-home-w, auto);"],
  nophone: ["    if (window.matchMedia?.(PHONE_MQ).matches) setHomeFull(cat, true);", "    void PHONE_MQ;", "app/js/nav.js"],
  nofull: ["position: fixed; inset: 0; z-index: 3000; width: auto; height: auto; max-width: none; max-height: none; min-width: 0;", "z-index: 3000;"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const CASES = [[360, "en", 16, "/app/quranrevival.html"], [390, "en", 16, "/app/quranrevival.html"], [390, "en", 24, "/app/quranrevival.html"], [390, "bn", 16, "/app/quranrevival.html"],
  [844, "en", 16, "/app/quranrevival.html", 390], [844, "en", 24, "/app/quranrevival.html", 390], [768, "en", 16, "/app/quranrevival.html"], [1280, "en", 16, "/app/quranrevival.html"], [1280, "en", 24, "/app/quranrevival.html"], [390, "en", 16, "/app/about.html"], [1280, "en", 16, "/app/about.html"]];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const [width, lang, px, path, height = 844] of CASES) {
    const tag = `[${path.split("/").pop()} ${lang} ${width}x${height} ${px}px]`;
    const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height } });
    await ctx.route("**/archive.org/**", (r) => r.abort());
    if (MUTATE) {
      const [a, b, file = CSS] = MUT[MUTATE], src = fs.readFileSync(file, "utf8");
      if (src.split(a).length !== 2) throw new Error(`mutation ${MUTATE}: anchor found ${src.split(a).length - 1} times, not 1`);
      const ct = file.endsWith(".css") ? "text/css" : "text/javascript";
      await ctx.route(`**/${file.replace(/^app\//, "")}*`, (r) => r.fulfill({ status: 200, contentType: `${ct}; charset=utf-8`, body: src.replace(a, b) }));
    }
    // QR has no About page (ABR): a page this build does not serve is skipped, not failed.
    if (!(await ctx.request.get(`${BASE}${path}`).then((r) => r.ok()).catch(() => false))) { console.log(`  SKIP  ${tag} (not served by this build)`); await ctx.close(); continue; }
    const { page, errors } = await openPage(ctx, path);
    try {
      if (px !== 16) await page.addStyleTag({ content: `html { font-size: ${px}px !important; }` });
      await page.waitForFunction(() => !!document.querySelector(".nav-cat.nav-cat-end:not(.nav-cat-bookmark)"), null, { timeout: 15000 }).catch(() => {});
      // the first frame after the tap already has the measured height (no full-length flash)
      const first = await page.evaluate(() => new Promise((res) => {
        const d = document.querySelector("details.nav-cat-home");
        d.querySelector(":scope > summary").click();
        requestAnimationFrame(() => { const l = d.querySelector(":scope > .nav-cat-links"); res({ b: l.getBoundingClientRect().bottom, set: !!l.style.getPropertyValue("--nav-home-h"), vh: window.innerHeight }); });
      }));
      check(`${tag} sized before the first paint (bottom ${first.b.toFixed(0)} of ${first.vh})`, first.set && first.b <= first.vh, JSON.stringify(first));
      await page.waitForTimeout(300);
      const phone = width < 600 || height < 500;
      const opened = await page.evaluate(() => document.querySelector("details.nav-cat-home").classList.contains("nav-home-full"));
      check(`${tag} MUTATION TARGET (nophone): a ${phone ? "phone opens full screen" : "tablet or computer opens the phone-width panel"}`, opened === phone, `full=${opened}`);
      if (opened) { await page.click("details.nav-cat-home [data-nav-home-full]"); await page.waitForTimeout(250); } // to the panel, for the size checks
      const m = await page.evaluate(() => {
        const R = (el) => { if (!el || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
        const home = document.querySelector("details.nav-cat-home"), links = home.querySelector(":scope > .nav-cat-links");
        const op = [...document.querySelectorAll(".nav-cat.nav-cat-end:not(.nav-cat-bookmark)")].find((e) => e.getClientRects().length);
        const tabs = document.getElementById("tabApproachBtn")?.parentElement;
        return { home: R(home), links: R(links), op: R(op), tabs: R(tabs), full: R(links.querySelector("[data-nav-home-full]")), vw: document.documentElement.clientWidth, vh: window.innerHeight, rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      if (!m.links || !m.full) { check(`${tag} the Home menu opens with its ⛶`, false, JSON.stringify(m)); continue; }
      const wantR = m.op ? Math.min(m.op.r, m.home.l + 420, m.home.l + m.vw - 2 * m.rem) : m.links.r; // at most a phone's 420px, never past calc(100vw - 2rem)
      check(`${tag} MUTATION TARGET (nowidth): Home to Operation (left ${m.links.l.toFixed(0)} = ${m.home.l.toFixed(0)}, right ${m.links.r.toFixed(0)} ~ ${wantR.toFixed(0)})`,
        Math.abs(m.links.l - m.home.l) <= 2 && (!m.op || Math.abs(m.links.r - wantR) <= 2) && m.links.w <= 421 && m.links.r <= m.vw, JSON.stringify({ links: m.links, op: m.op }));
      const floor = m.tabs && m.tabs.t > m.home.b ? Math.min(m.tabs.t, m.vh) : m.vh;
      check(`${tag} MUTATION TARGET (noheight): down to just above the tab bar (bottom ${m.links.b.toFixed(0)}, floor ${floor.toFixed(0)})`, m.links.b <= floor && floor - m.links.b <= 12, JSON.stringify({ links: m.links, tabs: m.tabs }));
      check(`${tag} ⛶ is 40 x 40 at the menu's top right, no sideways scroll`, Math.round(m.full.w) === 40 && Math.round(m.full.h) === 40 && m.links.r - m.full.r < 24 && m.full.t - m.links.t < 24 && m.sideways <= 0, JSON.stringify({ full: m.full, sideways: m.sideways }));
      await page.click("details.nav-cat-home [data-nav-home-full]");
      await page.waitForTimeout(200);
      const f = await page.evaluate(() => { const l = document.querySelector("details.nav-cat-home > .nav-cat-links").getBoundingClientRect(); const c = document.querySelector("details.nav-cat-home .nav-home-close");
        const tb = document.querySelector("details.nav-cat-home .nav-home-tools").getBoundingClientRect();
        return { l: l.left, t: l.top, w: l.width, h: l.height, col: tb.width, colMid: tb.left + tb.width / 2, close: !!c && c.getClientRects().length > 0, pressed: document.querySelector("[data-nav-home-full]").getAttribute("aria-pressed") }; });
      check(`${tag} MUTATION TARGET (nofull): ⛶ makes it fill the screen, ✕ Close shows`, f.l <= 0.5 && f.t <= 0.5 && Math.abs(f.w - m.vw) <= 1 && Math.abs(f.h - m.vh) <= 1 && f.close && f.pressed === "true", JSON.stringify(f));
      check(`${tag} full screen keeps a phone-width column (${f.col.toFixed(0)}px), centred`, f.col <= 421 && Math.abs(f.colMid - m.vw / 2) <= 2, JSON.stringify(f));
      await page.click("details.nav-cat-home [data-nav-home-full]");
      await page.waitForTimeout(200);
      const back = await page.evaluate(() => document.querySelector("details.nav-cat-home > .nav-cat-links").getBoundingClientRect().width);
      check(`${tag} ⛶ again restores the measured size`, Math.abs(back - m.links.w) <= 1, `${back} vs ${m.links.w}`);
      // a resize while open re-measures it
      await page.setViewportSize({ width: height, height: width });
      await page.waitForTimeout(500);
      const rs = await page.evaluate(() => { const home = document.querySelector("details.nav-cat-home"), l = home.querySelector(":scope > .nav-cat-links").getBoundingClientRect();
        const tabs = document.getElementById("tabApproachBtn")?.parentElement; const t = tabs && tabs.getClientRects().length ? tabs.getBoundingClientRect() : null;
        const hb = home.getBoundingClientRect().bottom; return { b: l.bottom, floor: t && t.top > hb ? Math.min(t.top, innerHeight) : innerHeight }; });
      check(`${tag} after a resize while open it fits again (bottom ${rs.b.toFixed(0)}, floor ${rs.floor.toFixed(0)})`, rs.b <= rs.floor && rs.floor - rs.b <= 12, JSON.stringify(rs));
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(500);
      await page.click("details.nav-cat-home [data-nav-home-full]");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(150);
      await page.click("details.nav-cat-home > summary");
      await page.waitForTimeout(250);
      const again = await page.evaluate(() => ({ full: document.querySelector("details.nav-cat-home").classList.contains("nav-home-full"), w: document.querySelector("details.nav-cat-home > .nav-cat-links").getBoundingClientRect().width }));
      check(`${tag} Escape closes it; it reopens ${phone ? "full screen again" : "at the measured size, not full screen"}`, phone ? again.full : !again.full && Math.abs(again.w - m.links.w) <= 2, JSON.stringify(again));
      check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|archive\.org|net::|api\.quran/.test(e)).length === 0, errors.slice(0, 2).join(" | "));
    } finally { await ctx.close(); }
  }
} finally { await browser.close(); }
console.log(`\n==== Home menu size and full screen${MUTATE ? ` [mutation ${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
