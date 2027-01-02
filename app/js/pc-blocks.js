// The PC in three blocks (the Owner, 28 Dec 2026, PCF MSA J199; build brief: docs/governance/v18-build-plan.md, Job 2).
// "Block 1: The Surah List. Block 2: The Approaches list. Block 3: The Wheel ... all individually pop-outable, resizable,
// full screnable, through any corner and sides ... collapsible to its title and move to the top-left corner upon clicking
// on the top bar."
//
// Stage 2b: block 2 also holds the reading page (a Surah chosen in block 1) and, over it, the Ayah card and the Word card. They
// are `lent`: live elements that move in and out with the block and show or hide by their own switches; `view()` says which one
// is in front, and the title bar carries the ← Back to what it covers.
//
// Stage 2c: "Clicking any other action opens the act in the 3rd Block. (Example, note, Writing, Poster etc.)" The Note, the Notes pane,
// the Writing sheet and the Poster are windows of the page (`acts`). Most hold a frame, and a frame that is MOVED in the page loads again
// and loses what is being typed, so an act never moves: it stays where it lives and is laid exactly over block 3 (`.pcb-act`), following
// it as it is dragged, resized, collapsed or filled. It is noticed by itself when it opens, from any button. Acts (and the Approach Card)
// lie on each other, the newest in front; ← closes the front one and gives back what was under it, last of all the wheel.
//
// Stage 2a: the three blocks and their controls, on the landing (Approach) screen of Quran Study. It is shown only on a
// computer: 1100px or wider with a mouse. A tablet turned sideways can be that wide too, and tablets keep their layout.
//
// The blocks hold the page's LIVE elements, moved in and moved back to their exact places on leaving; nothing is copied,
// so no id ever exists twice and every listener stays. The caller owns what is inside them.
//
// W2 (the Owner, 1 Jan 2027: "Enable opening multiple blocks ... and enable the selected one to appear on top"): nothing opened
// hides the one before. Over the bare wheel an act lies in block 3; while block 3 holds the card or an act, the next one opens as its
// own window (`winOf`) -- the same frame as a block (title bar, ← ⛶ – ✕, eight handles) with the act laid on it, so no act (or its
// frame) is ever moved in the page. The Approach Card coming into block 3 sends the act there into a window too.
//
// W3 (the Owner, 1 Jan 2027: "Enable all opened blocks/windows for organised views (cascade, tiled, etc.)" and "a button for all
// opened windows to go back to their original standard size"): the Windows menu tiles, sets side by side, stacks or cascades every
// block and window that is open and unfolded (`arrangeRects`); a folded or closed one is left as it is. "Standard size" puts all open
// ones back in their opening sizes and places; it opens nothing that was closed (↺ Reset layout does that).
//
// A block is in its place ("dock"), popped out ("float"), collapsed ("min") or closed ("closed", the Owner, 1 Jan 2027:
// "Enable a cross button in all blocks"; the Windows menu of the strip brings it back); any one may also fill the window
// (`full`, for this visit only). Blocks in their places share the room of those that are not. Sizes and places are kept per device.
// No Firebase, no reads.
import { t, num } from "./i18n.js";
import { HANDLES, handleCss, startDrag, clampRect } from "./float-window.js";
import { inPageWindow } from "./home-window.js";
import { collapseWindow, restoreWindow } from "./minimise.js";

const KEY = "mmsa-pc-blocks-v1";
const SPLIT_KEY = "mmsa-pc-blocks-split-v1"; // the widths while a reading is open beside the card: their own, so the usual ones are not touched
export const PC_BLOCKS_QUERY = "(min-width: 1100px) and (hover: hover) and (pointer: fine)";
const IDS = ["surah", "approaches", "wheel"];
const DEFAULT_COLS = { surah: 0.25, approaches: 0.25, wheel: 0.5 };
const PAGE_COLS = { surah: 0.2, approaches: 0.47, wheel: 0.33 }; // while block 2 holds a page or a card, which needs the room
const MAP_COLS = { surah: 0.2, approaches: 0.35, wheel: 0.45 }; // stage 2d: the folder tree in block 2, and the Note being written in block 3
const SPLIT_COLS = { surah: 0.2, approaches: 0.48, wheel: 0.32 }; // a reading view chosen on the Approach Card: the card in place 2, the reading in place 3
const SPLIT_MIN = { surah: 260, approaches: 420, wheel: 340 }; // the card is a column of text; the page beside it needs more
const SPLIT_ORDER = ["surah", "wheel", "approaches"];
const MIN_W = { surah: 260, approaches: 240, wheel: 420 };
const WIN_W = 420, WIN_H = 320;
const MIN_H = 180, BAR = 44, GAP = 8;
const CLICK_SLOP = 5; // px: a press that moves less than this is a click (collapse), more is a drag (pop out and move)

const CSS = `
#pcBlocks { display: none; }
body.pc-blocks { max-width: none; padding-inline: 0.75rem; display: grid; grid-template-columns: auto minmax(0, 1fr); grid-auto-rows: auto; grid-template-rows: auto minmax(0, 1fr); column-gap: 1rem; }
body.pc-blocks > * { grid-column: 1 / -1; }
body.pc-blocks > h1 { grid-row: 1; grid-column: 1; align-self: center; margin: 0; font-size: 1.1rem; flex-wrap: nowrap; white-space: nowrap; }
body.pc-blocks > h1 .app-name-full { display: none; }
body.pc-blocks > h1 .app-name-short { display: inline; }
body.pc-blocks > #topNav { grid-row: 1; grid-column: 2; min-width: 0; margin: 0; padding: 0; border: 0; }
body.pc-blocks > #app { grid-row: 2; min-height: 0; }
body.pc-blocks > #taglineStrip { display: none; }
body.pc-blocks #pcBlocks { display: block; flex: 1 1 auto; min-height: 0; }
body.pc-blocks .popup-win-frame[data-popup-win-frame="wheel"] { display: none !important; }
.pcb-strip { display: flex; align-items: center; justify-content: flex-end; gap: 0.5rem; min-height: 2.75rem; }
.pcb-tool { min-height: 40px; padding: 0 0.9rem; border: 1px solid #C9A24B; border-radius: 0.55rem; background: #fff; color: #1F3A6E; font: 600 0.85rem 'Inter', system-ui, sans-serif; cursor: pointer; }
.pcb-tool:hover { background: #fdf6e3; }
.pcb-list { margin-inline-end: auto; background: #1F3A6E; color: #fff; border-color: #C9A24B; }
.pcb-list:hover { background: #2a4a86; }
.pcb-list[hidden] { display: none; }
.pcb-menu { position: fixed; z-index: 1000; min-width: 14rem; max-width: 22rem; max-height: 70vh; overflow-y: auto; box-sizing: border-box; padding: 0.3rem 0; background: var(--card-bg); color: var(--card-text); border: 1px solid #C9A24B; border-radius: 0.6rem; box-shadow: 0 10px 30px rgba(0,0,0,0.35); }
.pcb-menu[hidden] { display: none; }
.pcb-menu button { display: flex; align-items: center; gap: 0.5rem; width: 100%; min-height: 40px; padding: 0.25rem 0.9rem; border: 0; background: transparent; color: inherit; font: 600 0.9rem 'Inter', system-ui, sans-serif; text-align: start; cursor: pointer; overflow-wrap: anywhere; }
.pcb-menu button:hover, .pcb-menu button:focus-visible { background: rgba(201,162,75,0.22); outline: 2px solid #b8892b; outline-offset: -2px; }
.pcb-menu button > .pcb-tick { flex: 0 0 1rem; }
.pcb-menu hr { margin: 0.3rem 0; border: 0; border-top: 1px solid #C9A24B; }
.pcb-none { margin: 2rem 1rem; text-align: center; color: var(--card-text-muted); font: 0.95rem 'Inter', system-ui, sans-serif; }
.pcb-none[hidden] { display: none; }
.pcb-block[data-mode="closed"] { display: none; }
.pcb-block[data-win] :is(.pcb-num, [data-pcb-do="pop"]) { display: none; } /* a window has no number and no place to go back to */
.pcb-block { position: fixed; box-sizing: border-box; display: flex; flex-direction: column; min-width: 0; overflow: hidden; background: var(--card-bg); color: var(--card-text); border: 1px solid #C9A24B; border-radius: 0.6rem; box-shadow: var(--card-shadow); }
.pcb-bar { flex: 0 0 auto; min-height: ${BAR}px; box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; gap: 0.1rem; padding: 0 0.2rem 0 0.35rem; background: #1F3A6E; color: #fff; cursor: grab; touch-action: none; user-select: none; }
.pcb-bar:active { cursor: grabbing; }
.pcb-tools, .pcb-headtools { display: contents; }
.pcb-headtools button { flex: 0 0 auto; min-height: 40px; min-width: 40px; padding: 0 0.45rem; border: 1px solid rgba(236,212,154,0.5); border-radius: 8px; background: transparent; color: inherit; font: 600 0.78rem 'Inter', system-ui, sans-serif; white-space: nowrap; cursor: pointer; }
.pcb-headtools button:focus-visible { outline: 2px solid #ecd49a; outline-offset: -3px; }
/* A narrow block: the buttons show their icons and the number steps aside; every button keeps its 40px. Narrower still, the name takes its own
   line (the same in both languages, so the list under it does not move when the language changes). */
@container pcbhead (max-width: 25rem) { .pcb-headtools .pcb-hw { display: none; } .pcb-headtools button { padding: 0 0.2rem; } .pcb-bar:has(.pcb-headtools) .pcb-num { display: none; } .pcb-bar:has(.pcb-headtools) > .pcb-title { padding: 0; font-size: 0.82rem; } }
@container pcbhead (max-width: 19rem) { .pcb-bar:has(.pcb-headtools) > .pcb-title { flex: 1 0 100%; min-height: 24px; } }
.pcb-centre { flex: 1 1 0; min-width: 0; text-align: center; font: 700 0.82rem 'Inter', system-ui, sans-serif; line-height: 1.15; color: #ecd49a; overflow-wrap: anywhere; }
.pcb-centre:empty { display: none; }
.pcb-bar:has(.pcb-centre:not(:empty)) .pcb-title { flex: 0 0 auto; min-width: 3.5rem; } /* the words stand near the middle: the four buttons on the right are balanced on the left */
/* Only while open (the Owner, 3 Jan 2027: a collapsed window became a thin strip): a query container adds nothing to its block's width, and a
   collapsed block takes its width from its bar. The act's own buttons are put away with it. */
.pcb-block:not([data-mode="min"]) .pcb-bar[data-pcb-tools] { container: pcbbar / inline-size; }
.pcb-block[data-mode="min"] .pcb-tools > * { display: none; }
.pcb-bar[data-pcb-tools] .pcb-title { flex: 1 1 0; min-width: 3.2em; }
.pcb-num { flex: 0 0 auto; width: 1.45rem; height: 1.45rem; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: #C9A24B; color: #241a06; font: 700 0.75rem 'Inter', system-ui, sans-serif; }
.pcb-title { flex: 1 1 0; min-width: min-content; min-height: 40px; padding: 0 0.3rem 0 0.4rem; border: 0; background: transparent; color: inherit; font: 700 0.88rem 'Inter', system-ui, sans-serif; line-height: 1.15; text-align: start; overflow-wrap: break-word; cursor: inherit; }
.pcb-title.pcb-act-name > span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; } /* a Note's long title: two lines; the Note shows it whole */
.pcb-btn { flex: 0 0 40px; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 0.45rem; background: transparent; color: #fff; font-size: 1.05rem; line-height: 1; cursor: pointer; }
.pcb-ctl { flex: 0 0 auto; display: flex; margin-inline-start: auto; } /* where the name leaves no room (large text), the four take a second line together */
.pcb-bar[data-pcb-tools] { flex-wrap: nowrap; } /* an act's own tools size themselves (pcbbar) */
.pcb-bar[data-pcb-tools] .pcb-ctl { display: contents; }
/* a narrow block: the name and the four 40px buttons keep one line, without the block's number */
.pcb-block:not([data-mode="min"]) .pcb-bar:not([data-pcb-tools]) { container: pcbhead / inline-size; }
@container pcbhead (max-width: 19rem) { .pcb-num { display: none; } .pcb-bar > .pcb-title { padding: 0; font-size: 0.82rem; } }
.pcb-btn:hover { background: rgba(255,255,255,0.16); }
.pcb-title:focus-visible, .pcb-btn:focus-visible { outline: 2px solid #ecd49a; outline-offset: -3px; }
.pcb-tool:focus-visible { outline: 3px solid #b8892b; outline-offset: 2px; }
.pcb-body { position: relative; flex: 1 1 auto; min-height: 0; min-width: 0; display: flex; flex-direction: column; }
.pcb-block[data-mode="min"] { width: auto; height: auto; max-width: 17rem; box-shadow: none; }
.pcb-block[data-mode="min"] .pcb-bar { min-height: 40px; cursor: pointer; padding-right: 0.2rem; }
.pcb-block[data-mode="min"] .pcb-body, .pcb-block[data-mode="min"] .pcb-h, .pcb-block[data-mode="min"] .pcb-btn { display: none; }
.pcb-title.pcb-act-name { min-width: 6em; overflow-wrap: anywhere; }
.pcb-block[data-full] .pcb-h { display: none; }
.pcb-block[data-full] { border-radius: 0; }
${handleCss("pcb-h")}
.pcb-block > .pcb-h { z-index: 60; } /* above everything inside the block (the wheel's own window is 55) */
/* the Sūrah list: the same list, without the buttons of the pop-up it normally is */
.pcb-block .rc-card { position: static !important; width: auto !important; height: auto !important; max-width: none !important; max-height: none !important; margin: 0 !important; flex: 1 1 auto; min-height: 0; border-radius: 0; box-shadow: none; }
.pcb-block .rc-card #readContentsBackBtn, .pcb-block .rc-card #readContentsHomeBtn, .pcb-block .rc-card #readContentsCloseBtn { display: none; }
.pcb-block[data-pcb="surah"] .pcb-body { container-type: inline-size; }
@container (max-width: 27rem) { /* a narrow block sets a row as a phone does: the verse count under the Arabic name */
  .pcb-block .rc-row.rc-surah { grid-template-columns: 1.8rem minmax(0, 1fr) auto; }
  .pcb-block .rc-surah .rc-num { grid-column: 1; grid-row: 1 / span 2; }
  .pcb-block .rc-surah .rc-main { grid-column: 2; grid-row: 1 / span 2; }
  .pcb-block .rc-surah .rc-ar { grid-column: 3; grid-row: 1; font-size: 1.05rem; }
  .pcb-block .rc-surah .rc-side { grid-column: 3; grid-row: 2; }
}
@container (max-width: 13rem) { /* larger text in a narrow block: the Arabic name and the count under the name */
  .pcb-block .rc-row.rc-surah { grid-template-columns: 1.8rem minmax(0, 1fr); }
  .pcb-block .rc-surah .rc-num { grid-row: 1 / span 3; }
  .pcb-block .rc-surah .rc-main { grid-row: 1; }
  .pcb-block .rc-surah .rc-ar { grid-column: 2; grid-row: 2; }
  .pcb-block .rc-surah .rc-side { grid-column: 2; grid-row: 3; }
}
/* the Approaches list */
.pcb-block .wheel-sidebar { display: flex !important; flex-direction: column; flex: 1 1 auto; width: auto !important; max-width: none; min-width: 0; min-height: 0; padding: 0.7rem; box-sizing: border-box; font-family: 'Inter', sans-serif; overflow-y: auto; }
.pcb-block .wheel-sidebar .ways-list { flex: 1 1 auto; max-height: none; min-height: 0; }
.pcb-empty { display: none; margin: 0; padding: 1rem; color: var(--card-text-muted); font: 0.9rem 'Inter', system-ui, sans-serif; }
/* a block lent to something else (the Approach Card in block 3): what it held waits underneath, unchanged */
.pcb-cover { flex: 1 1 auto; min-height: 0; min-width: 0; }
.pcb-body:has(> .pcb-cover) > :not(.pcb-cover) { display: none !important; }
.pcb-block .wheel-sidebar:empty { display: none !important; }
.pcb-block .wheel-sidebar:empty + .pcb-empty { display: block; }
/* the reading page and the cards over it (stage 2b). The list waits underneath. */
.pcb-block[data-pcb="approaches"]:not([data-view=""]) .wheel-sidebar { display: none !important; }
.pcb-block[data-pcb="approaches"]:not([data-view=""]) .pcb-empty { display: none !important; }
.pcb-btn[hidden] { display: none; }
.pcb-block #readView { position: relative; flex: 1 1 auto; min-height: 0; min-width: 0; }
.pcb-block #readView[hidden] { display: none !important; }
.pcb-block #quranWordCardMount:not([hidden]) { position: absolute !important; inset: 0 !important; width: auto !important; height: auto !important; max-width: none !important; max-height: none !important; z-index: 20; border: 0; border-radius: 0; box-shadow: none; display: flex; flex-direction: column; background: var(--card-bg); }
.pcb-block #quranWordCardMount .note-popup-resize { display: none; }
.pcb-block #quranWordCardMount .quran-word-card header { cursor: default; }
.pcb-block #ayahActionSheetOverlay.open { position: absolute; inset: 0; z-index: 30; background: var(--card-bg); }
.pcb-block #ayahActionSheetOverlay .ayah-sheet { position: absolute !important; inset: 0 !important; width: auto !important; height: auto !important; max-width: none !important; max-height: none !important; border: 0; border-radius: 0; box-shadow: none; }
.pcb-block .ayah-win-frame { display: none !important; }
.pcb-block #readView { background: #fff; color: #1f2937; }
/* what the blocks themselves already give: the list is block 1, ← is in the title bar, and a block has its own ⧉ */
.pcb-block #readBar :is(#readListBtn, #readHomeBtn, #readBarHomeBtn, #readNavHomeBtn, #readNavBackBtn, #readWindowBtn) { display: none !important; }
.pcb-block #readBar { flex-wrap: wrap; padding-inline: 0.4rem; box-sizing: border-box; }
.pcb-block #readBar #readMeaningBtn .read-meaning-word { display: none; }
.pcb-block #readBar #readMeaningBtn { width: 40px; min-width: 40px; padding: 0; }
.pcb-block #quranWordCardMount header > :is(.mm-full-btn, .mm-min-btn, [data-word-card-close]) { display: none !important; }
.pcb-block #ayahActionSheetOverlay :is([data-ayah-sheet-close], [data-gac-close], .mm-min-btn, .ayah-sheet-homebtn, .ayah-sheet-handle) { display: none !important; }
.pcb-block[data-pcb="wheel"] .pcb-body { container-type: inline-size; }
.pcb-block .mk-view-switch .wheel-look-btn { padding-inline: 0.55rem; font-size: 0.74rem; }
@container (max-width: 38rem) { /* the wheel's bar in a narrow block: as on a phone, the icon over the word */
  .pcb-block .wheel-bar .wheel-bar-g1 { flex: 3.3 1 0; }
  .pcb-block .wheel-bar .wheel-bar-g2 { flex: 1.7 1 0; }
  .pcb-block .wheel-bar .wheel-bar-btn { flex-direction: column; gap: 2px; padding: 0.25rem 0.1rem; font-size: 0.72rem; }
}
/* the wheel */
.pcb-block #wheelPopupView { position: static !important; width: auto !important; height: auto !important; flex: 1 1 auto; min-height: 0; border: 0; border-radius: 0; box-shadow: none; }
.pcb-block #wheelPopupTitleBar, .pcb-block #wheelListSplitter { display: none; }
/* an act laid over block 3 (stage 2c). Its own bar, its handles and its – ⛶ ✕ give way to the block's; what it says and does stays. On
   paper (the Writing sheet's Print A4) it is itself again, so these are for the screen only. */
@media screen {
  .pcb-act { position: fixed !important; inset: auto !important; left: var(--pcb-x) !important; top: var(--pcb-y) !important; width: var(--pcb-w) !important; height: var(--pcb-h) !important; max-width: none !important; max-height: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; z-index: var(--pcb-z) !important; }
  .pcb-act-under { visibility: hidden !important; }
  .pcb-act-under * { visibility: hidden !important; }
  .pcb-act > :is(.no-bar, .no-h, .rnp-win-h, .jt-bar, .jt-h, .mm-h), .pcb-act :is(.rnp-back, .rnp-title, .rnp-close, .mm-min-btn, .mm-full-btn), .pcb-act [data-ws="close"] { display: none !important; }
  .pcb-act .rnp-bar { cursor: default !important; padding-inline: 0.5rem; }
  .pcb-act .rnp-find { max-width: none; }
  .pcb-act:has(> .wp) { z-index: 9500 !important; } /* a letter popped out of the Writing sheet still has the whole window */
  .pcb-acting > * { visibility: hidden !important; opacity: 0 !important; }
  .pcb-dragging .pcb-act iframe { pointer-events: none; }
}
`;

const clone = (o) => JSON.parse(JSON.stringify(o));
const freshState = (cols = DEFAULT_COLS) => ({ cols: { ...cols }, pageCols: { ...PAGE_COLS }, mapCols: { ...MAP_COLS }, blocks: Object.fromEntries(IDS.map((id) => [id, { mode: "dock", back: "dock", rect: null }])) });

/** The kept layout, checked field by field: anything missing or damaged falls back to the opening layout. */
export function readLayout(raw, openingCols) {
  const s = freshState(openingCols);
  let k; try { k = JSON.parse(raw || "null"); } catch { return s; }
  if (!k || typeof k !== "object") return s;
  for (const c of ["cols", "pageCols", "mapCols"]) if (IDS.every((id) => Number.isFinite(k[c]?.[id]) && k[c][id] > 0)) for (const id of IDS) s[c][id] = k[c][id];
  for (const id of IDS) {
    const b = k.blocks?.[id]; if (!b) continue;
    const rect = b.rect && [b.rect.x, b.rect.y, b.rect.w, b.rect.h].every(Number.isFinite) ? { x: b.rect.x, y: b.rect.y, w: b.rect.w, h: b.rect.h } : null;
    const ok = (m) => m === "dock" || (m === "float" && !!rect);
    const closedOk = (m) => m === "min" || m === "closed" || ok(m);
    s.blocks[id] = { rect, back: ok(b.back) ? b.back : "dock", mode: closedOk(b.mode) ? b.mode : "dock" };
  }
  return s;
}

/** The kept widths beside the card, or the opening ones when missing or damaged. */
export function readSplitCols(raw) {
  let k; try { k = JSON.parse(raw || "null"); } catch { k = null; }
  return IDS.every((id) => Number.isFinite(k?.[id]) && k[id] > 0) ? Object.fromEntries(IDS.map((id) => [id, k[id]])) : { ...SPLIT_COLS };
}

/** Widths of the blocks in their places: `room` shared by their fractions, none below its minimum while there is room. */
export function shareRoom(ids, cols, room, min = MIN_W) {
  const out = {}; let left = [...ids], space = room;
  if (ids.reduce((a, id) => a + min[id], 0) >= room) { const m = ids.reduce((a, id) => a + min[id], 0); for (const id of ids) out[id] = (room * min[id]) / m; return out; }
  for (;;) {
    const sum = left.reduce((a, id) => a + cols[id], 0);
    const short = left.filter((id) => (space * cols[id]) / sum < min[id]);
    if (!short.length) { for (const id of left) out[id] = (space * cols[id]) / sum; return out; }
    for (const id of short) { out[id] = min[id]; space -= min[id]; }
    left = left.filter((id) => !short.includes(id));
    if (!left.length) return out;
  }
}

/**
 * Where the n windows of an arrangement go inside `area` ({ left, top, w, h }), none narrower than its own `minW`. Where they cannot
 * all fit side by side (or one above the other), they are spread evenly and lie over each other, never off the area.
 */
export function arrangeRects(kind, minW, area) {
  const n = minW.length, idx = minW.map((_, i) => i);
  const along = (total, mins) => {
    const room = total - GAP * (mins.length - 1), keys = mins.map((_, i) => i);
    const share = shareRoom(keys, Object.fromEntries(keys.map((i) => [i, 1])), room, Object.fromEntries(keys.map((i) => [i, mins[i]])));
    const size = keys.map((i) => Math.min(total, Math.max(mins[i], share[i])));
    const fits = size.reduce((a, b) => a + b, 0) <= room + 1;
    let at = 0;
    return size.map((z, i) => { const p = fits ? at : mins.length > 1 ? (i * (total - z)) / (mins.length - 1) : 0; at += z + GAP; return [p, z]; });
  };
  const box = (x, w, y, h) => ({ x: Math.round(area.left + x), y: Math.round(area.top + y), w: Math.round(w), h: Math.round(h) });
  if (kind === "side") return along(area.w, minW).map(([x, w]) => box(x, w, 0, area.h));
  if (kind === "stack") return along(area.h, minW.map(() => MIN_H)).map(([y, h]) => box(0, area.w, y, h));
  if (kind === "cascade") {
    const h = Math.max(MIN_H, Math.min(area.h * 0.8, area.h - BAR * (n - 1)));
    return idx.map((i) => { const w = Math.min(area.w, Math.max(minW[i], area.w * 0.55)); return box(Math.min(32 * i, area.w - w), w, Math.min(BAR * i, Math.max(0, area.h - h)), h); });
  }
  const cols = Math.min(Math.ceil(Math.sqrt(n)), Math.max(1, Math.floor((area.w + GAP) / (Math.max(...minW) + GAP))));
  const rows = along(area.h, Array(Math.ceil(n / cols)).fill(MIN_H));
  return idx.map((i) => { const r = Math.floor(i / cols), first = r * cols, [x, w] = along(area.w, minW.slice(first, first + cols))[i - first]; return box(x, w, rows[r][0], rows[r][1]); });
}

/**
 * els: { surah, approaches, wheel } the live elements; stageEl: where the blocks live; dockEl: the bottom tabs, which stay
 * clear; onLanding(): is a screen showing that belongs in the blocks; onEnter() / onLeave(): the caller fills what it must;
 * titles: { id: () => text }; lent: { id: [elements] }, more live elements of that block, first at the back; view(): "" while
 * block 2 shows its list, else the name of what lies over it; back(): { label, go } for block 2's ← or null; toList(): puts the Approaches list back; onChange(): a
 * lent element was shown, hidden or redrawn; acts: [{ sel, title(el), titleEl, close, when(el), park, block, onPlace(el, on) }], the
 * windows that open in block 3 (or in `block`); `onPlace` hears when one is laid over a block and when it is its own window again: `close` is the selector of its own close button, `park` keeps it out of sight on another screen instead of collapsing it.
 * storeKey / cols: another module (Hadith, Dua) keeps its own saved places and its own opening widths; landingBack: what ← over block 3's own content says.
 * Returns { sync, active, split, show, cover, uncover, front, isUnder, holds, relayout, state }.
 */
export function initPcBlocks({ els, stageEl, dockEl, onLanding, onEnter = () => {}, onLeave = () => {}, titles, lent = {}, view = () => "", back = () => null, toList = () => {}, onChange = () => {}, acts = [], centre = () => "", coverClose = "", headTools = () => null, storeKey = KEY, cols: openingCols, landingBack = () => t("Back to the wheel") }) {
  const mq = window.matchMedia(PC_BLOCKS_QUERY);
  let state = null, on = false, full = null, order = [...IDS], host = null, strip = null;
  let winIds = [], winSeq = 0;
  const winOf = new Map(); // an act in a window of its own -> the window
  let surahAttrs = [null, null];
  let splitOn = false; // the Owner, 1 Jan 2027: the card takes block 2's place and the reading opens on its right. Places move; no element does.
  const parts = {}, homes = {}, scrolls = {}, lentHomes = new Map();
  let seenView = "", listAt = null; // where the reader left block 2's own list (its elements are redrawn, so kept by class)
  els.approaches.addEventListener("scroll", (e) => { if (on && !view() && !seenView && e.target.className) listAt = { cls: e.target.className, y: e.target.scrollTop }; }, true);
  const places = () => (splitOn && view() && !top("approaches") ? SPLIT_ORDER : IDS);
  const colsKey = () => (top("approaches") ? "mapCols" : places() === SPLIT_ORDER ? "splitCols" : view() ? "pageCols" : "cols");
  const mins = () => (places() === SPLIT_ORDER ? SPLIT_MIN : MIN_W);
  const splitKey = storeKey === KEY ? SPLIT_KEY : `${storeKey}-split`;
  const save = () => {
    try { const { splitCols, blocks, ...rest } = state; localStorage.setItem(storeKey, JSON.stringify({ ...rest, blocks: Object.fromEntries(IDS.map((id) => [id, blocks[id]])) })); localStorage.setItem(splitKey, JSON.stringify(splitCols)); } catch { /* not remembered */ }
  };
  const load = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  /** The keyboard lands on the card again once the places go back. */
  const focusCard = () => parts.wheel.body.querySelector(".pcb-cover [data-ac-select]")?.focus({ preventScroll: true });

  function build() {
    const style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);
    host = document.createElement("div"); host.id = "pcBlocks";
    strip = document.createElement("div"); strip.className = "pcb-strip";
    strip.innerHTML = `<button type="button" class="pcb-tool pcb-list" data-pcb-list aria-expanded="false" hidden></button><button type="button" class="pcb-tool" data-pcb-windows aria-haspopup="menu" aria-expanded="false"></button><button type="button" class="pcb-tool" data-pcb-screen></button><button type="button" class="pcb-tool" data-pcb-reset></button>`;
    host.appendChild(strip);
    const menu = document.createElement("div"); menu.className = "pcb-menu"; menu.setAttribute("role", "menu"); menu.hidden = true;
    const none = document.createElement("p"); none.className = "pcb-none"; none.hidden = true;
    host.append(menu, none); watchMenu(strip.querySelector("[data-pcb-windows]"), menu);
    IDS.forEach((id, i) => { makeBlock(id); parts[id].el.querySelector(".pcb-num").textContent = num(i + 1); });
    strip.querySelector("[data-pcb-reset]").addEventListener("click", reset);
    strip.querySelector("[data-pcb-list]").addEventListener("click", () => { splitOn = false; toList(); label(); layout(); focusCard(); });
    strip.querySelector("[data-pcb-screen]").addEventListener("click", () => {
      // A page may not fill the screen without a press, so this button does it (the blocks already fill the window).
      const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
      p?.catch?.(() => { /* the browser refused: the window stays as it is */ });
    });
    document.addEventListener("fullscreenchange", () => { if (on) label(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && on && full && !e.defaultPrevented && parts[full].el.contains(document.activeElement)) toggleFull(full); });
    stageEl.appendChild(host);
    watchActs();
    let seenBody = document.body.classList.contains("one-ayah-plain");
    new MutationObserver(() => { const now = document.body.classList.contains("one-ayah-plain"); if (now !== seenBody) { seenBody = now; if (on) label(); } }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    // Cards open and close from many places; whatever shows, hides or redraws a lent element is noticed here, once per frame.
    let due = 0;
    const lentSeen = new MutationObserver(() => { due ||= requestAnimationFrame(() => { due = 0; if (on) { label(); layout(); onChange(); } }); });
    for (const el of Object.values(lent).flat()) lentSeen.observe(el, { attributes: true, attributeFilter: ["hidden", "class", "data-mm-min"] });
    for (const el of Object.values(lent).flatMap((els) => els.flatMap((e) => [...e.querySelectorAll("[data-pcb-watch]")]))) lentSeen.observe(el, { attributes: true, attributeFilter: ["hidden", "data-mm-min"], childList: true, subtree: true });
    // The strip moves without changing size when something above it appears late or grows (the madrasah's banner, a longer
    // header), so everything above it is watched too, or the blocks would stay where they were and cover the strip.
    const seen = new ResizeObserver(() => { if (on) layout(); });
    seen.observe(strip); seen.observe(host);
    const watch = () => { for (let n = host; n && n !== document.body; n = n.parentElement) for (const c of n.parentElement.children) if (c !== n && !c.contains(dockEl)) seen.observe(c); };
    watch(); new MutationObserver(watch).observe(host.parentElement, { childList: true });
    new ResizeObserver(() => { if (on) layout(); }).observe(dockEl);
  }

  function makeBlock(id) {
    const el = document.createElement("section");
    el.className = "pcb-block"; el.dataset.pcb = id;
    el.innerHTML = `<div class="pcb-bar">${id === "surah" ? "" : '<button type="button" class="pcb-btn" data-pcb-do="back" hidden></button>'}<span class="pcb-num" aria-hidden="true"></span><button type="button" class="pcb-title"></button>` +
      `<span class="pcb-centre"></span><span class="pcb-tools"></span><span class="pcb-ctl"><button type="button" class="pcb-btn" data-pcb-do="pop"></button><button type="button" class="pcb-btn" data-pcb-do="full"></button><button type="button" class="pcb-btn" data-pcb-do="min"></button><button type="button" class="pcb-btn" data-pcb-do="close">✕</button></span></div>` +
      `<div class="pcb-body"></div>` + HANDLES.map((h) => `<div class="pcb-h" data-h="${h}"></div>`).join("");
    const bar = el.querySelector(".pcb-bar"), title = el.querySelector(".pcb-title");
    parts[id] = { el, bar, title, body: el.querySelector(".pcb-body") };
    if (id === "approaches") { const p = document.createElement("p"); p.className = "pcb-empty"; parts[id].body.appendChild(p); }
    el.addEventListener("pointerdown", () => raise(id), true);
    bar.addEventListener("pointerdown", (e) => { if (!e.target.closest("[data-pcb-do], .pcb-tools")) pressBar(e, id); });
    title.addEventListener("click", (e) => { if (e.detail === 0) toggleMin(id); }); // the keyboard; a mouse press is pressBar()'s
    el.querySelectorAll("[data-pcb-do]").forEach((b) => b.addEventListener("click", () => ({ pop: togglePop, full: toggleFull, min: toggleMin, close: closeBlock, back: () => (topAct(id) ? closeAct(id) : back()?.go()) })[b.dataset.pcbDo](id)));
    el.querySelectorAll(".pcb-h").forEach((h) => h.addEventListener("pointerdown", (e) => pressHandle(e, id, h.dataset.h)));
    new ResizeObserver(() => { if (on) placeActs(); }).observe(bar); // an act's tools can take a second line: the act moves down with it
    host.appendChild(el);
  }

  // ---- windows (W2): a block of its own for an act that would otherwise hide what block 3 holds ----
  const allIds = () => [...IDS, ...winIds];
  /** Where the n-th window opens: over blocks 1 and 2, so what block 3 holds stays in sight; each a step from the one before. */
  function winRect(n) {
    const area = room(), w = Math.round(Math.min(620, Math.max(WIN_W, (area.right - area.left) * 0.42))), h = Math.round(Math.max(WIN_H, (area.bottom - area.top) * 0.86));
    const step = 32 * (n % 6);
    return { x: area.left + 16 + step, y: area.top + 8 + step, w, h };
  }
  function openWin(el) {
    const id = `win${++winSeq}`;
    makeBlock(id); parts[id].el.dataset.win = "";
    state.blocks[id] = { mode: "float", back: "float", rect: winRect(winIds.length) };
    winIds.push(id); order.push(id); piles[id] = [el]; winOf.set(el, id);
    return id;
  }
  function dropWin(id) {
    parts[id].el.remove(); delete parts[id]; delete state.blocks[id]; delete piles[id];
    winIds = winIds.filter((x) => x !== id); order = order.filter((x) => x !== id);
    if (full === id) full = null;
  }
  /** Block 3 is about to show something else: the act lying there moves to a window of its own instead of going under. */
  function stepOut() {
    for (const el of piles.wheel.filter((x) => x !== CARD)) { piles.wheel = piles.wheel.filter((x) => x !== el); openWin(el); }
  }

  // ---- the elements: in, out, and their scroll places (moving or hiding an element resets its scroll) ----
  function holdScroll(id) {
    const root = els[id];
    if (!root) return; // a window (W2) holds no element of the page: its act is only laid on it
    const now = [root, ...(lent[id] ?? [])].flatMap((n) => [n, ...n.querySelectorAll("*")]).filter((n) => n.scrollTop > 0).map((n) => [n, n.scrollTop]);
    // An element that is not on screen reads 0 everywhere: keep the place it was last seen at.
    if (now.length || root.getClientRects().length || lent[id]?.some((n) => n.getClientRects().length)) scrolls[id] = now;
  }
  function giveScroll(id) { (scrolls[id] || []).forEach(([n, y]) => { n.scrollTop = y; }); }

  function enter() {
    if (!host) build();
    state ??= { ...readLayout(load(storeKey), openingCols), splitCols: readSplitCols(load(splitKey)) };
    on = true;
    for (const id of IDS) {
      homes[id] ??= document.createComment(`pc-blocks: ${id}`);
      holdScroll(id);
      els[id].before(homes[id]);
      parts[id].body.prepend(els[id]);
      for (const el of lent[id] ?? []) {
        if (!lentHomes.has(el)) lentHomes.set(el, document.createComment(`pc-blocks: ${el.id}`));
        el.before(lentHomes.get(el)); parts[id].body.appendChild(el);
      }
    }
    // The list is a pop-up elsewhere (role=dialog, aria-modal); inside a block it is part of the page.
    surahAttrs = [els.surah.getAttribute("role"), els.surah.getAttribute("aria-modal")];
    els.surah.setAttribute("role", "region"); els.surah.removeAttribute("aria-modal");
    document.body.classList.add("pc-blocks");
    label(); layout(); onEnter();
    IDS.forEach(giveScroll);
    for (const el of away.splice(0)) if (el.isConnected && !el.hidden) { el.classList.remove("pcb-act-under"); restoreWindow(el); }
    scanActs();
  }
  function leave() {
    dropActs();
    on = false; full = null; splitOn = false;
    IDS.forEach(holdScroll);
    for (const id of IDS) homes[id].replaceWith(els[id]);
    for (const [el, home] of lentHomes) home.replaceWith(el);
    for (const [i, name] of ["role", "aria-modal"].entries()) if (surahAttrs[i] === null) els.surah.removeAttribute(name); else els.surah.setAttribute(name, surahAttrs[i]);
    document.body.classList.remove("pc-blocks");
    IDS.forEach(giveScroll); onLeave();
  }
  function sync() {
    const want = mq.matches && !inPageWindow() && onLanding();
    if (want && !on) enter(); else if (!want && on) leave(); else if (on) { label(); layout(); }
    if (!on && !mq.matches) for (const el of away.splice(0)) { el.classList.remove("pcb-act-under"); restoreWindow(el); } // the window became small: nothing stays out of sight
  }

  // ---- what the reader does ----
  function raise(id) { if (order[order.length - 1] === id) return; order = [...order.filter((x) => x !== id), id]; if (on) { stack(); placeActs(); } }
  function setMode(id, mode) {
    const b = state.blocks[id];
    if (b.mode === mode) return;
    if (mode === "min") { holdScroll(id); b.back = b.mode; if (full === id) full = null; }
    const wasMin = b.mode === "min";
    b.mode = mode; label(); layout();
    if (wasMin) giveScroll(id);
  }
  function toggleMin(id) { const b = state.blocks[id]; setMode(id, b.mode === "min" ? (b.back === "float" && b.rect ? "float" : "dock") : "min"); save(); parts[id].title.focus({ preventScroll: true }); }
  function togglePop(id) {
    if (full === id) full = null;
    const b = state.blocks[id];
    if (b.mode === "float") { setMode(id, "dock"); save(); return; }
    // Popped out where it stands, stepped in a little so it is seen to be in front.
    const r = parts[id].el.getBoundingClientRect(), area = room();
    b.rect ??= { x: r.left + 24, y: area.top + 24, w: Math.max(MIN_W[id], Math.min(r.width, 640)), h: Math.max(MIN_H, area.bottom - area.top - 48) };
    raise(id); setMode(id, "float"); save();
  }
  /** ✕ (the Owner, 1 Jan 2027). What lies on a block closes by its own ✕ or ← (an unsaved Note keeps its own rule) and gives back what it
      covered; a block with nothing on it leaves the screen, and the Windows menu brings it back. */
  function closeBlock(id) {
    if (topAct(id)) { closeAct(id); return; }
    const cover = parts[id].body.querySelector(":scope > .pcb-cover");
    if (cover) { const x = cover.querySelector(coverClose); if (x) x.click(); else uncover(id); return; }
    if (id === "approaches" && view()) { back()?.go(); return; }
    const b = state.blocks[id];
    if (full === id) full = null;
    holdScroll(id); b.back = b.mode === "min" ? b.back : b.mode; b.mode = "closed"; label(); layout(); save();
    strip.querySelector("[data-pcb-windows]").focus({ preventScroll: true });
  }
  /** Puts a closed block back where it was. The caller draws. */
  function reopen(id) { const b = state.blocks[id]; if (b.mode !== "closed") return false; b.mode = b.back === "float" && b.rect ? "float" : "dock"; save(); return true; }

  // ---- W3: every open window arranged at once, or put back ----
  function arrange(kind) {
    full = null;
    const ids = allIds().filter((id) => !["min", "closed"].includes(state.blocks[id].mode));
    if (!ids.length) return label(), layout();
    if (kind === "cascade") ids.sort((a, b) => order.indexOf(a) - order.indexOf(b)); // the one in front ends the cascade, on top
    const a = room(), rects = arrangeRects(kind, ids.map((id) => MIN_W[id] ?? WIN_W), { left: a.left, top: a.top, w: a.right - a.left, h: a.bottom - a.top });
    ids.forEach((id, i) => { Object.assign(state.blocks[id], { mode: "float", back: "float", rect: rects[i] }); });
    // Where they cannot all fit, each later one lies over the one before it, so every title bar stays in sight.
    order = [...order.filter((x) => !ids.includes(x)), ...ids];
    label(); layout(); save();
  }
  function standard() {
    const fresh = freshState(openingCols), folded = IDS.filter((id) => state.blocks[id].mode === "min");
    Object.assign(state, { cols: fresh.cols, pageCols: fresh.pageCols, mapCols: fresh.mapCols, splitCols: { ...SPLIT_COLS } });
    for (const id of IDS) Object.assign(state.blocks[id], { mode: state.blocks[id].mode === "closed" ? "closed" : "dock", back: "dock", rect: null });
    winIds.forEach((id, i) => Object.assign(state.blocks[id], { mode: "float", back: "float", rect: winRect(i) }));
    full = null; label(); layout(); folded.forEach(giveScroll); save();
  }

  // ---- the strip's Windows menu: every block and open act, to bring one back or to the front; then the arrangements ----
  function watchMenu(button, menu) {
    const shut = (focus) => { if (menu.hidden) return; menu.hidden = true; button.setAttribute("aria-expanded", "false"); if (focus) button.focus({ preventScroll: true }); };
    const open = () => {
      const items = IDS.map((id) => ({ text: titles[id](), on: state.blocks[id].mode !== "closed", go: () => {
        const back = reopen(id);
        if (state.blocks[id].mode === "min") toggleMin(id);
        show(id); if (back) giveScroll(id);
        parts[id].title.focus({ preventScroll: true });
      } }));
      for (const el of actEls()) items.push({ text: actTitle(el), on: true, go: () => { const id = blockOf(el); reopen(id); if (state.blocks[id].mode === "min") toggleMin(id); front(el); parts[blockOf(el)].el.querySelector('[data-pcb-do="back"]').focus({ preventScroll: true }); } });
      const entry = (item) => {
        const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", item.on === undefined ? "menuitem" : "menuitemcheckbox"); b.tabIndex = -1;
        if (item.on !== undefined) b.setAttribute("aria-checked", String(item.on));
        if (item.act) b.dataset.pcbArrange = item.act;
        const tick = document.createElement("span"); tick.className = "pcb-tick"; tick.setAttribute("aria-hidden", "true"); tick.textContent = item.on ? "✓" : "";
        const name = document.createElement("span"); name.textContent = item.text;
        b.append(tick, name); b.addEventListener("click", () => { shut(false); item.go(); });
        return b;
      };
      const line = document.createElement("hr"); line.setAttribute("role", "separator");
      const views = [["tile", t("Tile")], ["side", t("Side by side")], ["stack", t("Stacked")], ["cascade", t("Cascade")], ["standard", t("Standard size")]]
        .map(([act, text]) => ({ act, text, go: () => { if (act === "standard") standard(); else arrange(act); button.focus({ preventScroll: true }); } }));
      menu.replaceChildren(...items.map(entry), line, ...views.map(entry));
      menu.hidden = false; button.setAttribute("aria-expanded", "true");
      const r = button.getBoundingClientRect();
      menu.style.top = `${Math.round(r.bottom + 4)}px`; menu.style.left = `${Math.round(Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8)))}px`;
      menu.firstElementChild?.focus({ preventScroll: true });
    };
    button.addEventListener("click", () => (menu.hidden ? open() : shut(true)));
    menu.addEventListener("keydown", (e) => {
      const list = [...menu.querySelectorAll("button")], at = list.indexOf(document.activeElement);
      const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[e.key];
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); shut(true); }
      else if (e.key === "Tab") shut(true);
      else if (to !== undefined) { e.preventDefault(); list[(to + list.length) % list.length]?.focus(); }
    });
    document.addEventListener("pointerdown", (e) => { if (!menu.contains(e.target) && !button.contains(e.target)) shut(false); }, true);
    window.addEventListener("blur", () => shut(false)); // a press inside a frame
    window.addEventListener("resize", () => shut(false));
  }
  function toggleFull(id) { full = full === id ? null : id; label(); layout(); }
  function reset() {
    const fresh = freshState(openingCols);
    winIds.forEach((id, i) => { fresh.blocks[id] = { mode: "float", back: "float", rect: winRect(i) }; });
    state = { ...fresh, splitCols: { ...SPLIT_COLS } }; full = null; order = allIds(); label(); layout(); save();
  }

  /** A press on the title bar: moved = pop out and move; not moved = collapse, or back to where it was. */
  function pressBar(e, id) {
    if (e.button > 0) return;
    if (state.blocks[id].mode === "min" || full === id) { // nothing to drag: a plain press
      const bar = e.currentTarget; e.preventDefault();
      bar.addEventListener("pointerup", () => { if (full === id) full = null; toggleMin(id); }, { once: true });
      return;
    }
    const bar = e.currentTarget, sx = e.clientX, sy = e.clientY; let far = false, cancelled = false;
    const watch = (ev) => { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) >= CLICK_SLOP) far = true; };
    const stop = () => { cancelled = true; };
    bar.addEventListener("pointermove", watch); // before startDrag's own, so `far` is known when it sets a rect
    bar.addEventListener("pointercancel", stop, { once: true });
    startDrag(e, "move", ctxFor(id, { ready: () => far, onEnd: () => {
      bar.removeEventListener("pointermove", watch); bar.removeEventListener("pointercancel", stop);
      if (far) save(); else if (!cancelled) toggleMin(id);
    } }));
  }
  function ctxFor(id, { ready = () => true, onEnd }) {
    const r = parts[id].el.getBoundingClientRect(), start = { x: r.left, y: r.top, w: r.width, h: r.height };
    return {
      getRect: () => start, locked: () => !!full, limits: { minW: MIN_W[id] ?? WIN_W, minH: MIN_H, bar: BAR }, dragClass: "pcb-dragging", onEnd,
      setRect: (rect) => { if (!ready()) return; state.blocks[id].rect = rect; if (state.blocks[id].mode !== "float") setMode(id, "float"); else layout(); },
    };
  }
  /** A side shared by two blocks in their places moves the line between them; any other side or corner pops the block out at its size. */
  function pressHandle(e, id, h) {
    const docked = places().filter((x) => state.blocks[x].mode === "dock"), i = docked.indexOf(id);
    const other = i < 0 ? null : h === "e" ? docked[i + 1] : h === "w" ? docked[i - 1] : null;
    if (!other) { startDrag(e, h, ctxFor(id, { onEnd: save })); return; }
    if (e.button > 0) return;
    e.preventDefault();
    const [a, b] = h === "e" ? [id, other] : [other, id], el = e.currentTarget, sx = e.clientX;
    const wa = parts[a].el.offsetWidth, wb = parts[b].el.offsetWidth, sum = docked.reduce((s, x) => s + parts[x].el.offsetWidth, 0), cols = state[colsKey()], share = docked.reduce((s, x) => s + cols[x], 0);
    const widths = Object.fromEntries(docked.map((x) => [x, parts[x].el.offsetWidth]));
    try { el.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
    const move = (ev) => {
      const na = Math.min(Math.max(wa + ev.clientX - sx, Math.min(mins()[a], wa)), wa + wb - Math.min(mins()[b], wb));
      widths[a] = na; widths[b] = wa + wb - na;
      for (const x of docked) cols[x] = (share * widths[x]) / sum;
      layout();
    };
    const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); save(); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  }

  // ---- the acts laid over block 3 (stage 2c), and the notebook's folder tree over block 2 (stage 2d) ----
  const CARD = "card"; // the lent Approach Card's place in block 3's pile
  const HOLD = ["approaches", "wheel"]; // the blocks an act may lie over
  const piles = { surah: [], approaches: [], wheel: [] }; // what lies over each block's own content, the newest last
  let away = [], pageOver = false; // acts put out of sight while another screen shows; block 2's page or card in front of its acts
  const seenActs = new WeakSet(), specOf = new Map();
  const blockOf = (el) => winOf.get(el) ?? specOf.get(el)?.block ?? "wheel";
  const top = (id) => (id === "approaches" && pageOver && view() ? null : piles[id][piles[id].length - 1] ?? null);
  const topAct = (id) => { const x = top(id); return x === CARD ? null : x; };
  const actEls = () => [...piles.approaches, ...piles.wheel, ...winIds.flatMap((id) => piles[id])].filter((x) => x !== CARD);
  function watchActs() {
    if (!acts.length) return;
    new MutationObserver(scanActs).observe(document.body, { childList: true });
    // An open window that is opened again (its button pressed while something lies over it) comes to the front.
    document.addEventListener("mm-window-open", (e) => { if (isUnder(e.target) || winOf.has(e.target)) front(e.target); });
    // A surah chosen in block 1 opens its page in block 2, in front of a folder tree lying there; ← gives the tree back.
    els.surah.addEventListener("click", (e) => { if (on && piles.approaches.length && e.target.closest(".rc-row")) { pageOver = true; label(); layout(); } });
    // A window's own bar no longer moves it: the block's does.
    document.addEventListener("pointerdown", (e) => {
      const el = e.target instanceof Element ? e.target.closest(".pcb-act") : null; if (!el) return;
      raise(blockOf(el));
      if (e.target.closest(".rnp-bar") && !e.target.closest("button, input, .rnp-results")) e.stopPropagation();
    }, true);
    window.addEventListener("blur", () => { const el = on && document.activeElement?.closest?.(".pcb-act"); if (el) raise(blockOf(el)); }); // a press inside its frame
    // Esc closes the act only when the reader is in its block; a card open in block 2 keeps its own Esc.
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !on || e.target.closest?.(".pcb-menu") || e.target.closest?.(".rnp-find") || e.target.closest?.(".pcb-tools")?.querySelector('[aria-expanded="true"]')) return; // an act's open menu takes its own Esc
      const at = document.activeElement, idle = (!at || at === document.body) && !view();
      // One at a time: the act the reader is in, else (nothing holds the focus) the front one.
      const near = [...order].reverse().filter((x) => x !== "surah" && topAct(x));
      const id = near.find((x) => topAct(x).contains(at) || parts[x].el.contains(at)) ?? (idle ? near[0] : undefined);
      if (!id || (full && full !== id) || topAct(id).querySelector(":scope > .wp, .no-attach:not([hidden])")) return;
      e.preventDefault(); e.stopImmediatePropagation(); closeAct(id);
    }, true);
  }
  /** Reads off the page which act windows are open; one that opened goes on top, one that closed leaves its pile. */
  function scanActs() {
    let opened = null; const gone = [];
    for (const spec of acts) {
      const el = document.querySelector(spec.sel); if (!el) continue;
      specOf.set(el, spec);
      if (!seenActs.has(el)) {
        seenActs.add(el);
        new MutationObserver(scanActs).observe(el, { attributes: true, attributeFilter: ["hidden", "data-mm-min"] });
        const name = spec.titleEl && el.querySelector(spec.titleEl); if (name) new MutationObserver(() => { if (on) label(); }).observe(name, { childList: true, characterData: true, subtree: true });
      }
      if (on && !actEls().includes(el) && !el.hidden && !el.hasAttribute("data-mm-min") && (spec.when?.(el) ?? true)) {
        if (!spec.block && (piles.wheel.length || winIds.length)) openWin(el); else piles[blockOf(el)].push(el); // W2: never over what block 3 holds
        if (blockOf(el) === "approaches") pageOver = false; spec.onPlace?.(el, true); opened = el;
      }
    }
    for (const el of actEls()) if (!el.isConnected || el.hidden || el.hasAttribute("data-mm-min")) { gone.push(el); release(el); }
    for (const id of HOLD) piles[id] = piles[id].filter((x) => !gone.includes(x));
    const from = gone.map(blockOf); // read before their windows go
    for (const el of gone) { const id = winOf.get(el); if (id) { winOf.delete(el); dropWin(id); } }
    away = away.filter((el) => el.isConnected && !el.hidden);
    if (!(opened || gone.length) || !on) return;
    if (opened) { opened.classList.add("pcb-act"); show(blockOf(opened)); focusAct(opened); return; }
    label(); layout();
    for (const id of new Set(from)) if (IDS.includes(id) && !top(id)) giveScroll(id);
    // A window that has gone took the focus with it: the front window's ←, else the Windows button, has it.
    if (from.some((x) => !IDS.includes(x))) requestAnimationFrame(() => {
      if (document.activeElement && document.activeElement !== document.body) return;
      const front = [...order].reverse().find((x) => winIds.includes(x));
      (front ? parts[front].el.querySelector('[data-pcb-do="back"]') : strip.querySelector("[data-pcb-windows]")).focus({ preventScroll: true });
    });
  }
  /** The window put the focus on its own ✕, which the block's ← stands for now. */
  function focusAct(el) {
    requestAnimationFrame(() => { const at = document.activeElement, id = blockOf(el); if (top(id) === el && (!at || at === document.body || (el.contains(at) && !at.getClientRects().length))) parts[id].el.querySelector('[data-pcb-do="back"]').focus({ preventScroll: true }); });
  }
  function release(el) { el.classList.remove("pcb-act", "pcb-act-under"); for (const k of ["x", "y", "w", "h", "z"]) el.style.removeProperty(`--pcb-${k}`); specOf.get(el)?.onPlace?.(el, false); }
  /** Leaving the blocks: for a smaller window each act is its own window again; for another screen it steps aside, and comes back with the blocks. */
  function dropActs() {
    const aside = mq.matches && !onLanding();
    const list = actEls(); piles.approaches = []; piles.wheel = piles.wheel.filter((x) => x === CARD); pageOver = false;
    for (const id of [...winIds]) dropWin(id);
    winOf.clear();
    for (const el of list) {
      release(el);
      if (!aside) continue;
      away.push(el);
      if (specOf.get(el).park) el.classList.add("pcb-act-under"); else collapseWindow(el);
    }
  }
  function closeAct(id) { const el = topAct(id); if (el) el.querySelector(specOf.get(el).close)?.click(); }
  /** Brings an act that lies under another one to the front. */
  function front(el) {
    if (away.includes(el)) { away = away.filter((x) => x !== el); el.classList.remove("pcb-act-under"); restoreWindow(el); return true; } // asked for on another screen
    const id = blockOf(el);
    if (!on || !piles[id].includes(el)) return false;
    piles[id] = [...piles[id].filter((x) => x !== el), el]; if (id === "approaches") pageOver = false;
    show(id); return true;
  }
  function isUnder(el) {
    if (!on || !actEls().includes(el)) return false;
    // With windows open, an act the reader is not in counts as behind: its button brings it forward rather than closing it.
    return top(blockOf(el)) !== el || (winIds.length > 0 && [...order].reverse().find((x) => x !== "surah" && topAct(x)) !== blockOf(el));
  }
  /** Is anything of this kind lying over the block? */
  function holds(id) { return on && (piles[id].some((x) => x !== CARD) || (id === "wheel" && winIds.length > 0)); }
  const EDGE = 8; // px: the block's own sides stay in reach of the mouse beside the act
  function placeActs() {
    for (const id of [...HOLD, ...winIds]) {
      const { body, el: block } = parts[id], head = topAct(id), mode = state.blocks[id].mode, hidden = (mode === "min" || mode === "closed") && full !== id;
      body.classList.toggle("pcb-acting", !!head); body.inert = !!head;
      const r = body.getBoundingClientRect();
      for (const el of piles[id]) {
        if (el === CARD) continue;
        el.classList.add("pcb-act"); el.classList.toggle("pcb-act-under", el !== head || hidden);
        if (hidden || !r.width) continue; // collapsed, or the page is being printed: it keeps its size, so nothing in it is laid out again
        const px = { x: r.left + EDGE, y: r.top, w: r.width - 2 * EDGE, h: r.height - EDGE };
        for (const k of Object.keys(px)) el.style.setProperty(`--pcb-${k}`, `${Math.round(px[k])}px`);
        el.style.setProperty("--pcb-z", block.style.zIndex);
      }
    }
  }
  const actTitle = (el) => specOf.get(el).title(el);

  // ---- drawing ----
  function room() {
    const s = strip.getBoundingClientRect(), d = dockEl.getBoundingClientRect();
    return { left: s.left, right: s.right, top: s.bottom + 4, bottom: Math.max(s.bottom + 4 + MIN_H, (d.height ? d.top : innerHeight) - 4) };
  }
  /** The bottom edge a block may use: the top of the Zab bar where it is on, else the window's own. */
  function floor() { const zab = document.getElementById("zabBar")?.getBoundingClientRect(); return zab?.height ? zab.top : innerHeight; }
  function put(el, x, y, w, h) { Object.assign(el.style, { left: `${Math.round(x)}px`, top: `${Math.round(y)}px`, width: w == null ? "" : `${Math.round(w)}px`, height: h == null ? "" : `${Math.round(h)}px` }); }
  function stack() { for (const id of allIds()) parts[id].el.style.zIndex = full === id ? "880" : state.blocks[id].mode === "float" ? String(61 + order.indexOf(id)) /* above the bottom tabs (60): its lower edge must stay in reach */ : "55"; }
  function layout() {
    if (!on) return;
    if (splitOn && !view()) splitOn = false; // back on the Approaches list: the normal places
    const ids = [...places(), ...winIds], area = room(), docked = ids.filter((id) => state.blocks[id].mode === "dock");
    strip.querySelector("[data-pcb-list]").hidden = places() !== SPLIT_ORDER;
    places().forEach((id, i) => { parts[id].el.querySelector(".pcb-num").textContent = num(i + 1); });
    const w = shareRoom(docked, state[colsKey()], area.right - area.left - GAP * Math.max(0, docked.length - 1), mins());
    let x = area.left, park = area.left + (places() === SPLIT_ORDER ? strip.querySelector("[data-pcb-list]").offsetWidth + 6 : 0);
    strip.parentElement.querySelector(".pcb-none").hidden = IDS.some((id) => state.blocks[id].mode !== "closed");
    for (const id of ids) {
      const { el } = parts[id], b = state.blocks[id];
      el.dataset.mode = b.mode; el.toggleAttribute("data-full", full === id);
      if (full === id) { put(el, 0, 0, innerWidth, floor()); }
      else if (b.mode === "float") { const r = clampRect(b.rect, { minW: MIN_W[id] ?? WIN_W, minH: MIN_H, bar: BAR }); put(el, r.x, Math.min(r.y, floor() - BAR), r.w, r.h); }
      else if (b.mode === "min") { el.style.width = el.style.height = ""; const s = strip.getBoundingClientRect(); put(el, park, s.top + (s.height - el.offsetHeight) / 2); park += el.offsetWidth + 6; }
      if (b.mode === "dock") { if (full !== id) put(el, x, area.top, w[id], area.bottom - area.top); x += w[id] + GAP; }
    }
    stack(); placeActs();
  }
  function noteView() {
    if (view() !== seenView) {
      seenView = view(); pageOver = !!seenView; // a page or a card opened just now is in front of a folder tree in block 2
      if (seenView) reopen("approaches"); // and it is never opened out of sight
      // Under a page the list is laid out wider and may not need to scroll at all, so its place is given back when it returns.
      if (!seenView) requestAnimationFrame(() => { for (const n of els.approaches.querySelectorAll("*")) if (n.className === listAt?.cls) n.scrollTop = listAt.y; });
    }
  }
  function label() {
    const set = (b, icon, text, pressed) => { b.textContent = icon; b.title = text; b.setAttribute("aria-label", text); if (pressed !== undefined) b.setAttribute("aria-pressed", String(pressed)); };
    noteView();
    for (const id of allIds()) {
      const { el, title } = parts[id], b = state.blocks[id], name = topAct(id) ? actTitle(topAct(id)) : titles[id]?.() ?? "";
      (title.firstElementChild ?? title.appendChild(document.createElement("span"))).textContent = name; title.title = b.mode === "min" ? t("Open") : t("Collapse");
      title.classList.toggle("pcb-act-name", !!topAct(id));
      el.querySelector(".pcb-centre").textContent = b.mode === "min" ? "" : centre(id); // words standing in the middle of the bar
      // An act may bring its own buttons into its block's title bar (spec.tools); they leave with it.
      const slot = el.querySelector(".pcb-tools"), tools = (topAct(id) && specOf.get(topAct(id)).tools?.(topAct(id))) || null;
      const head = !topAct(id) && b.mode !== "min" ? headTools(id) : null; // a block's own buttons (the Owner, 2 Jan 2027)
      const want = tools ?? head;
      if (slot.firstChild !== want) slot.replaceChildren(...(want ? [want] : []));
      parts[id].bar.toggleAttribute("data-pcb-tools", !!tools);
      title.setAttribute("aria-expanded", String(b.mode !== "min")); el.setAttribute("aria-label", name);
      set(el.querySelector('[data-pcb-do="pop"]'), b.mode === "float" ? "⊡" : "⧉", b.mode === "float" ? t("Put back in the page") : t("Pop out"), b.mode === "float");
      set(el.querySelector('[data-pcb-do="full"]'), full === id ? "🗗" : "⛶", full === id ? t("Exit full screen") : t("Full screen"), full === id);
      set(el.querySelector('[data-pcb-do="min"]'), "–", t("Collapse"));
      set(el.querySelector('[data-pcb-do="close"]'), "✕", t("Close"));
    }
    for (const id of winIds) { const x = parts[id].el.querySelector('[data-pcb-do="back"]'); x.hidden = false; set(x, "←", t("Back")); }
    parts.approaches.el.dataset.view = seenView;
    const tree = topAct("approaches"), under2 = !tree && piles.approaches[piles.approaches.length - 1];
    const way = tree ? { label: view() ? t("Back") : `${t("Back")} · ${t("Approaches")}` } : back(), backBtn = parts.approaches.el.querySelector('[data-pcb-do="back"]');
    backBtn.hidden = !way; if (way) set(backBtn, "←", under2 && view() === "page" ? t("Back to {unit}", { unit: actTitle(under2) }) : way.label);
    const under = piles.wheel[piles.wheel.length - 2], actBack = parts.wheel.el.querySelector('[data-pcb-do="back"]');
    actBack.hidden = !topAct("wheel");
    if (!actBack.hidden) set(actBack, "←", !under ? landingBack() : under === CARD ? t("Back to the Approach Card") : t("Back to {unit}", { unit: actTitle(under) }));
    parts.approaches.body.querySelector(".pcb-empty").textContent = t("This wheel has no list.");
    strip.querySelector("[data-pcb-list]").textContent = `☰ ${t("Approaches")}`;
    strip.querySelector("[data-pcb-windows]").textContent = `${t("Windows")} ▾`;
    strip.parentElement.querySelector(".pcb-none").textContent = t("Every block is closed. Press Windows to bring one back.");
    strip.querySelector("[data-pcb-reset]").textContent = `↺ ${t("Reset layout")}`;
    strip.querySelector("[data-pcb-screen]").textContent = `⛶ ${document.fullscreenElement ? t("Exit full screen") : t("Full screen")}`;
  }

  /** Brings a block into sight (the wheel bar's Read shows the Sūrah list). */
  function show(id) { if (!on) return false; if (full && full !== id) full = null; reopen(id); if (state.blocks[id].mode === "min") { toggleMin(id); } raise(id); label(); layout(); return true; }

  /** Lends a block: returns an empty element that fills it, over what it holds. null when the blocks are not on. */
  function cover(id) {
    if (!on) return null;
    if (id === "wheel") { stepOut(); piles.wheel = [CARD]; } // the card takes block 3; an act lying there moves to its own window
    show(id);
    let c = parts[id].body.querySelector(":scope > .pcb-cover");
    if (!c) { holdScroll(id); c = document.createElement("div"); c.className = "pcb-cover"; parts[id].body.appendChild(c); }
    return c;
  }
  /** Gives the block back what it held, at the place it was scrolled to. */
  function uncover(id) {
    const c = parts[id]?.body.querySelector(":scope > .pcb-cover");
    if (!c) return false;
    c.remove(); if (id === "wheel") splitOn = false; if (id === "wheel") piles.wheel = piles.wheel.filter((x) => x !== CARD);
    if (on) { label(); layout(); giveScroll(id); }
    return true;
  }

  /** The places while a reading view chosen on the card is open; only over a lent card in block 3. */
  function split(want = true) {
    const was = splitOn;
    splitOn = !!want && on && !!parts.wheel.body.querySelector(":scope > .pcb-cover");
    if (on) { label(); layout(); if (was && !splitOn) focusCard(); }
  }

  mq.addEventListener("change", sync);
  window.addEventListener("resize", () => { if (on) layout(); });
  return { sync, active: () => on, split, show, cover, uncover, front, isUnder, holds, relayout: () => { if (on) { label(); layout(); } }, state: () => clone(state) };
}
