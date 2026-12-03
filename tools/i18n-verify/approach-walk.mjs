// The Approach Walk (the Owner, 3 Dec 2026): the content and the arithmetic, on their own (pure; run from the repository root).
//   node tools/i18n-verify/approach-walk.mjs [--mutate=NAME]
//   --mutate=skipnone    "skip" no longer goes to the record screen        -> "skip" FAILS
//   --mutate=pastend     "next" can go past the record screen              -> "never past either end" FAILS
//   --mutate=notyetstay  "not yet" stays on the check instead of restarting -> "not yet" FAILS
//   --mutate=nobn        one Bangla line is empty                          -> "both languages" FAILS
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MOD = "app/js/approach-walk.js";
const MUT = {
  skipnone: [MOD, '  if (action === "skip") return last;', '  if (action === "skip") return here;'],
  pastend: [MOD, '  if (action === "next") return Math.min(here + 1, last);', '  if (action === "next") return here + 1;'],
  notyetstay: [MOD, '  if (action === "notYet") return 0;', '  if (action === "notYet") return here;'],
  nobn: [MOD, 'L("Can I recite this āyah correctly, with its tajweed rules?", "আমি কি এই আয়াত তাজবিদের নিয়মসহ শুদ্ধভাবে তিলাওয়াত করতে পারি?")', 'L("Can I recite this āyah correctly, with its tajweed rules?", "")'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
let src = fs.readFileSync(MOD, "utf8");
if (MUTATE) { const [, a, b] = MUT[MUTATE]; if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); src = src.replace(a, b); }
const { WALKS, WALK_APPROACH_IDS, walkFor, walkScreens, walkMove } = await import(`data:text/javascript;base64,${Buffer.from(src).toString("base64")}`);
const cat = fs.readFileSync("app/js/catalogue-data.js", "utf8");

check("the six reading Approaches of Section 1 have a walk, and nothing else does", WALK_APPROACH_IDS.length === 6 && WALK_APPROACH_IDS.every((id) => walkFor(id)) && !walkFor("approach_07") && !walkFor("memorise") && !walkFor("toString"));
// a hardcoded id is bound back to its own source of truth: the catalogue names each of the six (the lesson of v08.25)
const named = { approach_01: "Reading (with Tajweed)", approach_02: "Hifz / Memorising", approach_03: "Reading (with Meaning)", approach_04: "Reading — Word-by-Word Meaning", approach_05: "Arabic Writing", approach_06: "Language Learning (Basic Grammar)" };
check("each id still names the Approach the walk is written for (bound to the catalogue)", Object.entries(named).every(([id, name]) => new RegExp(`id: "${id}",[^\\n]*nameLang\\("${name.replace(/[()/]/g, "\\$&")}"`).test(cat)));
check("both languages: every question, way, tool and check has English AND Bangla text", WALK_APPROACH_IDS.every((id) => { const w = WALKS[id]; const has = (o) => !!o && /\S/.test(o.en) && /\S/.test(o.bn) && /[ঀ-৿]/.test(o.bn); return has(w.question) && has(w.check) && w.steps.length === 3 && w.steps.every((s) => has(s.text) && has(s.tool)); }));
check("a walk is: the question, its ways, the check, then the record (steps + 3 screens), in that order", WALK_APPROACH_IDS.every((id) => { const s = walkScreens(WALKS[id]); return s.length === WALKS[id].steps.length + 3 && s[0].kind === "question" && s.slice(1, -2).every((x, i) => x.kind === "way" && x.index === i + 1) && s.at(-2).kind === "check" && s.at(-1).kind === "record"; }));
check("only Hifz covers the text (its second way)", WALK_APPROACH_IDS.every((id) => WALKS[id].steps.every((s, i) => !!s.coversText === (id === "approach_02" && i === 1))));
const w = WALKS.approach_02, last = walkScreens(w).length - 1;
check("next and prev move one screen", walkMove(w, 0, "next") === 1 && walkMove(w, 3, "prev") === 2);
check("never past either end", walkMove(w, last, "next") === last && walkMove(w, 0, "prev") === 0 && walkMove(w, 99, "next") === last && walkMove(w, -4, "prev") === 0);
check("skip goes straight to the record screen", walkMove(w, 0, "skip") === last && walkMove(w, 2, "skip") === last);
check("not yet (the check answered No) restarts at the question", walkMove(w, last - 1, "notYet") === 0);
check("a walk that does not exist has no screens and does not throw", walkScreens(null).length === 0 && walkMove(null, 3, "next") === 0);
console.log(`\n==== Approach Walk (3 Dec): ${pass} passed, ${fail} failed${MUTATE ? ` [MUTATE=${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
