// PCF MSA J199 stage 2a -- the PC in three blocks (js/pc-blocks.js). Run from the repository root with serve.js on :8080.
// Expected values are written by hand from the Owner's words of 28 Dec 2026 (docs/governance/v18-build-plan.md, Job 2).
//   node tools/i18n-verify/pc-blocks-browser.mjs [--shots DIR] [--prove]
// --prove breaks the module one way at a time (served copy only) and expects the named check to fail.
import fs from "node:fs";
import { chromium, newContext, openPage, wsPress } from "./harness.mjs";

const SHOTS = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
const SRC = fs.readFileSync("app/js/pc-blocks.js", "utf8");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
let failed = [], passed = 0;
const record = (n, ok, d = "") => { if (ok) { passed++; console.log(`  PASS  ${n}`); } else { failed.push(n); console.log(`  FAIL  ${n} ${typeof d === "string" ? d : JSON.stringify(d)}`); } };

async function start({ w = 1366, h = 768, lang = "en", look = null, code = null, page: pageHtml = null, file = null, seed = "", touch = false } = {}) {
  const ctx = await newContext(touch ? { newContext: (o) => browser.newContext({ ...o, hasTouch: true, isMobile: true }) } : browser, { appLang: lang, banner: false, viewport: { width: w, height: h }, pcBlocks: true, extraSeedJs: seed });
  if (look) await ctx.addInitScript((l) => { try { localStorage.setItem("mm_card_look", l); } catch { /* */ } }, look);
  if (code) await ctx.route("**/js/pc-blocks.js*", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: code }));
  if (pageHtml) await ctx.route("**/app/quranrevival.html*", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: pageHtml }));
  if (file) await ctx.route(`**/js/${file[0]}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: file[1] }));
  const requests = []; ctx.on("request", (r) => requests.push(r.url()));
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  // Wait for the landing itself (its bottom tabs), then let it settle; on a PC the blocks must follow, or the checks below say so.
  await page.waitForFunction(() => document.getElementById("dock")?.getBoundingClientRect().height > 0, null, { timeout: 25000 });
  if (!touch && w >= 1100) await page.waitForSelector('[data-pcb="surah"]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(700);
  return { ctx, page, requests };
}
const look = (page) => page.evaluate(() => {
  const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; };
  const o = { on: document.body.classList.contains("pc-blocks"), vw: innerWidth, vh: innerHeight, dock: R(document.getElementById("tabRow")), nav: R(document.getElementById("topNav")), sideways: document.documentElement.scrollWidth - innerWidth };
  for (const id of ["surah", "approaches", "wheel"]) { const e = document.querySelector(`[data-pcb="${id}"]`); o[id] = e ? { ...R(e), mode: e.dataset.mode, full: e.hasAttribute("data-full"), title: e.querySelector(".pcb-title").textContent, body: R(e.querySelector(".pcb-body")) } : null; }
  return o;
});
const bar = (id) => `[data-pcb="${id}"] .pcb-title`;
const act = (id, d) => `[data-pcb="${id}"] [data-pcb-do="${d}"]`;
async function drag(page, x, y, dx, dy) { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 }); await page.mouse.move(x + dx, y + dy, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(80); }

// The Owner, 3 Jan 2027: every reading view is named in block 2's title bar; the printed page's switch is the word ONE;
// the Ayah Card has its own chooser and search. Expected words are the Owner's own.
async function viewNames(check = record) {
  const { ctx, page } = await start();
  await page.goto(page.url().split("?")[0] + "?ayahCard=110:1");
  await page.waitForSelector("[data-ayah-sheet-pick]", { timeout: 25000 });
  await page.click("[data-ayah-sheet-pick]");
  await page.selectOption("[data-ap-surah]", "2"); await page.fill("[data-ap-ayah]", "255"); await page.click("[data-ap-choose] button");
  await page.waitForFunction(() => /2:255/.test(document.querySelector(".ayah-sheet-ref")?.textContent ?? ""), null, { timeout: 15000 }).catch(() => {});
  check("card chooser: 2:255 chosen, the card shows it and the chooser has gone", /2:255/.test(await page.textContent(".ayah-sheet-ref")) && await page.locator("#ayahPickDlg").count() === 0, await page.textContent(".ayah-sheet-ref"));
  await page.click("[data-ayah-sheet-pick]"); await page.fill("[data-ap-input]", "mercy"); await page.click("[data-ap-form] button");
  await page.waitForSelector("[data-ap-results] .search-hit", { timeout: 15000 });
  const wanted = await page.locator("[data-ap-results] .search-hit .ref").nth(1).textContent();
  await page.locator("[data-ap-results] .search-hit").nth(1).click(); await page.waitForTimeout(2000);
  const ref = await page.textContent(".ayah-sheet-ref");
  check("card search: a result opens the card on that āyah", await page.locator("#ayahPickDlg").count() === 0 && ref.includes(wanted.split(/[—:]/).pop().trim()), [wanted, ref]);
  await page.click("[data-ayah-sheet-pick]"); await page.keyboard.press("Escape");
  check("card chooser: Escape closes the chooser and keeps the card", await page.locator("#ayahPickDlg").count() === 0 && await page.locator("[data-ayah-sheet]").isVisible());
  await page.evaluate(() => document.querySelector(".ayah-sheet-close").click()); await page.waitForTimeout(800);
  const now = () => page.evaluate(() => [document.querySelector('[data-pcb="approaches"] .pcb-centre').textContent, document.querySelector("#readMeaningBtn > [aria-hidden]").textContent]);
  const press = async (sel) => { await page.click(sel); await page.waitForTimeout(2500); return now(); };
  const one = await now(), digital = await press("#readOnSwitch"), hifz = await press("#readMeaningBtn"), printed = await press("#readMeaningBtn"), back = await press("#readMeaningBtn");
  check("names: ONE AYAH View", one[0] === "ONE AYAH View", one);
  check("names: Read on is Mushaf-Digital View", digital[0] === "Mushaf-Digital View", digital);
  check("names: the text page is Mushaf-Hifz View", hifz[0] === "Mushaf-Hifz View", hifz);
  check("names: the printed page is Mushaf-Printed View and its switch reads ONE", printed[0] === "Mushaf-Printed View" && printed[1] === "ONE", printed);
  check("names: ONE goes back to the ONE AYAH View", back[0] === "ONE AYAH View", back);
  await ctx.close();
}
async function behaviour(code, check = record) {
  const { ctx, page, requests } = await start({ code });
  page.setDefaultTimeout(6000);
  let s = await look(page);
  check("open: three blocks, Surah list, Approaches, Mastery Wheel, left to right", s.on && s.surah?.title === "Surah list" && s.approaches?.title === "Approaches" && s.wheel?.title === "Mastery Wheel" && s.surah.r < s.approaches.x && s.approaches.r < s.wheel.x, s);
  check("open: 114 surahs in block 1", await page.locator('[data-pcb="surah"] .rc-row[data-rc-kind="surah"]').count() === 114);
  check("open: the Approaches list is in block 2 and the wheel in block 3", await page.evaluate(() => !!document.querySelector('[data-pcb="approaches"] #wheelSidebarContainer .ways-list') && !!document.querySelector('[data-pcb="wheel"] #wheelContainer svg')));
  check("open: no juz/hizb/page/ruku list is fetched for the blocks", !requests.some((u) => /(juz|hizb|page|ruku)-index\.json/.test(u)), requests.filter((u) => /-index\.json/.test(u)));
  check("open: no id twice", await page.evaluate(() => { const ids = [...document.querySelectorAll("[id]")].map((e) => e.id); return ids.filter((x, i) => ids.indexOf(x) !== i); }).then((d) => d.length === 0 || JSON.stringify(d)) === true);

  // the line between two blocks
  await drag(page, s.surah.r - 3, 500, 90, 0);
  let n = await look(page);
  check("side: dragging the side shared by 1 and 2 widens 1 and narrows 2, wheel still", Math.abs(n.surah.w - s.surah.w - 90) <= 3 && Math.abs(s.approaches.w - n.approaches.w - 90) <= 3 && Math.abs(n.wheel.w - s.wheel.w) <= 2, [s.surah.w, n.surah.w, s.approaches.w, n.approaches.w, s.wheel.w, n.wheel.w]);

  // collapse
  await page.evaluate(() => { document.getElementById("readContentsBody").scrollTop = 900; });
  await page.click(bar("surah")); await page.waitForTimeout(120);
  let c = await look(page);
  // The Owner, 3 Jan 2027: a collapsed window whose bar carries an act's own buttons became a thin upright strip.
  const slim = await page.evaluate(() => { const bar = document.querySelector('[data-pcb="surah"] .pcb-bar'); bar.setAttribute("data-pcb-tools", ""); const r = bar.parentElement.getBoundingClientRect(); bar.removeAttribute("data-pcb-tools"); return { w: Math.round(r.width), h: Math.round(r.height) }; });
  check("collapse: a bar that carries an act's buttons still collapses to its title, not a thin strip", slim.w > 60 && slim.h <= 48, slim);
  check("bar click: block 1 collapses to its title at the top left", c.surah.mode === "min" && c.surah.h <= 44 && c.surah.x <= 16 && c.surah.y >= 0 && c.surah.b <= c.wheel.y && c.surah.body.h === 0, c.surah);
  check("collapse: the other two take its room", c.approaches.x <= 16 && c.wheel.r >= c.vw - 16 && c.approaches.w + c.wheel.w > n.approaches.w + n.wheel.w + 200, c);
  await page.click(bar("surah")); await page.waitForTimeout(120);
  c = await look(page);
  check("bar click again: block 1 is back in its place, at the same width and the same row", c.surah.mode === "dock" && Math.abs(c.surah.w - n.surah.w) <= 2 && await page.evaluate(() => document.getElementById("readContentsBody").scrollTop) === 900, c.surah);
  await page.focus(bar("approaches")); await page.keyboard.press("Enter"); await page.waitForTimeout(80);
  check("keyboard: Enter on the title collapses", (await look(page)).approaches.mode === "min");
  await page.keyboard.press("Enter"); await page.waitForTimeout(80);
  check("keyboard: Enter again brings it back", (await look(page)).approaches.mode === "dock");

  // something above the blocks appears late (the madrasah's banner): the blocks move down, the strip stays pressable
  const pressable = () => page.evaluate(() => [...document.querySelectorAll(".pcb-tool:not([hidden])")].every((b) => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }));
  const before = await pressable();
  await page.evaluate(() => { const host = document.getElementById("pcBlocks"); const d = document.createElement("div"); d.id = "lateBanner"; d.style.cssText = "height:48px;flex:0 0 auto"; host.parentElement.insertBefore(d, host); });
  await page.waitForTimeout(200);
  check("late banner: Full screen and Reset layout are not covered by the blocks", before && (await pressable()), before);
  await page.evaluate(() => document.getElementById("lateBanner").remove()); await page.waitForTimeout(200);

  // drag
  s = await look(page);
  await drag(page, s.approaches.x + 80, s.approaches.y + 20, 120, 60);
  n = await look(page);
  check("bar drag: block 2 pops out and moves, and is not collapsed", n.approaches.mode === "float" && Math.abs(n.approaches.x - s.approaches.x - 120) <= 3 && Math.abs(n.approaches.y - s.approaches.y - 60) <= 3, [s.approaches, n.approaches]);
  // a popped-out block pushed to the bottom keeps its title bar in reach, above the Zab bar
  s = await look(page);
  await drag(page, s.approaches.x + 80, s.approaches.y + 20, 0, 560);
  const low = await page.evaluate(() => { const r = document.querySelector('[data-pcb="approaches"] .pcb-title').getBoundingClientRect(); return !!document.elementFromPoint(r.x + 20, r.y + r.height / 2)?.closest('[data-pcb="approaches"]'); });
  check("popped out and pushed down: the title bar can still be pressed", low);
  { const q = (await look(page)).approaches; await drag(page, q.x + 80, q.y + 20, 0, 150 - q.y); }
  // resize the popped-out block from all four sides and corners
  for (const [h, dx, dy] of [["n", 0, 20], ["s", 0, -24], ["e", 30, 0], ["w", -30, 0], ["ne", 20, 20], ["nw", -20, 20], ["se", -20, -20], ["sw", 20, -20]]) {
    const a = await look(page), q = a.approaches;
    const x = h.includes("e") ? q.r - 4 : h.includes("w") ? q.x + 4 : q.x + q.w / 2, y = h.includes("n") ? q.y + 4 : h.includes("s") ? q.b - 4 : q.y + q.h / 2;
    await drag(page, x, y, dx, dy);
    const z = (await look(page)).approaches;
    check(`resize from ${h}`, Math.abs(z.w - (q.w + (h.includes("e") ? dx : h.includes("w") ? -dx : 0))) <= 3 && Math.abs(z.h - (q.h + (h.includes("s") ? dy : h.includes("n") ? -dy : 0))) <= 3, [q, z]);
  }
  // kept on this device
  const kept = (await look(page)).approaches;
  await page.reload(); await page.waitForFunction(() => document.querySelector('[data-pcb="approaches"]')); await page.waitForTimeout(900);
  n = await look(page);
  check("kept: the popped-out block opens at the same place and size next time", n.approaches.mode === "float" && ["x", "y", "w", "h"].every((k) => Math.abs(n.approaches[k] - kept[k]) <= 1), [kept, n.approaches]);
  await page.click(act("approaches", "pop")); await page.waitForTimeout(80);
  check("put back: the pop-out button returns it to its place", (await look(page)).approaches.mode === "dock");

  // full screen of a block
  await page.click(act("wheel", "full")); await page.waitForTimeout(250);
  n = await look(page);
  check("full screen: the wheel fills the window", n.wheel.full && n.wheel.x === 0 && n.wheel.y === 0 && n.wheel.w === n.vw && n.wheel.h >= n.vh - 60, n.wheel);
  await page.keyboard.press("Escape"); await page.waitForTimeout(150);
  check("full screen: Esc puts it back", !(await look(page)).wheel.full);

  // the corner of a block in its place pops it out at its new size
  s = await look(page);
  await drag(page, s.wheel.x + 4, s.wheel.b - 4, 60, -50);
  n = await look(page);
  check("corner of a block in its place: resized and popped out", n.wheel.mode === "float" && Math.abs(n.wheel.w - s.wheel.w + 60) <= 3 && Math.abs(n.wheel.h - s.wheel.h + 50) <= 3, [s.wheel, n.wheel]);
  await page.click(bar("surah")); await page.click("[data-pcb-reset]"); await page.waitForTimeout(120);
  n = await look(page);
  check("Reset layout: all three back in their places", ["surah", "approaches", "wheel"].every((i) => n[i].mode === "dock") && Math.abs(n.wheel.w - 2 * n.surah.w) <= 24, n);

  // the list: tabs, the bar's Read, a surah, and the way back
  await page.click('[data-pcb="surah"] [data-rc-tab="juz"]');
  await page.waitForFunction(() => document.querySelectorAll('#readContentsBody [data-rc-kind="juz"]').length === 30).then(() => check("tab: Juz fetches its list when asked", true)).catch(() => check("tab: Juz fetches its list when asked", false));
  await page.click('[data-pcb="surah"] [data-rc-tab="surah"]');
  await page.click(bar("surah")); await page.waitForTimeout(80);
  await page.evaluate(() => document.getElementById("readContentsBtn").click()); await page.waitForTimeout(120);
  n = await look(page);
  check("Read: shows block 1, no pop-up over the page", n.surah.mode === "dock" && await page.evaluate(() => document.getElementById("readContentsMount").hidden));
  await page.click('[data-pcb="surah"] .rc-row[data-rc-kind="surah"][data-rc-n="112"]');
  await page.waitForFunction(() => !document.getElementById("readView").hidden); await page.waitForTimeout(300);
  n = await look(page);
  check("a surah: its page opens in block 2, the Surah list stays, the wheel stays", n.on && n.surah.mode === "dock" && n.approaches.title === "Read" && n.wheel.title === "Mastery Wheel" && n.wheel.w >= 400 && await page.evaluate(() => { const v = document.querySelector('[data-pcb="approaches"] #readView')?.getBoundingClientRect(), l = document.querySelector('[data-pcb="surah"] #readContentsCard'); return !!l && v?.width > 300 && !!document.querySelector("#wheelContainer svg").getClientRects().length; }), n);
  await page.click(act("approaches", "back")); await page.waitForTimeout(300);
  check("way back: ← gives the Approaches back, and the list is at the same row as before", (await look(page)).approaches.title === "Approaches" && await page.evaluate(() => document.getElementById("readContentsBody").scrollTop) > 3000);
  // a resize below 1100 and back
  await page.setViewportSize({ width: 1090, height: 768 }); await page.waitForTimeout(300);
  check("narrower than 1100: today's layout", await page.evaluate(() => !document.body.classList.contains("pc-blocks") && document.getElementById("wheelSidebarContainer").parentElement.id === "wheelSection"));
  await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(300);
  check("wide again: the blocks return", (await look(page)).on);
  await ctx.close();
}

async function sizes() {
  const check = record;
  const wide = async (lang, w, h) => {
    const { ctx, page } = await start({ w, h, lang });
    // The wheel is sized a frame or more after the page: wait for it (a wheel that never fits still fails below), not for a guessed time.
    await page.waitForFunction(() => { const r = document.getElementById("wheelResizeWrap").getBoundingClientRect(), q = document.getElementById("wheelSection").getBoundingClientRect(); return r.width > 0 && r.bottom <= q.bottom + 1; }, null, { timeout: 6000 }).catch(() => {});
    const s = await look(page), at = `${lang} ${w}`;
    check(`${at}: on, no sideways scroll, blocks between the menu and the tabs`, s.on && s.sideways <= 0 && s.surah.y >= s.nav.b && s.wheel.b <= s.dock.y && s.surah.x >= 0 && s.wheel.r <= s.vw, s);
    check(`${at}: the menu and title take one row`, s.nav.h <= 60 && s.surah.y <= 165, [s.nav, s.surah.y]);
    const cut = await page.evaluate(() => {
      const out = [];
      for (const b of document.querySelectorAll(".pcb-block")) {
        const box = b.getBoundingClientRect();
        for (const e of b.querySelectorAll("button, .rc-ar, .rc-name, .rc-side, #wheelResizeWrap")) {
          const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === "hidden") continue;
          if (r.left < box.left - 1 || r.right > box.right + 1) out.push([b.dataset.pcb, e.id || e.className, Math.round(r.left - box.left), Math.round(r.right - box.right)]);
        }
        const t = b.querySelector(".pcb-title"); if (t.scrollWidth > t.clientWidth + 1) out.push([b.dataset.pcb, "title cut"]);
        for (const k of b.querySelectorAll(".pcb-btn:not([hidden])")) { const r = k.getBoundingClientRect(); if (r.width < 40 || r.height < 40) out.push([b.dataset.pcb, "small button"]); }
      }
      const wheel = document.getElementById("wheelResizeWrap").getBoundingClientRect(), sec = document.getElementById("wheelSection").getBoundingClientRect();
      if (wheel.bottom > sec.bottom + 1 || wheel.width < 200) out.push(["wheel does not fit", Math.round(wheel.width), Math.round(wheel.bottom - sec.bottom)]);
      return out;
    });
    check(`${at}: nothing cut in any block, buttons 40px, the wheel fits`, cut.length === 0, cut.slice(0, 6));
    if (lang === "bn") check(`${at}: the block titles and tools are in Bangla`, await page.evaluate(() => [...document.querySelectorAll(".pcb-title, .pcb-tool")].every((e) => /[\u0980-\u09ff]/.test(e.textContent) && !/[A-Za-z]/.test(e.textContent))));
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/pcb-${lang}-${w}.png` });
    for (const id of ["surah", "approaches", "wheel"]) await page.click(bar(id));
    await page.waitForTimeout(100);
    const m = await page.evaluate(() => { const r = [...document.querySelectorAll(".pcb-block, .pcb-tool")].map((e) => e.getBoundingClientRect()); return r.some((a, i) => r.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)); });
    check(`${at}: three collapsed titles stand in a row and cover nothing`, !m);
    await ctx.close();
  };
  const narrow = async (w, h, touch) => {
    const { ctx, page } = await start({ w, h, touch });
    check(`${w}${touch ? " touch" : ""}: phone and tablet keep today's layout`, await page.evaluate(() => !document.body.classList.contains("pc-blocks") && !document.getElementById("pcBlocks") && document.getElementById("wheelSidebarContainer").parentElement.id === "wheelSection"));
    await ctx.close();
  };
  await Promise.all(["en", "bn"].map(async (lang) => { for (const [w, h] of [[1100, 700], [1366, 768], [1920, 1080]]) await wide(lang, w, h); }));
  { // the light look, blocks popped out and collapsed: titles readable (contrast of the bar's own colours)
    const { ctx, page } = await start({ look: "light" });
    await page.click(act("approaches", "pop")); await page.click(bar("surah")); await page.waitForTimeout(150);
    const bad = await page.evaluate(() => { const L = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
      const eff = (e) => { for (; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; if (!/, 0\)$/.test(b) && b !== "transparent") return b; } return "rgb(255,255,255)"; };
      return [...document.querySelectorAll(".pcb-title, .pcb-btn, .pcb-tool, .pcb-num")].filter((e) => { const a = L(getComputedStyle(e).color), b = L(eff(e)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < 4.5; }).map((e) => e.className); });
    check("light look: titles, buttons and tools readable", bad.length === 0 && await page.evaluate(() => document.documentElement.dataset.cardLook === "light"), bad);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/pcb-light.png` });
    await ctx.close();
  }
  await Promise.all(["en", "bn"].map(async (lang) => { // the reader's larger text (150%) in the narrowest PC window
    const { ctx, page } = await start({ w: 1100, h: 700, lang });
    await page.addStyleTag({ content: "html{font-size:150% !important}" }); await page.waitForTimeout(500);
    const bad = await page.evaluate(() => [...document.querySelectorAll(".pcb-title, .rc-row:nth-child(-n+6) .rc-name")].filter((e) => {
      const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), b = e.closest(".pcb-block").getBoundingClientRect(), bar = e.closest(".pcb-bar")?.getBoundingClientRect();
      return r.right > b.right || (bar ? r.bottom > bar.bottom + 1 || r.top < bar.top - 1 : r.width > 0 && r.height > 80);
    }).map((e) => e.textContent));
    check(`${lang} 1100, larger text: titles and surah names whole`, bad.length === 0, bad);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/pcb-large-${lang}.png` });
    await ctx.close();
  }));
  await Promise.all([[360, 780, true], [390, 844, true], [768, 1024, true], [1000, 700, false], [1366, 1024, true]].map((a) => narrow(...a)));
}

// J198 + J199: the ONE Approach Card opens in the third block ("In PC, as the third block"), over the wheel, and Back gives the wheel back.
async function approachCard(edits = null, check = record) {
  for (const [w, h, lang] of edits ? [[1366, 768, "en"]] : [[1366, 768, "en"], [1100, 700, "bn"]]) {
    const at = `card ${lang} ${w}`;
    const { ctx, page } = await start({ w, h, lang, code: edits?.blocks ?? null, page: edits?.page ?? null });
    page.setDefaultTimeout(6000);
    const card = () => page.evaluate(() => {
      const c = document.querySelector('[data-pcb="wheel"] .ac'), b = document.querySelector('[data-pcb="wheel"] .pcb-body')?.getBoundingClientRect(), r = c?.getBoundingClientRect(), f = c?.querySelector(".ac-foot button:last-child")?.getBoundingClientRect();
      const seen = (e) => { const q = e?.getBoundingClientRect(); return !!q && q.width > 0 && !!document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)?.closest(".ac"); };
      return { on: document.body.classList.contains("pc-blocks"), open: !!c && r.height > 200, over: !!document.querySelector('[data-approach-card="over"]'), chosen: c?.querySelector("[data-ac-select]")?.value, fills: !!r && Math.abs(r.width - b.width) <= 2 && Math.abs(r.height - b.height) <= 2,
        foot: !!f && f.bottom <= b.bottom + 1, back: (() => { const e = document.querySelector('[data-pcb="wheel"] .pcb-headtools button[aria-label]'), q = e?.getBoundingClientRect(); return !!q && q.width > 0 && e.contains(document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)); })(), out: [...(c?.querySelectorAll("button, select, p, h2, h3, label") ?? [])].filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > r.right + 1).map((e) => e.textContent.trim().slice(0, 25)),
        scroll: c ? c.querySelector(".ac-body").scrollHeight > c.querySelector(".ac-body").clientHeight : false, wheel: (document.querySelector("#wheelContainer svg")?.getBoundingClientRect().width ?? 0) | 0, title: document.querySelector('[data-pcb="wheel"] .pcb-title')?.textContent, sideways: document.documentElement.scrollWidth - innerWidth };
    });
    const slice = (n) => page.evaluate((k) => { const e = document.querySelectorAll("#wheelContainer .wheel-seg[data-key]")[k]; e.dispatchEvent(new MouseEvent("click", { bubbles: true })); return e.dataset.key; }, n);
    const start0 = await card();
    const key = await slice(1); await page.waitForTimeout(500);
    let c = await card();
    if (process.env.SHOT_DIR && !edits) await page.screenshot({ path: `${process.env.SHOT_DIR}/block-card-${lang}-${w}.png` });
    check(`${at}: a slice opens the card in block 3, filling it, nothing over the page`, c.on && c.open && !c.over && c.fills && c.chosen === key, c);
    check(`${at}: nothing runs off, its foot stays on screen, the middle scrolls`, c.out.length === 0 && c.foot && c.scroll && c.sideways <= 0, c);
    check(`${at}: the block is named for the card, and the wheel waits`, c.title !== start0.title && c.wheel === 0, [start0.title, c]);
    check(`${at}: the Surah list and the Approaches stay`, await page.evaluate(() => ["surah", "approaches"].every((i) => document.querySelector(`[data-pcb="${i}"] .pcb-body`).getBoundingClientRect().height > 200)));
    // another Approach, from the list in block 2
    const other = await page.evaluate((k) => { const e = [...document.querySelectorAll('[data-pcb="approaches"] .ways-list [data-key]')].find((x) => x.dataset.key !== k); e?.click(); return e?.dataset.key; }, key);
    await page.waitForTimeout(400); c = await card();
    check(`${at}: choosing another in the list changes the card in place`, !!other && c.chosen === other && c.open && !c.over && await page.locator(".ac").count() === 1, [other, c.chosen]);
    // the language, changed from the menu with the card open: the list, the titles and the card all follow
    const words = () => page.evaluate(() => { const b = (s) => [...document.querySelectorAll(s)].map((e) => e.textContent.trim()); return { sub: b('[data-pcb="surah"] .rc-surah .rc-sub')[36], tab: b('[data-pcb="surah"] .rc-tab-name')[0], titles: b(".pcb-title").join("|"), q: b(".ac-q")[0], top: (() => { const c = document.getElementById("readContentsBody"), t = c.getBoundingClientRect().top; return [...c.querySelectorAll(".rc-row")].find((e) => e.getBoundingClientRect().bottom > t + 1)?.dataset.rcN; })() }; });
    const lang2 = lang === "en" ? "bn" : "en", isBn = (x) => /[\u0980-\u09FF]/.test(x);
    await page.evaluate(() => { document.getElementById("readContentsBody").scrollTop = 1500; });
    const pickLang = (l) => page.evaluate((v) => { const e = document.getElementById("navAppLangSelect"); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }, l);
    const l0 = await words();
    await pickLang(lang2); await page.waitForTimeout(1200);
    const l2 = await words();
    check(`${at}: a language change redraws the list (same place), the titles and the open card`, [l2.sub, l2.tab, l2.titles, l2.q].every((x) => x && isBn(x) === (lang2 === "bn")) && l2.top === l0.top && Number(l0.top) > 10, [l0, l2]);
    await pickLang(lang); await page.waitForTimeout(900);
    const l1 = await words();
    check(`${at}: and back again`, [l1.sub, l1.tab, l1.titles, l1.q].every((x) => x && isBn(x) === (lang === "bn")), l1);
    // collapse and back
    await page.click(bar("wheel")); await page.waitForTimeout(120); await page.click(bar("wheel")); await page.waitForTimeout(150); c = await card();
    check(`${at}: collapsed and brought back, the card is still there`, c.open && c.chosen === other && c.fills, c);
    // away to the reading view and back
    await page.evaluate(() => document.querySelector('.ac [data-ac-panel="action"][aria-expanded="false"]')?.click()); await page.waitForTimeout(400); // views are under Action
    await page.evaluate(() => document.querySelector('.ac [data-ac-act="go:read"]')?.click()); await page.waitForTimeout(900);
    const away = await page.evaluate(() => !!document.querySelector('[data-pcb="approaches"] #readView:not([hidden])'));
    await page.evaluate(() => document.querySelector("#ayahCardBackPill [data-ayah-card-back]")?.click()); await page.waitForTimeout(900); c = await card();
    check(`${at}: Read opens the page in block 2, and its way back leaves the card in block 3`, away && c.on && c.open && c.fills && c.chosen === other, [away, c]);
    check(`${at}: the card's Back can be pressed`, c.back, c);
    const head = await page.evaluate(() => ({ bars: ["surah", "approaches", "wheel"].map((i) => document.querySelectorAll(`[data-pcb="${i}"] .pcb-headtools button`).length), own: ['#readContentsCard > header', '[data-pcb="wheel"] .ac-top', '[data-pcb="approaches"] .ways-toggle-all'].filter((q) => document.querySelector(q)?.getClientRects().length) }));
    check(`${at}: each block's buttons stand in its title bar, and the rows under them are gone`, head.bars.join() === "2,1,2" && head.own.length === 0, head);
    // Architect 166's gap on #2329: the stand-ins are pressed, each must do what the button it stands for did.
    const headBtn = (b, n) => page.locator(`[data-pcb="${b}"] .pcb-headtools button`).nth(n);
    await headBtn("surah", 1).click(); await page.waitForTimeout(400);
    check(`${at}: the title bar's Last read opens the list of last reads`, await page.evaluate(() => !document.getElementById("readContentsRecent").hidden));
    await headBtn("surah", 1).click(); await page.waitForTimeout(300);
    check(`${at}: and pressing it again closes it`, await page.evaluate(() => document.getElementById("readContentsRecent").hidden));
    const openWays = () => page.evaluate(() => document.querySelectorAll('[data-pcb="approaches"] .ways-group-btn[aria-expanded="true"]').length);
    const waysAll = await page.evaluate(() => document.querySelectorAll('[data-pcb="approaches"] .ways-group-btn').length), label0 = (await headBtn("approaches", 0).textContent()).trim();
    await headBtn("approaches", 0).click(); await page.waitForTimeout(400);
    const opened = await openWays(), label1 = (await headBtn("approaches", 0).textContent()).trim();
    check(`${at}: the title bar's Open all opens every section, and its words change`, waysAll > 1 && opened === waysAll && label1 !== label0, [waysAll, opened, label0, label1]);
    await headBtn("approaches", 0).click(); await page.waitForTimeout(400);
    check(`${at}: pressed again it closes them`, await openWays() === 0, await openWays());
    await headBtn("surah", 0).click(); await page.waitForTimeout(900);
    const marks = await page.evaluate(() => !!document.querySelector("#topNav .nav-cat-bookmark")?.open);
    check(`${at}: the title bar's 🔖 opens the Bookmarks menu`, marks);
    await page.evaluate(() => { const d = document.querySelector("#topNav .nav-cat-bookmark"); if (d) d.open = false; });

    await page.evaluate(() => document.querySelector('[data-pcb="wheel"] .pcb-headtools button[aria-label]')?.click()); await page.waitForTimeout(500); c = await card();
    check(`${at}: Back gives the wheel back as it was`, !c.open && Math.abs(c.wheel - start0.wheel) <= 2 && c.title === start0.title, [start0, c]);
    // narrower than the blocks: the card opens over the page as before
    await page.setViewportSize({ width: 1000, height: h }); await page.waitForTimeout(300); await slice(1); await page.waitForTimeout(400); c = await card();
    check(`${at}: narrower than 1100 it opens over the page`, c.over && !c.on, c);
    await ctx.close();
  }
}

// The Owner, 1 Jan 2027 (QR Lead 42's chat): a reading view chosen on the Approach Card folds the Approaches list to its bar at the top left,
// the card takes the second block and the reading opens on the right of it.
async function reading(edits = null, check = record) {
  for (const [w, h, lang] of edits ? [[1366, 768, "en"]] : [[1366, 768, "en"], [1920, 1080, "bn"], [1100, 700, "en"]]) {
    const at = `reading ${lang} ${w}`;
    const { ctx, page } = await start({ w, h, lang, code: edits?.blocks ?? null, page: edits?.page ?? null });
    page.setDefaultTimeout(6000);
    const see = () => page.evaluate(() => {
      const R = (e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), w: Math.round(r.width), r: Math.round(r.right) }; };
      const b = (id) => document.querySelector(`[data-pcb="${id}"]`), list = document.querySelector("[data-pcb-list]"), num = (id) => b(id).querySelector(".pcb-num").textContent.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));
      const c = b("wheel").querySelector(".ac");
      return { surah: R(b("surah")), card: R(b("wheel")), read: R(b("approaches")), nums: [num("surah"), num("wheel"), num("approaches")].join(""), chip: list && !list.hidden && list.getBoundingClientRect().height > 30 ? list.textContent : "", chipX: list ? Math.round(list.getBoundingClientRect().x) : -1,
        cardOn: !!c && c.getBoundingClientRect().height > 200, page: !!b("approaches").querySelector("#readView:not([hidden])"), ways: !!b("approaches").querySelector(".ways-list")?.getBoundingClientRect().height, vw: innerWidth, sideways: document.documentElement.scrollWidth - innerWidth };
    });
    const press = async (sel) => { await page.evaluate((q) => document.querySelector(q)?.click(), sel); await page.waitForTimeout(900); };
    const openCard = async () => { await page.evaluate(() => document.querySelectorAll("#wheelContainer .wheel-seg[data-key]")[1].dispatchEvent(new MouseEvent("click", { bubbles: true }))); await page.waitForTimeout(600); };
    const view = async (name) => { await press('.ac [data-ac-panel="action"][aria-expanded="false"]'); await press(`.ac [data-ac-act="go:${name}"]`); await page.waitForTimeout(600); };
    await openCard();
    const before = await see();
    check(`${at}: with the card open the places are the usual ones`, before.nums === "132" && !before.chip && before.read.r < before.card.x, before);
    for (const name of ["read", "mushaf", "printed"]) {
      await view(name);
      const s = await see();
      if (process.env.SHOT_DIR && !edits) await page.screenshot({ path: `${process.env.SHOT_DIR}/split-${name}-${lang}-${w}.png` });
      check(`${at} ${name}: card in place 2, reading on its right in place 3`, s.cardOn && s.page && s.nums === "123" && s.surah.r < s.card.x && s.card.r < s.read.x && s.read.r <= s.vw && s.sideways <= 0, s);
      check(`${at} ${name}: the Approaches list is a bar at the top left`, !!s.chip && s.chipX <= 24 && !s.ways, s);
      check(`${at} ${name}: the reading has more room than the card`, s.read.w > s.card.w, [s.card.w, s.read.w]);
      await press("#ayahCardBackPill [data-ayah-card-back]");
      const n = await see();
      check(`${at} ${name}: Back to the Approach Card gives the usual places`, n.cardOn && n.nums === "132" && !n.chip && n.read.r < n.card.x, n);
    }
    await view("read"); await press("[data-pcb-list]");
    let s = await see();
    check(`${at}: the Approaches bar brings the list back, the card staying`, s.cardOn && s.ways && !s.chip && s.nums === "132" && s.read.r < s.card.x, s);
    await view("read"); await press(act("approaches", "back"));
    s = await see();
    check(`${at}: the reading's ← brings the list back too`, s.cardOn && s.ways && !s.chip && s.nums === "132", s);
    await view("read"); await press('.ac [data-ac-act="leave"]');
    s = await see();
    check(`${at}: closing the card ends it: the usual places`, !s.cardOn && !s.chip && s.nums === "132" && s.read.r < s.card.x, s);
    // the chip's state, and the keyboard back on the card
    await openCard(); await view("read");
    const chip = await page.evaluate(() => document.querySelector("[data-pcb-list]").getAttribute("aria-expanded"));
    await press("[data-pcb-list]");
    check(`${at}: the bar says it is folded, and pressing it puts the keyboard on the card`, chip === "false" && await page.evaluate(() => !!document.activeElement?.closest('[data-pcb="wheel"] .ac')), chip);
    await view("read"); await press("#ayahCardBackPill [data-ayah-card-back]");
    check(`${at}: Back puts the keyboard on the card`, await page.evaluate(() => !!document.activeElement?.closest('[data-pcb="wheel"] .ac')));
    // its own widths: dragging them here leaves the usual ones as they were
    const kept = () => page.evaluate(() => [localStorage.getItem("mmsa-pc-blocks-v1"), localStorage.getItem("mmsa-pc-blocks-split-v1")]);
    await view("read");
    const k0 = await kept(), q = await see();
    await drag(page, q.card.r - 3, 500, 50, 0);
    const k1 = await kept(), q1 = await see();
    const cols = (k) => JSON.stringify(JSON.parse(k || "null")?.cols);
    check(`${at}: a width dragged beside the card is kept apart, the usual widths untouched`, q1.card.w > q.card.w + 30 && k1[1] !== k0[1] && cols(k1[0]) === '{"surah":0.25,"approaches":0.25,"wheel":0.5}' && !k1[0]?.includes("splitCols"), [q.card.w, q1.card.w, k0, k1]);
    // narrower than the blocks ends it, and widening again does not bring it back
    await page.setViewportSize({ width: 1000, height: h }); await page.waitForTimeout(500);
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(900);
    s = await see();
    check(`${at}: a window under 1100 ends it`, !s.chip && s.nums === "132", s);
    await ctx.close();
    // opened while already reading: the page stays after Back, and the places still go back
    {
      const b = await start({ w, h, lang, code: edits?.blocks ?? null, page: edits?.page ?? null });
      const p = b.page; p.setDefaultTimeout(6000);
      const tap = async (sel) => { await p.evaluate((x) => document.querySelector(x)?.click(), sel); await p.waitForTimeout(900); };
      await tap('[data-pcb="surah"] .rc-row[data-rc-kind="surah"][data-rc-n="2"]'); await p.waitForTimeout(900);
      await p.evaluate(() => document.querySelectorAll("#wheelContainer .wheel-seg[data-key]")[1].dispatchEvent(new MouseEvent("click", { bubbles: true }))); await p.waitForTimeout(900);
      await tap('.ac [data-ac-panel="action"][aria-expanded="false"]'); await tap('.ac [data-ac-act="go:mushaf"]');
      await p.waitForSelector("#ayahCardBackPill [data-ayah-card-back]", { timeout: 20000 }); await p.waitForTimeout(500); // the view has opened, then its way back
      await tap("#ayahCardBackPill [data-ayah-card-back]");
      const n = await p.evaluate(() => ({ card: !!document.querySelector('[data-pcb="wheel"] .ac'), page: !!document.querySelector('[data-pcb="approaches"] #readView:not([hidden])'), chip: !document.querySelector("[data-pcb-list]").hidden, left: document.querySelector('[data-pcb="approaches"]').getBoundingClientRect().x < document.querySelector('[data-pcb="wheel"]').getBoundingClientRect().x }));
      check(`${at}: over a page already open, Back still gives the usual places`, n.card && n.page && !n.chip && n.left, n);
      await b.ctx.close();
    }
    // a longer unit comes back as it was, by each way out
    for (const [way, go] of [["Back to the Approach Card", "#ayahCardBackPill [data-ayah-card-back]"], ["the reading's ←", act("approaches", "back")], ["the Approaches bar", "[data-pcb-list]"]]) {
      const b = await start({ w, h, lang, code: edits?.blocks ?? null, page: edits?.page ?? null });
      const p = b.page; p.setDefaultTimeout(6000);
      const tap = async (sel) => { await p.evaluate((x) => document.querySelector(x)?.click(), sel); await p.waitForTimeout(900); };
      await p.evaluate(() => { const e = document.getElementById("unitTypeSelect"); e.value = "surah"; e.dispatchEvent(new Event("change", { bubbles: true })); }); await p.waitForTimeout(700);
      await p.evaluate(() => document.querySelectorAll("#wheelContainer .wheel-seg[data-key]")[1].dispatchEvent(new MouseEvent("click", { bubbles: true }))); await p.waitForTimeout(700);
      await tap('.ac [data-ac-panel="action"][aria-expanded="false"]'); await tap('.ac [data-ac-act="go:mushaf"]'); await p.waitForTimeout(700);
      await tap(go);
      const unit = await p.evaluate(() => document.getElementById("unitTypeSelect").value);
      check(`${at}: a whole sūrah is still chosen after the way out by ${way}`, unit === "surah", unit);
      await b.ctx.close();
    }
    // a Note already open in block 3 keeps its words and its place
    {
      const b = await start({ w, h, lang, code: edits?.blocks ?? null, page: edits?.page ?? null });
      const p = b.page; p.setDefaultTimeout(8000);
      const tap = async (sel) => { await p.evaluate((x) => document.querySelector(x)?.click(), sel); await p.waitForTimeout(900); };
      await p.evaluate(() => document.querySelectorAll("#wheelContainer .wheel-seg[data-key]")[1].dispatchEvent(new MouseEvent("click", { bubbles: true }))); await p.waitForTimeout(700);
      await tap('.ac [data-ac-panel="action"][aria-expanded="false"]'); await tap("#tabNoteBtn");
      await p.waitForSelector("#noteOpener:not([hidden])");
      await p.waitForFunction(() => document.querySelector("#noteOpener iframe").contentDocument?.querySelector("[data-edit-body]"), null, { timeout: 20000 }).catch(() => {});
      await p.evaluate(() => { const d = document.querySelector("#noteOpener iframe").contentWindow; d.__mark = 7; const t = d.document.querySelector("[data-edit-body]"); t.focus(); d.document.execCommand("insertText", false, "Bismillah typed"); });
      const note = () => p.evaluate(() => { const n = document.getElementById("noteOpener"), d = n.querySelector("iframe").contentWindow, r = n.getBoundingClientRect(), c = (document.querySelector('.pcb-block[data-win] .pcb-body') ?? document.querySelector('[data-pcb="wheel"] .pcb-body')).getBoundingClientRect();
        return { open: !n.hidden && r.width > 0, mark: d.__mark ?? 0, text: !!d.document.querySelector("[data-edit-body]")?.textContent.includes("Bismillah typed"), over: Math.abs(r.x - c.x) <= 10 && Math.abs(r.right - c.right) <= 10, x: Math.round(r.x), place: document.querySelector('[data-pcb="wheel"] .pcb-num').textContent.replace(/[০-৯]/g, (z) => "০১২৩৪৫৬৭৮৯".indexOf(z)) }; });
      await tap('.ac [data-ac-act="go:read"]'); await p.waitForTimeout(700);
      const during = await note();
      // W2 (the Owner, 1 Jan 2027): with the card in block 3 the Note is in a window of its own, so it stays put while block 3 changes place.
      check(`${at}: an open Note keeps its words in its own window while block 3 moves to place 2`, during.open && during.mark === 7 && during.text && during.over && during.place === "2", during);
      await tap("[data-pcb-list]");
      const after = await note();
      check(`${at}: and again when the places go back`, after.open && after.mark === 7 && after.text && after.over && after.x === during.x && after.place === "3", after);
      await b.ctx.close();
    }
  }
}

// Stage 2b: "Clicking a Surah ... will open the mushaf page in the 2nd Block ... Clicking a word/Ayah opens the Word/Ayah card in the 2nd block; the
// 1st block remains; the 3rd block (wheel) remains but instantly shows the selected Word/ Ayah status in the wheel".
async function pages(edits = null, check = record, only = null) {
  const sizesHere = only ?? (edits ? [[1366, 768, "en"]] : [[1366, 768, "en"], [1100, 700, "bn"], [1920, 1080, "en"]]);
  await Promise.all(sizesHere.map(async ([w, h, lang]) => {
    const at = `page ${lang} ${w}`;
    const { ctx, page } = await start({ w, h, lang, code: edits?.blocks ?? null, page: edits?.page ?? null });
    page.setDefaultTimeout(6000);
    const errors = []; page.on("pageerror", (e) => errors.push(e.message));
    const see = () => page.evaluate(() => {
      const B = (id) => document.querySelector(`[data-pcb="${id}"]`), seen = (e) => { const r = e?.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0; };
      const box = B("approaches").querySelector(".pcb-body").getBoundingClientRect();
      const inside = (e) => { const r = e?.getBoundingClientRect(); return !!r && r.width > 0 && Math.abs(r.left - box.left) <= 2 && Math.abs(r.right - box.right) <= 2 && r.top >= box.top - 2 && r.bottom <= box.bottom + 2; };
      const cutIn = (root) => [...root.querySelectorAll("button, select, h2, h3")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).visibility !== "hidden" && (r.left < box.left - 1 || r.right > box.right + 1); }).map((e) => e.id || e.className).slice(0, 5);
      const word = document.getElementById("quranWordCardMount"), ayah = document.querySelector("#ayahActionSheetOverlay.open .ayah-sheet"), read = document.getElementById("readView"), wheel = document.querySelector("#wheelContainer svg")?.getBoundingClientRect(), wb = B("wheel").querySelector(".pcb-body").getBoundingClientRect();
      return { on: document.body.classList.contains("pc-blocks"), view: B("approaches").dataset.view, back: seen(B("approaches").querySelector('[data-pcb-do="back"]')), page: inside(read), word: inside(word), ayah: inside(ayah), list: seen(B("surah").querySelector(".rc-row")), sideways: document.documentElement.scrollWidth - innerWidth,
        cut: cutIn(!word.hidden && seen(word) ? word : ayah ?? read), here: document.querySelector("#wheelContainer .mk-here")?.dataset.mkKey ?? "", marks: !!document.querySelector("#wheelContainer [data-mk-wheel]"), hub: document.getElementById("wheelHubUnitLine1").textContent, veiled: document.getElementById("wheelStageWrap").classList.contains("wheel-veiled"),
        wheel: Math.round(wheel?.width ?? 0), wheelIn: !!wheel && wheel.left >= wb.left - 1 && wheel.right <= wb.right + 1 && wheel.bottom <= wb.bottom + 1, bar: [...document.querySelectorAll("#wheelBar .wheel-bar-btn")].filter((e) => e.scrollWidth > e.clientWidth + 1).length, scroll: document.getElementById("readScroll").scrollTop };
    });
    const surah = async (n) => { await page.click(`[data-pcb="surah"] .rc-row[data-rc-kind="surah"][data-rc-n="${n}"]`); await page.waitForFunction((k) => document.querySelector(`[data-pcb="approaches"] #readView:not([hidden]) [data-word-occurrence*=":${k}:"]`), n); await page.waitForTimeout(500); };
    const tapWord = async (k) => { const l = page.locator('#readView [data-word-occurrence]:not([data-ayah-marker]):visible').nth(k); const id = await l.getAttribute("data-word-occurrence"); await l.click(); await page.waitForTimeout(450); return id.split(":").slice(2); };
    const tapAyah = async (k) => { const l = page.locator("#readView [data-ayah-marker]:visible").nth(k); const id = await l.getAttribute("data-ayah-marker"); await l.click(); await page.waitForTimeout(500); return id; };
    const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/pcb2-${n}-${lang}-${w}.png` }); };
    const w0 = (await see()).wheel;
    await page.evaluate(() => { document.querySelector("#wheelSidebarContainer .ways-toggle-all")?.click(); const l = document.querySelector("#wheelSidebarContainer .ways-list"); (l.scrollHeight > l.clientHeight + 4 ? l : document.getElementById("wheelSidebarContainer")).scrollTop = 40; });
    const listTop = () => page.evaluate(() => document.querySelector("#wheelSidebarContainer .ways-list").scrollTop + document.getElementById("wheelSidebarContainer").scrollTop);
    const listAt = await listTop(), listCan = await page.evaluate(() => ["#wheelSidebarContainer .ways-list", "#wheelSidebarContainer"].some((q) => { const e = document.querySelector(q); return e.scrollHeight > e.clientHeight + 4; }));
    await surah(112); let s = await see(); await shot("page");
    check(`${at}: the surah's page fills block 2, with the list and the wheel beside it and a ← back`, s.on && s.view === "page" && s.page && s.list && s.back && s.wheelIn && s.sideways <= 0, s);
    check(`${at}: nothing on the page's bar or the wheel's bar is cut`, s.cut.length === 0 && s.bar === 0, s);
    // a word
    const o = await tapWord(2); s = await see(); await shot("word");
    check(`${at}: a word opens its card in block 2, over the page`, s.view === "word" && s.word && s.list && s.back && s.cut.length === 0 && s.sideways <= 0, s);
    check(`${at}: the wheel at once shows that word among its āyah's words, unveiled and whole`, s.marks && !s.veiled && s.here.endsWith(`:${o.join(":")}`) && s.wheelIn, [o, s]);
    const mark = () => page.evaluate(() => document.querySelector("#wheelContainer .mk-here")?.outerHTML ?? ""), m0 = await mark();
    const tapped = await page.evaluate(() => { const b = [...document.querySelectorAll("#quranWordCardMount button")].find((x) => /Learned Easy|সহজে/.test(x.textContent) && x.getClientRects().length); b?.click(); return !!b; });
    await page.waitForTimeout(700);
    check(`${at}: a mark tapped on the Word card shows on the wheel at once`, tapped && !!m0 && (await mark()) !== m0, [tapped, m0.slice(0, 200)]);
    await page.click("#quranWordCardMount [data-word-card-move]:not([disabled]) >> nth=-1"); await page.waitForTimeout(450); const s2 = await see();
    check(`${at}: the next word on the card moves the wheel with it`, s2.here && s2.here !== s.here, [s.here, s2.here]);
    await page.click(act("approaches", "back")); await page.waitForTimeout(400); s = await see();
    check(`${at}: ← gives the page back, and the wheel the reader had`, s.view === "page" && s.page && !s.word && !s.marks && s.here === "", s);
    // an āyah
    const a = await tapAyah(1); s = await see(); await shot("ayah");
    check(`${at}: an āyah opens its card in block 2`, s.view === "ayah" && s.ayah && s.list && s.back && s.cut.length === 0 && s.sideways <= 0, s);
    const digits = (x) => x.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));
    check(`${at}: the wheel is now that āyah's, named in its centre`, digits(s.hub).includes(a.split(":")[1]) && !s.marks && s.wheelIn && s.wheel >= 200, [a, s]);
    if (!edits || edits.status) { // a status recorded on the card shows on the wheel at once
      const fills = () => page.evaluate(() => [...document.querySelectorAll("#wheelContainer .wheel-seg")].map((e) => e.outerHTML).join(""));
      const f0 = await fills();
      const did = await page.evaluate(async () => {
        const root = document.querySelector("#ayahActionSheetMount");
        for (const b of root.querySelectorAll('.ayah-sec-toggle[aria-expanded="false"], .ayah-sec-toggle[aria-checked="false"]')) b.click();
        await new Promise((r) => setTimeout(r, 300));
        const sel = root.querySelector("select"); if (sel && !sel.value) { sel.value = [...sel.options].find((x) => x.value)?.value; sel.dispatchEvent(new Event("change", { bubbles: true })); await new Promise((r) => setTimeout(r, 300)); }
        const b = [...document.querySelectorAll("#ayahActionSheetMount [data-approach-stage-btn]")].filter((x) => !x.disabled && x.getAttribute("aria-pressed") !== "true").at(-1);
        b?.click(); return b?.outerHTML.slice(0, 120) ?? "";
      });
      await page.waitForTimeout(900);
      check(`${at}: a stage recorded on the āyah's card changes the wheel at once`, !!did && (await fills()) !== f0, did || "no stage button found");
    }
    // a slice while the āyah's card is open: the Approach Card is for that āyah, and ← leaves block 2 alone
    await page.evaluate(() => document.querySelectorAll("#wheelContainer .wheel-seg[data-key]")[1].dispatchEvent(new MouseEvent("click", { bubbles: true }))); await page.waitForTimeout(600);
    const card = await page.evaluate(() => ({ in3: !!document.querySelector('[data-pcb="wheel"] .ac'), type: document.getElementById("unitTypeSelect").value, ayah: document.getElementById("ayahSelect").value }));
    check(`${at}: a slice opens the Approach Card in block 3 for that āyah`, card.in3 && card.type === "ayah" && card.ayah === a.split(":")[1] && (await see()).ayah, [a, card]);
    await page.evaluate(() => document.querySelector('.ac [data-ac-act="leave"]')?.click()); await page.waitForTimeout(400); s = await see();
    check(`${at}: its ← gives the wheel back and block 2 keeps the āyah's card`, s.ayah && s.wheel >= 200, s);
    await page.click(act("approaches", "back")); await page.waitForTimeout(350);
    check(`${at}: ← from the āyah's card is the page again`, (await see()).view === "page");
    // collapse and pop out while it holds the page
    await page.click(bar("approaches")); await page.waitForTimeout(150); await page.click(bar("approaches")); await page.waitForTimeout(250);
    await page.click(act("approaches", "pop")); await page.waitForTimeout(250); s = await see();
    check(`${at}: collapsed, brought back and popped out, the page is still there`, s.page && s.view === "page", s);
    await page.click(act("approaches", "pop")); await page.waitForTimeout(150);
    // the Read view's own full screen, and back
    await page.evaluate(() => document.getElementById("hideChromeBtn").click()); await page.waitForTimeout(400);
    const full = await page.evaluate(() => ({ on: document.body.classList.contains("pc-blocks"), w: document.getElementById("readView").getBoundingClientRect().width, wheel: document.getElementById("wheelPopupView").getClientRects().length }));
    for (let k = 0; k < 3 && !(await see().catch(() => ({ on: false }))).on; k++) { await page.evaluate(() => document.getElementById("hideChromeBtn").click()); await page.waitForTimeout(350); }
    s = await see();
    check(`${at}: the page's own full screen takes the whole window, and leaving it brings the blocks back`, !full.on && full.w > w * 0.6 && !full.wheel && s.on && s.page && s.wheelIn, [full, s]);
    // back to the Approaches
    await page.click(act("approaches", "back")); await page.waitForTimeout(500); s = await see();
    check(`${at}: ← from the page is the Approaches list, where it was, and the wheel its first size`, s.view === "" && !s.back && Math.abs(s.wheel - w0) <= 3 && (!listCan || listAt > 0) && Math.abs((await listTop()) - listAt) <= 2, [s, w0, listAt, listCan]);
    // Explore leaves the blocks; Approach returns to them
    await page.evaluate(() => document.getElementById("tabExploreBtn").click()); await page.waitForTimeout(400);
    const ex = await page.evaluate(() => ({ on: document.body.classList.contains("pc-blocks"), home: document.getElementById("readView").parentElement.id, sheet: document.getElementById("ayahActionSheetOverlay").parentElement === document.body }));
    check(`${at}: leaving the blocks puts every part back where it lives`, !ex.on && ex.home === "stage" && ex.sheet, ex);
    check(`${at}: no page errors`, errors.length === 0, errors);
    await ctx.close();
  }));
}

// Stage 2c: "Clicking any other action opens the act in the 3rd Block. (Example, note, Writing, Poster etc.)", each with a way back to the wheel.
async function actions(edits = null, check = record) {
  await Promise.all((edits ? [[1366, 768, "en"]] : [[1366, 768, "en"], [1100, 700, "bn"], [1920, 1080, "en"]]).map(async ([w, h, lang]) => {
    const at = `act ${lang} ${w}`;
    const { ctx, page } = await start({ w, h, lang, code: edits?.blocks ?? null, page: edits?.page ?? null, file: edits?.file ?? null });
    page.setDefaultTimeout(8000);
    const errors = []; page.on("pageerror", (e) => errors.push(e.message));
    const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/pcb3-${n}-${lang}-${w}.png` }); };
    const see = (sel) => page.evaluate((q) => {
      // W2: an act lies in block 3 or in a window of its own; `frame` is whichever holds it, and every measure below is against it.
      const B = (id) => document.querySelector(`[data-pcb="${id}"]`), e = document.querySelector(q), r = e?.getBoundingClientRect();
      const frame = [...document.querySelectorAll(".pcb-block[data-win]")].find((w) => { const k = w.querySelector(".pcb-body").getBoundingClientRect(); return !!r && Math.abs(k.y - r.y) <= 2 && Math.abs(k.x + 8 - r.x) <= 3; }) ?? B("wheel");
      const b = frame.querySelector(".pcb-body").getBoundingClientRect(), back = frame.querySelector('[data-pcb-do="back"]');
      const vis = (n) => !!n && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== "hidden";
      const front = (n) => { const k = n?.getBoundingClientRect(); const hit = k && document.elementFromPoint(k.x + k.width / 2, k.y + k.height / 2); return !!hit && n.contains(hit); };
      const cut = vis(e) ? [...e.querySelectorAll("button, select, input")].filter((x) => { const k = x.getBoundingClientRect(); return k.width > 0 && getComputedStyle(x).visibility !== "hidden" && (k.left < r.left - 1 || k.right > r.right + 1); }).map((x) => x.textContent.slice(0, 20)) : [];
      const kids = vis(e) ? [...e.querySelectorAll(".ws-line button, .rnp-bar > *")].filter((x) => x.getClientRects().length).map((x) => x.getBoundingClientRect()) : [];
      const lap = kids.some((a, i) => kids.some((c, j) => j > i && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1));
      return { on: document.body.classList.contains("pc-blocks"), shown: vis(e), front: front(e), fits: !!r && r.left >= b.left && r.right <= b.right && r.left - b.left <= 10 && b.right - r.right <= 10 && Math.abs(r.top - b.top) <= 1 && b.bottom - r.bottom <= 10 && r.bottom <= b.bottom,
        rect: r && [r.x, r.y, r.width, r.height].map(Math.round), body: [b.x, b.y, b.width, b.height].map(Math.round), title: frame.querySelector(".pcb-title").textContent, frame: frame.dataset.pcb, win: frame.hasAttribute("data-win"), wins: document.querySelectorAll(".pcb-block[data-win]").length, back: vis(back) && front(back) ? back.title : "", ownBar: [...(e?.querySelectorAll(".no-bar, .no-close, .rnp-close, .rnp-back, [data-ws='close'], .mm-min-btn, .mm-full-btn, .no-h, .rnp-win-h") ?? [])].filter(vis).length,
        cut, lap, wheel: Math.round(document.querySelector("#wheelContainer svg")?.getBoundingClientRect().width ?? 0), wheelSeen: vis(document.querySelector("#wheelContainer svg")), list: vis(B("surah").querySelector(".rc-row")), view: B("approaches").dataset.view, blocks: ["surah", "approaches"].every((i) => B(i).dataset.mode === "dock"), sideways: document.documentElement.scrollWidth - innerWidth };
    }, sel);
    const press = (sel) => page.evaluate((q) => document.querySelector(q).click(), sel);
    const back = async (of = null) => { await page.click(act(of?.frame ?? "wheel", "back")); await page.waitForTimeout(500); };
    const W = { en: { wheel: "Back to the wheel", card: "Back to the Approach Card" }, bn: { wheel: "চাকায় ফিরে যান", card: "পদ্ধতি কার্ডে ফিরুন" } }[lang];
    const NOTE = "#noteOpener", SHEET = "#writingSheet", PANE = "#readNotePane", POSTER = "#pcPoster";
    const first = await see(NOTE);
    // a Note
    await press("#tabNoteBtn"); await page.waitForSelector(`${NOTE}:not([hidden])`);
    await page.waitForFunction(() => document.querySelector("#noteOpener iframe").contentDocument?.querySelector("[data-edit-body]"), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(400); let s = await see(NOTE); await shot("note");
    check(`${at}: Note opens in block 3, filling it, and nothing else moves`, s.on && s.shown && s.front && s.fits && s.list && s.blocks && s.view === "" && !s.wheelSeen && s.sideways <= 0, s);
    check(`${at}: block 3 is named for it, with a ← back to the wheel, and its own bar is gone`, s.title !== first.title && s.title.length > 2 && s.back === W.wheel && s.ownBar === 0, s);
    const typed = () => page.evaluate(() => { const d = document.querySelector("#noteOpener iframe").contentWindow; const b = d.document.querySelector("[data-edit-body]"); return { mark: d.__mark ?? 0, text: b?.textContent.includes("Bismillah typed") ?? false }; });
    await page.evaluate(() => { const d = document.querySelector("#noteOpener iframe").contentWindow; d.__mark = 7; const b = d.document.querySelector("[data-edit-body]"); if (b) { b.focus(); d.document.execCommand("insertText", false, "Bismillah typed"); } });
    const kept = async (what) => { const k = await typed(), q = await see(NOTE); check(`${at}: ${what}: the Note follows and what was typed is still there`, k.mark === 7 && k.text && q.shown && q.fits, [k, q]); };
    let q = await look(page);
    await drag(page, q.approaches.r - 3, 420, -40, 0); await kept("block 3 widened by its side");
    q = await look(page); await drag(page, q.wheel.x + 160, q.wheel.y + 20, -90, 40); check(`${at}: dragged by its title it is popped out`, (await look(page)).wheel.mode === "float"); await kept("block 3 dragged");
    q = await look(page); await drag(page, q.wheel.r - 4, q.wheel.b - 4, -30, -40); check(`${at}: its corner is in reach beside the Note`, Math.abs((await look(page)).wheel.w - q.wheel.w + 30) <= 3, [q.wheel, (await look(page)).wheel]); await kept("block 3 resized");
    await page.click(act("wheel", "full")); await page.waitForTimeout(200); s = await see(NOTE); check(`${at}: ⛶ gives the Note the window`, s.shown && s.front && s.rect[2] >= w - 20, s);
    await page.click(act("wheel", "full")); await page.click("[data-pcb-reset]"); await page.waitForTimeout(200);
    await page.click(bar("wheel")); await page.waitForTimeout(200); check(`${at}: collapsed, the Note goes out of sight with its block`, !(await see(NOTE)).shown);
    await page.click(bar("wheel")); await page.waitForTimeout(250); await kept("block 3 collapsed and brought back");
    // a surah while the Note is open: "stays"
    await page.click('[data-pcb="surah"] .rc-row[data-rc-kind="surah"][data-rc-n="112"]'); await page.waitForFunction(() => document.querySelector('[data-pcb="approaches"] #readView:not([hidden]) [data-ayah-marker]')); await page.waitForTimeout(500);
    s = await see(NOTE); check(`${at}: a surah opens in block 2 and the Note stays`, s.view === "page" && s.shown && s.fits, s); await kept("a surah opened");
    await page.click(act("approaches", "back")); await page.waitForTimeout(400);
    // the Approach Card takes block 3 and the Note steps out to a window of its own, both in sight (W2, the Owner, 1 Jan 2027)
    await page.evaluate(() => document.querySelector('[data-pcb="approaches"] .ways-list [data-key]').click()); await page.waitForTimeout(500);
    s = await see('[data-pcb="wheel"] .ac'); const aside = await see(NOTE);
    check(`${at}: an Approach chosen now opens its card in block 3 and the Note moves to its own window`, s.shown && s.front && s.back === "" && aside.shown && aside.front && aside.win && aside.fits && aside.wins === 1, [s, aside]);
    await press('.ac [data-ac-act="leave"]'); await page.waitForTimeout(500); await kept("the card's Back");
    // the Writing sheet opens beside the Note's window, in a window of its own
    await press("#tabWritingBtn"); await page.waitForSelector(SHEET); await page.waitForFunction(() => document.querySelector("#writingSheet .ws-page canvas")); await page.waitForTimeout(700);
    s = await see(SHEET); await shot("writing");
    check(`${at}: Writing opens in a window of its own, in front, nothing cut or overlapping`, s.shown && s.front && s.win && s.wins === 2 && s.fits && s.cut.length === 0 && !s.lap && s.ownBar === 0 && s.list && !!s.back && (await see(NOTE)).shown, s);
    await back(s); await kept("← from the Writing sheet");
    // Explore and back: the Note steps aside, and returns
    await press("#tabExploreBtn"); await page.waitForTimeout(500);
    const ex = await page.evaluate(() => ({ on: document.body.classList.contains("pc-blocks"), note: document.getElementById("noteOpener").getClientRects().length }));
    await page.evaluate(() => document.getElementById("tabApproachBtn").click()); await page.waitForTimeout(700);
    check(`${at}: on another screen the Note steps aside`, !ex.on && ex.note === 0, ex); await kept("back from Explore");
    // Esc in block 3
    await page.focus(act((await see(NOTE)).frame, "back")); await page.keyboard.press("Escape"); await page.waitForTimeout(700); s = await see(NOTE);
    check(`${at}: Esc in the Note's window closes it and the wheel is there, whole`, !s.shown && s.wheelSeen && s.wheel <= first.wheel + 3 && s.wheel >= first.wheel - 26 /* the "Tracking: …" line, there once a surah was opened, takes 22px */ && s.title === first.title && s.back === "", [first, s]);
    // Writing from the Approach Card
    await page.evaluate(() => document.querySelectorAll("#wheelContainer .wheel-seg[data-key]")[1].dispatchEvent(new MouseEvent("click", { bubbles: true }))); await page.waitForTimeout(400);
    await press("#tabWritingBtn"); await page.waitForSelector(SHEET); await page.waitForTimeout(600); s = await see(SHEET); const card = await see('[data-pcb="wheel"] .ac');
    check(`${at}: with the Approach Card open Writing takes a window of its own and the card stays in sight`, s.front && s.win && !!s.back && card.shown && card.front, [s, card]);
    await back(s); s = await see('[data-pcb="wheel"] .ac'); check(`${at}: closing it leaves the card`, s.shown && s.front, s);
    await press('.ac [data-ac-act="leave"]'); await page.waitForTimeout(400);
    // the Ayah card: Note, Notes pane, Poster; the card stays
    await page.click('[data-pcb="surah"] .rc-row[data-rc-kind="surah"][data-rc-n="112"]'); await page.waitForFunction(() => document.querySelector('[data-pcb="approaches"] #readView:not([hidden]) [data-ayah-marker]')); await page.waitForTimeout(400);
    const stage = await see(NOTE);
    await page.locator("#readView [data-ayah-marker]:visible").nth(1).click(); await page.waitForTimeout(600);
    await press("#ayahActionSheetMount [data-ayah-sheet-note]"); await page.waitForSelector(`${NOTE}:not([hidden])`); await page.waitForTimeout(900); s = await see(NOTE); await shot("ayah-note");
    check(`${at}: the Āyah card's Note opens in block 3 and the card stays in block 2`, s.shown && s.front && s.fits && s.view === "ayah" && s.back === W.wheel, s);
    await back(); await page.waitForTimeout(400); s = await see(NOTE);
    check(`${at}: ← gives the wheel back and the card is still there`, !s.shown && s.wheelSeen && s.view === "ayah", s);
    await press("#ayahActionSheetMount [data-ayah-sheet-poster]"); await page.waitForFunction(() => document.querySelector("#pcPoster iframe")?.contentDocument?.querySelector("[data-ap-choose]")).catch(() => {}); await page.waitForTimeout(600); if (!page.url().includes("quranrevival.html")) { check(`${at}: Poster opens in block 3, the page is not left, the card stays`, false, page.url()); await ctx.close(); return; } s = await see(POSTER); await shot("poster");
    const inPoster = await page.evaluate(() => { const d = document.querySelector("#pcPoster iframe").contentDocument; return { back: d.getElementById("apBack").getClientRects().length, side: d.documentElement.scrollWidth - d.documentElement.clientWidth }; });
    check(`${at}: Poster opens in block 3, the page is not left, the card stays`, s.shown && s.front && s.fits && s.view === "ayah" && s.back === W.wheel && inPoster.back === 0 && inPoster.side <= 0 && page.url().includes("quranrevival.html"), [s, inPoster]);
    await back(); s = await see(POSTER); check(`${at}: ← from the Poster is the wheel, the card still there`, !s.shown && s.wheelSeen && s.view === "ayah", s);
    // Writing from the Ayah card, unsaved ink
    await press("#ayahActionSheetMount [data-ayah-sheet-writing]"); await page.waitForSelector(SHEET); await page.waitForFunction(() => document.querySelector("#writingSheet .ws-ink")); await page.waitForTimeout(900); s = await see(SHEET);
    check(`${at}: the Āyah card's Writing opens in block 3 and the card stays`, s.shown && s.front && s.fits && s.view === "ayah", s);
    await wsPress(page, '[data-ws="write"]'); const ink = await page.locator(`${SHEET} .ws-ink`).first().boundingBox();
    await drag(page, ink.x + ink.width / 2, ink.y + 60, 50, 30);
    const px = () => page.evaluate(() => { const c = document.querySelector("#writingSheet .ws-ink"); if (!c?.width) return 0; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
    const inked = await px();
    await press("#tabWritingBtn"); await page.waitForTimeout(500);
    const asked = await page.evaluate(() => document.querySelector("#writingSheet [data-ws-confirm]")?.hidden === false);
    check(`${at}: Writing pressed again asks before unsaved writing is dropped, and keeps it`, inked > 20 && asked && (await px()) > 20, [inked, asked]);
    await page.click(`${SHEET} [data-ws="keep"]`);
    await press("#tabExploreBtn"); await page.waitForTimeout(500); const hid = await see(SHEET).catch(() => ({ shown: true })); const vis = await page.evaluate(() => getComputedStyle(document.getElementById("writingSheet")).visibility);
    await page.keyboard.press("Escape"); await page.waitForTimeout(150);
    await page.evaluate(() => document.getElementById("tabApproachBtn").click()); await page.waitForTimeout(700); s = await see(SHEET);
    check(`${at}: on another screen the sheet is out of sight, and its writing returns with it`, vis === "hidden" && s.shown && s.fits && (await px()) > 20, [vis, s]);
    await page.click(act((await see(SHEET)).frame, "back")); await page.waitForTimeout(200); await page.click(`${SHEET} [data-ws="close-anyway"]`); await page.waitForTimeout(400); s = await see(SHEET);
    check(`${at}: ← asks about the writing, then gives the wheel back`, !s.shown && s.wheelSeen, s);
    // the Notes pane under the Writing sheet, a language switch with both open, and paper
    await press("#readNotesBtn"); await page.waitForSelector(`${PANE}:not([hidden])`); await page.waitForTimeout(700); s = await see(PANE); await shot("pane");
    check(`${at}: the Notes pane opens in block 3, its search kept, nothing cut or overlapping`, s.shown && s.front && s.fits && s.cut.length === 0 && !s.lap && s.ownBar === 0 && s.back === W.wheel, s);
    const place = () => page.evaluate(() => [localStorage.getItem("mmsa-read-note-window"), document.getElementById("readNotePane").style.left].join()); const p0 = await place(), pr = await page.locator(`${PANE} .rnp-journey`).boundingBox(); await drag(page, pr.x - 3, pr.y + 3, -60, 30);
    check(`${at}: its bar no longer moves it, nor the place it keeps for other screens`, (await see(PANE)).fits && (await place()) === p0, [p0, await place()]);
    await press("#tabWritingBtn"); await page.waitForSelector(SHEET); await page.waitForTimeout(800);
    await page.emulateMedia({ media: "print" }); const paper = await page.evaluate(() => { const e = document.getElementById("writingSheet"), c = getComputedStyle(e); return [c.position, e.getBoundingClientRect().width >= innerWidth - 40, e.parentElement.tagName, [...document.body.children].filter((x) => x !== e && x.getClientRects().length && getComputedStyle(x).display !== "none").length]; }); await page.emulateMedia({ media: null });
    check(`${at}: on paper the sheet is the page, not the block`, paper[0] === "static" && paper[1] && paper[3] === 0, paper);
    const isBn = (x) => /[\u0980-\u09FF]/.test(x), other = lang === "en" ? "bn" : "en";
    const pick = (l) => page.evaluate((v) => { const e = document.getElementById("navAppLangSelect"); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }, l);
    await pick(other); await page.waitForTimeout(1800); s = await see(SHEET); const [tool, unitName] = await page.evaluate(() => ["write", "unit"].map((k) => document.querySelector(`#writingSheet [data-ws="${k}"]`).textContent));
    check(`${at}: a language switch reaches the title, the ← and the open sheet`, s.shown && s.fits && [s.title, s.back, tool, unitName].every((x) => isBn(x) === (other === "bn")), [s.title, s.back, tool, unitName]);
    await pick(lang); await page.waitForTimeout(1500);
    await press("#readNotesBtn"); await page.waitForTimeout(500); s = await see(PANE);
    check(`${at}: Notes pressed with the sheet in front brings the pane to the front`, s.shown && s.front, s);
    await back(s); s = await see(SHEET); check(`${at}: and closing it leaves the sheet in front`, s.shown && s.front, s);
    await back(s); s = await see(SHEET); check(`${at}: then the wheel`, !s.shown && s.wheelSeen && s.back === "" && s.wins === 0, s);
    // narrower: the Note is its own window again
    await press("#tabNoteBtn"); await page.waitForSelector(`${NOTE}:not([hidden])`); await page.waitForTimeout(700); await page.evaluate(() => { document.querySelector("#noteOpener iframe").contentWindow.__mark = 9; });
    await page.setViewportSize({ width: 1060, height: h }); await page.waitForTimeout(500);
    const own = await page.evaluate(() => { const e = document.getElementById("noteOpener"), r = e.getBoundingClientRect(); return { cls: e.className, bar: e.querySelector(".no-close").getClientRects().length, w: r.width, mark: e.querySelector("iframe").contentWindow.__mark }; });
    check(`${at}: narrower than the blocks the Note is its own window again, unharmed`, !/pcb/.test(own.cls) && own.bar === 1 && own.w >= 420 && own.mark === 9, own);
    check(`${at}: no page errors`, errors.length === 0, errors);
    await ctx.close();
  }));
}

const MAP_SEED = `
(function () {
  window.__stubApplyBatches = true; window.__stubRecordTxData = true;
  var own = { tenantId: "t1", ownerPersonId: "p1", ownerUid: "test-uid", schemaVersion: 1 };
  function ts(d) { return { toDate: function () { return new Date(d || "2026-09-01T10:00:00Z"); }, toMillis: function () { return new Date(d || "2026-09-01T10:00:00Z").getTime(); } }; }
  DATA.noteFolders = []; DATA.notes = []; DATA.notePlacements = []; DATA.noteRevisions = []; DATA.noteSections = []; DATA.noteTags = []; DATA.noteTagLinks = []; DATA.noteLinks = [];
  function F(id, name, parent, order) { DATA.noteFolders.push(Object.assign({ _id: "t1__" + id, folderId: id, name: name, parentFolderId: parent, semanticRole: "user", order: order, status: "active", updatedAt: ts() }, own)); }
  function N(id, title, day) { DATA.notes.push(Object.assign({ _id: "t1__" + id, noteId: id, title: title, bodyHtml: "<p>" + title + " body.</p>", currentRevisionId: "rev-" + id, status: "active", pinned: false, createdAt: ts("2026-08-0" + day + "T09:00:00Z"), updatedAt: ts("2026-09-0" + day + "T10:00:00Z") }, own)); }
  function P(id, note, folder, order) { DATA.notePlacements.push(Object.assign({ _id: "t1__" + id, placementId: id, noteId: note, folderId: folder, order: order, status: "active" }, own)); }
  // a real-length folder name, as the Owner's own tree has
  F("fA", "(03) (000 - 000) :|: Mapping My Journey :|:", null, 0); F("fB", "(04) (001 - 010) Mindfulness (TAQWA) - :|: Being MINDFUL is the KEY :|:", null, 1);
  N("n1", "Mapping My Journey - A bird's-eye view of WHERE you STAND, Where you LACK and Where you NEED to WORK on your Deen", 1); N("n2", "Not only acquiring knowledge but remaining FOCUSed is the KEY to Jannah", 2);
  P("p1", "n1", "fA", 0); P("p2", "n2", "fA", 1);
})();`

// Stage 2d: "When the notebook is opened ... The Folder tree on the left and the Blank note block on the right", "1st block Surah list."
async function map(edits = null, check = record) {
  await Promise.all((edits ? [[1366, 768, "en"]] : [[1366, 768, "en"], [1100, 700, "bn"], [1920, 1080, "en"]]).map(async ([w, h, lang]) => {
    const at = `map ${lang} ${w}`;
    const { ctx, page } = await start({ w, h, lang, seed: MAP_SEED, code: edits?.blocks ?? null, page: edits?.page ?? null, file: edits?.file ?? null });
    if (edits?.map) await ctx.route("**/app/journey-map.html*", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: edits.map }));
    page.setDefaultTimeout(9000);
    const errors = []; page.on("pageerror", (e) => errors.push(e.message));
    const shot = async (n) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/pcb4-${n}-${lang}-${w}.png` }); };
    const see = () => page.evaluate(() => {
      const one = (id, sel) => { const B = document.querySelector(`[data-pcb="${id}"]`), e = document.querySelector(sel), k = B.querySelector(".pcb-body").getBoundingClientRect(), r = e?.getBoundingClientRect(), hit = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2), b = B.querySelector('[data-pcb-do="back"]');
        return { ok: !!hit && e.contains(hit) && r.left >= k.left && r.right <= k.right && k.width - r.width <= 20 && k.height - r.height <= 12, title: B.querySelector(".pcb-title").textContent, back: b.hidden ? "" : b.title }; };
      const w = document.querySelector("#wheelContainer svg");
      return { on: document.body.classList.contains("pc-blocks"), tree: one("approaches", "#journeyTray"), note: one("wheel", "#noteOpener"), surah: !!document.querySelector('[data-pcb="surah"] .rc-row')?.getClientRects().length, view: document.querySelector('[data-pcb="approaches"]').dataset.view, wheel: !!w && getComputedStyle(w).visibility !== "hidden" && w.getClientRects().length > 0, list: !!document.querySelector("#wheelSidebarContainer .ways-list")?.getClientRects().length && getComputedStyle(document.querySelector("#wheelSidebarContainer .ways-list")).visibility !== "hidden", side: document.documentElement.scrollWidth - innerWidth };
    });
    const fr = async (sel) => (await page.waitForSelector(`${sel} iframe`, { state: "attached" })).contentFrame();
    const back = async (id) => { await page.click(act(id, "back")); await page.waitForTimeout(700); };
    await page.evaluate(() => document.getElementById("tabJourneyBtn").click()); await page.waitForSelector("#noteOpener:not([hidden])");
    let tree = await fr("#journeyTray"), note = await fr("#noteOpener");
    await tree.waitForSelector('.folder-row[data-folder-id="fA"] [data-folder-name]', { timeout: 15000 }); await note.waitForSelector("#blankSheet, [data-edit-body]", { timeout: 15000 }); await page.waitForTimeout(500);
    let s = await see(); await shot("open");
    check(`${at}: The Map opens as the folder tree in block 2 and a blank sheet in block 3, the Surah list stays`, s.on && s.tree.ok && s.note.ok && s.surah && s.tree.title.length > 2 && s.tree.back && s.note.back && s.side <= 0, s);
    const cut = await Promise.all([tree, note].map((f) => f.evaluate(() => [document.documentElement.scrollWidth - document.documentElement.clientWidth, document.documentElement.clientWidth]))); check(`${at}: neither runs off its block`, cut.every((c) => c[0] <= 0), cut);
    const log = (f) => f.evaluate(() => JSON.stringify(window.__fsLog ?? [])), nl = await log(note), tl = await log(tree); // the tree's own log is the positive control
    check(`${at}: the blank sheet has read no Notes and made nothing yet`, /notePlacements/.test(tl) && !/notePlacements/.test(nl) && await note.evaluate(() => document.getElementById("notePane").hidden), nl.slice(0, 300));
    // a Note chosen in the tree opens in block 3
    await tree.click('.folder-row[data-folder-id="fA"] [data-folder-name]'); await tree.waitForSelector('#folderNotes [data-note-id="n1"] [data-note-open]'); await tree.click('#folderNotes [data-note-id="n1"] [data-note-open]');
    const body = (f) => f.evaluate(() => ({ open: !document.getElementById("notePane").hidden, text: document.getElementById("notePane").textContent.includes("WHERE you STAND"), text2: document.getElementById("notePane").textContent.includes("FOCUSed"), blank: !!document.getElementById("blankSheet"), over: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    await note.waitForFunction(() => !document.getElementById("notePane").hidden).catch(() => {}); await page.waitForTimeout(500);
    let b = await body(note), t2 = await body(tree); s = await see(); await shot("note");
    check(`${at}: a Note pressed in the tree opens in block 3, and the tree keeps its list`, b.open && b.text && !b.blank && b.over <= 0 && !t2.open && s.tree.ok && s.note.ok && s.note.title.length > 5, [b, t2, s]);
    check(`${at}: the Note's block is the widest, and its long title keeps to the bar's own height`, await page.evaluate(() => { const r = (i, q = "") => document.querySelector(`[data-pcb="${i}"]${q}`).getBoundingClientRect(); return r("wheel").width > r("approaches").width && r("wheel", " .pcb-bar").height <= 46; }));
    // written there, seen in the tree
    await note.waitForFunction(() => { const e = document.querySelector("[data-pane-edit-toggle]"); return e && !e.disabled; }).catch(() => {}); await page.waitForTimeout(600);
    await page.click('#pcBlocks [data-no-tool="edit"]'); await note.waitForSelector("[data-edit-title], [data-edit-body]"); 
    const titled = await note.evaluate(() => { const i = document.querySelector("#notePane input[data-edit-title], #notePane [data-edit-title]"); if (!i) return false; i.focus(); if ("value" in i) i.value = "Renamed beside the tree"; else i.textContent = "Renamed beside the tree"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; });
    await page.click('#pcBlocks [data-no-tool="edit"]'); await tree.waitForFunction(() => document.getElementById("folderNotes").textContent.includes("Renamed beside the tree"), null, { timeout: 6000 }).catch(() => {});
    check(`${at}: a title changed in block 3 is in the tree's list at once, and in the block's title`, titled && await tree.evaluate(() => document.getElementById("folderNotes").textContent.includes("Renamed beside the tree")) && await page.waitForFunction(() => /Renamed/.test(document.querySelector('[data-pcb="wheel"] .pcb-title').textContent), null, { timeout: 3000 }).then(() => true, () => false), [titled, (await see()).note.title]);
    // another Note while one is being written
    await page.click('#pcBlocks [data-no-tool="edit"]'); await note.waitForSelector("[data-edit-body]"); await note.evaluate(() => { const e = document.querySelector("[data-edit-body]"); e.focus(); document.execCommand("insertText", false, "Kept words "); });
    await tree.click('#folderNotes [data-note-id="n2"] [data-note-open]'); await note.waitForFunction(() => document.getElementById("notePane").textContent.includes("FOCUSed")).catch(() => {}); await page.waitForTimeout(500);
    b = await body(note); check(`${at}: another Note takes its place in the same window`, b.open && b.text2 && !b.text, b);
    await tree.click('#folderNotes [data-note-id="n1"] [data-note-open]'); await page.waitForTimeout(900);
    check(`${at}: and what was being written in the first one was saved`, await note.evaluate(() => document.getElementById("notePane").textContent.includes("Kept words")));
    // a save that fails keeps the Note, its words and the editor where they are
    await note.waitForFunction(() => { const e = document.querySelector("[data-pane-edit-toggle]"); return e && !e.disabled; }).catch(() => {}); await page.click('#pcBlocks [data-no-tool="edit"]'); await note.waitForSelector("[data-edit-body]");
    await note.evaluate(() => { window.__stubFailTx = true; const e = document.querySelector("[data-edit-body]"); e.focus(); document.execCommand("insertText", false, "Not saved words "); });
    await tree.click('#folderNotes [data-note-id="n2"] [data-note-open]'); await page.waitForTimeout(1500);
    const held = await note.evaluate(() => document.getElementById("notePane").textContent.includes("Not saved words")), told = await page.evaluate(() => { const m = document.querySelector("#noteOpener .no-msg"); return !m.hidden && m.textContent.length > 5; });
    check(`${at}: if it cannot be saved it stays open, and the reader is told`, held && told && !(await body(note)).text2, [held, told]);
    await note.evaluate(() => { window.__stubFailTx = false; }); await tree.click('#folderNotes [data-note-id="n2"] [data-note-open]'); await page.waitForTimeout(1200); await tree.click('#folderNotes [data-note-id="n1"] [data-note-open]'); await page.waitForTimeout(900);
    // a surah: the page is in front of the tree, ← gives the tree back where it was
    await page.click('[data-pcb="surah"] .rc-row[data-rc-kind="surah"][data-rc-n="112"]'); await page.waitForFunction(() => document.querySelector('[data-pcb="approaches"] #readView:not([hidden]) [data-ayah-marker]')); await page.waitForTimeout(600); s = await see();
    check(`${at}: a surah opens its page in block 2 in front of the tree, the Note stays`, !s.tree.ok && s.view === "page" && s.note.ok && s.tree.back.length > 2, s);
    await back("approaches"); s = await see();
    check(`${at}: ← gives the tree back, its list still open`, s.tree.ok && s.view === "" && await tree.evaluate(() => document.getElementById("noteLayout").classList.contains("list-open")), s);
    // ← on the Note: the wheel; the tree stays; then a Note again
    await back("wheel"); s = await see(); check(`${at}: ← on the Note gives the wheel, the tree stays`, s.wheel && s.tree.ok && !s.note.ok, s);
    await tree.click('#folderNotes [data-note-id="n2"] [data-note-open]'); await page.waitForSelector("#noteOpener:not([hidden])"); note = await fr("#noteOpener"); await note.waitForFunction(() => document.getElementById("notePane") && !document.getElementById("notePane").hidden).catch(() => {});
    check(`${at}: a Note pressed then opens block 3 again`, (await body(note)).text2 && (await see()).note.ok);
    // Explore and back
    await page.evaluate(() => document.getElementById("tabExploreBtn").click()); await page.waitForTimeout(600); const ex = await page.evaluate(() => ["journeyTray", "noteOpener"].map((i) => document.getElementById(i).getClientRects().length));
    await page.evaluate(() => document.getElementById("tabApproachBtn").click()); await page.waitForTimeout(900); s = await see();
    check(`${at}: on another screen both step aside`, ex.every((x) => !x), ex);
    check(`${at}: coming back gives the tree and the Note back`, s.tree.ok && s.note.ok && (await body(note)).text2, s);
    await page.evaluate(() => document.getElementById("tabApproachBtn").click()); await page.waitForTimeout(500); s = await see();
    check(`${at}: Approach then shows the Approaches again, the Note is kept`, !s.tree.ok && s.list && s.note.ok, s);
    await back("wheel");
    // the blank sheet: typing starts the Note, nothing typed is lost, and the tree shows it
    await page.evaluate(() => document.getElementById("tabJourneyBtn").click()); await page.waitForSelector("#noteOpener:not([hidden])"); tree = await fr("#journeyTray"); note = await fr("#noteOpener");
    await tree.waitForSelector('.folder-row[data-folder-id="fA"]', { timeout: 15000 }); await note.waitForSelector("#blankSheet", { timeout: 15000 }); await page.waitForTimeout(500);
    await note.focus("#blankSheet"); await page.keyboard.type("Salam", { delay: 25 }); await note.waitForSelector("[data-edit-body]", { timeout: 9000 }).catch(() => {}); await page.waitForTimeout(700);
    check(`${at}: typing on the blank sheet makes the Note and keeps every letter`, await note.evaluate(() => /Salam/.test(document.querySelector("[data-edit-body]")?.textContent ?? "")), await note.evaluate(() => document.querySelector("[data-edit-body]")?.textContent ?? "no editor"));
    await tree.click('.folder-row[data-folder-id="fA"] [data-folder-name]').catch(() => {}); await page.waitForTimeout(1500);
    check(`${at}: the new Note is in the tree's folder`, await tree.evaluate(() => document.querySelectorAll("#folderNotes [data-note-leaf]").length) === 3, await tree.evaluate(() => document.querySelectorAll("#folderNotes [data-note-leaf]").length)); await shot("new");
    // ← on the tree with a blank sheet beside it: both go
    await back("wheel"); await back("approaches"); s = await see(); check(`${at}: ← on the tree gives the Approaches back`, !s.tree.ok && s.list && s.wheel, s);
    await page.evaluate(() => document.getElementById("tabJourneyBtn").click()); await page.waitForTimeout(1500); await back("approaches"); s = await see();
    check(`${at}: closing the tree closes an untouched blank sheet with it`, !s.tree.ok && !s.note.ok && s.wheel && s.list, s);
    // narrower: the notebook is one window again, and a Note opens in it
    await page.evaluate(() => document.getElementById("tabJourneyBtn").click()); tree = await fr("#journeyTray"); await tree.waitForSelector('.folder-row[data-folder-id="fA"] [data-folder-name]', { timeout: 15000 }); await page.waitForTimeout(500);
    await page.setViewportSize({ width: 1060, height: h }); await page.waitForTimeout(600); await page.evaluate(() => { const c = document.querySelector("#noteOpener:not([hidden]) .no-close"); c?.click(); }); await page.waitForTimeout(500);
    await tree.click('.folder-row[data-folder-id="fA"] [data-folder-name]'); await tree.click('#folderNotes [data-note-id="n1"] [data-note-open]'); await page.waitForTimeout(700);
    check(`${at}: narrower than the blocks the notebook is one window and holds its own Note`, (await body(tree)).open && await page.evaluate(() => !/pcb/.test(document.getElementById("journeyTray").className) && document.querySelector("#journeyTray .jt-close").getClientRects().length > 0));
    check(`${at}: no page errors`, errors.length === 0, errors);
    await ctx.close();
  }));
}

if (process.argv.includes("--map") && !process.argv.includes("--prove")) { await map(); console.log(`${passed} passed, ${failed.length} failed`); await browser.close(); process.exit(failed.length ? 1 : 0); }
if (process.argv.includes("--acts") && !process.argv.includes("--prove")) { await actions(); console.log(`${passed} passed, ${failed.length} failed`); await browser.close(); process.exit(failed.length ? 1 : 0); }
if (process.argv.includes("--reading")) { await reading(); console.log(`\n${passed} passed, ${failed.length} failed`); await browser.close(); process.exit(failed.length ? 1 : 0); }
if (process.argv.includes("--look")) { await pages(); await browser.close(); process.exit(failed.length ? 1 : 0); }
if (process.argv.includes("--prove") && process.argv.includes("--map")) { // one break at a time, in the served copy only
  const F = (f) => fs.readFileSync(f, "utf8"), jm = F("app/journey-map.html"), html = F("app/quranrevival.html"), tray = F("app/js/journey-tray.js");
  const M = [
    ["blocks", "the tree goes to block 3", 'specOf.get(el)?.block ?? "wheel"', '"wheel"', "The Map opens as"],
    ["blocks", "a surah's page stays behind the tree", "{ pageOver = true; label(); layout(); }", "{}", "in front of the tree", ["      seenView = view(); pageOver = !!seenView;", "      seenView = view();"]],
    ["blocks", "a long title grows the bar", "-webkit-line-clamp: 2;", "-webkit-line-clamp: 9;", "long title"],
    ["page", "no blank sheet", 'if (!pcBlocks.holds("wheel")) openNewNoteHere({ blank: true', 'if (false) openNewNoteHere({ blank: true', "The Map opens as|stopped"],
    ["page", "the blank Note is made at once", "openNewNoteHere({ blank: true,", "openNewNoteHere({ blank: false,", "made nothing yet"],
    ["page", "Approach leaves the tree", 'if (pcBlocks?.holds("approaches")) trayMod?.closeJourneyTray();', "", "Approach then shows"],
    ["page", "an untouched blank sheet is left behind", "if (noteOpenerMod?.isBlankSheet()) noteOpenerMod.closeNewNote({ quiet: true });", "", "untouched blank"],
    ["map", "a Note opens inside the tree", "if (sideMode) { openBeside(noteId); return; }", "", "opens in block 3, and the tree"],
    ["map", "the tree is not told of a change", "function tellBeside(n) {", "function tellBeside(n) { return;", "in the tree's list at once"],
    ["map", "what was being written is dropped", "if (paneView.noteId !== null && !(await closeNewNote()))", "if (false)", "if it cannot be saved"],
    ["map", "typed letters are lost", 'document.execCommand("insertText", false, typedEarly);', "", "keeps every letter"],
    ["page", "the tree keeps sending Notes away when narrow", "onPlace: (el, on) => trayMod?.setJourneySide(on)", "onPlace: () => {}", "one window and holds its own Note", null, ["journey-tray.js", tray.replace("else setJourneySide(false, ev.data.noteId);", "")]],
  ];
  let bad = 0;
  const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7), L = only ? M.filter((m) => new RegExp(only).test(m[1])) : M;
  const run = async ([where, name, from, to, want, also, file]) => {
    let src = { blocks: SRC, page: html, map: jm }[where];
    if (src.split(from).length !== 2) { console.log(`  UNPROVEN ${name}: anchor not found once`); bad++; return; }
    src = src.replace(from, () => to); if (also && src.includes(also[0])) src = src.replace(also[0], () => also[1]);
    const fails = []; let threw = "";
    await map({ [where]: src, file }, (n, ok) => { if (!ok) fails.push(n); }).catch((x) => { threw = `stopped: ${String(x.message).split("\n")[0]}`; });
    const hit = [...fails, threw].some((n) => new RegExp(want).test(n)); if (!hit) bad++;
    console.log(`  ${hit ? "PROVEN  " : "UNPROVEN"} ${name} -> ${fails.slice(0, 3).join(" | ") || "nothing failed"} ${threw.slice(0, 100)}`);
  };
  for (let i = 0; i < L.length; i += 4) await Promise.all(L.slice(i, i + 4).map(run));
  await browser.close(); process.exit(bad ? 1 : 0);
}
if (process.argv.includes("--prove") && process.argv.includes("--acts")) { // one break at a time, in the served copy only
  const html = fs.readFileSync("app/quranrevival.html", "utf8"), ws = fs.readFileSync("app/js/writing-sheet.js", "utf8"), mm = fs.readFileSync("app/js/minimise.js", "utf8");
  const M = [
    ["blocks", "the act does not follow the block", "stack(); placeActs();\n  }\n  function label", "stack();\n  }\n  function label", "Note opens in block 3"],
    ["blocks", "a collapsed block leaves its act on the page", 'el !== head || hidden', "el !== head", "collapsed, the Note goes"],
    ["blocks", "the side handles are covered", "const EDGE = 8", "const EDGE = 0", "its corner is in reach"],
    ["blocks", "the card opens under the act", "pile = [...pile.filter((x) => x !== CARD), CARD];", "pile = [CARD, ...pile.filter((x) => x !== CARD)];", "opens its card over the Note"],
    ["blocks", "Esc is not answered", "e.stopImmediatePropagation(); closeAct();", "e.stopImmediatePropagation();", "Esc in block 3"],
    ["blocks", "acts do not step aside", "const aside = mq.matches && !onLanding();", "const aside = false;", "on another screen the Note"],
    ["blocks", "nothing comes back from another screen", "for (const el of away.splice(0)) if (el.isConnected", "for (const el of []) if (el.isConnected", "back from Explore"],
    ["blocks", "the window keeps the block's place when narrower", 'function release(el) { el.classList.remove("pcb-act", "pcb-act-under");', "function release(el) {", "narrower than the blocks"],
    ["blocks", "the window's own bar still drags it", ") e.stopPropagation();\n    }, true);\n    window.addEventListener(\"blur\"", ") void 0;\n    }, true);\n    window.addEventListener(\"blur\"", "its bar no longer moves"],
    ["blocks", "an act pressed again stays underneath", "if (isUnder(e.target)) front(e.target);", "", "brings it to the front"],
    ["blocks", "the block's look goes on paper too", "@media screen {\n  .pcb-act {", "@media all {\n  .pcb-act {", "on paper"],
    ["page", "the Ayah card closes for its Note", "        staysOpen: () => !!pcBlocks?.active(), // J199: the Note, the Writing sheet and the Poster open in block 3\n", "", "the card stays in block 2"],
    ["page", "the Poster leaves the page", "if (pcBlocks?.active()) { openPosterInBlock(surah, ayahNum); return; }", "", "Poster opens in block 3"],
    ["page", "a language switch does not reach the sheet", "      relabelBlockActs();\n", "", "a language switch reaches"],
    ["page", "unsaved writing is dropped", "if (kept) { pcBlocks?.front(kept); return; }", "", "asks before unsaved", ["writing-sheet.js", ws.replace("if (!openSheet?.dirty?.()) return null; openSheet.ask();", "if (!openSheet) return null; openSheet.destroy();")]],
    ["file", "Explore collapses it before the blocks see it", 'if (shown(root) && !root.matches(".pcb-act")', "if (shown(root) && true", "a surah|pane|sheet|Note", ["minimise.js", mm]],
  ];
  let bad = 0;
  const run = async ([where, name, from, to, want, file]) => {
    const src = where === "blocks" ? SRC : where === "page" ? html : file[1];
    if (src.split(from).length !== 2) { console.log(`  UNPROVEN ${name}: anchor not found once`); bad++; return; }
    const broken = src.replace(from, () => to), fails = [];
    const e = where === "blocks" ? { blocks: broken } : where === "page" ? { page: broken, file } : { file: [file[0], broken] };
    let threw = ""; await actions(e, (n, ok) => { if (!ok) fails.push(n); }).catch((x) => { threw = String(x.message).split("\n")[0]; });
    const hit = fails.some((n) => new RegExp(want).test(n)); if (!hit) bad++;
    console.log(`  ${hit ? "PROVEN  " : "UNPROVEN"} ${name} -> ${fails.slice(0, 3).join(" | ") || "nothing failed"}${threw ? ` (stopped: ${threw.slice(0, 90)})` : ""}`);
  };
  const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7), L = only ? M.filter((m) => new RegExp(only).test(m[1])) : M;
  for (let i = 0; i < L.length; i += 4) await Promise.all(L.slice(i, i + 4).map(run));
  await browser.close(); process.exit(bad ? 1 : 0);
}
if (process.argv.includes("--prove")) {
  const M = [
    ["a drag counts as a click", "if (far) save(); else if (!cancelled) toggleMin(id);", "toggleMin(id);", "bar drag:"],
    ["the others keep their width on a collapse", 'docked = ids.filter((id) => state.blocks[id].mode === "dock");\n    strip', 'docked = [...ids];\n    strip', "collapse: the other two"],
    ["scroll is not kept", "function giveScroll(id) {", "function giveScroll(id) { return;", "way back:"],
    ["elements are not moved back", "for (const id of IDS) homes[id].replaceWith(els[id]);", "", "narrower than 1100"],
    ["the shared side pops the block out", "if (!other) {", "if (true) {", "side:"],
    ["nothing is remembered", "localStorage.setItem(KEY, JSON.stringify(rest));", "", "kept:"],
    ["a late banner is not noticed", "seen.observe(strip); seen.observe(host);\n", "seen.observe(strip); return;\n", "late banner:"],
    ["reset leaves the modes", "function reset() { state = { ...freshState(), splitCols: { ...SPLIT_COLS } };", "function reset() { state.cols = { ...DEFAULT_COLS };", "Reset layout"],
  ];
  let bad = 0;
  const run = async ([name, from, to, want]) => {
    if (SRC.split(from).length !== 2) { console.log(`  UNPROVEN  ${name}: text found ${SRC.split(from).length - 1} times`); bad++; return; }
    const failed = []; try { await behaviour(SRC.replace(from, () => to), (n, ok) => { if (!ok) failed.push(n); }); } catch (e) { failed.push("stopped early"); }
    const hit = failed.some((f) => f.startsWith(want));
    console.log(`  ${hit ? "PROVEN  " : "UNPROVEN"}  ${name} -> ${failed.slice(0, 3).join(" | ") || "nothing failed"}`); if (!hit) bad++;
  };
  if (!process.argv.includes("--pages")) { // the card's own joins
    const PAGE = fs.readFileSync("app/quranrevival.html", "utf8");
    for (const [name, key, src, from, to, want] of [
      ["the card is not put in the block", "page", PAGE, 'pcBlocks?.cover("wheel") ?? null', "null", "card en 1366: a slice"],
      ["the list keeps the old language", "page", PAGE, "pcBlocks.relayout(); renderReadContents();", "", "card en 1366: a language change"],
      ["the wheel is not given back", "blocks", SRC, "c.remove(); if (id", "if (id", "card en 1366: Back gives"],
    ]) {
      const failed = []; if (src.split(from).length !== 2) failed.push("ANCHOR"); else await approachCard({ [key]: src.replace(from, () => to) }, (n, ok) => { if (!ok) failed.push(n); }).catch(() => failed.push("stopped early"));
      const hit = failed.some((f) => f.startsWith(want)); console.log(`  ${hit ? "PROVEN  " : "UNPROVEN"}  ${name} -> ${failed.slice(0, 2).join(" | ")}`); if (!hit) bad++;
    }
  }
  { // stage 2b's joins
    const PAGE = fs.readFileSync("app/quranrevival.html", "utf8");
    const P = [
      ["the wheel does not follow", "page", PAGE, "      if (at === pcWheelAt) return;\n", "      return;\n", "page en 1366: the wheel at once"],
      ["the wheel stays on the first word", "page", PAGE, 'return { kind: "word", surah: o.surah, ayah: o.ayah, position: o.position, unitKey:', 'return { kind: "word", surah: o.surah, ayah: o.ayah, position: o.position, unitKey: pcWheelAt ||', "page en 1366: the next word"],
      ["the reader's wheel is not given back", "page", PAGE, "wheelKind = pcWheelWas.kind; ", "", "page en 1366: ← gives the page back"],
      ["the slice ignores the āyah", "page", PAGE, "if (focus && focus.surah === currentSurahNum", "if (false && focus.surah === currentSurahNum", "page en 1366: a slice opens"],
      ["the wheel ignores the āyah's own record", "page", PAGE, "const focus = pcWheelFocus(); // J199: the āyah", "const focus = null; // J199: the āyah", "page en 1366: a stage recorded"],
      ["the card is not held by the block", "blocks", SRC, ".pcb-block #quranWordCardMount:not([hidden]) {", ".pcb-nothing {", "page en 1366: a word opens"],
      ["the lent parts are not put back", "blocks", SRC, "for (const [el, home] of lentHomes) home.replaceWith(el);", "", "page en 1366: leaving the blocks"],
      ["the blocks stay in the page's full screen", "page", PAGE, '(stageView === "read" && readChromeState === 0)', 'stageView === "read"', "page en 1366: the page's own full screen"],
      ["the list jumps to its top", "blocks", SRC, "if (!seenView) requestAnimationFrame", "if (false) requestAnimationFrame", "page en 1366: ← from the page"],
    ];
    await Promise.all([0, 1, 2].map(async (k) => { for (let i = k; i < P.length; i += 3) {
      const [name, key, src, from, to, want] = P[i], failed = [];
      if (src.split(from).length !== 2) failed.push(`ANCHOR ${src.split(from).length - 1}`); else await pages({ [key]: src.replace(from, () => to), status: true }, (n, ok) => { if (!ok) failed.push(n); }).catch((e) => failed.push(`stopped early ${String(e).slice(0, 80)}`));
      const hit = failed.some((f) => f.startsWith(want)); console.log(`  ${hit ? "PROVEN  " : "UNPROVEN"}  ${name} -> ${failed.slice(0, 3).join(" | ")}`); if (!hit) bad++;
    } }));
  }
  { // J199, 1 Jan 2027: the card in place 2, the reading in place 3
    const PAGE = fs.readFileSync("app/quranrevival.html", "utf8");
    for (const [name, key, src, from, to, want] of [
      ["a reading view does not move the card", "page", PAGE, 'if (go !== "card") pcBlocks?.split();', "", "card in place 2"],
      ["the way back keeps the card in place 2", "page", PAGE, "pcBlocks?.split(false);", "", "Back to the Approach Card gives"],
      ["the list bar does nothing", "blocks", SRC, "splitOn = false; toList(); label(); layout();", "", "the Approaches bar brings"],
    ]) {
      const failed = []; if (src.split(from).length !== 2) failed.push("ANCHOR"); else await reading({ [key]: src.replace(from, () => to) }, (n, ok) => { if (!ok) failed.push(n); }).catch(() => failed.push("stopped early"));
      const hit = failed.some((f) => f.includes(want)); console.log(`  ${hit ? "PROVEN  " : "UNPROVEN"}  ${name} -> ${failed.slice(0, 2).join(" | ")}`); if (!hit) bad++;
    }
  }
  if (process.argv.includes("--pages")) { await browser.close(); process.exit(bad ? 1 : 0); }
  await Promise.all([0, 1, 2].map(async (k) => { for (let i = k; i < M.length; i += 3) await run(M[i]); })); // three at a time
  await browser.close(); process.exit(bad ? 1 : 0);
}
await viewNames().catch((e) => record("the view names ran to their end", false, String(e).split("\n")[0]));
await Promise.all([behaviour(null).catch((e) => record("behaviour ran to its end", false, String(e).split("\n")[0])), sizes(), approachCard().catch((e) => record("the card ran to its end", false, String(e).split("\n")[0])), pages().catch((e) => record("the pages ran to their end", false, String(e).split("\n")[0]))]);
await reading().catch((e) => record("the reading places ran to their end", false, String(e).split("\n")[0]));
await browser.close();
console.log(`\n==== PC blocks: ${passed} passed, ${failed.length} failed ====`);
process.exit(failed.length ? 1 : 0);
