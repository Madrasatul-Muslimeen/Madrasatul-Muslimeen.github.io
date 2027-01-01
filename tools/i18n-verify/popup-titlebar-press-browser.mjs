// PCF MSA J199 W4 -- the Owner, 1 Jan 2027: "Enable a click on the top bar of the window to collapse it on the top of the screen."
// Run from the repository root with serve.js on :8080:  node tools/i18n-verify/popup-titlebar-press-browser.mjs [--shots DIR] [--prove]
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";

const SHOTS = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
const SRC = fs.readFileSync("app/js/minimise.js", "utf8");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
let failed = [], passed = 0;
const record = (n, ok, d = "") => { if (ok) { passed++; console.log(`  PASS  ${n}`); } else { failed.push(n); console.log(`  FAIL  ${n} ${JSON.stringify(d)}`); } };

async function run(code = null) {
  const sizes = code ? [[1366, 768, "en", true]] : [[1366, 768, "en", true], [1100, 700, "bn", true], [1366, 768, "en", false]];
  for (const [w, h, lang, pc] of sizes) { // pc false: a tablet on its side, as wide but touched
    const at = `${pc ? "PC" : "tablet"} ${lang} ${w}`;
    const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width: w, height: h }, pcBlocks: pc });
    if (code) await ctx.route("**/js/minimise.js*", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: code }));
    const { page } = await openPage(ctx, "/app/quranrevival.html");
    page.setDefaultTimeout(6000);
    const errors = []; page.on("pageerror", (e) => errors.push(e.message));
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.getElementById("tabVocabularyBtn").click());
    await page.waitForFunction(() => { const s = document.getElementById("learnNextSheet"); return s && !s.hidden && s.querySelectorAll(".ln-row").length > 0; }, null, { timeout: 15000 });
    await page.evaluate(() => { // a second pop-up, through the shared floating card
      const d = document.createElement("div"); d.className = "fc-floating"; d.id = "w4Probe";
      d.style.cssText = "position:fixed;right:20px;bottom:80px;width:260px;height:160px;background:#fff;color:#000;z-index:1500";
      d.innerHTML = '<header style="display:flex;gap:4px"><h3 style="flex:1;margin:0">Probe</h3><button type="button" data-close style="min-width:40px;min-height:40px">✕</button></header><p>body</p>';
      document.body.appendChild(d);
    });
    await page.waitForTimeout(500);
    const see = () => page.evaluate(() => {
      const r = (e) => { const k = e.getBoundingClientRect(); return { x: Math.round(k.x), y: Math.round(k.y), w: Math.round(k.width), h: Math.round(k.height), r: Math.round(k.right) }; };
      const a = document.getElementById("learnNextSheet"), b = document.getElementById("w4Probe");
      return { sheet: a.getClientRects().length ? r(a) : null, probe: b.getClientRects().length ? r(b) : null, bars: [...document.querySelectorAll(".mm-col-bar")].map(r), vw: innerWidth };
    });
    const first = await see();
    const title = (sel) => page.$eval(sel, (e) => { const k = e.getBoundingClientRect(); return { x: k.x + Math.min(k.width / 2, 20), y: k.y + k.height / 2 }; });
    // a drag, and a press on the window's body, never collapse
    let p = await title("#w4Probe h3");
    await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x - 50, p.y - 30, { steps: 3 }); await page.mouse.up(); await page.waitForTimeout(200);
    await page.click("#w4Probe p"); await page.waitForTimeout(200); let s = await see();
    record(`${at}: a drag of the title bar or a press on the body never collapses`, !!s.probe && s.bars.length === 0, s);
    const moved = s.probe;
    await page.click("#w4Probe h3"); await page.waitForTimeout(250); s = await see();
    if (!pc) {
      record(`${at}: one press on the top bar leaves it open on a touch screen`, !!s.probe && s.bars.length === 0, s);
    } else {
      record(`${at}: one press on the top bar collapses the pop-up to the top`, !s.probe && s.bars.length === 1 && s.bars[0].y === 0 && s.bars[0].x === 0 && s.bars[0].h >= 40, s);
      await page.click("#learnNextSheet .ln-title"); await page.waitForTimeout(250); s = await see();
      if (SHOTS && !code) await page.screenshot({ path: `${SHOTS}/w4-row-${lang}-${w}.png` });
      record(`${at}: two collapsed pop-ups lie in one row at the top, on the screen`, !s.sheet && s.bars.length === 2 && s.bars[0].y === 0 && s.bars[1].y === 0 && s.bars[1].x >= s.bars[0].r && s.bars[1].r <= s.vw, s);
      await page.click("#mmColStack .mm-col-bar >> nth=0"); await page.waitForTimeout(300); s = await see();
      record(`${at}: one press on a bar brings that pop-up back where it was`, !!s.probe && !s.sheet && s.bars.length === 1 && Math.abs(s.probe.x - moved.x) <= 1 && Math.abs(s.probe.y - moved.y) <= 1 && Math.abs(s.probe.w - moved.w) <= 1, [moved, s]);
      await page.click("#mmColStack [data-mm-close]"); await page.waitForTimeout(300); s = await see();
      record(`${at}: the bar's ✕ still closes it`, s.bars.length === 0, s);
    }
    record(`${at}: no page errors`, errors.length === 0, errors);
    await ctx.close();
  }
}

if (!process.argv.includes("--prove")) await run();
else {
  const edits = [
    ["one press does nothing", "collapseByBar(at.el);\n  });", "});", "collapses the pop-up to the top"],
    ["a drag counts as a press", ">= 5 || !window", ">= 500 || !window", "never collapses"],
    ["a column on a computer", "#mmColStack { flex-direction: row; width: 100vw; }", "#mmColStack { width: 100vw; }", "lie in one row"],
    ["a press on the bar brings nothing back", 'if (window.matchMedia(PC).matches && !e.target.closest("button")) restoreWindow(target);', "", "brings that pop-up back"],
  ];
  for (const [name, a, b, want] of edits) {
    if (!SRC.includes(a)) { record(`prove: ${name} anchor`, false, a); continue; }
    const saved = [passed, failed]; passed = 0; failed = [];
    await run(SRC.replace(a, b)).catch((e) => failed.push(`threw: ${e.message.slice(0, 80)}`));
    const got = [...failed]; [passed, failed] = saved;
    record(`prove: ${name} is caught`, got.some((n) => n.includes(want) || n.startsWith("threw")), got);
  }
}
console.log(`${passed} passed, ${failed.length} failed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
