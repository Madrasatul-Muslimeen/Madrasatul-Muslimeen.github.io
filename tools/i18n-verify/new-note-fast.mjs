// The Owner, 27 Dec 2026 ("Fix speed. From an Ayah, it takes ages to open the note. Probably it tries to load all notes at a time.
// Enable just to open a blank note with the Ayah selected." Then: "To open the blank note, do not even let it wait for folder list to
// open, enable it to open after note is openned." and "Enable opening the full tree (its mother n child folders) of a folder here on
// click on the body when attaching a note to a folder which appears on search."). A source check of app/journey-map.html (the page
// inside the Note opener). Run from the repository root.
//   node tools/i18n-verify/new-note-fast.mjs [--mutate=NAME]
//   --mutate=late     the new Note waits for the folder tree again       -> "made before anything is read" FAILS
//   --mutate=filed    online, the Note is made already filed (tree first) -> "made unfiled online, filed once the tree is in" FAILS
//   --mutate=lose     the full load drops the new Note's filing           -> "its filing survives the full load" FAILS
//   --mutate=close    closing no longer waits for the filing              -> "closing waits for the filing" FAILS
//   --mutate=notree   a search result's name no longer shows its tree     -> "a search result's name shows its whole tree" FAILS
//   --mutate=readonly the new Note may not be edited before the full load -> "the new Note opens ready to type" FAILS
//   --mutate=nosave   its typing is not saved before the full load        -> "the new Note opens ready to type" FAILS
//   --mutate=drop     a reload drops the open new Note (editor closed)     -> "a reload keeps the open new Note" FAILS
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const FILE = "app/journey-map.html";
const WIN = "app/js/note-window.js";
const MUT = {
  readonly: ["      editableEarly: (n) => newMode && !!newNoteId && n.noteId === newNoteId,", "      editableEarly: () => false,"],
  nosave: ["    if (!mayEdit(getNote(e.noteId) ?? { noteId: e.noteId })) return;", "    if (!host.ready()) return;", WIN],
  drop: ["      allNotes = unitMadeHere.filter(madeHereNow); allPlacements = placementsMadeHere.filter(madeHereNow); folderCounts = {};", "      allNotes = []; allPlacements = []; folderCounts = {};"],
  late: ["        const making = startNewNote()", "        const making = folderTreeReady.then(() => startNewNote())"],
  filed: ["      const fileNow = offlineNow();", "      const fileNow = true;"],
  lose: ["      for (const p of placementsMadeHere) if (", "      for (const p of []) if ("],
  close: ["      if (newFilingP) await Promise.race([newFilingP, new Promise((r) => setTimeout(r, 4000))]);\n      let ok = true;", "      let ok = true;"],
  notree: ["          if (mode !== \"move\" && !treeOf && searchEl.value.trim() && !e.target.closest(\".fp-tickwrap\")) {", "          if (false) {"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let src = fs.readFileSync(FILE, "utf8"), win = fs.readFileSync(WIN, "utf8");
if (MUTATE) {
  const [a, b, f] = MUT[MUTATE];
  const t = f === WIN ? win : src;
  if (t.split(a).length !== 2) throw new Error(`anchor for ${MUTATE} found ${t.split(a).length - 1} times`);
  if (f === WIN) win = win.replace(a, b); else src = src.replace(a, b);
}
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => { if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); } };
const body = (name) => { const i = src.indexOf(`async function ${name}(`); if (i < 0) return ""; let d = 0, j = src.indexOf("{", i); for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); } return ""; };
const refresh = body("refreshAll"), start = body("startNewNote"), file = body("fileNewNoteWhenTreeIn");
const iStart = refresh.search(/if \(newMode && !newStarted\) \{\s*const making = startNewNote\(\)/), iTree = refresh.indexOf("ownerFolderTreePagedSharded("), iAll = refresh.indexOf("await notesAndPlacementsPromise");
check("the new Note is made before anything is read (before the folder tree and every Note and filing)", iStart > 0 && iStart < iTree && iTree < iAll, JSON.stringify({ iStart, iTree, iAll }));
check("online, the other Notes are asked for only once it is open (8 s at most)", /if \(!offlineNow\(\)\) \{ await Promise\.race\(\[making, new Promise\(\(r\) => setTimeout\(r, 8000\)\)\]\);/.test(refresh) && refresh.indexOf("[making, ") < refresh.indexOf("loadAllOwnerNotesSharded("));
check("its text is saved only once the Note itself is there, and a Note not made is tried again by itself", /revise: async \(\{ note, [^}]*\}\) => \{\s*await newNoteThere\(note\.noteId\);/.test(src) && /do \{ await new Promise\(\(r\) => setTimeout\(r, 10000\)\); newMade = make\(\); \} while \(!\(await newMade\)\)/.test(src));
check("made unfiled online, filed once the tree is in", /const fileNow = offlineNow\(\);/.test(start) && /filings: folderId \? \[\{ folderId, order \}\] : \[\]/.test(start)
  && /if \(!placementId\) newFilingP = fileNewNoteWhenTreeIn\(made, ownerArgs\)/.test(start) && /await folderTreeReady;/.test(file) && /createNotePlacement\(db, /.test(file) && /folderTreeIn\?\.\(\);/.test(refresh));
check("the filing's order comes from that folder's own filings while the full load is not in", /folderContents\(db, \{ tenantId: activeTenantId, ownerPersonId: selectedPersonId, folderId \}\)/.test(file) && /const order = nextOrder\(siblings\);/.test(file));
const iRows = refresh.indexOf("allPlacements = placementsPage.rows;"), iKeep = refresh.indexOf("for (const p of placementsMadeHere) if (");
check("its filing survives the full load", iRows > 0 && iKeep > iRows && /placementsMadeHere\.push\(p\)/.test(src));
check("closing waits for the filing, by ✕ and by the Note's own ← Back (the opener waits 6s at most)", (() => {
  const i = src.indexOf("async function closeNewNote() {"), body = i < 0 ? "" : src.slice(i, src.indexOf("\n    }\n", i));
  return /^\s*if \(newFilingP\) await Promise\.race\(\[newFilingP, new Promise\(\(r\) => setTimeout\(r, 4000\)\)\]\);\s*let ok = true;/m.test(body)
    && /if \(key === "back"\) \{[^}]*if \(!\(await closeNewNote\(\)\) && !backAnyway\)/.test(src) && /m\.type === "mmsa-new-note-close"\) \{\s*const ok = await closeNewNote\(\);/.test(src);
})());
check("a search result's name shows its whole tree (parents up to the top, the folder, every folder inside); the tick box still files",
  /if \(mode !== "move" && !treeOf && searchEl\.value\.trim\(\) && !e\.target\.closest\("\.fp-tickwrap"\)\) \{\s*treeOf = row\.dataset\.pick;/.test(src)
  && /if \(all\[k\]\.depth < want\) \{ keep\.add\(k\); want = all\[k\]\.depth; \}/.test(src) && /all\[k\]\.depth > d; k\+\+\) keep\.add\(k\)/.test(src) && /data-fp-treeof-back/.test(src));
// ABR on #2216 (a 1,100-Note Journey): the new Note opened read only, and ✏️ did nothing, until every Note had loaded (~5 s).
check("the new Note opens ready to type and saves before the full load (only that Note; other pages as before)",
  /const mayEdit = \(note\) => host\.ready\(\) \|\| !!\(note && host\.editableEarly\?\.\(note\)\);/.test(win)
  && /function startEdit\(v, note, draft = null\) \{\s*if \(v\.ed \|\| !mayEdit\(note\)\) return;/.test(win)
  && /if \(!mayEdit\(getNote\(e\.noteId\) \?\? \{ noteId: e\.noteId \}\)\) return;/.test(win) && (win.match(/!host\.ready\(\)\) return; \/\/ §5\.1/g) || []).length === 0
  && /editableEarly: \(n\) => newMode && !!newNoteId && n\.noteId === newNoteId,/.test(src));
check("a reload keeps the open new Note (and its filing) for this person, so its editor never closes",
  /allNotes = unitMadeHere\.filter\(madeHereNow\); allPlacements = placementsMadeHere\.filter\(madeHereNow\);/.test(refresh)
  && /const madeHereNow = \(x\) => x\.tenantId === activeTenantId && x\.ownerPersonId === selectedPersonId;/.test(refresh));
check("positive control: startNewNote still runs once (newStarted guard) and after the opener's refs", /if \(newStarted\) return;\s*newStarted = true;/.test(start) && /await newRefsArrived\(\);/.test(start));
console.log(`\n==== New Note opens at once${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
