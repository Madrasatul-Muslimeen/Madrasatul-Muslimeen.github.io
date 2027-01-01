// The Owner, 1 Jan 2027 (a PC, Surah list / Read / Mastery Wheel): "the wheel block started shaking, still going on".
// The wheel was sized to its window's width, and the window's scroll bar took 15px of that width, so at some heights the two switched
// each other on and off on every frame. Real scroll bars are needed to see it, and Playwright hides them: they are asked for here.
//   node tools/i18n-verify/wheel-steady-browser.mjs [--mutate]     (--mutate drops the kept room: the checks must fail)
import { chromium, newContext, openPage } from "./harness.mjs";
const MUTATE = process.argv.includes("--mutate");
const KEPT = "scrollbar-gutter: stable;";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, ignoreDefaultArgs: ["--hide-scrollbars"] });
let passed = 0, failed = 0;
const check = (n, ok, d = "") => { ok ? passed++ : failed++; console.log(`  ${ok ? "PASS" : "FAIL"}  ${n} ${ok ? "" : JSON.stringify(d)}`); };

async function sweep(w, from, to, read) {
  const ctx = await newContext(browser, { appLang: "en", viewport: { width: w, height: from }, pcBlocks: true });
  if (MUTATE) await ctx.route("**/app/quranrevival.html*", async (r) => { const res = await r.fetch(); const body = await res.text(); if (!body.includes(KEPT)) throw new Error("mutation anchor moved"); await r.fulfill({ response: res, body: body.replace(KEPT, "") }); });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForSelector('[data-pcb="wheel"] #wheelContainer svg', { timeout: 25000 });
  await page.waitForTimeout(700);
  if (read) { await page.click("#tabStudyBtn"); await page.click("#tabReadBtn"); await page.waitForFunction(() => document.querySelector('[data-pcb="approaches"] .pcb-title')?.textContent === "Read"); await page.waitForTimeout(700); }
  const where = `${w}px wide${read ? ", Read in block 2" : ", the landing"}`;
  check(`${where}: this browser's scroll bars take room, or the check means nothing`, await page.evaluate(() => { const d = document.createElement("div"); d.style.cssText = "position:fixed;width:99px;height:99px;overflow-y:scroll"; document.body.append(d); const n = d.offsetWidth - d.clientWidth; d.remove(); return n > 5; }));
  const moving = [], unseen = [];
  for (let h = from; h <= to; h += 5) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(220);
    const look = () => page.evaluate(() => new Promise((done) => { const s = []; const f = () => { const r = document.querySelector("#wheelContainer svg").getBoundingClientRect(); s.push([r.x, r.y, r.width].map((v) => v.toFixed(1)).join("/")); s.length < 15 ? requestAnimationFrame(f) : done(s); }; f(); }));
    let seen = await look();
    if (new Set(seen).size > 1) { await page.waitForTimeout(700); seen = await look(); } // still settling after the resize is not a shake: a shake never ends
    if (new Set(seen).size > 1) moving.push([h, [...new Set(seen)].slice(0, 2)]);
    if (parseFloat(seen[0].split("/")[2]) < 150) unseen.push(h);
  }
  check(`${where}: the wheel stands still at every height from ${from} to ${to}`, !moving.length, moving);
  check(`${where}: the wheel is on the screen at each of them`, !unseen.length, unseen);
  await ctx.close();
}
/** v18.27: the Approach Card in the middle and the reading on its right; then back, with the wheel again. */
async function beside(w, from, to) {
  const ctx = await newContext(browser, { appLang: "en", viewport: { width: w, height: from }, pcBlocks: true });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForSelector('[data-pcb="wheel"] #wheelContainer .wheel-seg[data-key]', { timeout: 25000 }); await page.waitForTimeout(700);
  const press = async (sel) => { await page.evaluate((q) => document.querySelector(q).click(), sel); await page.waitForTimeout(700); };
  await page.evaluate(() => document.querySelectorAll("#wheelContainer .wheel-seg[data-key]")[1].dispatchEvent(new MouseEvent("click", { bubbles: true }))); await page.waitForTimeout(700);
  if (await page.evaluate(() => !document.querySelector(".ac") && !!document.querySelector("#approachLockHost .al-veil"))) { console.log("  (QuranRevival keeps this Approach locked: no card to open a reading beside)"); await ctx.close(); return; }
  await press('.ac [data-ac-panel="action"][aria-expanded="false"]'); await press('.ac [data-ac-act="go:read"]');
  check(`${w}px wide, the reading beside the card: it is there`, await page.evaluate(() => !document.querySelector("[data-pcb-list]").hidden));
  const steady = async (what, sels) => {
    const moving = [];
    for (let h = from; h <= to; h += 10) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(220);
      const look = () => page.evaluate((q) => new Promise((done) => { const s = []; const f = () => { s.push(q.map((x) => { const r = document.querySelector(x).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => v.toFixed(1)).join("/"); }).join(" ")); s.length < 15 ? requestAnimationFrame(f) : done(s); }; f(); }), sels);
      let seen = await look(); if (new Set(seen).size > 1) { await page.waitForTimeout(700); seen = await look(); }
      if (new Set(seen).size > 1) moving.push([h, [...new Set(seen)].slice(0, 2)]);
    }
    check(`${w}px wide, ${what}: nothing moves at any height from ${from} to ${to}`, !moving.length, moving);
  };
  await steady("the reading beside the card", [".ac", "#readView", '[data-pcb="wheel"]', '[data-pcb="approaches"]']);
  await press("[data-pcb-list]"); await press('.ac [data-ac-act="leave"]');
  await steady("back on the wheel", ["#wheelContainer svg"]);
  await ctx.close();
}
await Promise.all([sweep(1908, 800, 1040, true), sweep(1526, 700, 900, true), sweep(1366, 640, 860, true), sweep(1908, 800, 1040, false), ...(MUTATE ? [] : [beside(1526, 700, 900)])]);
await browser.close();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
