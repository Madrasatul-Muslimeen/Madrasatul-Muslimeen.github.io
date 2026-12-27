// The Owner, 27 Dec 2026 ("Fix speed. From an Ayah, it takes ages to open the note. Probably it tries to load all notes at a time.
// Enable just to open a blank note with the Ayah selected."). A source check of app/journey-map.html (the page inside the Note
// opener): the opener's new Note is made as soon as the folder tree is in, NOT after every Note and filing has loaded; its filing
// survives the full load that lands later; its order comes from that one folder's filings. Run from the repository root.
//   node tools/i18n-verify/new-note-fast.mjs [--mutate=NAME]
//   --mutate=late     the new Note waits for the full load again   -> "made before the full load" FAILS
//   --mutate=lose     the full load drops the new Note's filing     -> "its filing survives the full load" FAILS
//   --mutate=order    the order no longer reads the folder          -> "order from that folder's own filings" FAILS
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const FILE = "app/journey-map.html";
const MUT = {
  late: ["      if (newMode && !newStarted) startNewNote()", "      if (false) startNewNote()"],
  lose: ["      for (const p of placementsMadeHere) if (", "      for (const p of []) if ("],
  order: ["      if (!notesAndPlacementsLoaded && !wasVirtual) {", "      if (false) {"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let src = fs.readFileSync(FILE, "utf8");
if (MUTATE) { const [a, b] = MUT[MUTATE]; if (src.split(a).length !== 2) throw new Error(`anchor for ${MUTATE} found ${src.split(a).length - 1} times`); src = src.replace(a, b); }
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => { if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); } };
const body = (name) => { const i = src.indexOf(`async function ${name}(`); if (i < 0) return ""; let d = 0, j = src.indexOf("{", i); for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); } return ""; };
const refresh = body("refreshAll"), start = body("startNewNote");
const iStart = refresh.search(/if \(newMode && !newStarted\) startNewNote\(\)/), iTree = refresh.indexOf("folderTree = tree;"), iAll = refresh.indexOf("await notesAndPlacementsPromise");
check("the new Note is made before the full load (after the tree, before every Note and filing is awaited)", iStart > iTree && iTree > 0 && iStart < iAll, JSON.stringify({ iTree, iStart, iAll }));
const iRows = refresh.indexOf("allPlacements = placementsPage.rows;"), iKeep = refresh.indexOf("for (const p of placementsMadeHere) if (");
check("its filing survives the full load", iRows > 0 && iKeep > iRows && /placementsMadeHere\.push\(madePlacement\)/.test(start));
check("its order comes from that folder's own filings while the full load is not in", /if \(!notesAndPlacementsLoaded && !wasVirtual\) \{\s*try \{ siblings = \(await folderContents\(/.test(start) && /const order = nextOrder\(siblings\)/.test(start));
check("positive control: startNewNote still runs once (newStarted guard) and after the opener's refs", /if \(newStarted\) return;\s*newStarted = true;/.test(start) && /await newRefsArrived\(\);/.test(start));
console.log(`\n==== New Note opens fast${MUTATE ? ` [MUTATE=${MUTATE}]` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
