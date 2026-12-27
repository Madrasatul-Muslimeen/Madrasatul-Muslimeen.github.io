// app/user-guide.html (the Owner, 27 Dec 2026 Sydney): Home ▸ 📖 User Guide. First paint uses the copy kept on this device, or
// the starting guide (user-guide-data.js); then one read of appSettings/userGuide brings the Owner's latest copy, signed in or not.
// MSA: every section; the Owner (the older app's Admin account, the one the rules let save appSettings) gets ✎ Edit, with the
// standard tools, add, delete and move sections, and a "Show in QR" mark per section. QR: only the marked sections, read only,
// no edit tools for anyone ("I edit only in MSA, QR gets that auto updated"). Every body is cleaned (user-guide-model.js)
// before it is shown and before it is saved.
import { GUIDE_APP } from "./user-guide-app.js";
import { GUIDE_TITLE, GUIDE_SECTIONS } from "./user-guide-data.js";
import { GUIDE_CACHE_KEY, cleanGuide, sectionsFor, moveSection, addSection, deleteSection, sanitizeGuideHtml, findMatches } from "./user-guide-model.js";

const TEXT = {
  en: { back: "← Back", title: "User Guide", edit: "✎ Edit", save: "Save", cancel: "Cancel", contents: "Contents", only: "",
    none: "The User Guide is coming soon, En Shaa Allah.", saving: "Saving…",
    saved: "Saved. Everyone now sees this guide, and QuranRevival shows the sections marked Show in QR.",
    failed: "Not saved: {e}. Your changes are still here; try Save again.", leave: "You have changes that are not saved.",
    secTitle: "Section title", level2: "Section", level3: "Sub-section", inQr: "Show in QR", up: "Move up", down: "Move down",
    del: "Delete", delAgain: "Tap again to delete", add: "+ Add a section here", link: "Link address (https://…)",
    qrTag: "In QR", editing: "Editing. Nothing changes for anyone until you tap Save.", noLast: "The guide needs at least one section.",
    t_bold: "Bold", t_italic: "Italic", t_underline: "Underline", t_strike: "Strike through", t_ul: "Bulleted list", t_ol: "Numbered list",
    t_link: "Add a link", t_unlink: "Remove the link", t_undo: "Undo", t_redo: "Redo", t_clear: "Clear formatting", t_line: "Line",
    t_block: "Text style", b_p: "Normal text", b_h3: "Heading", b_h4: "Small heading", b_quote: "Quote",
    search: "Search the guide", prev: "Previous match", next: "Next match", found: "{n} found in {s} sections", found1: "{n} found in 1 section",
    nothing: "Nothing found for “{q}”." },
  bn: { back: "← ফিরুন", title: "ব্যবহারের নির্দেশিকা", edit: "✎ সম্পাদনা", save: "সংরক্ষণ", cancel: "বাতিল", contents: "সূচি",
    only: "এই নির্দেশিকার লেখা এখন শুধু ইংরেজিতে।", none: "ব্যবহারের নির্দেশিকা শীঘ্রই আসছে, ইনশাআল্লাহ।", saving: "সংরক্ষণ হচ্ছে…",
    saved: "সংরক্ষিত। এখন সবাই এই নির্দেশিকা দেখবেন, আর QuranRevival-এ দেখা যাবে QR-এ দেখান চিহ্নিত অংশগুলো।",
    failed: "সংরক্ষণ হয়নি: {e}। আপনার পরিবর্তন এখানেই আছে; আবার সংরক্ষণ চাপুন।", leave: "কিছু পরিবর্তন সংরক্ষণ হয়নি।",
    secTitle: "অংশের শিরোনাম", level2: "অংশ", level3: "উপ-অংশ", inQr: "QR-এ দেখান", up: "উপরে নিন", down: "নিচে নিন",
    del: "মুছুন", delAgain: "মুছতে আবার চাপুন", add: "+ এখানে একটি অংশ যোগ করুন", link: "লিংকের ঠিকানা (https://…)",
    qrTag: "QR-এ আছে", editing: "সম্পাদনা চলছে। সংরক্ষণ না চাপা পর্যন্ত কারও জন্য কিছু বদলাবে না।", noLast: "নির্দেশিকায় অন্তত একটি অংশ লাগবে।",
    search: "নির্দেশিকায় খুঁজুন", prev: "আগের মিল", next: "পরের মিল", found: "{s}টি অংশে {n}টি মিল", found1: "১টি অংশে {n}টি মিল",
    nothing: "“{q}” পাওয়া যায়নি।" },
};
const lang = document.documentElement.lang === "bn" ? "bn" : "en";
const tx = (k) => TEXT[lang][k] ?? TEXT.en[k];
const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const BUILT_IN = cleanGuide({ title: GUIDE_TITLE, sections: GUIDE_SECTIONS });
let guide = BUILT_IN;
try { guide = cleanGuide(JSON.parse(localStorage.getItem(GUIDE_CACHE_KEY) || "null"), BUILT_IN); } catch { /* storage off: the starting guide */ }
let canEdit = false, editing = false, draft = null, dirty = false, store = null, fb = null;

document.querySelectorAll("[data-ug-t]").forEach((e) => { e.textContent = tx(e.dataset.ugT); });
const only = $("[data-ug-only]");
only.textContent = tx("only");
only.hidden = !tx("only");
document.title = document.title.replace("User Guide", tx("title"));
for (const [sel, k, attr] of [["[data-ug-q]", "search", "placeholder"], ["[data-ug-q]", "search", "aria-label"], ["[data-ug-prev]", "prev", "aria-label"],
  ["[data-ug-prev]", "prev", "title"], ["[data-ug-next]", "next", "aria-label"], ["[data-ug-next]", "next", "title"]]) $(sel).setAttribute(attr, tx(k));
const status = (msg) => { $("[data-ug-status]").textContent = msg || ""; };

function body(html) {
  const b = el("div", "ug-body");
  b.innerHTML = sanitizeGuideHtml(html);
  b.querySelectorAll("a[href]").forEach((a) => { a.target = "_blank"; a.rel = "noopener noreferrer"; });
  return b;
}

function render() {
  const list = $("#ugList");
  list.replaceChildren();
  list.classList.toggle("ug-edit", editing);
  $("[data-ug-title]").textContent = tx("title");
  $("[data-ug-tools]").hidden = !editing;
  $("[data-ug-edit]").hidden = !canEdit || editing;
  $("[data-ug-save]").hidden = !editing;
  $("[data-ug-cancel]").hidden = !editing;
  $("[data-ug-search]").hidden = editing;
  if (editing) return renderEdit(list);
  const shown = sectionsFor(guide, GUIDE_APP);
  $("[data-ug-search]").hidden = !shown.length;
  const toc = $("[data-ug-toc]"), tocList = $("[data-ug-toc-list]");
  tocList.replaceChildren();
  toc.hidden = shown.length < 4;
  if (!shown.length) { list.append(el("p", "ug-note", tx("none"))); return; }
  for (const s of shown) {
    const box = el("section", `ug-sec ug-l${s.level}`);
    box.id = `ug-${s.id}`;
    const h = el("h2", null, s.title);
    if (canEdit && GUIDE_APP === "msa" && s.qr) h.append(el("span", "ug-qr-tag", tx("qrTag")));
    box.append(h, body(s.html));
    list.append(box);
    const li = el("li", s.level === 3 ? "ug-sub" : "");
    const a = el("a", null, s.title);
    a.href = `#ug-${s.id}`;
    li.append(a);
    tocList.append(li);
  }
  if (query) runSearch(false);
}

// ---- Search: every word of the sections this app shows (QR: only its marked sections), accents and case aside -------
let query = "", hits = [], hitAt = -1;
function clearMarks() {
  document.querySelectorAll("#ugList mark.ug-hit").forEach((m) => m.replaceWith(document.createTextNode(m.textContent)));
  document.querySelectorAll("#ugList .ug-sec").forEach((box) => { box.normalize(); box.hidden = false; });
}
function markIn(box) {
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  const nodes = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
  let found = 0;
  for (const node of nodes) {
    const ranges = findMatches(node.data, query);
    if (!ranges.length) continue;
    const frag = document.createDocumentFragment();
    let last = 0;
    for (const [a, b] of ranges) {
      frag.append(node.data.slice(last, a));
      const m = el("mark", "ug-hit", node.data.slice(a, b));
      frag.append(m);
      last = b;
      found++;
    }
    frag.append(node.data.slice(last));
    node.replaceWith(frag);
  }
  return found;
}
function runSearch(jump) {
  clearMarks();
  const count = $("[data-ug-count]");
  hits = []; hitAt = -1;
  const toc = $("[data-ug-toc]");
  if (query.trim().length < 2) { count.textContent = ""; toc.hidden = sectionsFor(guide, GUIDE_APP).length < 4; return; }
  let secs = 0, n = 0;
  for (const box of document.querySelectorAll("#ugList .ug-sec")) {
    const f = markIn(box);
    box.hidden = !f;
    if (f) { secs++; n += f; }
  }
  toc.hidden = true;
  hits = [...document.querySelectorAll("#ugList mark.ug-hit")];
  count.textContent = n ? tx(secs === 1 ? "found1" : "found").replace("{n}", n).replace("{s}", secs) : tx("nothing").replace("{q}", query.trim());
  if (n && jump) goHit(0);
}
function goHit(i) {
  if (!hits.length) return;
  hits[hitAt]?.classList.remove("ug-now");
  hitAt = (i + hits.length) % hits.length;
  hits[hitAt].classList.add("ug-now");
  hits[hitAt].scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
let searchTimer = 0;
$("[data-ug-q]").addEventListener("input", (e) => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { query = e.target.value; runSearch(true); }, 200); });
$("[data-ug-q]").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); clearTimeout(searchTimer); if (query !== e.target.value) { query = e.target.value; runSearch(true); } else goHit(hitAt + (e.shiftKey ? -1 : 1)); } });
$("[data-ug-prev]").addEventListener("click", () => goHit(hitAt - 1));
$("[data-ug-next]").addEventListener("click", () => goHit(hitAt + 1));

// ---- Edit mode: MSA, the Owner only -------------------------------------------------------------------------------
const TOOLS = [
  ["t_bold", "B", "bold"], ["t_italic", "I", "italic"], ["t_underline", "U", "underline"], ["t_strike", "S", "strikeThrough"],
  ["t_ul", "• ≡", "insertUnorderedList"], ["t_ol", "1. ≡", "insertOrderedList"], ["t_link", "🔗", "createLink"],
  ["t_unlink", "⛓︎✕", "unlink"], ["t_line", "―", "insertHorizontalRule"], ["t_clear", "Tx", "removeFormat"],
  ["t_undo", "↶", "undo"], ["t_redo", "↷", "redo"],
];
function buildTools() {
  const bar = $("[data-ug-tools]");
  bar.className = "ug-tools";
  const sel = el("select", "ug-tool");
  sel.setAttribute("aria-label", tx("t_block"));
  for (const [v, k] of [["p", "b_p"], ["h3", "b_h3"], ["h4", "b_h4"], ["blockquote", "b_quote"]]) { const o = el("option", null, tx(k)); o.value = v; sel.append(o); }
  sel.addEventListener("change", () => { document.execCommand("formatBlock", false, `<${sel.value}>`); sel.value = "p"; dirty = true; });
  bar.append(sel);
  for (const [k, label, cmd] of TOOLS) {
    const b = el("button", "ug-tool", label);
    b.type = "button";
    b.title = tx(k);
    b.setAttribute("aria-label", tx(k));
    if (cmd === "bold") b.style.fontWeight = "700";
    if (cmd === "italic") b.style.fontStyle = "italic";
    if (cmd === "underline") b.style.textDecoration = "underline";
    if (cmd === "strikeThrough") b.style.textDecoration = "line-through";
    b.addEventListener("pointerdown", (e) => e.preventDefault()); // keeps the selection in the section being edited
    b.addEventListener("click", () => {
      if (cmd === "createLink") {
        const url = (window.prompt(tx("link"), "https://") || "").trim();
        if (!/^(?:https?:\/\/|mailto:)\S+$/i.test(url)) return;
        document.execCommand("createLink", false, url);
      } else document.execCommand(cmd, false, null);
      dirty = true;
    });
    bar.append(b);
  }
}

/** Reads the edit screen back into the draft (titles, levels, marks, bodies). */
function collect() {
  const boxes = [...document.querySelectorAll("#ugList .ug-sec")];
  draft = boxes.map((box, i) => ({
    ...draft[i],
    title: box.querySelector(".ug-title-in").value,
    level: box.querySelector(".ug-level").value === "3" ? 3 : 2,
    qr: box.querySelector(".ug-qr-in").checked,
    html: sanitizeGuideHtml(box.querySelector(".ug-body").innerHTML),
  }));
}

function addButton(after) {
  const b = el("button", "ug-btn ug-add", tx("add"));
  b.type = "button";
  b.addEventListener("click", () => { collect(); const r = addSection(draft, after); draft = r.sections; dirty = true; render(); focusSection(r.at); });
  return b;
}
function focusSection(i) { const t = document.querySelectorAll("#ugList .ug-title-in")[i]; if (t) { t.focus(); t.select(); } }

function renderEdit(list) {
  $("[data-ug-toc]").hidden = true;
  list.append(addButton(-1));
  draft.forEach((s, i) => {
    const box = el("section", `ug-sec ug-l${s.level}`);
    const row = el("div", "ug-row");
    const title = el("input", "ug-title-in");
    title.value = s.title;
    title.setAttribute("aria-label", tx("secTitle"));
    const level = el("select", "ug-tool ug-level");
    for (const [v, k] of [["2", "level2"], ["3", "level3"]]) { const o = el("option", null, tx(k)); o.value = v; level.append(o); }
    level.value = String(s.level);
    level.addEventListener("change", () => { box.className = `ug-sec ug-l${level.value}`; });
    row.append(title, level);
    const row2 = el("div", "ug-row");
    const qrLab = el("label", "ug-check");
    const qr = el("input", "ug-qr-in");
    qr.type = "checkbox";
    qr.checked = s.qr;
    qrLab.append(qr, document.createTextNode(tx("inQr")));
    const up = el("button", "ug-tool", "↑"), down = el("button", "ug-tool", "↓"), del = el("button", "ug-tool", tx("del"));
    up.type = down.type = del.type = "button";
    up.title = tx("up"); up.setAttribute("aria-label", tx("up"));
    down.title = tx("down"); down.setAttribute("aria-label", tx("down"));
    up.disabled = i === 0;
    down.disabled = i === draft.length - 1;
    up.addEventListener("click", () => { collect(); draft = moveSection(draft, i, -1); dirty = true; render(); focusSection(i - 1); });
    down.addEventListener("click", () => { collect(); draft = moveSection(draft, i, 1); dirty = true; render(); focusSection(i + 1); });
    del.addEventListener("click", () => {
      if (draft.length === 1) { status(tx("noLast")); return; }
      if (del.dataset.armed !== "1") { del.dataset.armed = "1"; del.textContent = tx("delAgain"); setTimeout(() => { del.dataset.armed = ""; del.textContent = tx("del"); }, 4000); return; }
      collect(); draft = deleteSection(draft, i); dirty = true; render();
    });
    row2.append(qrLab, up, down, del);
    const b = body(s.html);
    b.contentEditable = "true";
    b.setAttribute("role", "textbox");
    b.setAttribute("aria-multiline", "true");
    b.setAttribute("aria-label", s.title);
    box.append(row, row2, b);
    list.append(box, addButton(i));
  });
  list.addEventListener("input", () => { dirty = true; }, { once: true });
}

function startEdit() {
  draft = guide.sections.map((s) => ({ ...s }));
  editing = true; dirty = false;
  if (!$("[data-ug-tools]").childElementCount) buildTools();
  try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch { /* older browser: its own default */ }
  status(tx("editing"));
  render();
}
function stopEdit() { editing = false; draft = null; dirty = false; status(""); render(); }

async function save() {
  collect();
  const next = cleanGuide({ title: guide.title, sections: draft });
  if (!next) { status(tx("noLast")); return; }
  const btn = $("[data-ug-save]");
  btn.disabled = true;
  status(tx("saving"));
  try {
    guide = await store.saveGuide(fb.db, next, fb.auth.currentUser?.uid);
    editing = false; draft = null; dirty = false;
    render();
    status(tx("saved"));
  } catch (e) {
    console.error("User Guide: not saved", e);
    status(tx("failed").replace("{e}", e?.code || e?.message || "error"));
  } finally { btn.disabled = false; }
}

$("[data-ug-edit]").addEventListener("click", startEdit);
$("[data-ug-cancel]").addEventListener("click", () => { if (!dirty || window.confirm(tx("leave"))) stopEdit(); });
$("[data-ug-save]").addEventListener("click", save);
window.addEventListener("beforeunload", (e) => { if (editing && dirty) { e.preventDefault(); e.returnValue = ""; } });

// The sticky tools sit under the sticky top row, whatever its height (larger text, a narrow phone).
const top = $(".ug-top");
const setTop = () => { document.querySelector("[data-ug-tools]").style.top = `${top.offsetHeight}px`; };
new ResizeObserver(setTop).observe(top);

render();

// The Owner's latest copy, for every reader (anyone may read appSettings/userGuide). Loaded after first paint.
(async () => {
  try {
    const [init, authMod, storeMod] = await Promise.all([
      import("./firebase-init.js"), import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"), import("./user-guide-store.js")]);
    fb = init; store = storeMod;
    authMod.onAuthStateChanged(init.auth, async (user) => {
      // Anyone reads the guide, signed in or not (the Owner, 27 Dec 2026: "Yes, anyone can read"; firestore.rules).
      try {
        const fresh = await store.readGuide(init.db);
        if (fresh && !editing && JSON.stringify(fresh) !== JSON.stringify(guide)) { guide = fresh; render(); }
      } catch (e) { console.warn("User Guide: the saved copy was not read; showing the copy on this device", e); }
      if (!user) { if (canEdit) { canEdit = false; if (!editing) render(); } return; }
      if (GUIDE_APP === "msa" && await store.canSaveGuide(init.db, user.uid)) { canEdit = true; if (!editing) render(); }
    });
  } catch (e) { console.warn("User Guide: no connection; showing the copy on this device", e); }
})();

// Opened in the computer's page window (?inWindow=1): the window's own ← Back and ✕ close it, so the page's Back is hidden.
let inWin = new URLSearchParams(location.search).get("inWindow") === "1";
try { inWin = inWin || window.self !== window.top; } catch { inWin = true; }
if (inWin) $("[data-ug-back]").hidden = true;
$("[data-ug-back]").addEventListener("click", (e) => {
  let fromHere = false;
  try { fromHere = new URL(document.referrer).origin === location.origin; } catch { /* no referrer */ }
  if (fromHere && history.length > 1) { e.preventDefault(); history.back(); }
});
