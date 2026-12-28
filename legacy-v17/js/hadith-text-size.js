// Hadith card text size and harakāt (the Owner, 14 Dec 2026: "Enable both B n D. But B should be hidden in the Aa panel").
// Four kinds of text on the Hadith reader's card each have their own size: Arabic (the hadith), English, বাংলা and the
// Chapter note above a Bangla translation. B: the Aa button beside ‹ › opens a slim bar (pick a kind, then slide; ḥ turns
// harakāt on or off). D: tapping any of those texts on the card opens a small pill beside it (A− size A+, and ḥ on Arabic).
// Sizes are CSS variables on <html> (--hs-ar, --hs-en, --hs-bn, --hs-ch), so a change never redraws the card.
// Remembered on this device (localStorage "mmsa-hadith-text-size").
import { t } from "./i18n.js";

const KEY = "mmsa-hadith-text-size";
const KINDS = ["ar", "en", "bn", "ch"];
const MIN = 0.7, MAX = 2, STEP = 0.1;
const LABEL = { ar: () => t("Arabic"), en: () => t("English"), bn: () => "বাংলা", ch: () => t("Chapter") };
// The harakāt and other Qur'anic/Arabic marks: tanwīn, fatḥa … sukūn, shadda, superscript alif, small high signs.
const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭ]/g;
export const stripHarakat = (s) => String(s ?? "").replace(MARKS, "");

function load() {
  const d = { ar: 1, en: 1, bn: 1, ch: 1, h: true, open: false, sel: "ar" };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (s && typeof s === "object") {
      for (const k of KINDS) if (Number.isFinite(s[k])) d[k] = clamp(s[k]);
      if (typeof s.h === "boolean") d.h = s.h;
      if (typeof s.open === "boolean") d.open = s.open;
      if (KINDS.includes(s.sel)) d.sel = s.sel;
    }
  } catch { /* private mode or bad JSON: defaults */ }
  return d;
}
function clamp(v) { return Math.min(MAX, Math.max(MIN, Math.round(Number(v) * 100) / 100)); }
const st = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* not kept */ } }
const pct = (v) => `${Math.round(v * 100)}%`;

let cssDone = false;
function ensureCss() {
  if (cssDone || typeof document === "undefined") return;
  cssDone = true;
  const s = document.createElement("style");
  s.dataset.hadithTextSize = "";
  s.textContent = `
.openiti-passage > .hadith-arabic { font-size: calc(2em * var(--hs-ar, 1)); }
@media (max-width: 380px) { .openiti-passage > .hadith-arabic { font-size: calc(1.7em * var(--hs-ar, 1)); } }
.openiti-passage .hadith-translation-text:lang(en) { font-size: calc(1em * var(--hs-en, 1)); }
.openiti-passage .hadith-translation-text:lang(bn) { font-size: calc(1em * var(--hs-bn, 1)); }
.openiti-passage .standard-translation-heading { font-size: calc(0.8rem * var(--hs-ch, 1)); }
.openiti-passage > .hadith-arabic, .openiti-passage .hadith-translation-text, .openiti-passage .standard-translation-heading { cursor: pointer; }
.hadith-text-size-btn { font-weight: 700; font-size: 0.95rem; }
:root .hadith-reader .hadith-pane-btn.hadith-text-size-btn.on, :root .hadith-pane .hadith-pane-btn.hadith-text-size-btn.on { border-color: var(--hadith-gold, #d9b25a); color: var(--hadith-gold, #d9b25a); }
.hts-on { outline: 2px dashed var(--hadith-gold, #d9b25a); outline-offset: 3px; border-radius: 4px; }
.hts-bar { position: sticky; top: 0; z-index: 3; display: grid; gap: 4px; margin: 0 0 8px; padding: 6px 8px;
  background: var(--card-bg-inset, #f6f2e4); color: var(--card-text, inherit); border: 1px solid var(--hadith-gold, #d9b25a); border-radius: 10px; }
.hts-chips, .hts-row { display: flex; gap: 4px; align-items: center; }
.hts-chip { flex: 1 1 0; min-width: 0; min-height: 40px; padding: 0 4px; border-radius: 20px; border: 1px solid currentColor;
  background: transparent; color: inherit; font: inherit; font-size: 0.85rem; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hts-chip[aria-pressed="true"] { background: var(--hadith-gold, #d9b25a); color: #1B2A41; border-color: var(--hadith-gold, #d9b25a); font-weight: 600; }
.hts-h { flex: 0 0 auto; font-family: 'Amiri', 'Noto Naskh Arabic', serif; font-size: 1.05rem; padding: 0 12px; }
.hts-h[aria-pressed="false"] { text-decoration: line-through; opacity: 0.75; }
.hts-step { flex: none; min-width: 40px; min-height: 40px; border-radius: 10px; border: 1px solid currentColor; background: transparent; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
.hts-range { flex: 1 1 auto; min-width: 0; height: 40px; accent-color: var(--hadith-gold, #d9b25a); }
.hts-pct { flex: none; width: 3.2em; text-align: center; font-size: 0.85rem; }
.hts-hint { margin: 0; font-size: 0.78rem; opacity: 0.8; }
.hts-pill { position: fixed; z-index: 1000; display: flex; gap: 4px; align-items: center; padding: 3px; border-radius: 24px;
  background: var(--hadith-gold, #d9b25a); color: #1B2A41; box-shadow: 0 4px 14px rgba(0,0,0,.35); }
.hts-pill button { min-width: 40px; min-height: 40px; border-radius: 20px; border: 0; background: #1B2A41; color: #F2E8D5; font: inherit; font-weight: 600; cursor: pointer; padding: 0 10px; }
.hts-pill .hts-pct { color: #1B2A41; font-weight: 600; }
.hts-bar button:focus-visible, .hts-pill button:focus-visible, .hts-range:focus-visible { outline: 2px solid #e2662b; outline-offset: 2px; }
`;
  document.head.appendChild(s);
}

function applyVars() {
  if (typeof document === "undefined") return;
  for (const k of KINDS) document.documentElement.style.setProperty(`--hs-${k}`, String(st[k]));
}
applyVars();

// ---- harakāt: the hadith's Arabic and the Chapter note's Arabic. Each text node keeps its own original.
const ORIG = new WeakMap();
const AR_TARGETS = ".openiti-passage > .hadith-arabic, .openiti-passage .standard-translation-heading";
export function applyHarakat(root = document) {
  if (!root?.querySelectorAll) return;
  const els = [...(root.matches?.(AR_TARGETS) ? [root] : []), ...root.querySelectorAll(AR_TARGETS)];
  for (const e of els) {
    const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (st.h) { if (ORIG.has(n)) { n.data = ORIG.get(n); ORIG.delete(n); } }
      else { if (!ORIG.has(n)) ORIG.set(n, n.data); n.data = stripHarakat(ORIG.get(n)); }
    }
  }
}
export const harakatOn = () => st.h;
function setHarakat(on) {
  st.h = !!on; save();
  applyHarakat(document);
  for (const b of document.querySelectorAll("[data-hts-h]")) {
    b.setAttribute("aria-pressed", String(st.h));
    b.title = st.h ? t("Harakāt on") : t("Harakāt off");
    b.setAttribute("aria-label", b.title);
  }
}

function setSize(k, v) {
  st[k] = clamp(v); save(); applyVars();
  for (const p of document.querySelectorAll(`[data-hts-pct="${k}"]`)) p.textContent = pct(st[k]);
  for (const r of document.querySelectorAll(`[data-hts-range="${k}"]`)) r.value = String(Math.round(st[k] * 100));
  if (pill) requestAnimationFrame(placePill);
}

function btn(cls, text, label) {
  const b = document.createElement("button");
  b.type = "button"; b.className = cls; b.textContent = text;
  if (label) { b.title = label; b.setAttribute("aria-label", label); }
  return b;
}
function hButton(cls) {
  const b = btn(cls, "ḥ", st.h ? t("Harakāt on") : t("Harakāt off"));
  b.dataset.htsH = "";
  b.setAttribute("aria-pressed", String(st.h));
  b.addEventListener("click", () => setHarakat(!st.h));
  return b;
}

/** The Aa button for the Text pane's heading (beside ‹ ›). It opens and closes the slim bar. */
export function textSizeButton(localRefresh) {
  ensureCss();
  const b = btn("hadith-pane-btn hadith-text-size-btn", "Aa", t("Text size"));
  b.dataset.hadithTextSize = "";
  b.setAttribute("aria-expanded", String(st.open));
  if (st.open) b.classList.add("on");
  b.addEventListener("click", () => { st.open = !st.open; save(); localRefresh(); });
  return b;
}

/** B: the slim bar (shown only while Aa is open). Pick a kind, then A− / slider / A+; ḥ is harakāt. */
export function textSizeBar() {
  ensureCss();
  if (!st.open) return null;
  const bar = document.createElement("div");
  bar.className = "hts-bar";
  bar.dataset.hadithTextSizeBar = "";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", t("Text size"));
  const chips = document.createElement("div");
  chips.className = "hts-chips";
  const row = document.createElement("div");
  row.className = "hts-row";
  const draw = () => {
    chips.replaceChildren();
    for (const k of KINDS) {
      const c = btn("hts-chip", LABEL[k]());
      c.dataset.htsKind = k;
      c.setAttribute("aria-pressed", String(st.sel === k));
      c.addEventListener("click", () => { st.sel = k; save(); draw(); });
      chips.appendChild(c);
    }
    chips.appendChild(hButton("hts-chip hts-h"));
    row.replaceChildren();
    const k = st.sel;
    const minus = btn("hts-step", "A−", `${LABEL[k]()}: ${t("Smaller")}`);
    minus.addEventListener("click", () => setSize(k, st[k] - STEP));
    const range = document.createElement("input");
    range.type = "range"; range.className = "hts-range";
    range.min = String(MIN * 100); range.max = String(MAX * 100); range.step = "5";
    range.value = String(Math.round(st[k] * 100));
    range.dataset.htsRange = k;
    range.setAttribute("aria-label", `${LABEL[k]()}: ${t("Text size")}`);
    range.addEventListener("input", () => setSize(k, Number(range.value) / 100));
    const plus = btn("hts-step", "A+", `${LABEL[k]()}: ${t("Larger")}`);
    plus.addEventListener("click", () => setSize(k, st[k] + STEP));
    const p = document.createElement("span");
    p.className = "hts-pct"; p.dataset.htsPct = k; p.textContent = pct(st[k]);
    row.append(minus, range, plus, p);
  };
  draw();
  const hint = document.createElement("p");
  hint.className = "hts-hint";
  hint.textContent = t("Or tap any text on the card to size it.");
  bar.append(chips, row, hint);
  return bar;
}

// ---- D: tap a text on the card, a pill beside it.
let pill = null, pillFor = null;
export function closeTextSizePill() {
  if (pill) pill.remove();
  for (const e of document.querySelectorAll(".hts-on")) e.classList.remove("hts-on");
  pill = null; pillFor = null;
}
function kindOf(e) {
  if (e.matches(".hadith-arabic")) return "ar";
  if (e.matches(".standard-translation-heading")) return "ch";
  return (e.lang || e.closest("[lang]")?.lang) === "bn" ? "bn" : "en";
}
const TAP_TARGETS = ".openiti-passage > .hadith-arabic, .openiti-passage .hadith-translation-text, .openiti-passage .standard-translation-heading";
function openPill(target) {
  closeTextSizePill();
  const k = kindOf(target);
  pillFor = target;
  for (const e of target.closest(".openiti-passage").querySelectorAll(TAP_TARGETS)) if (e === target || (k === "ar" && e.matches(".hadith-arabic"))) e.classList.add("hts-on");
  pill = document.createElement("div");
  pill.className = "hts-pill";
  pill.dataset.hadithTextSizePill = k;
  pill.setAttribute("role", "group");
  pill.setAttribute("aria-label", `${LABEL[k]()}: ${t("Text size")}`);
  const minus = btn("", "A−", `${LABEL[k]()}: ${t("Smaller")}`);
  minus.addEventListener("click", () => setSize(k, st[k] - STEP));
  const p = document.createElement("span");
  p.className = "hts-pct"; p.dataset.htsPct = k; p.textContent = pct(st[k]);
  const plus = btn("", "A+", `${LABEL[k]()}: ${t("Larger")}`);
  plus.addEventListener("click", () => setSize(k, st[k] + STEP));
  pill.append(minus, p, plus);
  if (k === "ar" || k === "ch") pill.appendChild(hButton(""));
  const x = btn("", "✕", t("Close"));
  x.addEventListener("click", closeTextSizePill);
  pill.appendChild(x);
  document.body.appendChild(pill);
  placePill();
  minus.focus({ preventScroll: true });
}
/** Beside its text: above it, or below where there is no room above. Re-run as the text grows or the page scrolls. */
function placePill() {
  if (!pill || !pillFor) return;
  if (!pillFor.isConnected) { closeTextSizePill(); return; }
  const r = pillFor.getBoundingClientRect();
  const h = pill.offsetHeight || 46, w = pill.offsetWidth || 220;
  let top = r.top - h - 6;
  if (top < 8) top = Math.min(r.bottom + 6, innerHeight - h - 8);
  pill.style.top = `${Math.max(8, top)}px`;
  pill.style.left = `${Math.max(8, Math.min(r.left, innerWidth - w - 8))}px`;
}

let docBound = false;
/** Wire D on a pane that holds the card (delegated, so a redraw keeps it), and the document-wide closers once. */
export function bindTextSizeTaps(pane) {
  ensureCss();
  closeTextSizePill();
  pane.addEventListener("click", (e) => {
    const target = e.target.closest?.(TAP_TARGETS);
    if (!target || !pane.contains(target)) return;
    if (e.target.closest("a, button, summary, input, select, textarea, [contenteditable='true']")) return;
    const sel = typeof getSelection === "function" ? getSelection() : null;
    if (sel && !sel.isCollapsed && String(sel).trim()) return; // selecting words to copy is not a tap
    if (pillFor === target) { closeTextSizePill(); return; }
    openPill(target);
  });
  if (docBound) return;
  docBound = true;
  document.addEventListener("pointerdown", (e) => {
    if (!pill) return;
    if (pill.contains(e.target) || e.target.closest?.(TAP_TARGETS)) return;
    closeTextSizePill();
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && pill) { closeTextSizePill(); } });
  addEventListener("scroll", () => { if (pill) placePill(); }, true); // follows its text (a size change can scroll the page too)
  addEventListener("resize", () => { if (pill) placePill(); });
}
