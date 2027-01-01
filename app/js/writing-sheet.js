// Issue #421 -- the Writing sheet: the Mushaf page as an A4 tracing sheet.
// Light hollow letters, write over them with a finger or pen, save the result
// as a picture on the reader's own device, or print it on A4.
//
// I2: a renderer. Pages in, DOM out. It reads no records, writes no activity
// and NEVER stores the writing: no Firestore, no localStorage, no IndexedDB.
// The two things it may remember are view choices, never the writing: the
// letter style (`writingSheetShade`) and whether the floating bar is folded
// (`writingSheetTools`, the Owner's "hide n appear", 30 Sep 2026; since the
// one-line bar of 1 Jan 2027 a tap on the bar's title folds and opens it).
// I9: nothing here is fetched or loaded until openWritingSheet() is called --
// the caller imports this file dynamically, on the button press.
//
// The printed structure never changes. Each page keeps its own lines, in
// order, with the words the Mushaf data puts on each; a line is justified by
// horizontal scale (0.8-1.5, anchored right) exactly as hifz-renderer's
// justifyPageLines() does, and everything scales with the page's WIDTH. Words
// never re-flow onto another line, so the structure is the same at 320px and
// at 1280px.
//
// The data and the fonts are hifz-renderer.js's own; nothing is copied.

import { t, num } from "./i18n.js";
import {
  ensureMushafData, getMushafPageLines, getAyahEndMarkerPosition, getMushafPagesForKeys,
  loadMushafPageFont, loadSurahHeaderFont, surahHeaderGlyph, fatihaPageLines,
} from "./hifz-renderer.js";
import { openWordPopout } from "./writing-popout.js";
import { FATIHA_SPLIT_AFTER_WORD } from "./fatiha-count.js";

const SHADE_KEY = "writingSheetShade";
const TOOLS_KEY = "writingSheetTools";
const SHADES = {
  light: { mode: "stroke", color: "#b4ab96" },
  lighter: { mode: "stroke", color: "#d6cfbf" },
  book: { mode: "fill", color: "#dcd8cd" },
};
// Architect review of decision 83 (7 Oct 2026): the word pinned above blank paper is the model to copy, so it
// is read, not traced over -- dark ink as in the demo, never a tracing shade (book's #dcd8cd was ~1.2:1).
// Owner, 7 Oct 2026: the pinned word in the tracing letters (hollow, as on the lines to trace over), still dark ink.
// PCF MSA J34 (17 Oct 2026): choice B of the example above blank lines is solid (filled), not hollow.
const MODEL = { mode: "fill", color: "#3b3020" };
const PAPER = "#fffdf8";
const RULE = "#cfc8b6";
const MARKER = "#1b2440";
const INK = "#1b3a8a";
const PEN_W = 0.006;    // of the page width
const ERASER_W = 0.035;
const A4_RATIO = 210 / 297;
const PRINT_WIDTH_PX = 1654; // A4 at 200 dpi
const BASMALLAH = "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ";
// The Owner, 13 Dec 2026: the Basmalah line is drawn in the reader's Qur'an font, the one Read on uses ('Amiri' was never
// shipped, so it fell back to a plain system font). Read from the page's --quran-font; loaded before a page is drawn.
function quranFontStack() {
  const v = typeof getComputedStyle === "function" ? getComputedStyle(document.documentElement).getPropertyValue("--quran-font").trim() : "";
  return v || "'QR Scheherazade', serif";
}

// Layout, all as a fraction of the page WIDTH so the page scales as one piece.
const MARGIN_X = 0.07;
const TOP = 0.075;       // of the page height
const FOOT = 0.075;      // of the page height
const FONT_SIZE = 0.043;
const WORD_GAP = 0.12;   // em, the same gap .hifz-line uses

let openSheet = null;

function readShade() {
  try {
    const v = localStorage.getItem(SHADE_KEY);
    if (v && SHADES[v]) return v;
  } catch { /* storage may be blocked */ }
  return "light";
}
function readFolded() {
  try { return localStorage.getItem(TOOLS_KEY) === "hidden"; } catch { return false; }
}
function saveFolded(hidden) {
  try { localStorage.setItem(TOOLS_KEY, hidden ? "hidden" : "shown"); } catch { /* this visit only */ }
}
function saveShade(v) {
  try { localStorage.setItem(SHADE_KEY, v); } catch { /* remembered for this visit only */ }
}

/** Pure: where every line, word and rule of a page sits at width `W`. `measure(text, family, px)` returns a width. */
export function layoutWritingPage(lines, family, W, measure, inUnit) {
  const H = W / A4_RATIO;
  const top = H * TOP;
  const pitch = (H - top - H * FOOT) / 15;
  const fs = W * FONT_SIZE;
  const cw = W * (1 - 2 * MARGIN_X);
  const out = [];
  lines.forEach((line, i) => {
    const y = top + pitch * i;
    const item = { type: line.type, y, base: y + pitch * 0.68, rule: y + pitch * 0.96, words: [], scale: 1 };
    if (line.type === "ayah" && line.words) {
      const gap = WORD_GAP * fs;
      let natural = 0;
      line.words.forEach((w, k) => {
        const [s, a, p] = w.loc.split(":");
        const key = `${s}:${a}`;
        const width = measure(w.g, family, fs);
        // w.fatihaSplitMarker: the ⑥ the reader's Al-Fatiha count adds before غَيْرِ (fatihaPageLines).
        const marker = !!w.fatihaSplitMarker || getAyahEndMarkerPosition(key) === Number(p);
        item.words.push({ g: w.g, loc: w.loc, width, marker, dim: !inUnit(Number(s), Number(a)), offset: natural });
        natural += width + (k < line.words.length - 1 ? gap : 0);
      });
      item.scale = Math.max(0.8, Math.min(1.5, natural ? cw / natural : 1));
      item.natural = natural;
    }
    out.push(item);
  });
  return { W, H, fs, pitch, top, cw, lines: out };
}

function drawGlyphs(ctx, text, x, y, shade) {
  if (shade.mode === "stroke") {
    ctx.strokeStyle = shade.color;
    ctx.strokeText(text, x, y);
  } else {
    ctx.fillStyle = shade.color;
    ctx.fillText(text, x, y);
  }
}

/** Draws one page (paper, rules, letters, markers, number) onto a canvas context already scaled to CSS-width `W`. */
export function drawWritingPage(ctx, info, layout, shadeName) {
  const shade = SHADES[shadeName] || SHADES.light;
  const { W, H, fs, cw } = layout;
  ctx.save();
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.lineJoin = "round";
  ctx.textBaseline = "alphabetic";
  ctx.direction = "ltr";
  ctx.textAlign = "right";
  const right = W - W * MARGIN_X;
  const lineW = Math.max(0.35, fs / 90);
  layout.lines.forEach((ln) => {
    ctx.strokeStyle = RULE;
    ctx.lineWidth = Math.max(0.5, W / 900);
    ctx.beginPath();
    ctx.moveTo(W * MARGIN_X, ln.rule);
    ctx.lineTo(right, ln.rule);
    ctx.stroke();
  });
  layout.lines.forEach((ln) => {
    if (ln.type === "ayah") {
      ctx.save();
      ctx.translate(right, ln.base);
      ctx.scale(ln.scale, 1);
      ctx.font = `${fs}px '${info.family}'`;
      ctx.lineWidth = lineW;
      ln.words.forEach((w) => {
        ctx.globalAlpha = w.dim ? 0.32 : 1;
        if (w.marker) { ctx.fillStyle = MARKER; ctx.fillText(w.g, -w.offset, 0); }
        else drawGlyphs(ctx, w.g, -w.offset, 0, shade);
      });
      ctx.restore();
    } else if (ln.type === "basmallah") {
      ctx.save();
      ctx.font = `${fs * 1.05}px ${quranFontStack()}`;
      ctx.textAlign = "center";
      ctx.direction = "rtl";
      ctx.lineWidth = lineW;
      drawGlyphs(ctx, BASMALLAH, W / 2, ln.base, shade);
      ctx.restore();
    } else if (ln.type === "surah_name") {
      ctx.save();
      ctx.textAlign = "center";
      ctx.globalAlpha = shadeName === "book" ? 1 : 0.5;
      ctx.fillStyle = shadeName === "book" ? MARKER : "#7a5f1e";
      const glyph = info.headerGlyph(ln.surah);
      if (info.headerOk) {
        ctx.font = "100px 'surah-header'";
        const natural = ctx.measureText(glyph).width || 1;
        const px = Math.min(100 * (cw * 0.9) / natural, layout.pitch * 1.6);
        ctx.font = `${px}px 'surah-header'`;
        ctx.fillText(glyph, W / 2, ln.base + layout.pitch * 0.08);
      } else {
        ctx.font = `${fs * 1.2}px 'Amiri','Traditional Arabic',serif`;
        ctx.direction = "rtl";
        ctx.fillText(info.headerName(ln.surah), W / 2, ln.base);
      }
      ctx.restore();
    }
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#6b6558";
  ctx.font = `${W * 0.03}px 'Amiri','Traditional Arabic',serif`;
  ctx.textAlign = "center";
  ctx.direction = "rtl";
  ctx.fillText(Number(info.n).toLocaleString("ar-EG", { useGrouping: false }), W / 2, H - H * FOOT * 0.35);
  ctx.restore();
}

function drawInk(ctx, strokes, W) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  strokes.forEach((s) => {
    ctx.globalCompositeOperation = s.tool === "eraser" ? "destination-out" : "source-over";
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = s.w * W;
    if (s.pts.length === 1) {
      ctx.beginPath();
      ctx.arc(s.pts[0][0] * W, s.pts[0][1] * W, s.w * W / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.beginPath();
    s.pts.forEach((p, k) => (k ? ctx.lineTo(p[0] * W, p[1] * W) : ctx.moveTo(p[0] * W, p[1] * W)));
    ctx.stroke();
  });
  ctx.globalCompositeOperation = "source-over";
}

function measurer() {
  const c = document.createElement("canvas").getContext("2d");
  return (text, family, px) => { c.font = `${px}px '${family}'`; return c.measureText(text).width; };
}

const CSS = `
#writingSheet{position:fixed;inset:0;z-index:9500;background:#e9e4d6;display:flex;flex-direction:column;font-family:'Inter',system-ui,sans-serif;color:#1b1b16}
#writingSheet[hidden]{display:none}
/* The Owner, 1 Jan 2027 ("Build this bar"): ONE floating bar on ONE line -- Home, Unit, Menu, the title (drag to move, tap to
   fold), Tools, Edit, Close -- and the chosen holder drops under the line. It floats over the page; the scroller keeps room above. */
#writingSheet .ws-chrome{box-sizing:border-box;position:absolute;z-index:5;left:8px;right:8px;top:8px;max-width:560px;margin:0 auto;max-height:calc(100% - 16px);overflow:auto;background:#1F3A6E;color:#fff;border:1px solid #C9A24B;border-radius:16px;box-shadow:0 10px 28px rgba(0,0,0,.35);padding:5px}
#writingSheet.ws-zoomed .ws-chrome{position:fixed;left:0;right:auto;margin:0;max-width:none;transform-origin:0 0}
#writingSheet .ws-toolbar{display:flex;flex-direction:column;gap:8px}
#writingSheet .ws-line{display:flex;align-items:stretch;gap:2px;min-width:0}
#writingSheet .ws-chrome button{min-height:44px;min-width:40px;padding:0 6px;border:1px solid #6d85b6;border-radius:10px;background:#35507f;color:#fff;font:600 0.88rem/1.15 'Inter',system-ui,sans-serif;cursor:pointer}
#writingSheet .ws-chrome button:focus-visible{outline:3px solid #ecd49a;outline-offset:1px}
#writingSheet .ws-chrome button:disabled{opacity:0.4;cursor:default}
#writingSheet .ws-chrome button[aria-pressed="true"],#writingSheet .ws-chrome button[aria-expanded="true"]:not(.ws-grip){background:#8a6420;border-color:#ecd49a}
#writingSheet .ws-chrome .ws-ib{flex:1 1 0;max-width:72px;min-height:50px;padding:2px 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:0.69rem}
#writingSheet .ws-ib svg{flex:0 0 auto}
#writingSheet .ws-title{flex:1.6 1 0;min-width:0;display:flex;margin:0;font-size:inherit}
#writingSheet .ws-chrome .ws-grip{flex:1;min-width:0;border:0;background:none;font-size:clamp(0.8rem,3.8vw,1.05rem);font-weight:700;line-height:1.2;padding:0 2px;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}
@media (max-width:339.98px){#writingSheet .ws-chrome{left:3px;right:3px;padding:3px}#writingSheet .ws-line{gap:1px}#writingSheet .ws-chrome .ws-grip{font-size:0.8rem;padding:0}}
@media (max-width:499.98px){html:lang(bn) #writingSheet .ws-chrome .ws-grip{font-size:0.8rem}html:lang(bn) #writingSheet .ws-title{flex-grow:1.9}}
/* Larger text (200%) on a narrow phone: the words leave and the icons stay (each button keeps its aria-label); still too wide, the title takes its own line. */
#writingSheet.ws-fit1 .ws-chrome .ws-ib span{display:none}
#writingSheet.ws-fit2 .ws-line{flex-wrap:wrap}
#writingSheet.ws-fit2 .ws-title{flex:1 0 100%;order:-1}
#writingSheet.ws-fit2 .ws-chrome .ws-grip{min-height:40px}
#writingSheet .ws-holder{display:flex;flex-direction:column;gap:8px;border-top:1px solid #C9A24B;padding:8px 1px 1px}
#writingSheet .ws-holder[hidden]{display:none}
#writingSheet .ws-h{margin:2px 0 0;font-size:0.75rem;letter-spacing:.04em;text-transform:uppercase;color:#ecd49a;overflow-wrap:anywhere}
#writingSheet .ws-grid{display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(min(100%,4.4em),1fr))}
#writingSheet .ws-grid.ws-g2{grid-template-columns:repeat(auto-fit,minmax(min(100%,8em),1fr))}
#writingSheet .ws-chrome .ws-who{text-align:start;padding:0 12px;overflow-wrap:anywhere}
#writingSheet.ws-folded .ws-chrome:not(.ws-asking){left:50%;right:auto;transform:translateX(-50%);width:max-content;max-width:calc(100% - 16px);margin:0}
#writingSheet.ws-folded .ws-ib,#writingSheet.ws-folded .ws-holder{display:none}
#writingSheet.ws-folded .ws-title{flex:0 0 auto}
#writingSheet.ws-folded .ws-chrome .ws-grip{padding:0 20px;font-size:1.05rem}
#writingSheet.ws-folded.ws-zoomed .ws-chrome{left:0}
#writingSheet .ws-unitpanel{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:flex-end;margin-top:8px;padding:10px 12px;border-radius:10px;background:#fff8e6;color:#2b2410}
#writingSheet .ws-unitpanel[hidden]{display:none}
#writingSheet .ws-unitpanel label{display:flex;flex-direction:column;gap:2px;font-size:0.8rem;min-width:0}
#writingSheet .ws-unitpanel label[hidden]{display:none}
#writingSheet .ws-unitpanel select{min-height:40px;font:inherit;font-size:0.9rem;max-width:100%;min-width:0}
#writingSheet .ws-chrome .ws-unitpanel button{min-height:40px;padding:0.3rem 0.9rem;border-color:#B8862F;background:#fff;color:#4a3a10}
#writingSheet .ws-chrome .ws-unitpanel [data-ws="unit-show"]{background:#8a6420;color:#fff}
#writingSheet .ws-scroll{flex:1 1 auto;overflow-y:auto;overflow-x:hidden;padding:76px 8px 40px;-webkit-overflow-scrolling:touch}
#writingSheet .ws-page{position:relative;margin:0 auto 14px;box-shadow:0 4px 16px rgba(0,0,0,0.22);background:${PAPER};max-width:820px}
#writingSheet .ws-page canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
#writingSheet .ws-ink{touch-action:pan-x pan-y pinch-zoom}
#writingSheet.ws-writing .ws-ink{touch-action:none;cursor:crosshair}
#writingSheet .ws-msg{position:absolute;inset:auto 0 50% 0;text-align:center;font-size:13px;color:#a33;padding:0 12px}
#writingSheet .ws-pick{margin-top:8px;padding:8px 12px;border-radius:10px;background:#fff3cf;color:#4a3a10;font-size:0.9rem}
#writingSheet .ws-pick[hidden]{display:none}
#writingSheet.ws-picking .ws-ink{cursor:zoom-in}
#writingSheet .ws-confirm{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-top:8px;padding:10px 12px;border-radius:10px;background:#fff3cf;color:#4a3a10}
#writingSheet .ws-confirm[hidden]{display:none}
#writingSheet .ws-chrome .ws-confirm button{min-height:40px;padding:0.3rem 0.9rem;border-color:#B8862F;background:#fff;color:#4a3a10}
#writingSheet .ws-print{display:none}
@media print{
  @page{size:A4;margin:10mm}
  html,body{height:auto !important;overflow:visible !important;background:#fff !important;margin:0 !important;padding:0 !important}
  body > *:not(#writingSheet){display:none !important}
  #writingSheet{position:static !important;display:block !important;background:#fff}
  #writingSheet .ws-chrome,#writingSheet .ws-scroll{display:none !important}
  #writingSheet .ws-print{display:block !important}
  #writingSheet .ws-print-page{height:277mm;overflow:hidden;break-after:page;page-break-after:always;text-align:center}
  #writingSheet .ws-print-page:last-child{break-after:auto;page-break-after:auto}
  #writingSheet .ws-print-page img{width:190mm;height:auto;max-height:277mm;display:block;margin:0 auto}
}
`;

/**
 * Opens the sheet.
 *   pages         real Mushaf page numbers, in order
 *   range         { from: [surah, ayah], to: [surah, ayah] } of the Study Unit
 *                 (words outside it are dimmed), or null to dim nothing
 *   surahArabicName(n)  optional label lookup for the surah-banner fallback
 *   onClose()     optional
 *   onChooseUnit({ type, surah, from, to, page })  optional; the caller applies the
 *                 choice to the app's Study Unit and re-opens the sheet (W1). The
 *                 sheet never sets the unit itself (I2).
 *   surahs        [{ n, name, ayahCount }], names in the reader's language
 *   initial       { type, surah, from, to, page } of the current unit
 *   unitLabel     what the sheet holds now, in words
 *   unitId        the unit's short id, e.g. "114:1" (shown after the name)
 *   people        [{ id, name }] the account's people, names in the reader's language
 *   personId      who is chosen now; onPerson(id) chooses another (the caller sets the app's Student)
 *   onHome()      optional; goes Home after the sheet has closed
 */
export async function openWritingSheet({ fatihaCount = false, pages, range = null, surahArabicName = null, onClose = null, onChooseUnit = null, surahs = [], initial = null, unitLabel = "", unitId = "", people = [], personId = null, onPerson = null, onHome = null, onBookmark = null, onRecord = null, onSaved = null } = {}) {
  if (openSheet) openSheet.destroy();
  const inUnit = (s, a) => {
    if (!range) return true;
    const v = s * 1000 + a;
    return v >= range.from[0] * 1000 + range.from[1] && v <= range.to[0] * 1000 + range.to[1];
  };
  const root = document.createElement("div");
  root.id = "writingSheet";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", t("Writing sheet"));
  let shade = readShade();
  root.dataset.shade = shade;
  const svg = (d) => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const barBtn = (ws, word, d, extra = "") => `<button type="button" class="ws-ib" data-ws="${ws}" aria-label="${t(word)}" title="${t(word)}"${extra}>${svg(d)}<span>${t(word)}</span></button>`;
  const opensHolder = (ws) => ` aria-expanded="false" aria-controls="wsHolder-${ws}"`;
  const holder = (name, inner) => `<div class="ws-holder" id="wsHolder-${name}" data-ws-holder="${name}" hidden>${inner}</div>`;
  const heading = (text) => `<p class="ws-h">${text}</p>`;
  const plain = (ws, word, extra = "") => `<button type="button" data-ws="${ws}"${extra}>${t(word)}</button>`;
  root.innerHTML = `<style>${CSS}</style>
    <div class="ws-chrome" data-ws-chrome>
    <div class="ws-toolbar">
      <div class="ws-line">
        ${barBtn("home", "Home", "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10")}
        ${barBtn("unit", "Unit", "M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 5v16", opensHolder("unit"))}
        ${barBtn("menu", "Menu", "M4 6h16M4 12h16M4 18h16", opensHolder("menu"))}
        <h2 class="ws-title"><button type="button" class="ws-grip" data-ws="fold" aria-expanded="true" title="${t("Drag to move, tap to fold")}">${t("Writing Sheet")}</button></h2>
        ${barBtn("tools", "Tools", "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3", opensHolder("tools"))}
        ${barBtn("edit", "Edit", "M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3", opensHolder("edit"))}
        ${barBtn("close", "Close", "M6 6l12 12M18 6L6 18")}
      </div>
      ${holder("unit", `<p class="ws-h" data-ws-unitname></p><div class="ws-grid ws-g2">${plain("unit-open", "Change unit", onChooseUnit ? ' aria-expanded="false"' : " disabled")}${plain("unit-same", "Keep this one")}</div>`)}
      ${holder("menu", `${people.length ? `${heading(t("Account holders"))}<div class="ws-grid ws-g2" data-ws-people></div>` : ""}${heading(t("This sheet"))}<div class="ws-grid ws-g2">${onRecord ? plain("record", "Record progress") : ""}${onBookmark ? plain("bookmark", "Bookmark", ' aria-pressed="false"') : ""}${plain("save", "Save picture")}${plain("print", "Print A4")}</div>`)}
      ${holder("tools", `<div class="ws-grid">${plain("write", "Write", ' aria-pressed="false"')}<button type="button" data-ws-tool="pen" aria-pressed="true">${t("Pen")}</button><button type="button" data-ws-tool="eraser" aria-pressed="false">${t("Eraser")}</button>${plain("popout", "Pop out", ' aria-pressed="false"')}</div>${heading(t("Letter style"))}<div class="ws-grid">${[["light", "Light"], ["lighter", "Lighter"], ["book", "Like the book"]].map(([v, k]) => `<button type="button" data-ws-shade="${v}" aria-pressed="false">${t(k)}</button>`).join("")}</div>`)}
      ${holder("edit", `<div class="ws-grid ws-g2"><button type="button" data-ws="undo">↶ ${t("Undo")}</button>${plain("clear", "Clear")}</div>`)}
    </div>
    <div class="ws-pick" data-ws-pick role="status" hidden>${t("Tap a word to pop it out")}</div>
    <div class="ws-unitpanel" data-ws-unitpanel hidden></div>
    <div class="ws-confirm" data-ws-confirm-unit hidden>
      <span>${t("Change what you practise? Your writing on this sheet will be cleared.")}</span>
      <button type="button" data-ws="unit-change">${t("Change")}</button>
      <button type="button" data-ws="unit-keep">${t("Keep writing")}</button>
    </div>
    <div class="ws-confirm" data-ws-confirm hidden>
      <span>${t("Close without saving your writing?")}</span>
      <button type="button" data-ws="close-anyway">${t("Close")}</button>
      <button type="button" data-ws="keep">${t("Keep writing")}</button>
    </div>
    </div>
    <div class="ws-scroll" data-ws-scroll><p data-ws-loading style="text-align:center;color:#555">${t("Loading the writing sheet…")}</p></div>
    <div class="ws-print" data-ws-print aria-hidden="true"></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  // The Owner, 6 Oct 2026 ("follow my counting", decision 76): with the reader's Al-Fatiha count on,
  // page 1 is drawn exactly as the Read view's Mushaf draws it -- the Bismillah unnumbered, the
  // numbers one lower, and ⑥ before غَيْرِ -- through the SAME function, so the two cannot drift.
  const pageLines = (n) => { const ls = getMushafPageLines(n); return fatihaCount && Number(n) === 1 && ls ? fatihaPageLines(ls) : ls; };
  const scrollEl = $("[data-ws-scroll]");
  const printEl = $("[data-ws-print]");
  const confirmEl = $("[data-ws-confirm]");
  const unitConfirmEl = $("[data-ws-confirm-unit]");
  const panelEl = $("[data-ws-unitpanel]");
  const gripEl = $(".ws-grip");

  const chromeEl = $("[data-ws-chrome]");
  let folded = readFolded();
  let openHolder = null; // "unit" | "menu" | "tools" | "edit"
  let barTop = null; // where the reader dragged the bar to; null = the top
  const st = { pick: false, popout: null, write: false, tool: "pen", pages: [], current: null, dirty: new Set(), drawing: null, destroyed: false };
  const measure = measurer();

  const showHolder = (name) => {
    openHolder = name;
    root.querySelectorAll("[data-ws-holder]").forEach((h) => { h.hidden = h.dataset.wsHolder !== name; });
    for (const n of ["unit", "menu", "tools", "edit"]) $(`[data-ws="${n}"]`).setAttribute("aria-expanded", String(n === name));
    if (name) { closePanel(); confirmEl.hidden = true; chromeEl.classList.remove("ws-asking"); }
    clampBar();
  };
  const paintPeople = () => {
    const box = $("[data-ws-people]");
    if (!box) return;
    box.replaceChildren(...people.map((p) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "ws-who"; b.dataset.wsPerson = p.id;
      b.setAttribute("aria-pressed", String(p.id === personId));
      b.textContent = (p.id === personId ? "✓ " : "") + p.name;
      return b;
    }));
  };
  const paintToolbar = () => {
    root.classList.toggle("ws-writing", st.write);
    root.classList.toggle("ws-picking", st.pick);
    root.classList.toggle("ws-folded", folded);
    $('[data-ws="popout"]').setAttribute("aria-pressed", String(st.pick));
    $("[data-ws-pick]").hidden = !st.pick;
    $('[data-ws="write"]').setAttribute("aria-pressed", String(st.write));
    root.querySelectorAll("[data-ws-tool]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.wsTool === st.tool)));
    root.querySelectorAll("[data-ws-shade]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.wsShade === shade)));
    $("[data-ws-unitname]").textContent = `${t("Unit")}: ${unitLabel}${unitId ? ` (${unitId})` : ""}`;
    const ub = $('[data-ws="unit"]');
    ub.title = unitLabel;
    ub.setAttribute("aria-label", `${t("Unit")}: ${unitLabel}${unitId ? ` (${unitId})` : ""}`);
    root.dataset.shade = shade;
    gripEl.setAttribute("aria-expanded", String(!folded));
    fitBar();
    placeChrome();
  };

  // Words under the icons leave first, then the title takes its own line: measured, so larger text and longer translations are caught.
  function fitBar() {
    const line = $(".ws-line");
    root.classList.remove("ws-fit1", "ws-fit2");
    if (!line || folded || !line.clientWidth) return;
    const over = () => line.scrollWidth > line.clientWidth + 1
      || [...line.querySelectorAll("button")].some((b) => b.scrollWidth > b.clientWidth + 1);
    if (!over()) return;
    root.classList.add("ws-fit1");
    if (over()) root.classList.add("ws-fit2");
  }
  document.fonts?.ready.then(() => { if (!st.destroyed) fitBar(); });

  /** The dragged bar stays inside the sheet, whatever opens under it or however the screen turns. */
  function clampBar() {
    if (barTop === null || root.classList.contains("ws-zoomed")) return;
    const max = Math.max(4, root.clientHeight - chromeEl.offsetHeight - 4);
    chromeEl.style.top = `${Math.max(4, Math.min(max, barTop))}px`;
  }

  // The Owner, 30 Sep 2026: "enable them to be accessible when zoom in". A
  // pinch-zoom enlarges the whole page, so a bar pinned to the page slides
  // off screen and grows. While zoomed, pin it to the VISUAL viewport
  // instead: move it to where the reader is looking and scale it back to its
  // normal size, so every button stays on screen and finger-sized.
  function placeChrome() {
    const vv = window.visualViewport;
    const zoomed = !!vv && vv.scale > 1.01;
    root.classList.toggle("ws-zoomed", zoomed);
    if (!zoomed) {
      chromeEl.style.transform = ""; chromeEl.style.width = ""; chromeEl.style.top = "";
      clampBar();
      return;
    }
    const full = vv.width * vv.scale;
    chromeEl.style.width = folded ? "" : `${Math.min(560, full - 16)}px`;
    chromeEl.style.top = "0px";
    const w = (folded ? chromeEl.offsetWidth : Math.min(560, full - 16)) / vv.scale;
    const x = vv.offsetLeft + (vv.width - w) / 2;
    chromeEl.style.transform = `translate(${x}px, ${vv.offsetTop + (barTop ?? 8) / vv.scale}px) scale(${1 / vv.scale})`;
  }

  // Drag the title to move the bar up and down; a tap (no drag) folds or opens it.
  let drag = null, dragged = false;
  gripEl.addEventListener("pointerdown", (e) => {
    drag = { y: e.clientY, top: barTop ?? chromeEl.offsetTop };
    dragged = false;
    try { gripEl.setPointerCapture(e.pointerId); } catch { /* not all engines */ }
  });
  gripEl.addEventListener("pointermove", (e) => {
    if (!drag || (!dragged && Math.abs(e.clientY - drag.y) <= 5)) return;
    dragged = true;
    barTop = drag.top + e.clientY - drag.y;
    placeChrome();
    barTop = Math.max(4, Math.min(barTop, root.clientHeight - chromeEl.offsetHeight - 4));
  });
  const endDrag = () => { drag = null; };
  gripEl.addEventListener("pointerup", endDrag);
  gripEl.addEventListener("pointercancel", () => { drag = null; dragged = false; });
  const setFolded = (v) => {
    folded = v;
    showHolder(null);
    closePanel();
    paintToolbar();
  };

  let chromeFrame = 0;
  const onViewport = () => { cancelAnimationFrame(chromeFrame); chromeFrame = requestAnimationFrame(placeChrome); };
  window.visualViewport?.addEventListener("resize", onViewport);
  window.visualViewport?.addEventListener("scroll", onViewport);

  function destroy() {
    st.destroyed = true;
    st.popout?.destroy();
    io?.disconnect();
    window.removeEventListener("resize", onResize); sized?.disconnect(); window.removeEventListener("beforeunload", onUnload);
    window.visualViewport?.removeEventListener("resize", onViewport);
    window.visualViewport?.removeEventListener("scroll", onViewport);
    window.removeEventListener("afterprint", clearPrint);
    document.removeEventListener("keydown", onKey);
    root.remove();
    if (openSheet && openSheet.root === root) openSheet = null;
  }
  // Close and Home leave the same way: unsaved writing is asked about first (the way-back law).
  let leaveTo = onClose;
  function leave() { destroy(); leaveTo?.(); }
  function requestClose(then = onClose) {
    leaveTo = then;
    if (st.dirty.size) { showHolder(null); unitConfirmEl.hidden = true; panelEl.hidden = true; confirmEl.hidden = false; chromeEl.classList.add("ws-asking"); clampBar(); return; }
    leave();
  }
  function onKey(e) { if (root.hidden || root.matches(".pcb-act, .pcb-act-under")) return; /* J199: in the PC blocks block 3 answers Esc */ if (e.key === "Escape") { e.preventDefault(); requestClose(); } }
  document.addEventListener("keydown", onKey);
  // J199: in the PC blocks the rest of the page stays live beside the sheet, so leaving the page with unsaved writing is asked about.
  const onUnload = (e) => { if (st.dirty.size && root.matches(".pcb-act, .pcb-act-under")) e.preventDefault(); };
  window.addEventListener("beforeunload", onUnload);
  openSheet = { root, destroy, dirty: () => st.dirty.size > 0, ask: () => { root.hidden = false; requestClose(); } };

  // ---- data and fonts: only now, after the button press (I9)
  let io = null, sized = null;
  try {
    await ensureMushafData();
  } catch (err) {
    scrollEl.innerHTML = `<p class="ws-msg" style="position:static;padding:20px">${t("Couldn't load this page's data.")}</p>`;
    console.warn("Writing sheet data failed:", err);
    wireToolbar();
    return openSheet;
  }
  if (st.destroyed) return null;
  scrollEl.innerHTML = "";
  const headerNeeded = pages.some((n) => (pageLines(n) || []).some((l) => l.type === "surah_name"));
  const headerOk = headerNeeded ? await loadSurahHeaderFont() : false;

  const headerGlyph = (surah) => surahHeaderGlyph(surah);
  const headerName = (surah) => (typeof surahArabicName === "function" ? surahArabicName(Number(surah)) : null) || `سورة ${surah}`;

  pages.forEach((n) => {
    const lines = pageLines(n);
    const wrap = document.createElement("div");
    wrap.className = "ws-page";
    wrap.dataset.page = String(n);
    const canvas = document.createElement("canvas");
    canvas.className = "ws-page-canvas";
    const ink = document.createElement("canvas");
    ink.className = "ws-ink";
    wrap.append(canvas, ink);
    scrollEl.appendChild(wrap);
    const info = {
      n, lines, wrap, canvas, ink, strokes: [], drawn: false, family: `hifz-p${n}`, fontOk: null,
      headerOk, headerGlyph, headerName, ratio: 0, layout: null,
    };
    st.pages.push(info);
    if (!lines) {
      const m = document.createElement("div");
      m.className = "ws-msg";
      m.textContent = t("Couldn't load this page's data.");
      wrap.appendChild(m);
    }
    wireInk(info);
  });
  sizeAll();

  function cssWidth() {
    const avail = scrollEl.clientWidth - 16;
    return Math.max(160, Math.min(820, avail || 300));
  }
  function sizePage(info) {
    const W = cssWidth();
    const H = W / A4_RATIO;
    info.wrap.style.width = `${W}px`;
    info.wrap.style.height = `${H}px`;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [info.canvas, info.ink]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    info.dpr = dpr;
    info.W = W;
  }
  function sizeAll() { st.pages.forEach(sizePage); }

  function paintInk(info) {
    const ctx = info.ink.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, info.ink.width, info.ink.height);
    ctx.setTransform(info.dpr, 0, 0, info.dpr, 0, 0);
    drawInk(ctx, info.strokes, info.W);
  }

  async function paintPage(info) {
    if (!info.lines || st.destroyed) return;
    if (info.fontOk === null) info.fontOk = (await loadMushafPageFont(info.n)).ok;
    await document.fonts?.load(`20px ${quranFontStack()}`).catch(() => {});
    if (st.destroyed) return;
    if (!info.fontOk) {
      if (!info.wrap.querySelector(".ws-msg")) {
        const m = document.createElement("div");
        m.className = "ws-msg";
        m.textContent = t("Couldn't display this page's letters (its font didn't load).");
        info.wrap.appendChild(m);
      }
    }
    const layout = layoutWritingPage(info.lines, info.family, info.W, measure, inUnit);
    info.layout = layout;
    const ctx = info.canvas.getContext("2d");
    ctx.setTransform(info.dpr, 0, 0, info.dpr, 0, 0);
    drawWritingPage(ctx, info, layout, shade);
    info.drawn = true;
    const w = info.wrap;
    // Read back off the DRAWN layout, not off the data: a renderer that
    // re-flowed words onto new lines would draw more lines than the data has,
    // and only these attributes let a check see it.
    w.dataset.lines = String(layout.lines.length);
    w.dataset.lineTypes = layout.lines.map((l) => l.type).join(",");
    w.dataset.wordsPerLine = layout.lines.map((l) => (l.type === "ayah" && l.words ? l.words.length : 0)).join(",");
    w.dataset.geom = JSON.stringify({ top: layout.top / layout.W, pitch: layout.pitch / layout.W, fs: layout.fs / layout.W });
    w.dataset.painted = shade;
    // Read back off the DRAWN layout, so a check can see which words the sheet dimmed.
    const drawnWords = layout.lines.flatMap((l) => l.words || []);
    w.dataset.dimmed = String(drawnWords.filter((x) => x.dim).length);
    w.dataset.undimmed = String(drawnWords.filter((x) => !x.dim).length);
    paintInk(info);
  }

  function paintAll(force) {
    st.pages.forEach((p) => { if (p.drawn || force) { p.drawn = false; if (p.ratio > 0 || force) paintPage(p); } });
  }

  if (typeof IntersectionObserver === "function") {
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const info = st.pages.find((p) => p.wrap === e.target);
        if (!info) return;
        info.ratio = e.intersectionRatio;
        if (e.isIntersecting && !info.drawn) paintPage(info);
      });
      const best = st.pages.filter((p) => p.ratio > 0).sort((a, b) => b.ratio - a.ratio)[0];
      if (best && !st.drawing) st.current = best;
    }, { root: scrollEl, rootMargin: "100% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] });
    st.pages.forEach((p) => io.observe(p.wrap));
  } else {
    st.pages.forEach((p) => paintPage(p));
  }
  st.current = st.pages[0] || null;

  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      fitBar();
      clampBar();
      sizeAll();
      st.pages.forEach((p) => { paintInk(p); if (p.drawn) paintPage(p); });
    }, 120);
  }
  window.addEventListener("resize", onResize);
  // J199: laid over a block, the sheet changes width without the window changing.
  let lastW = root.clientWidth;
  sized = new ResizeObserver(() => { if (root.clientWidth && root.clientWidth !== lastW) { lastW = root.clientWidth; onResize(); } });
  sized.observe(root);

  // ---- writing
  function wireInk(info) {
    const ink = info.ink;
    const pos = (e) => {
      const r = ink.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, ((e.clientY - r.top) / r.width)];
    };
    ink.addEventListener("pointerdown", (e) => {
      if (st.pick) {
        // W2: a tap in pick mode chooses a word and never draws.
        e.preventDefault();
        const hit = wordAt(info, e.clientX, e.clientY);
        if (hit) { st.pick = false; paintToolbar(); popOut(hit); }
        return;
      }
      if (!st.write) return;
      e.preventDefault();
      try { ink.setPointerCapture(e.pointerId); } catch { /* not all engines */ }
      const s = { tool: st.tool, w: st.tool === "eraser" ? ERASER_W : PEN_W, pts: [pos(e)] };
      info.strokes.push(s);
      st.drawing = { info, s };
      st.current = info;
      st.dirty.add(info.n);
      paintInk(info);
    });
    ink.addEventListener("pointermove", (e) => {
      const d = st.drawing;
      if (!d || d.info !== info) return;
      e.preventDefault();
      d.s.pts.push(pos(e));
      paintInk(info);
    });
    const end = (e) => {
      if (!st.drawing || st.drawing.info !== info) return;
      st.drawing = null;
      try { ink.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    };
    ink.addEventListener("pointerup", end);
    ink.addEventListener("pointercancel", end);
  }

  // ---- W2: pop out a word or an Ayah. Which word was tapped comes from the page's own layout, never from pixels.
  function wordAt(info, clientX, clientY) {
    const lay = info.layout;
    if (!lay) return null;
    const r = info.ink.getBoundingClientRect();
    const k = lay.W / r.width;
    const x = (clientX - r.left) * k, y = (clientY - r.top) * k;
    const right = lay.W - lay.W * MARGIN_X;
    const gap = WORD_GAP * lay.fs;
    for (const ln of lay.lines) {
      if (ln.type !== "ayah" || !ln.words.length) continue;
      if (y < ln.y - lay.pitch * 0.05 || y > ln.y + lay.pitch) continue;
      const u = (right - x) / ln.scale;
      const w = ln.words.find((q) => u >= q.offset - gap / 2 && u <= q.offset + q.width + gap / 2);
      return w ? { g: w.g, loc: w.loc, marker: w.marker, page: info.n, family: info.family } : null;
    }
    return null;
  }
  function ayahWordsOf(loc) {
    const [s, a, p0] = loc.split(":");
    const key = `${s}:${a}`;
    // Decision 76: with the reader's Al-Fatiha count on, the stored 1:7 is TWO Ayat (6 = words 1-4 and ⑥,
    // 7 = from غَيْرِ to ⑦); the pop-out's Ayah view shows only the half the tapped word is in.
    const split = fatihaCount && key === "1:7";
    const half = (p) => (Number(p) <= FATIHA_SPLIT_AFTER_WORD ? 1 : 2);
    const out = [];
    getMushafPagesForKeys([key]).forEach((pg) => {
      (pageLines(pg) || []).forEach((line) => {
        if (line.type !== "ayah" || !line.words) return;
        line.words.forEach((w) => {
          const [ws, wa, wp] = w.loc.split(":");
          if (`${ws}:${wa}` !== key) return;
          if (split && half(wp) !== half(p0)) return;
          out.push({ g: w.g, loc: w.loc, page: pg, family: `hifz-p${pg}`, marker: !!w.fatihaSplitMarker || getAyahEndMarkerPosition(key) === Number(wp) });
        });
      });
    });
    return out;
  }
  /** Every word of the unit, in reading order (words outside it left out), for the pop-out's ‹ ›. */
  function unitWords() {
    const out = [];
    st.pages.forEach((info) => {
      (pageLines(info.n) || []).forEach((line) => {
        if (line.type !== "ayah" || !line.words) return;
        line.words.forEach((w) => {
          const [s, a, p] = w.loc.split(":");
          if (!inUnit(Number(s), Number(a))) return;
          out.push({ g: w.g, loc: w.loc, page: info.n, family: `hifz-p${info.n}`, marker: !!w.fatihaSplitMarker || getAyahEndMarkerPosition(`${s}:${a}`) === Number(p) });
        });
      });
    });
    return out;
  }
  function popOut(hit) {
    st.popout?.destroy();
    st.popout = openWordPopout({
      host: root,
      word: hit,
      mode: hit.marker ? "ayah" : "word",
      ayahWords: (loc) => ayahWordsOf(loc || hit.loc),
      unitWords,
      ensureFont: (pg) => loadMushafPageFont(pg),
      paintGlyph: (ctx, g, x, y, marker, shadeName) => {
        if (marker) { ctx.fillStyle = MARKER; ctx.fillText(g, x, y); }
        else drawGlyphs(ctx, g, x, y, shadeName === "model" ? MODEL : SHADES[shadeName] || SHADES.light);
      },
      shade,
      onShade: (v) => { shade = v; saveShade(shade); paintToolbar(); st.pages.forEach((p) => { if (p.drawn) paintPage(p); }); },
      onClose: () => { st.popout = null; },
    });
  }

  // ---- saving
  function compose(info, widthPx, shadeName) {
    const W = widthPx;
    const H = Math.round(W / A4_RATIO);
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    const layout = layoutWritingPage(info.lines, info.family, W, measure, inUnit);
    drawWritingPage(ctx, info, layout, shadeName);
    const inkC = document.createElement("canvas");
    inkC.width = W; inkC.height = H;
    const ictx = inkC.getContext("2d");
    drawInk(ictx, info.strokes, W);
    ctx.drawImage(inkC, 0, 0);
    return c;
  }

  async function ensureReady(info) {
    if (info.fontOk === null) info.fontOk = (await loadMushafPageFont(info.n)).ok;
    await document.fonts?.load(`20px ${quranFontStack()}`).catch(() => {});
  }

  async function savePicture() {
    const info = st.current || st.pages[0];
    if (!info || !info.lines) return;
    await ensureReady(info);
    const c = document.createElement("canvas");
    c.width = info.canvas.width; c.height = info.canvas.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(info.canvas, 0, 0);
    ctx.drawImage(info.ink, 0, 0);
    const blob = await new Promise((res) => c.toBlob(res, "image/png"));
    if (!blob) return;
    const name = `mushaf-page-${info.n}-writing.png`;
    const file = typeof File === "function" ? new File([blob], name, { type: "image/png" }) : null;
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], title: name });
        st.dirty.delete(info.n);
        onSaved?.();
        return;
      }
    } catch (err) {
      if (err && err.name === "AbortError") return; // the reader cancelled the share sheet
      console.warn("Share failed, downloading instead:", err);
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    st.dirty.delete(info.n);
    onSaved?.();
  }

  // ---- printing
  function clearPrint() { printEl.innerHTML = ""; }
  async function printA4() {
    clearPrint();
    for (const info of st.pages) {
      await ensureReady(info);
      if (st.destroyed) return;
      const holder = document.createElement("div");
      holder.className = "ws-print-page";
      if (info.lines) {
        const img = document.createElement("img");
        img.alt = `${t("Page")} ${info.n}`;
        img.src = compose(info, PRINT_WIDTH_PX, shade).toDataURL("image/png");
        holder.appendChild(img);
      }
      printEl.appendChild(holder);
      await new Promise((r) => setTimeout(r, 0));
    }
    window.addEventListener("afterprint", clearPrint, { once: true });
    window.print();
  }

  // ---- choosing what to practise (W1). The sheet only asks; the caller changes the Study Unit and re-opens it.
  const TYPES = [["ayah", "Ayah"], ["range", "Range"], ["surah", "Surah"], ["page", "Page"]];
  const closePanel = () => { panelEl.hidden = true; unitConfirmEl.hidden = true; $('[data-ws="unit-open"]').setAttribute("aria-expanded", "false"); };
  const seq = (n) => Array.from({ length: n }, (_, i) => i + 1);
  const opts = (list, sel) => list.map((o) => `<option value="${o.v}"${String(o.v) === String(sel) ? " selected" : ""}>${o.text}</option>`).join("");
  function openPanel() {
    const ini = initial || {};
    const type = TYPES.some((x) => x[0] === ini.type) ? ini.type : "surah";
    const surah = surahs.some((s) => s.n === ini.surah) ? ini.surah : (surahs[0]?.n || 1);
    panelEl.innerHTML = `
      <label>${t("Type")}<select data-ws-u="type">${opts(TYPES.map(([v, k]) => ({ v, text: t(k) })), type)}</select></label>
      <label data-ws-u-for="surah,ayah,range">${t("Surah")}<select data-ws-u="surah">${opts(surahs.map((s) => ({ v: s.n, text: `${num(s.n)}. ${s.name}` })), surah)}</select></label>
      <label data-ws-u-for="ayah">${t("Ayah")}<select data-ws-u="ayah"></select></label>
      <label data-ws-u-for="range">${t("From")}<select data-ws-u="from"></select></label>
      <label data-ws-u-for="range">${t("To")}<select data-ws-u="to"></select></label>
      <label data-ws-u-for="page">${t("Page")}<select data-ws-u="page">${opts(seq(604).map((n) => ({ v: n, text: num(n) })), ini.page || pages[0] || 1)}</select></label>
      <button type="button" data-ws="unit-show">${t("Show")}</button>
      <button type="button" data-ws="unit-cancel">${t("Cancel")}</button>`;
    const f = (k) => panelEl.querySelector(`[data-ws-u="${k}"]`);
    const fillAyahs = (keep) => {
      const count = surahs.find((s) => s.n === Number(f("surah").value))?.ayahCount || 1;
      const list = seq(count).map((n) => ({ v: n, text: num(n) }));
      const pick = (v, d) => (Number(v) >= 1 && Number(v) <= count ? Number(v) : d);
      f("ayah").innerHTML = opts(list, pick(keep ? ini.from : 1, 1));
      f("from").innerHTML = opts(list, pick(keep ? ini.from : 1, 1));
      f("to").innerHTML = opts(list, pick(keep ? ini.to : count, count));
    };
    const showFor = () => {
      const ty = f("type").value;
      panelEl.querySelectorAll("[data-ws-u-for]").forEach((l) => { l.hidden = !l.dataset.wsUFor.split(",").includes(ty); });
    };
    fillAyahs(true);
    showFor();
    f("type").addEventListener("change", showFor);
    f("surah").addEventListener("change", () => fillAyahs(false));
    panelEl.hidden = false;
    $('[data-ws="unit-open"]').setAttribute("aria-expanded", "true");
    clampBar();
  }
  function readChoice() {
    const f = (k) => panelEl.querySelector(`[data-ws-u="${k}"]`);
    const type = f("type").value;
    const surah = Number(f("surah").value);
    let from = Number(f("from").value), to = Number(f("to").value);
    if (from > to) [from, to] = [to, from];
    if (type === "ayah") from = to = Number(f("ayah").value);
    if (type === "surah") { from = 1; to = surahs.find((s) => s.n === surah)?.ayahCount || 1; }
    return { type, surah, from, to, page: Number(f("page").value) };
  }
  async function applyChoice() {
    const choice = readChoice();
    st.dirty.clear();
    closePanel();
    try { await onChooseUnit(choice); } catch (err) { console.warn("Writing sheet: choosing a unit failed:", err); }
  }

  // ---- toolbar
  function wireToolbar() {
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || !root.contains(b)) return;
      if (b.dataset.wsTool) { st.tool = b.dataset.wsTool; paintToolbar(); return; }
      if (b.dataset.wsShade) {
        shade = b.dataset.wsShade;
        saveShade(shade);
        paintToolbar();
        st.pages.forEach((p) => { if (p.drawn) paintPage(p); });
        return;
      }
      if (b.dataset.wsPerson) {
        personId = b.dataset.wsPerson;
        paintPeople();
        const bm = $('[data-ws="bookmark"]');
        if (bm) { bm.setAttribute("aria-pressed", "false"); bm.textContent = t("Bookmark"); } // a bookmark is per person
        showHolder(null);
        onPerson?.(personId);
        return;
      }
      switch (b.dataset.ws) {
        case "unit": case "menu": case "tools": case "edit":
          showHolder(openHolder === b.dataset.ws ? null : b.dataset.ws);
          break;
        case "fold": if (dragged) { dragged = false; break; } setFolded(!folded); saveFolded(folded); break;
        case "home": requestClose(() => onHome?.()); break;
        case "popout": st.pick = !st.pick; paintToolbar(); break;
        case "write": st.write = !st.write; paintToolbar(); break;
        case "undo": {
          const p = st.current;
          if (p && p.strokes.length) { p.strokes.pop(); paintInk(p); if (!p.strokes.length) st.dirty.delete(p.n); }
          break;
        }
        case "clear": {
          const p = st.current;
          if (p) { p.strokes.length = 0; paintInk(p); st.dirty.delete(p.n); }
          break;
        }
        // The Owner, 9 Oct 2026: "Need a bookmark button here." The page saves the bookmark (its usual naming box);
        // a saved one shows pressed, so the reader can see it worked.
        case "record": {
          // Hide, never destroy: the writing on the canvases is stored nowhere. display:none resets a scroller, so the scroll is put back on show.
          showHolder(null);
          const top = scrollEl.scrollTop;
          root.hidden = true;
          onRecord?.(() => { root.hidden = false; scrollEl.scrollTop = top; });
          break;
        }
        case "bookmark": showHolder(null); Promise.resolve(onBookmark?.()).then((saved) => { if (saved) { b.setAttribute("aria-pressed", "true"); b.textContent = t("Bookmarked"); } }); break;
        case "save": showHolder(null); savePicture(); break;
        case "print": showHolder(null); printA4(); break;
        case "unit-open": showHolder(null); openPanel(); break;
        case "unit-same": showHolder(null); break;
        case "unit-cancel": closePanel(); break;
        case "unit-show": if (st.dirty.size) { confirmEl.hidden = true; unitConfirmEl.hidden = false; clampBar(); } else applyChoice(); break;
        case "unit-change": applyChoice(); break;
        case "unit-keep": unitConfirmEl.hidden = true; break;
        case "close": requestClose(); break;
        case "close-anyway": leave(); break;
        case "keep": confirmEl.hidden = true; chromeEl.classList.remove("ws-asking"); break;
        default: break;
      }
    });
    paintPeople();
    paintToolbar();
  }
  wireToolbar();
  return openSheet;
}

/** Is a sheet open with writing that has not been saved? Then it is shown again with its own "Close without saving?" and stays. */
export function holdUnsavedWriting() { if (!openSheet?.dirty?.()) return null; openSheet.ask(); return openSheet.root; }
export function writingSheetDirty() { return !!openSheet?.dirty?.(); }
/** The open sheet, or null. */
export function openWritingSheetRoot() { return openSheet?.root ?? null; }
export function closeWritingSheet() { if (openSheet) openSheet.destroy(); }
