// PCF MSA J199 W1 -- a ✕ on every block and the strip's Windows menu (js/pc-blocks.js). Run from the repository root with serve.js on :8080.
// Expected values are written by hand from the Owner's words of 1 Jan 2027 ("Enable a cross button in all blocks").
//   node tools/i18n-verify/pc-windows-browser.mjs [--shots DIR] [--prove]
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";

const SHOTS = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
const SRC = fs.readFileSync("app/js/pc-blocks.js", "utf8");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
let failed = [], passed = 0;
const record = (n, ok, d = "") => { if (ok) { passed++; console.log(`  PASS  ${n}`); } else { failed.push(n); console.log(`  FAIL  ${n} ${typeof d === "string" ? d : JSON.stringify(d)}`); } };

async function start({ w, h, lang, code, big = false }) {
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width: w, height: h }, pcBlocks: true });
  if (big) await ctx.addInitScript(() => document.addEventListener("DOMContentLoaded", () => { document.documentElement.style.fontSize = "200%"; }));
  if (code) await ctx.route("**/js/pc-blocks.js*", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: code }));
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  await page.waitForFunction(() => document.getElementById("dock")?.getBoundingClientRect().height > 0, null, { timeout: 25000 });
  await page.waitForSelector('[data-pcb="surah"]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(700);
  return { ctx, page };
}
const see = (page) => page.evaluate(() => {
  const B = (id) => document.querySelector(`[data-pcb="${id}"]`);
  const one = (id) => { const e = B(id), r = e.getBoundingClientRect(), x = e.querySelector('[data-pcb-do="close"]'), k = x?.getBoundingClientRect();
    const hit = k && k.width ? document.elementFromPoint(k.x + k.width / 2, k.y + k.height / 2) : null;
    return { shown: e.getClientRects().length > 0, x: Math.round(r.x), w: Math.round(r.width), r: Math.round(r.right), bx: k ? [Math.round(k.width), Math.round(k.height)] : null, reach: !!hit && hit === x, inside: !!k && k.right <= r.right + 1 && k.left >= r.left, label: x?.getAttribute("aria-label"), title: e.querySelector(".pcb-title").textContent, barH: e.querySelector(".pcb-bar").offsetHeight }; };
  const none = document.querySelector(".pcb-none");
  return { surah: one("surah"), approaches: one("approaches"), wheel: one("wheel"), none: none && !none.hidden ? none.textContent : "", win: document.querySelector("[data-pcb-windows]")?.textContent, menu: !!document.querySelector(".pcb-menu:not([hidden])"), focus: document.activeElement?.getAttribute("data-pcb-windows") !== null ? "windows" : document.activeElement?.textContent?.slice(0, 40), view: B("approaches").dataset.view,
    card: !!B("wheel").querySelector(".pcb-cover .ac"), page: !!B("approaches").querySelector("#readView:not([hidden])"), sideways: document.documentElement.scrollWidth - innerWidth, vw: innerWidth };
});
const X = (id) => `[data-pcb="${id}"] [data-pcb-do="close"]`;
const row = '[data-pcb="surah"] .rc-row[data-rc-kind="surah"][data-rc-n="112"]';

async function run(code = null, check = record) {
  for (const [w, h, lang, big] of code ? [[1366, 768, "en"]] : [[1366, 768, "en"], [1100, 700, "bn"], [1920, 1080, "en"], [1100, 700, "en", true]]) {
    const at = `${lang} ${w}${big ? " 200%" : ""}`;
    const { ctx, page } = await start({ w, h, lang, code, big });
    page.setDefaultTimeout(6000);
    const errors = []; page.on("pageerror", (e) => errors.push(e.message));
    const press = async (sel) => { await page.click(sel); await page.waitForTimeout(450); };
    const shot = async (n) => { if (SHOTS && !code) await page.screenshot({ path: `${SHOTS}/w1-${n}-${lang}-${w}${big ? "-big" : ""}.png` }); };
    let s = await see(page); await shot("open");
    for (const id of ["surah", "approaches", "wheel"]) check(`${at}: block ${id} has a ✕ 40px tall, in a one-line bar, in reach`, s[id].bx?.[0] >= 40 && s[id].bx?.[1] >= 40 && (big || s[id].barH <= 50) && s[id].reach && s[id].inside && !!s[id].label, s[id]);
    if (lang === "bn") check(`${at}: the new words are in Bangla`, /[ঀ-৿]/.test(s.win) && /[ঀ-৿]/.test(s.surah.label), [s.win, s.surah.label]);
    const wide = s.approaches.w + s.wheel.w;
    await press(X("surah")); s = await see(page);
    check(`${at}: ✕ on the Surah list takes it off and the others take the room`, !s.surah.shown && s.approaches.w + s.wheel.w > wide + 100 && s.sideways <= 0 && s.focus === "windows", s);
    // kept over a narrow window and a reload
    await page.setViewportSize({ width: 1000, height: h }); await page.waitForTimeout(700);
    const narrow = await page.evaluate(() => ({ on: document.body.classList.contains("pc-blocks"), list: !!document.querySelector("#readContentsCard") }));
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(900); s = await see(page);
    check(`${at}: closed is kept after a narrow window and back`, !narrow.on && !s.surah.shown && s.wheel.shown, [narrow, s.surah]);
    await page.reload(); await page.waitForSelector('[data-pcb="wheel"]', { timeout: 20000 }); await page.waitForTimeout(1200); s = await see(page);
    check(`${at}: closed is kept after a reload`, !s.surah.shown && s.wheel.shown, s.surah);
    // the Windows menu, by keyboard
    await page.focus("[data-pcb-windows]"); await page.keyboard.press("Enter"); await page.waitForTimeout(250);
    const items = await page.evaluate(() => [...document.querySelectorAll(".pcb-menu [role=menuitemcheckbox]")].map((b) => ({ t: b.textContent.replace("✓", ""), on: b.getAttribute("aria-checked"), h: Math.round(b.getBoundingClientRect().height), in: b.getBoundingClientRect().right <= innerWidth && b.getBoundingClientRect().left >= 0 })));
    await shot("menu");
    check(`${at}: Windows lists the three blocks, the closed one unticked, 40px rows on screen`, items.length === 3 && items[0].on === "false" && items[1].on === "true" && items.every((i) => i.h >= 40 && i.in), items);
    await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowUp"); await page.keyboard.press("Escape"); await page.waitForTimeout(200); s = await see(page);
    check(`${at}: Esc shuts the menu and gives the button the focus back`, !s.menu && s.focus === "windows", s);
    await page.keyboard.press("Enter"); await page.keyboard.press("Enter"); await page.waitForTimeout(500); s = await see(page);
    check(`${at}: Enter on the list's name brings it back to its place`, s.surah.shown && s.surah.x < s.approaches.x && s.approaches.r <= s.wheel.x && !s.menu, s);
    // At 200% text the bottom tabs climb over the blocks once a page is open (older than this round, seen the same on main), so that
    // size stops here.
    if (big) { check(`${at}: no page errors`, errors.length === 0, errors); await ctx.close(); continue; }
    // block 2: a page closes back to the list, then the block itself; a surah brings it back
    await press(row); await page.waitForFunction(() => document.querySelector('[data-pcb="approaches"] #readView:not([hidden]) [data-ayah-marker]'));
    await press(X("approaches")); s = await see(page);
    check(`${at}: ✕ over a page goes back to the Approaches`, s.approaches.shown && !s.page && s.view === "", s);
    await press(X("approaches")); s = await see(page);
    check(`${at}: ✕ on the Approaches takes block 2 off`, !s.approaches.shown && s.surah.shown && s.wheel.shown, s);
    await press(row); await page.waitForTimeout(700); s = await see(page);
    check(`${at}: a surah pressed brings block 2 back with its page`, s.approaches.shown && s.page, s);
    await press(X("approaches"));
    // block 3: the card closes to the wheel, then the block
    await page.evaluate(() => document.querySelector('[data-pcb="approaches"] .ways-list [data-key]').click()); await page.waitForTimeout(700);
    s = await see(page); const had = s.card;
    await press(X("wheel")); s = await see(page);
    check(`${at}: ✕ over the Approach Card gives the wheel back`, had && !s.card && s.wheel.shown, [had, s.card, s.wheel.shown]);
    await press(X("wheel")); s = await see(page);
    check(`${at}: ✕ on the wheel takes block 3 off`, !s.wheel.shown, s.wheel);
    await page.evaluate(() => document.querySelector('[data-pcb="approaches"] .ways-list [data-key]').click()); await page.waitForTimeout(700); s = await see(page);
    check(`${at}: an Approach chosen brings block 3 back with its card`, s.wheel.shown && s.card, s);
    // a Note: ✕ presses the Note's own close
    await page.evaluate(() => document.getElementById("tabNoteBtn").click()); await page.waitForSelector("#noteOpener:not([hidden])"); await page.waitForTimeout(1200);
    await page.evaluate(() => document.querySelector("#noteOpener .no-close").addEventListener("click", () => { window.__ownClose = (window.__ownClose ?? 0) + 1; }, true));
    await press(X("wheel"));
    const note = await page.evaluate(() => ({ own: window.__ownClose ?? 0, open: !!document.querySelector("#noteOpener")?.getClientRects().length }));
    s = await see(page);
    check(`${at}: ✕ over a Note is the Note's own close, and the block stays`, note.own === 1 && !note.open && s.wheel.shown && s.card, [note, s]);
    // every block closed; Reset layout brings all back
    for (const id of ["surah", "approaches"]) await press(X(id));
    await press(X("wheel")); await press(X("wheel")); s = await see(page); await shot("none");
    check(`${at}: with every block closed the strip says so and Windows is there`, !s.surah.shown && !s.approaches.shown && !s.wheel.shown && s.none.length > 10 && !!s.win, s);
    await press("[data-pcb-reset]"); s = await see(page);
    check(`${at}: Reset layout brings all three back`, s.surah.shown && s.approaches.shown && s.wheel.shown && !s.none, s);
    check(`${at}: no page errors`, errors.length === 0, errors);
    await ctx.close();
  }
}

if (!process.argv.includes("--prove")) await run();
else {
  const edits = [
    ["closed is not kept", 'm === "min" || m === "closed" || ok(m)', 'm === "min" || ok(m)', "closed is kept after a reload"],
    ["a closed block is not opened again by a page", 'if (seenView) reopen("approaches");', "", "a surah pressed brings block 2 back"],
    ["✕ over an act closes the block", "if (topAct(id)) { closeAct(id); return; }", "", "✕ over a Note is the Note's own close"],
    ["✕ over the card closes the block", "if (cover) {", "if (false) {", "✕ over the Approach Card gives the wheel back"],
    ["Esc does nothing in the menu", 'e.preventDefault(); e.stopPropagation(); shut(true); }', "}", "Esc shuts the menu"],
  ];
  for (const [name, a, b, want] of edits) {
    if (!SRC.includes(a)) { record(`prove: ${name} anchor`, false, a); continue; }
    const got = []; const saved = [passed, failed];
    passed = 0; failed = [];
    await run(SRC.replace(a, b), record).catch((e) => failed.push(`threw: ${e.message.slice(0, 80)}`));
    got.push(...failed); [passed, failed] = saved;
    record(`prove: ${name} is caught`, got.some((n) => n.includes(want) || n.startsWith("threw")), got);
  }
}
console.log(`${passed} passed, ${failed.length} failed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
