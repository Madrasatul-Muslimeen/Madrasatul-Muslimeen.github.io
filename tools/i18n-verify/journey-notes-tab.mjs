// The Owner, 31 Dec 2026 (Mapping My Journey, image 4): "Enable a NOTE Tab for all notes, and enable standard sorting by
// dates, alphabet, search, etc in the notes." -- app/journey-map.html's Notes view, read from the page itself (no browser).
//   node tools/i18n-verify/journey-notes-tab.mjs [--mutate=NAME]
//   --mutate=nobutton  the Notes button is gone                     -> "a fourth view, Notes" FAILS
//   --mutate=oldfirst  Newest first sorts oldest first              -> "Newest first" FAILS
//   --mutate=titleonly the search reads the title alone              -> "search finds a word in the text" FAILS
//   --mutate=retired   a retired Note is listed                      -> "retired Notes stay out" FAILS
//   --mutate=nokeep    the open Note is not kept on leaving          -> "the notebook is kept" FAILS
//   --mutate=noview    the Map window opens on #folders as before     -> "coming back from Quran Study" FAILS
//   --mutate=sortstays the sort and search outlive the 30 minutes     -> "all three keep for the same 30 minutes" FAILS
//   --mutate=equal     the views share a phone row equally again      -> "four views on one phone row" FAILS
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  nobutton: ['<button type="button" class="view-toggle-btn" data-view="notes">Notes</button>', ""],
  oldfirst: ["new: (a, b) => ms(b) - ms(a)", "new: (a, b) => ms(a) - ms(b)"],
  titleonly: ["${noteTitleOf(n)} ${(d.textContent", "${noteTitleOf(n)} ${(\"\""],
  retired: ["n && n.status !== NOTE_STATUS.RETIRED &&", "n &&"],
  noview: ["let currentView = unitMode ? \"unit\" : keptNotesTabView() ?? viewFromHash()", "let currentView = unitMode ? \"unit\" : viewFromHash()"],
  sortstays: ['      if (!fresh) return { sort: "new", q: "", open: null };', ""],
  equal: ["  @media (max-width: 399.98px) { #viewToggle .view-toggle-btn { flex: 1 1 auto;", "  @media (max-width: 399.98px) { #viewToggle .view-toggle-btn { flex: 1 1 0;"],
  nokeep: ['notesTab.open = currentView === "notes" && !unitMode && !newMode ? paneView.noteId : null;', "notesTab.open = null;"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let src = fs.readFileSync("app/journey-map.html", "utf8");
if (MUTATE) { const [a, b] = MUT[MUTATE]; if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); src = src.replace(a, b); }
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };

check("a fourth view, Notes, beside Folders, Timeline and Path, with its own panel, shown and drawn like the others",
  /data-view="path">Path<\/button>\s*<button type="button" class="view-toggle-btn" data-view="notes">Notes<\/button>\s*<\/span>/.test(src)
  && src.includes('<div id="viewNotes" style="display:none;"></div>')
  && src.includes('const VALID_VIEWS = ["folders", "timeline", "path", "notes"];')
  && src.includes('viewNotes.style.display = currentView === "notes" ? "block" : "none";')
  && src.includes('else if (currentView === "notes") renderNotesView();'));
check("tapping a Note in the list moves through the Notes tab's own order (‹ ›)", src.includes('el.closest("#viewTimeline, #viewPath, #viewNotes, #viewUnit")'));
check("the search box and the four sorts are drawn, and the search box keeps its words while the list redraws",
  /data-notes-search/.test(src) && /\["new", t\("Newest first"\)\], \["old", t\("Oldest first"\)\], \["az", "A–Z"\], \["za", "Z–A"\]/.test(src)
  && /function drawNotesList\(\)/.test(src) && !/function drawNotesList\(\)[\s\S]{0,400}viewNotes\.innerHTML/.test(src));

// The pure list: notesTabList and its helpers, cut from the page and run on stand-ins.
const from = src.indexOf("    const NOTES_TAB_KEY"), to = src.indexOf("    window.__journeyNotesTabList");
if (from < 0 || to < from) throw new Error("notesTabList not found");
const body = src.slice(from, to);
const ts = (ms) => ({ toMillis: () => ms, toDate: () => new Date(ms) });
const env = {
  sessionStorage: { getItem: () => null, setItem: () => {} },
  window: { addEventListener: () => {} },
  document: { createElement: () => { let h = ""; return { set innerHTML(v) { h = v; }, get textContent() { return h.replace(/<[^>]+>/g, " "); } }; } },
  displayTimestamp: (n) => n.originalCreatedAt ?? n.updatedAt,
  noteTitleOf: (n) => n.title?.trim() || "(untitled)",
  sanitizeNoteHtml: (h) => h,
  getAppLang: () => "en",
  NOTE_STATUS: { RETIRED: "retired", ACTIVE: "active" },
};
const fn = new Function(...Object.keys(env), `${body}; return notesTabList;`);
const notesTabList = fn(...Object.values(env));
const N = (noteId, title, ms, bodyHtml = "", extra = {}) => ({ noteId, title, updatedAt: ts(ms), bodyHtml, status: "active", ...extra });
const notes = [
  N("a", "Tawakkul", 3000, "<p>Trust in Allah</p>"),
  N("b", "Ṣabr and shukr", 1000, "<p>Patience</p>"),
  N("c", "Mindfulness", 2000, "<p>Taqwa is <b>being mindful</b></p>"),
  N("d", "Imported", 500, "", { originalCreatedAt: ts(4000) }),
  N("e", "Old retired", 5000, "", { status: "retired" }),
];
const ids = (l) => l.map((n) => n.noteId).join("");
check("Newest first: by the Note's date (an imported Note by its original date)", ids(notesTabList(notes, { sort: "new", q: "" })) === "dacb");
check("Oldest first", ids(notesTabList(notes, { sort: "old", q: "" })) === "bcad");
check("A–Z and Z–A by title, a mark on a letter read as the plain letter", ids(notesTabList(notes, { sort: "az", q: "" })) === "dcba" && ids(notesTabList(notes, { sort: "za", q: "" })) === "abcd");
check("search finds a word in the text, not only the title, every word must match, any case", ids(notesTabList(notes, { sort: "new", q: "MINDFUL taqwa" })) === "c" && ids(notesTabList(notes, { sort: "new", q: "sabr" })) === "b" && ids(notesTabList(notes, { sort: "new", q: "zzz" })) === "");
check("retired Notes stay out", !ids(notesTabList(notes, { sort: "new", q: "" })).includes("e"));
check("the notebook is kept: the sort, the search and the Note open in this tab are saved on leaving, kept 30 minutes, and opened again only when nothing else was asked to open",
  src.includes('notesTab.open = currentView === "notes" && !unitMode && !newMode ? paneView.noteId : null;')
  && /const fresh = Number\.isFinite\(v\?\.at\) && Date\.now\(\) - v\.at < 30 \* 60 \* 1000/.test(src)
  && src.includes('if (keep && paneView.noteId === null && !pendingOpenNoteId && !new URLSearchParams(location.search).get("note") && !newMode && !unitMode) openNotePane('));
// ABR, 31 Dec 2026: the Map window loads journey-map.html?embed=1#folders (journey-tray.js), and the hash won, so the Notes
// tab never came back after ✕. The view left open is kept too, and in the window it wins over #folders for 30 minutes.
check("coming back from Quran Study: the Map window (embed) opens on the Notes tab when it was left there under 30 minutes ago, ahead of #folders, but not for a Note, a new Note or a unit",
  src.includes('let currentView = unitMode ? "unit" : keptNotesTabView() ?? viewFromHash()')
  && /function keptNotesTabView\(\) \{\s*if \(!document\.documentElement\.classList\.contains\("embed"\) \|\| unitMode \|\| newMode \|\| new URLSearchParams\(location\.search\)\.get\("note"\)\) return null;/.test(src)
  && /v\?\.view === "notes" && Number\.isFinite\(v\.at\) && Date\.now\(\) - v\.at < 30 \* 60 \* 1000/.test(src)
  && src.includes("notesTab.view = currentView; saveNotesTab();")
  && src.includes('sessionStorage.getItem("qr.journeyNotesTab")') && src.includes('const NOTES_TAB_KEY = "qr.journeyNotesTab";'));
{ // the state read back, run on stand-ins: fresh keeps all three; 31 minutes old keeps none
  const a = src.indexOf("    function notesTabState()"), b = src.indexOf("    let notesTab = notesTabState();");
  const read = (stored) => new Function("sessionStorage", "NOTES_TAB_KEY", "NOTES_SORTS", `${src.slice(a, b)}; return notesTabState();`)({ getItem: () => JSON.stringify(stored) }, "k", ["new", "old", "az", "za"]);
  const now = read({ sort: "az", q: "sabr", open: "n1", at: Date.now() - 5 * 60 * 1000 }), old = read({ sort: "az", q: "sabr", open: "n1", at: Date.now() - 31 * 60 * 1000 });
  check("the sort, the search and the open Note all keep for the same 30 minutes", now.sort === "az" && now.q === "sabr" && now.open === "n1" && old.sort === "new" && old.q === "" && old.open === null, JSON.stringify({ now, old }));
}
check("four views on one phone row: below 400px each view takes its word's width, with less padding below 360px (fitViewRow still moves them to their own line when a word would be cut)",
  src.includes("  @media (max-width: 399.98px) { #viewToggle .view-toggle-btn { flex: 1 1 auto; padding-left: 0.35rem; padding-right: 0.35rem; } }")
  && src.includes("  @media (max-width: 359.98px) { #viewToggle .view-toggle-btn { padding-left: 0.2rem; padding-right: 0.2rem; } #viewToggle .view-toggle-views { gap: 0.2rem; } }")
  && src.includes('  #viewToggle.vt-own-line .view-toggle-btn { flex: 1 0 auto; }'));
const bn = fs.readFileSync("app/js/i18n/bn.js", "utf8");
check("Bangla for every new label", ["Newest first", "Oldest first", "Search your Notes…", "{n} Notes", "{n} Notes found", "No Note matches your search.", "Notes", "Sort"].every((k) => bn.includes(`"${k}": "`)));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
