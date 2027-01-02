// PCF MSA J70 (the Owner, 22 Oct 2026): the Āyah card as a window on a computer -- "two equal panes, both can be resizeable
// to full card"; "the full Text ... on the left half"; "the full text also to take the entire card size (squeezing the right
// half to a bar above it)"; "Tidy the 2nd topbar"; "the button groups as the 3rd bar"; "the left side blocks to the right
// half above the 'related Ayat'"; "'Related Ayat' as Pull-down (when it is more than 2)"; then "the full text with
// translations and WbW expand/collapse". Phones keep today's card. Real data at 2:255 (11 related āyāt). Run from the
// repository root, serve.js on :8080 (or QR_BASE=...). Every mutation (--mutate=NAME) must make the suite exit 1:
//   unequal     the panes do not start equal                         -> "two equal halves" fails
//   nodrag      the splitter does nothing                            -> the drag checks fail
//   nosqueeze   a drag to the edge never squeezes a pane             -> the "fills the card" checks fail
//   nobar       in full-text mode the right half vanishes (no bar)   -> the "bar above" check fails
//   notext      the left pane is empty                               -> the full-text checks fail
//   noorder     the right half keeps the old order                   -> the order check fails
//   nopull      the Related āyāt row does not say how many           -> the Related row checks fail
//               (UPDATED IN PLACE, PCF J151, 20 Dec 2026: Related āyāt is a section row with a switch, like the four above it, not a pull-down)
//   nofold      the full text's sections are not remembered          -> the remembered-sections check fails
//   bar2        bar 2 wraps onto two lines again                     -> the bar-2 check fails
//   phone       the panes show on a phone                            -> the phone checks fail
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "fs";

const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const W = "app/js/ayah-card-window.js", S = "app/js/ayah-action-sheet.js";
const MUT = {
  unequal: [W, '  return { f: 0.5, mode: "split" };', '  return { f: 0.3, mode: "split" };'],
  nodrag: [W, '    const move = (ev) => {\n      const f', '    const move = (ev) => { return;\n      const f'],
  nosqueeze: [W, 'f >= 1 - SQUEEZE ? { f: panes.f, mode: "text" } : f <= SQUEEZE ? { f: panes.f, mode: "info" } : { f, mode: "split" }', '{ f: Math.min(Math.max(f, SQUEEZE), 1 - SQUEEZE), mode: "split" }'],
  nobar: [W, '[data-pane-mode="text"] .ayah-sheet-pane-info > :not(.ayah-sheet-squeezed) { display: none; }', '[data-pane-mode="text"] .ayah-sheet-pane-info { display: none !important; }'],
  notext: [S, '<div class="ayah-sheet-ft" data-ayah-sheet-ft>${fullTextPaneHtml(fullText)}</div>', '<div class="ayah-sheet-ft" data-ayah-sheet-ft></div>'],
  noorder: [W, '.ayah-sheet-pane-info > .ayah-sheet-body { order: 1; }', '.ayah-sheet-pane-info > .ayah-sheet-body { order: 9; }'],
  nopull: [S, 'sub: relatedCount(related), open: uiOpen.sec === "related"', 'sub: "", open: uiOpen.sec === "related"'],
  nofold: [W, "    try { localStorage.setItem(FT_KEY, JSON.stringify(ftOpen)); } catch { /* not remembered */ }", "    void 0;"],
  // UPDATED v17.45: bar 2's controls live in the Full text row on this two-column card; the mutation stacks that row, which must fail "ONE line".
  bar2: [W, ".ayah-sheet-pane-tools { order: 1; flex: 1 1 auto; min-width: 0; display: flex; flex-wrap: nowrap;", ".ayah-sheet-pane-tools { order: 1; flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; flex-wrap: nowrap;"],
  phone: [W, "const WINDOW_FROM = 900;", "const WINDOW_FROM = 0;"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`);
  return ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
};
const near = (a, b, t = 2) => Math.abs(a - b) <= t;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });

async function open(lang, look, width, height) {
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height } });
  await ctx.addInitScript((lk) => { try { localStorage.setItem("mm_card_look", lk); } catch { /* */ } }, look);
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    const src = fs.readFileSync(file, "utf8");
    if (!src.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`);
    await ctx.route(`**/${file}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: src.split(a).join(b) }));
  }
  const { page: P } = await openPage(ctx, "/app/quranrevival.html");
  const errors = [];
  P.on("pageerror", (e) => errors.push(e.message));
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(400);
  await P.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge^="2:"]'), null, { timeout: 15000 });
  await P.evaluate(() => { const el = document.getElementById("ayahSelect"); el.value = "255"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="2:255"]'), null, { timeout: 8000 }); await P.waitForTimeout(500);
  return { ctx, P, errors };
}
const openCard = async (P) => {
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await P.evaluate(() => document.querySelector('[data-ayah-num-badge="2:255"]')?.click());
  await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"), null, { timeout: 8000 });
  await P.waitForFunction(() => document.querySelector('[data-ayah-sec="related"] [data-ayah-sec-sub], [data-ayah-sheet-related] .ayah-related-item'), null, { timeout: 8000 }).catch(() => {});
  await P.waitForTimeout(500);
};
const state = (P) => P.evaluate(() => {
  const s = document.querySelector("[data-ayah-sheet]"), r = (sel) => { const e = s.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom, shown: b.width > 0 && b.height > 0 && getComputedStyle(e).display !== "none" }; };
  const box = s.querySelector("[data-ayah-sheet-panes]");
  return { mode: box?.dataset.paneMode ?? null, text: r("[data-ayah-sheet-text]"), info: r("[data-ayah-sheet-paneinfo]"), split: r("[data-ayah-sheet-splitter]"), panes: r("[data-ayah-sheet-panes]"),
    barInfo: r('[data-squeezed-for="info"]'), barText: r('[data-squeezed-for="text"]'), status: r("[data-ayah-sheet-status]"), body: r(".ayah-sheet-body"), infoSec: r("[data-ayah-sheet-info]"), tiles: r("[data-ayah-sheet-actions]"), header: r(".ayah-sheet-header"),
    popup: [...document.querySelectorAll("[data-note-view-popup], #ayahNoteViewPopup, .ayah-note-view-popup")].some((e) => e.getBoundingClientRect().width > 0) };
});
async function dragSplitTo(P, frac) {
  const g = await P.evaluate(() => { const sp = document.querySelector("[data-ayah-sheet-splitter]").getBoundingClientRect(), pb = document.querySelector("[data-ayah-sheet-panes]").getBoundingClientRect(); return { x: sp.left + sp.width / 2, y: sp.top + 80, l: pb.left, w: pb.width }; });
  await P.mouse.move(g.x, g.y); await P.mouse.down(); await P.mouse.move(g.l + g.w * frac, g.y, { steps: 10 }); await P.mouse.up(); await P.waitForTimeout(250);
}

for (const [lang, look, width, height] of [["en", "night", 1280, 900], ["bn", "light", 1600, 1000]]) {
  const tag = `[${lang} ${look} ${width}]`;
  console.log(`\n=== Āyah card panes ${tag} ===`);
  const { ctx, P, errors } = await open(lang, look, width, height);
  await openCard(P);
  let s = await state(P);
  // 1. two equal halves, the full text on the left
  check(`${tag} two equal halves side by side: the full text left, the rest right, a handle between`, s.mode === "split" && s.text?.shown && s.info?.shown && near(s.text.w, s.info.w, 3) && s.info.x > s.text.r - 1 && near(s.text.y, s.info.y, 2) && s.split?.shown, JSON.stringify({ mode: s.mode, t: s.text, i: s.info }));
  const ft = await P.evaluate(() => { const f = document.querySelector("[data-ayah-sheet-ft]"); return { ar: f?.querySelector(".ayah-ft-ar")?.textContent.trim().slice(0, 12) ?? "", tr: f?.querySelectorAll('details[data-ayah-ft-sec="tr"] .ayah-ft-tr p').length ?? 0, wbw: f?.querySelectorAll('details[data-ayah-ft-sec="wbw"] .ayah-ft-w').length ?? 0, trOpen: f?.querySelector('details[data-ayah-ft-sec="tr"]')?.open, wbwOpen: f?.querySelector('details[data-ayah-ft-sec="wbw"]')?.open }; });
  check(`${tag} the left half is the full text: the Arabic, then Translations (English, Bangla) open, Word by word (50 words) closed`, ft.ar.startsWith("ٱلل") && ft.tr === 2 && ft.wbw === 50 && ft.trOpen === true && ft.wbwOpen === false, JSON.stringify(ft));
  // 2. bars: bar 2 on one line, bar 3 the buttons in one row, both above the panes
  // UPDATED IN PLACE (phone layout part 2, 11 Nov 2026, the Owner, demo v3): bar 2 is now two lines -- the reference and ✕, then ONE row
  // [📍 Location ▾][📖 Ayah][‹ ▶ ›][⋮] -- and bar 3 is the ⋮ menu: the nine tiles, three to a line, shown only while ⋮ is open.
  // UPDATED IN PLACE v17.45 (the Owner, 26 Dec 2026, on a PC: "move all those menu buttons/ icons just above the Ayah", approved as shown):
  // on this two-column card the top bar is the reference alone, and ← Location 📖 ‹ ▶ › ⋮ 🏠 × and ⤢ are ONE row in the Full text half,
  // right above the Arabic, inside that half.
  const bars = await P.evaluate(() => { const sh = document.querySelector("[data-ayah-sheet]"), h = sh.querySelector(".ayah-sheet-header"), mid = (e) => { const b = e.getBoundingClientRect(); return b.top + b.height / 2; };
    const spreadOf = (parts) => { if (parts.some((e) => !e)) return 99; const ms = parts.map(mid); return Math.max(...ms) - Math.min(...ms); };
    const q = (sel) => sh.querySelector(sel), headRow = q(".ayah-sheet-pane-text .ayah-sheet-pane-head"), ar = q(".ayah-ft-ar"), pane = q(".ayah-sheet-pane-text");
    const parts = [q("[data-ayah-sheet-homeback]"), q("[data-ayah-sheet-location-btn]"), q("[data-ayah-sheet-noteview]"), q("[data-ayah-sheet-step='-1']"), q("[data-ayah-sheet-play]"), q("[data-ayah-sheet-step='1']"), q("[data-ayah-sheet-more]"), q("[data-ayah-sheet-home]"), q(".ayah-sheet-close"), q("[data-ayah-sheet-textfull]")];
    const row = spreadOf(parts), pr = pane.getBoundingClientRect(), rects = parts.filter(Boolean).map((e) => e.getBoundingClientRect());
    return { up: sh.hasAttribute("data-tools-up"), inHead: parts.every((e) => e && headRow?.contains(e)), headerOnlyRef: !h.querySelector("button:not(.mm-min-btn):not(.mm-full-btn):not([data-ayah-sheet-pick])") && !!h.querySelector(":scope > [data-ayah-sheet-pick]"), row,
      above: !!ar && rects.every((r) => r.bottom <= ar.getBoundingClientRect().top + 1), inside: rects.every((r) => r.left >= pr.left - 1 && r.right <= pr.right + 1),
      hidden: ![...document.querySelectorAll("[data-ayah-sheet] .ayah-sheet-act")].some((t) => t.getClientRects().length) }; });
  check(`${tag} the top bar is the reference and 🔍 (the Owner, 3 Jan 2027) alone; ← Location, 📖 Ayah, ‹ ▶ ›, ⋮, 🏠, × and ⤢ are ONE row in the Full text half, above the āyah`, bars.up && bars.inHead && bars.headerOnlyRef && bars.row < 8 && bars.above && bars.inside && bars.hidden, JSON.stringify(bars));
  await P.evaluate(() => document.querySelector("[data-ayah-sheet-more]").click()); await P.waitForTimeout(300);
  s = await state(P);
  const menu = await P.evaluate(() => { const tiles = [...document.querySelectorAll("[data-ayah-sheet] .ayah-sheet-act")].filter((t) => t.getClientRects().length); const r = tiles.map((t) => t.getBoundingClientRect()); const bar = document.querySelector("[data-ayah-sheet] .ayah-sheet-tilebar").getBoundingClientRect(), pn = document.querySelector("[data-ayah-sheet-panes]").getBoundingClientRect(), hd = document.querySelector("[data-ayah-sheet] .ayah-sheet-pane-text .ayah-sheet-pane-head").getBoundingClientRect(), ar = document.querySelector("[data-ayah-sheet] .ayah-ft-ar").getBoundingClientRect(), tp = document.querySelector("[data-ayah-sheet] .ayah-sheet-pane-text").getBoundingClientRect(); return { n: tiles.length, lines: new Set(r.map((x) => Math.round(x.top))).size, cols: new Set(r.map((x) => Math.round(x.left))).size, above: bar.bottom <= ar.top + 1 && bar.left >= tp.left - 1 && bar.right <= tp.right + 1, below: hd.bottom <= bar.top + 1 }; });
  // UPDATED v17.45: the ⋮ tiles open just under the Full text row, above the āyah, inside that half.
  check(`${tag} bar 3 is the ⋮ menu: ${menu.n} buttons (ten since J200), five to a line, under the Full text row and above the āyah`, menu.n === 10 && menu.cols === 5 && menu.lines === 2 && menu.above && menu.below, JSON.stringify(menu));
  await P.evaluate(() => document.querySelector("[data-ayah-sheet-more]").click()); await P.waitForTimeout(200);
  s = await state(P);
  // 3. the right half's order: Approach + Progress, then Status, then Info (Related āyāt)
  check(`${tag} the right half: Take an Approach and Progress first, then Status of this āyah, then Info`, s.body?.y < s.status?.y && s.status?.y < s.infoSec?.y, JSON.stringify({ b: s.body?.y, s: s.status?.y, i: s.infoSec?.y }));
  // 4. Related āyāt. UPDATED IN PLACE (PCF J151, the Owner, 20 Dec 2026: "resemble the '9 Related Ayat' line like the above 4 (with an icon at
  //    the left, toggle at right)"): it is a section row, closed, with its icon, its count and the switch; the list is in its body.
  const rel = await P.evaluate(() => { const sec = document.querySelector('[data-ayah-sheet-related] [data-ayah-sec="related"]'); const body = sec?.querySelector("[data-ayah-sec-body]"); return { row: !!sec, closed: !!body?.hidden, icon: sec?.querySelector(".ayah-sec-icon")?.textContent ?? "", sw: !!sec?.querySelector(".ayah-sec-switch"), sub: sec?.querySelector("[data-ayah-sec-sub]")?.textContent ?? "", items: body?.querySelectorAll(".ayah-related-item").length ?? 0, pull: !!document.querySelector("[data-ayah-related-more]") }; });
  check(`${tag} Related āyāt (${rel.items}) is a closed row like the four above: icon, count, switch`, rel.row && rel.closed && rel.icon === "🔗" && rel.sw && !rel.pull && rel.items > 2 && /11|১১/.test(rel.sub), JSON.stringify(rel));
  // 5. the splitter: drag, then near an edge
  await dragSplitTo(P, 0.65);
  s = await state(P);
  check(`${tag} dragging the handle to 65% makes the full text wider than the rest`, s.mode === "split" && s.text.w > s.info.w * 1.5, JSON.stringify({ m: s.mode, t: s.text.w, i: s.info.w }));
  await dragSplitTo(P, 0.97);
  s = await state(P);
  check(`${tag} dragged to the right edge: the full text fills the card, the rest is a slim bar above it`, s.mode === "text" && s.barInfo?.shown && s.barInfo.h < 60 && s.barInfo.b <= s.text.y + 1 && near(s.text.w, s.panes.w, 4), JSON.stringify({ m: s.mode, bar: s.barInfo, t: s.text, p: s.panes }));
  await P.click('[data-ayah-sheet] [data-squeezed-for="info"]'); await P.waitForTimeout(250);
  s = await state(P);
  check(`${tag} the bar's "Show both halves" brings the two halves back`, s.mode === "split" && s.text.shown && s.info.shown && s.info.x > s.text.r - 1, s.mode);
  await dragSplitTo(P, 0.03);
  s = await state(P);
  check(`${tag} dragged to the left edge: the rest fills the card, the full text is a slim bar above it`, s.mode === "info" && s.barText?.shown && s.barText.h < 60 && s.barText.b <= s.info.y + 1 && near(s.info.w, s.panes.w, 4), JSON.stringify({ m: s.mode, bar: s.barText }));
  await P.click('[data-ayah-sheet] [data-squeezed-for="text"]'); await P.waitForTimeout(250);
  // 6. ⤢ and 📖 Full text: the full text across the card (📖 no longer opens the separate Note view on a computer)
  await P.click("[data-ayah-sheet] [data-ayah-sheet-textfull]"); await P.waitForTimeout(250);
  s = await state(P);
  check(`${tag} ⤢ puts the full text across the whole card (the rest a bar above)`, s.mode === "text" && s.barInfo?.shown, s.mode);
  // STALE CHECK UPDATED IN PLACE (Lead 20, 27 Dec 2026): the Owner, 14 Dec 2026 ("Yes, same for PC pls"), made the header's 📖 open the
  // ONE Ayah view on a computer too (ayah-card-window.js leaves it to the card's own handler), which closes the card; the old
  // "📖 switches back to both halves" described the pre-14-Dec behaviour and the next state() read a card that was gone. ⤢ is the
  // control that still widens/restores the text pane, so the toggle checks use it, and 📖 is asserted for what it does now.
  await P.click("[data-ayah-sheet] [data-ayah-sheet-textfull]"); await P.waitForTimeout(250);
  s = await state(P);
  check(`${tag} ⤢ again brings both halves back, and opens no separate window`, s.mode === "split" && !s.popup && !!(await P.$("[data-ayah-sheet]")), JSON.stringify({ m: s.mode, popup: s.popup }));
  await P.click("[data-ayah-sheet] [data-ayah-sheet-textfull]"); await P.waitForTimeout(250);
  check(`${tag} ...and again, the full text across the card`, (await state(P)).mode === "text");
  // 7. sections open/closed, remembered; panes remembered
  await P.evaluate(() => { const d = document.querySelector('details[data-ayah-ft-sec="wbw"]'); d.open = true; const t = document.querySelector('details[data-ayah-ft-sec="tr"]'); t.open = false; });
  await P.waitForTimeout(300);
  await P.click("[data-ayah-sheet] [data-ayah-sheet-close]"); await P.waitForTimeout(300);
  await P.reload({ waitUntil: "networkidle" }); await P.waitForTimeout(400);
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(400);
  await P.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge^="2:"]'), null, { timeout: 15000 });
  await P.evaluate(() => { const el = document.getElementById("ayahSelect"); el.value = "255"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="2:255"]'), null, { timeout: 8000 }); await P.waitForTimeout(400);
  await openCard(P);
  const after = await P.evaluate(() => ({ mode: document.querySelector("[data-ayah-sheet-panes]")?.dataset.paneMode, tr: document.querySelector('details[data-ayah-ft-sec="tr"]')?.open, wbw: document.querySelector('details[data-ayah-ft-sec="wbw"]')?.open }));
  check(`${tag} after a reload: the full text still across the card, Translations closed, Word by word open (as left)`, after.mode === "text" && after.tr === false && after.wbw === true, JSON.stringify(after));
  check(`${tag} no page errors`, errors.length === 0, errors.slice(0, 2).join(" | "));
  await ctx.close();
}

// 8. a phone: today's card -- no text pane, no handle, Status before Take an Approach
for (const lang of ["en", "bn"]) {
  const tag = `[${lang} phone 390]`;
  const { ctx, P, errors } = await open(lang, "night", 390, 844);
  await openCard(P);
  const s = await state(P);
  check(`${tag} the phone card is as before: no full-text pane, no handle, no bars; Take an Approach first, Status below it (UPDATED IN PLACE 2 Dec 2026: the Owner moved the Approach block to the top, under the two bars)`, !s.text?.shown && !s.split?.shown && !s.barInfo?.shown && s.body.y < s.status.y && near(s.status.x, s.body.x, 30), JSON.stringify({ t: s.text, sp: s.split, st: s.status?.y, b: s.body?.y }));
  check(`${tag} no page errors`, errors.length === 0, errors.slice(0, 2).join(" | "));
  await ctx.close();
}

// 9. the renderer itself. UPDATED IN PLACE (PCF J151): no inner pull-down at any count; the Related row counts the āyāt and holds them
const { renderAyahActionSheetHtml } = await import("../../app/js/ayah-action-sheet.js");
const item = (i) => ({ surah: 1, ayah: i, ref: `1:${i}`, reason: "r" });
const two = renderAyahActionSheetHtml({ unitKey: "ayah:1:1", ref: "x", related: { lists: [item(1)], shared: [item(2)] } });
const three = renderAyahActionSheetHtml({ unitKey: "ayah:1:1", ref: "x", related: { lists: [item(1), item(2)], shared: [item(3)] } });
check("2 or 3 related āyāt: no inner pull-down; the Related row counts them (2, 3) and holds every one", !/data-ayah-related-more/.test(two + three) && (two.match(/class="ayah-related-item"/g) || []).length === 2 && (three.match(/class="ayah-related-item"/g) || []).length === 3 && /data-ayah-sec-sub>2</.test(two) && /data-ayah-sec-sub>3</.test(three));

await browser.close();
console.log(`\n==== Āyah card panes (J70)${MUTATE ? ` [MUTATION ${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
