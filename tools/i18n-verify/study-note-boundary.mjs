// MAP Phase 5 (P5-C) -- the STRUCTURAL guards around the Study<->Note binding
// and its service. Everything here is invisible to a functional test.
//
// Three claims are made by P5-C that no behaviour suite can see:
//
//   1. "This changes nothing" -- which is about WIRING. Both modules could
//      pass every functional check while being imported into a live screen.
//   2. "Existing user notes are preserved" -- which is about the FILES the
//      round did not touch, not about the ones it added.
//   3. "The vocabulary has one accepted spelling" -- which is only true while
//      the code and ADR-009 still agree with each other.
//
// So this suite reads the source, the untouched files, and the ADR itself.
//
// UPDATED 22 Sep 2026 for P5-D (issue #195), WITH THE REASON RECORDED RATHER
// THAN THE CHECK WEAKENED. Claim 1 above -- "nothing imports this" -- was
// true only because nothing had yet built the screen these modules exist
// for. P5-D built that screen (app/notes.html), so "NO PAGE can reach
// either module" stopped being the right claim to make: asserting it now
// would be asserting the round's own wiring does not work, the identical
// shape v08.30's own reachability guard inverted for D1/D2/D4 Activity, and
// the identical shape 19 Sep 2026's D3-journaling-chokepoint round inverted
// again when `study-note-service.js` gained a real caller. The two
// reachability checks below now assert the STRONGER, narrower claim instead:
// EXACTLY app/notes.html reaches the service, and only through it -- never
// directly -- does anything reach the binding. Every other check in this
// file is untouched: they are about the modules' own internal structure
// (ADR-003/ADR-009 isolation, the quick-note boundary, the vocabulary), none
// of which this round's wiring touches.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { execFileSync } from "node:child_process";
import { APPROACH_TEMPLATES } from "../../app/js/catalogue-data.js";
import { PROVENANCE_KINDS, RELATIONSHIP_KINDS } from "../../app/js/study-note-binding.js";

const root = path.resolve(process.argv[2] || process.cwd());
const appDir = path.join(root, "app");
const appJs = path.join(appDir, "js");
let passed = 0, failed = 0;
function check(name, fn) {
  try {
    const result = fn();
    if (result && typeof result.then === "function") {
      throw new TypeError("check() is synchronous; an async body would hide its own failures.");
    }
    passed++; console.log(`  PASS  ${name}`);
  } catch (err) { failed++; console.log(`  FAIL  ${name}\n        ${err.message}`); }
}

const GUARDED = ["study-note-binding.js", "study-note-service.js"];

/** A module's CODE, with block comments and whole-line comments removed. Trailing `//` comments stay in scope deliberately: that errs towards a false alarm, never a missed wiring. */
function codeOf(name) {
  return fs.readFileSync(path.join(appJs, name), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n").filter((line) => !/^\s*(?:\/\/|\*)/.test(line)).join("\n");
}

function everyAppSource() {
  const out = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(js|html)$/.test(entry.name)) out.push(full);
    }
  })(appDir);
  return out;
}

// --- 1. UNINVOKED ----------------------------------------------------------
/**
 * Local `./x.js` imports of one module -- static AND dynamic. Issue #311's
 * `hadith-browser.js` reaches `hadith-study-actions.js` through a dynamic
 * `import("./hadith-study-actions.js")` (deliberate -- see that file's own
 * header on why: it keeps the corpus Firebase-free at its core), and the
 * static-only regex here could not see it, which would have let this walker
 * under-report real reachability -- the exact class of blind spot this
 * whole suite exists to catch, just one level removed. `import\s*\(` covers
 * the dynamic form; the two static forms are unchanged.
 */
function localImportsOf(file) {
  const text = fs.readFileSync(file, "utf8");
  return [
    ...[...text.matchAll(/from\s*["'`]\.\/([A-Za-z0-9._-]+\.js)["'`]/g)].map((m) => m[1]),
    ...[...text.matchAll(/import\s*["'`]\.\/([A-Za-z0-9._-]+\.js)["'`]/g)].map((m) => m[1]),
    ...[...text.matchAll(/import\s*\(\s*["'`]\.\/([A-Za-z0-9._-]+\.js)["'`]\s*\)/g)].map((m) => m[1]),
  ];
}
/** The modules one page loads directly. */
function entryModulesOf(htmlPath) {
  return [...fs.readFileSync(htmlPath, "utf8").matchAll(/["'`](?:\.\/)?js\/([A-Za-z0-9._-]+\.js)["'`]/g)].map((m) => m[1]);
}
/** Every `app/*.html` page that can reach `target`, with the chain by which it does. */
function chainsToTarget(target, { skipEdge = null } = {}) {
  const found = [];
  for (const entry of fs.readdirSync(appDir)) {
    if (!entry.endsWith(".html")) continue;
    const seen = new Set();
    const queue = entryModulesOf(path.join(appDir, entry)).map((m) => [m]);
    while (queue.length) {
      const chain = queue.shift();
      const head = chain[chain.length - 1];
      if (seen.has(head)) continue;
      seen.add(head);
      if (head === target) { found.push(`app/${entry} -> ${chain.join(" -> ")}`); break; }
      const full = path.join(appJs, head);
      if (!fs.existsSync(full)) continue;
      for (const next of localImportsOf(full)) if (`${head} -> ${next}` !== skipEdge) queue.push([...chain, next]);
    }
  }
  return found;
}

check("POSITIVE CONTROL: the reachability walker really does find a wired module", () => {
  // Without this, a broken regex would make every chain come back empty and the
  // case below would pass vacuously -- a check that cannot fail.
  const control = chainsToTarget("records.js");
  assert.ok(control.length > 0, "the walker found no page importing records.js -- it is not working");
});

// P5-D (issue #195): the one page that round wired in. A second page
// reaching the service -- under any name -- is exactly the "wired in a
// second time, unaudited" class every reachability guard in this repository
// exists to catch, so a new page joining this list must be a deliberate,
// recorded decision, never a silent side effect of some other import.
//
// UPDATED for issue #286 (25 Sep 2026), reason recorded rather than the
// check weakened: `app/quranrevival.html` is a SECOND audited page. The
// "This āyah" action sheet's "File in folder(s)…" needs the accepted
// createStudyNote()/notesForStudyUnit() the Notes screen already uses (I2 --
// the same functions, not a copy), to reuse the reader's own existing Note
// on this āyah or create one before filing it into Mapping My Journey
// folders. The claim narrows to "exactly these two pages", not back to one.
//
// UPDATED for issue #311 (26 Sep 2026), reason recorded rather than the
// check weakened: `app/hadith-collections.html` and `app/hadith-study.html`
// both mount `hadith-browser.js`, which reaches `study-note-service.js`'s
// read-only `notesForStudyUnit()` through the new, dynamically-imported
// `hadith-study-actions.js` (Owner decision 7 -- a HadeethEnc hadith's own
// "My Notes" count). Two pages join because the corpus mounts identically
// on both (see hadith-browser.js's own header comment); neither writes a
// Note directly -- creation is still only ever notes.html's own, unchanged
// `createStudyNote()` call, reached the same way it always was.
//
// UPDATED for decision 95 (the Owner, 9 Oct 2026: "NotePane: Build the demo"), reason recorded rather than the check
// weakened: `app/journey-map.html` is a page of its own here now. Opened by the Read view's 📝 Notes as the Note pane
// of one āyah (?embed=1&unit=ayah:S:A), it lists that āyah's Notes with notesForStudyUnit() and makes a Note started
// on it with createStudyNote() -- the same two accepted functions quranrevival.html's "File in folder(s)" uses (I2),
// not a copy. It imports the SERVICE directly and never the binding (it checks the āyah key's shape itself), so the
// binding check below still holds as written.
//
// UPDATED 29 Dec 2026 after an audit of every new chain, reason recorded rather than the check weakened:
//   * `app/dua-study.html` (Dua module): dua-browser.js loads the same hadith-study-actions.js, on demand, for a dua's own
//     Notes count and Note link. ADR-009 §9 made a dua bindable.
//   * EVERY page with sw-register.js reaches the service through ONE edge, offline-line.js -> note-outbox.js (J120 O3,
//     Notes offline): when the internet returns, Notes the reader already wrote are sent, and their Journaling evidence is
//     recorded. That edge is left out of the page list and checked by its own case below (on demand, replay only), so a
//     page that gains any OTHER route to the service still fails here.
const KNOWN_WIRED_PAGES = ["app/notes.html", "app/quranrevival.html", "app/hadith-collections.html", "app/hadith-study.html", "app/journey-map.html", "app/dua-study.html"];
const OUTBOX_EDGE = "offline-line.js -> note-outbox.js";

check("EXACTLY the audited pages reach the service, and nothing else does, by any chain of any length", () => {
  const reachable = chainsToTarget("study-note-service.js", { skipEdge: OUTBOX_EDGE });
  const pages = reachable.map((r) => r.split(" -> ")[0]).sort();
  assert.deepEqual(pages, [...KNOWN_WIRED_PAGES].sort(),
    `unexpected page(s) reaching study-note-service.js: ${reachable.join(" | ")}`);
});

check("the offline line reaches the Notes outbox on demand only, and the outbox calls nothing of the service but the evidence recorder", () => {
  const line = codeOf("offline-line.js");
  assert.deepEqual(line.split("\n").filter((l) => /import.*note-outbox\.js/.test(l)).map((l) => l.trim()), ['const outbox = await import("./note-outbox.js");'],
    "offline-line.js must load the outbox with one dynamic import (never at page start, I9)");
  assert.deepEqual([...line.matchAll(/\boutbox\.(\w+)\(/g)].map((m) => m[1]), ["replayOutbox"], "the line may only replay what waits");
  const reg = codeOf("sw-register.js");
  assert.ok(!/from\s*["']\.\/offline-line\.js/.test(reg) && /import\("\.\/offline-line\.js"\)/.test(reg), "sw-register.js must load the line on demand");
  const outbox = codeOf("note-outbox.js");
  assert.deepEqual(outbox.match(/[^\n]*study-note-(?:service|binding)\.js[^\n]*/g)?.map((l) => l.trim()),
    ['const { recordJournalEvidence } = await import("./study-note-service.js");'], "the outbox's use of the service changed");
});

// UPDATED 29 Dec 2026, reason recorded: `app/journey-map.html` imports the binding itself now (J120 O3b). A Note written
// offline is kept with the source it will be saved with, and studyNoteSource() is the accepted builder of that source
// (it refuses anything that is not a permanent unit key). It writes nothing; the one use is pinned below.
const DIRECT_BINDING_PAGE = "app/journey-map.html";
check("the binding is reached ONLY through the service, except the one audited page that builds an offline Note's source", () => {
  // Issue #311's two hadith pages reach the service (and so the binding)
  // through TWO extra hops (hadith-browser.js -> hadith-study-actions.js)
  // that notes.html/quranrevival.html don't have -- both import the service
  // directly. A single exact-string template can no longer describe every
  // wired page's own chain, so this asserts the two facts that actually
  // matter, generalised over any chain length: every chain ends in
  // "-> study-note-service.js -> study-note-binding.js" (never a direct
  // page -> binding import, skipping the service), and the SET of pages
  // reaching the binding is exactly the known-wired set -- the same
  // narrower claim as the service check just above.
  const reachable = chainsToTarget("study-note-binding.js", { skipEdge: OUTBOX_EDGE }).sort();
  const pages = reachable.map((r) => r.split(" -> ")[0]).sort();
  assert.deepEqual(pages, [...KNOWN_WIRED_PAGES].sort(),
    `unexpected page(s) reaching study-note-binding.js: ${reachable.join(" | ")}`);
  const page = fs.readFileSync(path.join(root, DIRECT_BINDING_PAGE), "utf8").split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
  assert.equal((page.match(/\bstudyNoteSource\(/g) ?? []).length, 1, "journey-map.html builds a source in one place: createNoteKeepingOffline()");
  for (const chain of reachable) {
    if (chain === `${DIRECT_BINDING_PAGE} -> study-note-binding.js`) continue;
    assert.ok(chain.endsWith(" -> study-note-service.js -> study-note-binding.js"),
      `a page reaches the binding NOT through the service: ${chain}`);
  }
});

// This is a DIRECT, literal-import scan -- distinct from KNOWN_WIRED_PAGES
// above, which is about which PAGES reach the service by any chain length.
// notes.html/quranrevival.html import study-note-service.js directly, so
// for them the two lists happen to look the same; issue #311's two hadith
// pages do NOT import it directly at all -- they reach it only through
// hadith-browser.js's dynamic import of hadith-study-actions.js, which is
// what actually, literally imports the service. That file is the one new
// entry here, not the two pages.
const KNOWN_DIRECT_SERVICE_IMPORTERS = ["app/notes.html", "app/quranrevival.html", "app/js/hadith-study-actions.js", "app/journey-map.html"]; // journey-map.html: decision 95, above

check("no app source imports the binding or the service, except the audited direct importers", () => {
  const importers = [];
  for (const file of everyAppSource()) {
    if (GUARDED.some((g) => file.endsWith(path.join("js", g)))) continue;
    const text = fs.readFileSync(file, "utf8");
    const rel = path.relative(root, file).split(path.sep).join("/");
    for (const guarded of GUARDED) {
      const base = guarded.replace(/\.js$/, "");
      // The delimiter class alone matched a BACKTICK, so a prose `study-note-binding.js`
      // in a doc comment counted as an import and reported a wiring that did not
      // exist. Requiring a from/import keyword in front makes it an import scan.
      if (new RegExp(String.raw`(?:from|import)\s*["'\`][./]*(?:js/)?${base}\.js["'\`]`).test(text)) {
        importers.push(`${rel} -> ${guarded}`);
      }
    }
  }
  const expected = [...KNOWN_DIRECT_SERVICE_IMPORTERS.map((file) => `${file} -> study-note-service.js`),
    `${DIRECT_BINDING_PAGE} -> study-note-binding.js`].sort();
  assert.deepEqual(importers.sort(), expected,
    `unexpected importer set for the service/binding: ${JSON.stringify(importers)}`);
});

check("the service imports the binding, and the binding imports no database", () => {
  assert.ok(codeOf("study-note-service.js").includes('"./study-note-binding.js"'),
    "the service must go through the binding, not build a source payload itself");
  const binding = codeOf("study-note-binding.js");
  for (const forbidden of ["firebasejs", "envelope.js", "collections.js", "getDoc", "setDoc", "updateDoc"]) {
    assert.ok(!binding.includes(forbidden), `the binding must stay pure: ${forbidden}`);
  }
});

// --- 2. ACTIVITY IS NOT MASTERY (ADR-003) ----------------------------------
check("neither module can reach Mastery", () => {
  for (const name of GUARDED) {
    const text = codeOf(name);
    for (const forbidden of ["records.js", "claimStatus", "confirmEntry", "bulkConfirmWeek", "achieved", "mastered"]) {
      assert.ok(!text.includes(forbidden), `${name} names ${forbidden}`);
    }
  }
});

check("neither module can reach the legacy activity.entries[] array", () => {
  // bulkConfirmWeek() builds its confirm set entirely from entries[]. Evidence
  // appearing there would let saving a Note enlarge what one supervisor click
  // confirms -- in client code, where no Firestore Rule can intervene.
  for (const name of GUARDED) {
    const text = codeOf(name);
    assert.ok(!text.includes("arrayUnion"), `${name} names arrayUnion`);
    assert.ok(!/(?<!Object\.)\bentries\b/.test(text), `${name} names entries`);
    assert.ok(!text.includes("logActivity"), `${name} names logActivity`);
  }
});

// --- 3. THE QUICK NOTE IS UNTOUCHED (ADR-009 §5) ---------------------------
check("the service holds no reference to the quick-note surface", () => {
  const text = codeOf("study-note-service.js");
  for (const forbidden of ["ayah-notes", "ayahNotes", "AYAH_NOTES", "saveAyahNote", "ayahNoteHtml", "ensureAyahNotesWritable"]) {
    assert.ok(!text.includes(forbidden), `the promotion path names ${forbidden}`);
  }
});

function unchangedSinceMain(relPath) {
  const head = execFileSync("git", ["show", `origin/main:${relPath}`], { cwd: root, encoding: "utf8" });
  const now = fs.readFileSync(path.join(root, relPath), "utf8");
  assert.equal(now, head, `${relPath} is NOT byte-identical to origin/main`);
}

check("app/js/ayah-notes.js is byte-identical to origin/main -- existing notes preserved", () => {
  unchangedSinceMain("app/js/ayah-notes.js");
});
// UPDATED 2026-09-20, with the reason recorded rather than the check
// weakened. `retirePermanentNote()` was found to write a shape the accepted
// Phase 5 Rules candidate can never accept in production: it changed
// `status` only and left `currentRevisionId` pointing at the SAME revision
// it already named, which `committedRevisionMatches()` can never accept
// (a revision cannot chain from itself). Fixing it means REPLACING that one
// line with a real revision-commit -- an addition-only diff cannot express
// that fix, so a blanket "0 removed lines" rule would have forced either
// leaving the defect in place or silently loosening this guard. Neither is
// right, so the exception is PINNED to the exact line this round replaces:
// removing anything else still fails, exactly as before.
const NOTE_FOUNDATION_PINNED_REMOVAL =
  "-    transaction.update(TENANT.NOTES, noteDocId, { status: NOTE_STATUS.RETIRED });";
// UPDATED 25 Sep 2026 for issue #282 (speed, part 5), reason recorded rather
// than the check weakened -- the identical finding and fix as
// journey-map-boundary.mjs's own sibling check: `listNoteFoldersForOwnerPage()`
// and `listNotePlacementsForOwnerPage()` both gained an optional trailing
// `idRange = null` parameter (Mapping My Journey's own sharded parallel
// loader), so their shared signature line was REPLACED, not only appended
// to -- a deliberate, reviewed, backward-compatible widening (every existing
// caller that never passes `idRange` is byte-identical in behaviour), the
// same shape the retire-line exception above already covers.
const NOTE_FOUNDATION_PINNED_SIGNATURE_WIDENING = Array(2).fill(
  "-  tenantId, ownerPersonId, status = NOTE_STATUS.ACTIVE, pageSize = 100, after = null,");
// UPDATED 1 Oct 2026, reason recorded rather than the check weakened -- the
// same three lines, for the same reason, as journey-map-boundary.mjs's twin
// guard: createNoteFolder()/reparentNoteFolder()/retireNoteFolder() now judge
// against EVERY active folder (listAllActiveFoldersForOwner(), paged) instead
// of the 100-capped listNoteFoldersForOwner(), found by the Architect's
// emulator run of #435 against an owner with more than 100 folders.
const NOTE_FOUNDATION_PINNED_ALL_FOLDERS = [
  "-    const folders = new Map((await listNoteFoldersForOwner(db, { tenantId, ownerPersonId }))",
  "-  const folders = await listNoteFoldersForOwner(db, { tenantId, ownerPersonId });",
  "-  const children = (await listNoteFoldersForOwner(db, { tenantId, ownerPersonId }))",
];
check("app/js/note-foundation.js changed by INSERTION ONLY, except the pinned lines this round and an earlier one each REPLACED for a stated reason", () => {
  // UPDATED 2026-09-15 (P5-E) and again 2026-09-20 (see above), with the
  // reason recorded rather than the check deleted. P5-E adds the read side
  // of ADR-009 to this file, so byte-identity is no longer the right claim
  // -- but "not reshaped, except the one line named above" still is, and it
  // is the one that matters: every OTHER existing export must behave
  // exactly as it did. Reading the actual removed lines (not just counting
  // them) proves that mechanically.
  const diffText = execFileSync("git", ["diff", "origin/main", "--", "app/js/note-foundation.js"],
    { cwd: root, encoding: "utf8" });
  if (diffText === "") return; // identical to origin/main
  const removedLines = diffText.split("\n").filter((l) => l.startsWith("-") && !l.startsWith("---"));
  // UPDATED 2026-09-23, reason recorded rather than the check weakened.
  // The pinned exception above names a line PR #104's own round REPLACED
  // relative to the `main` it was diffed against at the time -- but that
  // fix has since landed ON `main` itself (P5-G, merged this same round),
  // so a branch diffed against a CURRENT `main` that already carries it
  // sees no removal at all: the file is genuinely insertion-only from
  // that baseline. `[]` is therefore just as valid a shape as the pinned
  // single-line replacement -- both mean "nothing else was reshaped" --
  // and accepting only one of them made this check fail on a correct,
  // unreshaped diff the moment `main` caught up to the exception it names.
  // Removing anything ELSE still fails, exactly as before.
  const allowedRemovals = [
    [],
    [NOTE_FOUNDATION_PINNED_REMOVAL],
    NOTE_FOUNDATION_PINNED_SIGNATURE_WIDENING,
    [NOTE_FOUNDATION_PINNED_REMOVAL, ...NOTE_FOUNDATION_PINNED_SIGNATURE_WIDENING],
    NOTE_FOUNDATION_PINNED_ALL_FOLDERS,
  ];
  assert.ok(allowedRemovals.some((allowed) => JSON.stringify(removedLines) === JSON.stringify(allowed)),
    `note-foundation.js removed line(s) do not match any pinned exception (or the now-equally-valid empty case) -- an existing behaviour may have been reshaped: ${JSON.stringify(removedLines)}`);
  const addedLines = diffText.split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++"));
  assert.ok(addedLines.length > 0, "a non-empty diff with no additions makes no sense");
});
check("app/js/activity.js and records.js are byte-identical to origin/main", () => {
  unchangedSinceMain("app/js/activity.js");
  unchangedSinceMain("app/js/records.js");
});
// PINNED, NOT `origin/main`, since 22 Sep 2026 -- and this is a fix, not a
// weakening. The claim this check makes is about P5-C's OWN round (15 Sep
// 2026): that it added zero Rules changes of its own. Comparing against
// `origin/main` was the right proxy for that claim only while nothing else
// had ever touched firestore.rules either -- once real deployment happened
// (a later, separately-audited round, confirmed by the Owner), `origin/main`
// stopped being a stand-in for "untouched" and became a moving target that
// would make this check pass VACUOUSLY forever after (comparing the file to
// itself). PRE_DEPLOYMENT_REF is the fixed commit where firestore.rules last
// held the state P5-C's own claim is actually about.
const PRE_DEPLOYMENT_REF = "35f9228e2d57c085795dc06c412b3a7191325ddd";
check("firestore.rules carried no Rules change from P5-C's own round, measured against the fixed pre-deployment state", () => {
  // Deployment landed the Phase 3-6 additions at THREE separate insertion
  // points, not one contiguous block, so a substring check would be wrong --
  // same line-membership technique rules-deployment-candidate.mjs already
  // uses for the identical purative-addition question.
  // A fresh container's clone is shallow and lacks this commit: git then says the file is "not in" it, which is not a finding.
  try { execFileSync("git", ["cat-file", "-e", PRE_DEPLOYMENT_REF], { cwd: root, stdio: "ignore" }); }
  catch { throw new Error(`shallow clone: run  git fetch --depth 1 origin ${PRE_DEPLOYMENT_REF}  and run this again`); }
  const pinned = execFileSync("git", ["show", `${PRE_DEPLOYMENT_REF}:firestore.rules`], { cwd: root, encoding: "utf8" });
  const now = fs.readFileSync(path.join(root, "firestore.rules"), "utf8");
  const missing = pinned.split("\n").filter((l) => l.trim() && !now.includes(l));
  assert.deepEqual(missing.slice(0, 3), [],
    `${missing.length} pre-deployment production line(s) are now absent -- the deployment sync dropped or altered production lines`);
});
check("no migration or backfill material was added", () => {
  for (const name of GUARDED) {
    const text = codeOf(name);
    for (const forbidden of ["migrat", "backfill", "deleteDoc", "writeBatch"]) {
      assert.ok(!text.toLowerCase().includes(forbidden), `${name} names ${forbidden}`);
    }
  }
});

// --- 4. THE VOCABULARY IS BOUND TO ADR-009 ---------------------------------
check("every vocabulary word in the code appears in ADR-009, and vice versa", () => {
  // A closed vocabulary that drifts from the decision recording it is just a
  // second spelling with extra steps -- which is the exact failure ADR-009
  // exists to stop. So the words are read out of the ADR, not retyped here.
  const adr = fs.readFileSync(path.join(root, "docs/governance/adr/ADR-009-study-note-source-binding-v1.md"), "utf8");
  for (const word of [...RELATIONSHIP_KINDS, ...PROVENANCE_KINDS]) {
    assert.ok(adr.includes("`" + word + "`"), `ADR-009 does not record the vocabulary word ${word}`);
  }
  for (const kind of ["quran-unit", "hadith-unit", "topic-unit", "name-unit", "dua-unit"]) {
    assert.ok(adr.includes("`" + kind + "`"), `ADR-009 does not record the sourceKind ${kind}`);
    assert.ok(codeOf("study-note-binding.js").includes(`"${kind}"`), `the binding does not derive ${kind}`);
  }
  assert.equal(RELATIONSHIP_KINDS.length, 2);
  // UPDATED for issue #265, reason recorded rather than the check weakened:
  // "imported" is a real, accepted third member of this closed set (a Note
  // carried in from an external system, never composed here and never
  // promoted from the quick note) -- the word-bound-to-ADR-009 assertion
  // above already requires ADR-009 to name it in backticks, so this length
  // check is widened to match the vocabulary it is actually counting rather
  // than a stale "always two" assumption.
  assert.equal(PROVENANCE_KINDS.length, 3);
});

// --- 5. ADR-009 IS BOUND TO THE ACCEPTED NOTE FOUNDATION CONTRACT ----------
check("ADR-009 implements the ACCEPTED contract's legacy-compatibility terms, not a new decision", () => {
  // ADR-009 §5 (promote, never migrate) is not an invention of this round: the
  // accepted Note Foundation contract already fixed all four of these. If any
  // of them ever changes, §5 stops being an implementation of an accepted term
  // and becomes a decision needing its own authority -- so it is read from the
  // contract rather than restated here.
  const contract = JSON.parse(fs.readFileSync(path.join(root, "tools/i18n-verify/note-foundation-contract.json"), "utf8"));
  assert.deepEqual(contract.legacyCompatibility, {
    ayahNotesUnchanged: true, dualWrite: false, automaticMigration: false, userControlledCopyWithProvenance: true,
  }, "the accepted legacy-compatibility terms have changed -- re-audit ADR-009 §5");
  assert.equal(contract.identity.studyUnitKeyUse, "source-reference-only",
    "the accepted contract no longer confines the Study Unit key to a source reference -- re-audit ADR-009 §1");
  assert.equal(contract.deploymentAuthorised, false,
    "deployment authority has changed -- P5-C's held state must be re-audited");
});

check("the service performs a COPY, never a move: nothing clears a source", () => {
  const text = codeOf("study-note-service.js");
  for (const forbidden of ["deleteField", "delete ", "clear(", "remove("]) {
    assert.ok(!text.includes(forbidden), `the promotion path names ${forbidden} -- a copy must not remove anything`);
  }
});

check("every source-binding word written by a FIXTURE is in the accepted vocabulary", () => {
  // The drift ADR-009 closed lived in test fixtures, not in app code -- two of
  // them spelling the same two facts four ways. Correcting them once is not the
  // fix; binding them to the vocabulary is, because the next fixture would
  // otherwise invent a fifth spelling with nothing to catch it.
  const SOURCE_KINDS = ["quran-unit", "hadith-unit", "topic-unit", "name-unit", "dua-unit"];
  const files = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(mjs|js|json)$/.test(entry.name)) files.push(full);
    }
  })(path.join(root, "tools"));

  const offenders = [];
  for (const file of files) {
    // A line that CALLS studyNoteSource() is exercising the validator, not
    // seeding a document -- proving a bad word is refused necessarily means
    // writing that bad word down. Skipping those lines keeps this a check about
    // FIXTURES, which is what it is for, rather than a filename exception.
    const lines = fs.readFileSync(file, "utf8").split("\n").filter((l) => !l.includes("studyNoteSource("));
    for (const [field, allowed] of [["sourceKind", SOURCE_KINDS],
                                    ["relationshipKind", RELATIONSHIP_KINDS],
                                    ["provenanceKind", PROVENANCE_KINDS]]) {
      for (const m of lines.join("\n").matchAll(new RegExp(`${field}:\\s*"([^"]+)"`, "g"))) {
        if (!allowed.includes(m[1])) offenders.push(`${path.relative(root, file)} ${field}: "${m[1]}"`);
      }
    }
  }
  assert.deepEqual(offenders, [], `fixtures spell source-binding fields outside ADR-009: ${offenders.join(" | ")}`);
});

check("approach_10 still IS Journaling", () => {
  // A hardcoded id silently comes to mean a different Approach after a
  // catalogue renumber, and nothing on any screen would show it.
  const byId = new Map(APPROACH_TEMPLATES.map((t) => [t.id, t]));
  assert.equal(byId.get("approach_10")?.name.en, "Journaling", "approach_10 has been renumbered or renamed");
  assert.equal(APPROACH_TEMPLATES.length, 30);
  const referenced = [...new Set([...codeOf("study-note-service.js").matchAll(/approach_\d\d/g)].map((m) => m[0]))];
  assert.deepEqual(referenced, [], "the service must take the Journaling id from the P5-B bridge, not retype it");
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
