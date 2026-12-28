// Home ▸ 📖 User Guide as a side window on a computer (the Owner, 27 Dec 2026 Sydney: "enable it opens full screen in Tab n
// Mob. In PC, 1/3 of the screen, while enable it to resize from all sides n corners with having a full screen button.").
// Phones and tablets keep the plain link: user-guide.html opens full screen. On a computer (a mouse and a screen at least
// 1024px wide) the link opens the guide in a window one third of the screen wide, full height, at the right edge, moved by
// its bar and resized from all four sides and corners (float-window.js); ⛶ fills the screen and ⧉ puts it back; ✕ and Esc
// close it. Same in MSA and QR. Every page wires this through registerServiceWorker() (sw-register.js), which they all call.
// This file has no imports: the window's code (float-window.js) loads only when the guide is opened.

const COMPUTER = "(hover: hover) and (pointer: fine) and (min-width: 1024px)";
const LIMITS = { minW: 340, minH: 320, bar: 48 };
const KEY = "mm_user_guide_rect";
const WORDS = {
  en: { title: "📖 User Guide", full: "Full screen", side: "Back to one third of the screen", close: "Close", page: "Open as a full page" },
  bn: { title: "📖 ব্যবহারের নির্দেশিকা", full: "পুরো পর্দা", side: "আবার পর্দার এক-তৃতীয়াংশে", close: "বন্ধ করুন", page: "পুরো পাতায় খুলুন" },
};
const w = (k) => WORDS[document.documentElement.lang === "bn" ? "bn" : "en"][k];

/** The starting place: one third of the screen wide (never under the minimum), full height, at the right edge. */
export function sideRect(vw, vh) {
  const width = Math.min(vw, Math.max(LIMITS.minW, Math.round(vw / 3)));
  return { x: vw - width, y: 0, w: width, h: vh };
}
export const isComputer = () => typeof matchMedia === "function" && matchMedia(COMPUTER).matches;

let win = null, frame = null, fullBtn = null, rect = null, beforeFull = null, fw = null;
const place = () => { if (win && rect) Object.assign(win.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px` }); };
const isFull = () => !!beforeFull;
function keep() { try { if (!isFull()) sessionStorage.setItem(KEY, JSON.stringify(rect)); } catch { /* storage off */ } }
function savedRect() { try { const r = JSON.parse(sessionStorage.getItem(KEY) || "null"); return r && [r.x, r.y, r.w, r.h].every(Number.isFinite) ? r : null; } catch { return null; } }

const CSS = `
#userGuideWindow { position: fixed; z-index: 970; display: flex; flex-direction: column; box-sizing: border-box; background: #12192a;
  border: 1px solid #c9a24b; border-radius: 10px; box-shadow: 0 12px 40px rgba(10, 20, 45, 0.35); overflow: hidden; }
#userGuideWindow[hidden] { display: none; }
#userGuideWindow.ugw-full { border-radius: 0; }
.ugw-bar { flex: 0 0 auto; display: flex; align-items: center; gap: 0.4rem; min-height: 48px; padding: 0 0.3rem 0 0.75rem; background: #1F3A6E; color: #fff; cursor: move; touch-action: none; }
.ugw-title { flex: 1 1 auto; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ugw-btn { flex: 0 0 auto; min-width: 44px; min-height: 44px; padding: 0 0.6rem; border: 1px solid #c9a24b; border-radius: 0.6rem; background: transparent; color: #fff; font: inherit; font-size: 1.1rem; cursor: pointer; }
.ugw-btn:focus-visible { outline: 3px solid #c9a24b; outline-offset: 1px; }
.ugw-frame { flex: 1 1 auto; width: 100%; min-height: 0; border: 0; background: #12192a; }
body.ugw-dragging #userGuideWindow .ugw-frame { pointer-events: none; }
body.ugw-dragging { user-select: none; }
#userGuideWindow.ugw-full .ugw-h { display: none; }
`;

async function build() {
  fw = await import("./float-window.js");
  const style = document.createElement("style");
  style.textContent = CSS + fw.handleCss("ugw-h");
  document.head.append(style);
  win = document.createElement("div");
  win.id = "userGuideWindow";
  win.hidden = true;
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", w("title"));
  const bar = document.createElement("div");
  bar.className = "ugw-bar";
  const title = document.createElement("span");
  title.className = "ugw-title";
  title.textContent = w("title");
  const btn = (label, tip, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "ugw-btn"; b.textContent = label; b.title = tip; b.setAttribute("aria-label", tip); b.addEventListener("click", fn); return b; };
  const page = btn("↗", w("page"), () => { location.href = new URL("user-guide.html?navBack=1", location.href).href; });
  fullBtn = btn("⛶", w("full"), toggleFull);
  fullBtn.dataset.ugwFull = "";
  const close = btn("✕", w("close"), closeUserGuideWindow);
  close.dataset.ugwClose = "";
  bar.append(title, page, fullBtn, close);
  const ctx = {
    getRect: () => rect, setRect: (r) => { rect = r; place(); }, locked: () => !win || win.hidden || isFull(),
    limits: LIMITS, onEnd: keep, dragClass: "ugw-dragging",
  };
  bar.addEventListener("pointerdown", (e) => { if (!e.target.closest("button")) fw.startDrag(e, "move", ctx); });
  bar.addEventListener("dblclick", (e) => { if (!e.target.closest("button")) toggleFull(); });
  frame = document.createElement("iframe");
  frame.className = "ugw-frame";
  frame.title = w("title");
  win.append(bar, frame);
  for (const h of fw.HANDLES) {
    const d = document.createElement("div");
    d.className = "ugw-h";
    d.dataset.h = h;
    d.addEventListener("pointerdown", (e) => fw.startDrag(e, h, ctx));
    win.append(d);
  }
  document.body.append(win);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && win && !win.hidden) closeUserGuideWindow(); });
  window.addEventListener("resize", () => {
    if (!win || win.hidden) return;
    if (!isComputer()) { closeUserGuideWindow(); return; }
    rect = isFull() ? { x: 0, y: 0, w: innerWidth, h: innerHeight } : fw.clampRect(rect, LIMITS);
    place();
  });
}

function toggleFull() {
  if (isFull()) { rect = fw.clampRect(beforeFull, LIMITS); beforeFull = null; }
  else { beforeFull = rect; rect = { x: 0, y: 0, w: innerWidth, h: innerHeight }; }
  win.classList.toggle("ugw-full", isFull());
  fullBtn.textContent = isFull() ? "⧉" : "⛶";
  fullBtn.title = isFull() ? w("side") : w("full");
  fullBtn.setAttribute("aria-label", fullBtn.title);
  place();
}

export async function openUserGuideWindow() {
  if (!win) await build();
  if (!win.hidden) { win.querySelector("[data-ugw-close]").focus({ preventScroll: true }); return; }
  rect = fw.clampRect(savedRect() || sideRect(innerWidth, innerHeight), LIMITS);
  beforeFull = null;
  win.classList.remove("ugw-full");
  fullBtn.textContent = "⛶";
  frame.src = new URL("user-guide.html?inWindow=1", location.href).href;
  place();
  win.hidden = false;
  win.querySelector("[data-ugw-close]").focus({ preventScroll: true });
}

export function closeUserGuideWindow() {
  if (!win || win.hidden) return;
  win.hidden = true;
  frame.src = "about:blank";
}

/** Home ▸ 📖 User Guide: on a computer the guide opens in its window; elsewhere the link opens the page, full screen. */
export function wireUserGuideLinks(doc = document) {
  if (doc.documentElement.dataset.ugwWired) return;
  doc.documentElement.dataset.ugwWired = "1";
  doc.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[data-user-guide]");
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !isComputer()) return;
    let inWin = false;
    try { inWin = window.self !== window.top; } catch { inWin = true; }
    if (inWin) return; // a page already in a window keeps the plain link
    e.preventDefault();
    a.closest("details")?.removeAttribute("open"); // the Home menu folds away, as after any tap
    openUserGuideWindow().catch((err) => { console.warn("User Guide window did not open; opening the page", err); location.href = a.href; });
  }, true);
}
