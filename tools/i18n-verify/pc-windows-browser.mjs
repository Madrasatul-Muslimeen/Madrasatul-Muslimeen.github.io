// PCF MSA J199 W1 and W2 -- a ✕ on every block, the strip's Windows menu, and several windows at once (js/pc-blocks.js). Run from the repository root with serve.js on :8080.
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
    await press('.pcb-block[data-win] [data-pcb-do="close"]'); // W2: with the card in block 3 the Note is in a window of its own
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

// W2: several acts at once. "Enable opening multiple blocks ... and enable the selected one to appear on top."
async function several(code = null, check = record) {
  for (const [w, h, lang] of code ? [[1366, 768, "en"]] : [[1366, 768, "en"], [1100, 700, "bn"], [1920, 1080, "en"]]) {
    const at = `W2 ${lang} ${w}`;
    const { ctx, page } = await start({ w, h, lang, code });
    page.setDefaultTimeout(8000);
    const errors = []; page.on("pageerror", (e) => errors.push(e.message));
    const state = () => page.evaluate(() => {
      const one = (sel) => { const e = document.querySelector(sel); if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === "hidden") return null;
        const r = e.getBoundingClientRect(), f = [...document.querySelectorAll(".pcb-block[data-win]")].find((x) => { const k = x.querySelector(".pcb-body").getBoundingClientRect(); return Math.abs(k.y - r.y) <= 2 && Math.abs(k.x + 8 - r.x) <= 3; });
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return { win: f?.dataset.pcb ?? "", z: Number(getComputedStyle(e).zIndex), front: !!hit && e.contains(hit), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
      const frames = [...document.querySelectorAll(".pcb-block[data-win]")].map((f) => { const r = f.getBoundingClientRect(); return { id: f.dataset.pcb, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), mode: f.dataset.mode }; });
      return { note: one("#noteOpener"), sheet: one("#writingSheet"), pane: one("#readNotePane"), card: !!document.querySelector('[data-pcb="wheel"] .ac')?.getClientRects().length, frames, mark: document.querySelector("#noteOpener iframe")?.contentWindow.__mark ?? 0, focus: document.activeElement?.closest?.(".pcb-block")?.dataset.pcb ?? "" };
    });
    const press = async (sel) => { await page.evaluate((q) => document.querySelector(q).click(), sel); await page.waitForTimeout(700); };
    await press("#tabNoteBtn"); await page.waitForSelector("#noteOpener:not([hidden])"); await page.waitForTimeout(1500);
    await page.evaluate(() => { document.querySelector("#noteOpener iframe").contentWindow.__mark = 5; });
    await press("#tabWritingBtn"); await page.waitForSelector("#writingSheet"); await page.waitForTimeout(900);
    let s = await state();
    check(`${at}: a second thing opens in a window, the first stays where it was and in sight`, !!s.note && !!s.sheet && !s.note.win && !!s.sheet.win && s.frames.length === 1 && s.sheet.front, s);
    await page.evaluate(() => document.querySelector('[data-pcb="approaches"] .ways-list [data-key]').click()); await page.waitForTimeout(900); s = await state();
    check(`${at}: the card takes block 3 and both acts are windows in sight, the note's frame not reloaded`, s.card && !!s.note?.win && !!s.sheet?.win && s.frames.length === 2 && s.mark === 5, s);
    // pressing one brings it to the front
    const frame = (id) => s.frames.find((f) => f.id === id);
    const n = s.note.win, sh = s.sheet.win;
    // a side of each that the other window does not cover (the windows open a step apart)
    const side = (id) => { const f = frame(id), o = s.frames.find((x) => x.id !== id); return [f.x < o.x ? f.x + 2 : f.x + f.w - 2, f.y + f.h / 2]; };
    await page.mouse.click(...side(n)); await page.waitForTimeout(300); s = await state();
    check(`${at}: the pressed window is on top`, !!s.note && !!s.sheet && s.note.z > s.sheet.z, s);
    await page.mouse.click(...side(sh)); await page.waitForTimeout(300); s = await state();
    check(`${at}: and then the other one`, s.sheet.z > s.note.z && s.sheet.front, s);
    // resize by a corner, full screen, fold, back
    const f0 = s.frames.find((f) => f.id === sh);
    await page.mouse.move(f0.x + f0.w - 6, f0.y + f0.h - 6); await page.mouse.down(); await page.mouse.move(f0.x + f0.w - 66, f0.y + f0.h - 46, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(400); s = await state();
    const f1 = s.frames.find((f) => f.id === sh);
    check(`${at}: a window is resized from its corner, the act with it`, f1.w < f0.w - 30 && Math.abs(s.sheet.w - (f1.w - 16)) <= 3, [f0, f1, s.sheet]);
    await page.click(`[data-pcb="${sh}"] [data-pcb-do="full"]`); await page.waitForTimeout(500); s = await state();
    check(`${at}: ⛶ gives a window the screen`, s.frames.find((f) => f.id === sh).w >= w - 2 && s.sheet.front, s);
    await page.click(`[data-pcb="${sh}"] [data-pcb-do="full"]`); await page.waitForTimeout(400);
    await page.click(`[data-pcb="${sh}"] [data-pcb-do="min"]`); await page.waitForTimeout(500); s = await state();
    check(`${at}: – folds a window to its name at the top`, !s.sheet && s.frames.find((f) => f.id === sh).mode === "min" && s.frames.find((f) => f.id === sh).y < 200 && !!s.note, s);
    await page.click(`[data-pcb="${sh}"] .pcb-title`); await page.waitForTimeout(500); s = await state();
    check(`${at}: pressing the name brings it back`, !!s.sheet && s.frames.find((f) => f.id === sh).mode === "float", s);
    // the Windows menu lists each open window; Enter on one brings it forward
    await page.focus("[data-pcb-windows]"); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
    const items = await page.evaluate(() => [...document.querySelectorAll(".pcb-menu button")].map((b) => b.textContent));
    check(`${at}: Windows lists the blocks and both open windows`, items.length === 5, items);
    await page.keyboard.press("End"); await page.keyboard.press("Enter"); await page.waitForTimeout(500); s = await state();
    check(`${at}: and an entry gives that window the focus`, !!s.focus && s.frames.some((f) => f.id === s.focus), s.focus);
    // an unsaved note: ✕ on its window is the note's own close
    await page.evaluate(() => document.querySelector("#noteOpener .no-close").addEventListener("click", () => { window.__ownClose = (window.__ownClose ?? 0) + 1; }, true));
    // narrower and wide again
    await page.setViewportSize({ width: 1000, height: h }); await page.waitForTimeout(700); const narrow = await state();
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(900); s = await state();
    check(`${at}: a narrower window gives each act its own window, and wide again nothing is lost`, narrow.frames.length === 0 && s.mark === 5 && !!s.note && !!s.sheet, [narrow, s]);
    // Esc takes one at a time, the front one first
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press("Escape"); await page.waitForTimeout(800); const one = await state();
    await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press("Escape"); await page.waitForTimeout(800); const two = await state();
    check(`${at}: Esc closes the acts one at a time`, [one.note, one.sheet].filter(Boolean).length === 1 && !two.note && !two.sheet && two.frames.length === 0, [one, two]);
    check(`${at}: no page errors`, errors.length === 0, errors);
    await ctx.close();
  }
}

if (!process.argv.includes("--prove")) { await run(); await several(); }
else {
  const edits2 = [
    ["the second act covers the first", "if (!spec.block && (piles.wheel.length || winIds.length)) openWin(el); else", "", "a second thing opens in a window"],
    ["the card covers the act", "stepOut(); piles.wheel = [CARD];", "piles.wheel = [...piles.wheel.filter((x) => x !== CARD), CARD];", "both acts are windows in sight"],
    ["a press does not raise a window", "el.addEventListener(\"pointerdown\", () => raise(id), true);", "", "and then the other one"],
  ];
  for (const [name, a, b, want] of edits2) {
    if (!SRC.includes(a)) { record(`prove: ${name} anchor`, false, a); continue; }
    const saved = [passed, failed]; passed = 0; failed = [];
    await several(SRC.replace(a, b), record).catch((e) => failed.push(`threw: ${e.message.slice(0, 80)}`));
    const got = [...failed]; [passed, failed] = saved;
    record(`prove: ${name} is caught`, got.some((n) => n.includes(want) || n.startsWith("threw")), got);
  }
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
