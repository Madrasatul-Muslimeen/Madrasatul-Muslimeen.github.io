// PCF MSA J198 -- the Approach Card's content (app/js/approach-tools.js), on its own (pure; run from the repository root). It takes over the
// retired approach-walk.mjs: the six reading Approaches keep the walk's questions, and every family speaks both languages.
//   node tools/i18n-verify/approach-tools.mjs [--mutate=NAME]
//   --mutate=nobn      one Bangla line is empty                        -> "both languages" FAILS
//   --mutate=wrongid   approach_02 takes Reading's family              -> "each catalogue Approach" FAILS
//   --mutate=nochoice  Word by Word no longer asks which āyah          -> "asks which āyah" FAILS
//   --mutate=stepsup   Deriving Dua's checklist back at the top       -> "Deriving Dua's checklist at the bottom" FAILS
import fs from "node:fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MOD = "app/js/approach-tools.js";
const MUT = {
  nobn: ['"Can I recite this āyah correctly, with its tajweed rules?", "আমি কি এই আয়াত তাজবিদের নিয়মসহ শুদ্ধভাবে তিলাওয়াত করতে পারি?"', '"Can I recite this āyah correctly, with its tajweed rules?", ""'],
  wrongid: ['approach_02: "hifz"', 'approach_02: "recite"'],
  nochoice: ['{ perAyah: true, wordCard: true }', '{ wordCard: true }'],
  stepsup: ['const STEPS_LAST = Object.freeze(["approach_16"]);', 'const STEPS_LAST = Object.freeze([]);'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
let src = fs.readFileSync(MOD, "utf8").replace(/^import .*era-approaches\.js";$/m, (l) => l.replace('"./era-approaches.js"', JSON.stringify(new URL("../../app/js/era-approaches.js", import.meta.url).href)));
if (MUTATE) { const [a, b] = MUT[MUTATE]; if (src.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`); src = src.replace(a, b); }
const { FAMILIES, familyIdFor, familyFor, needsAyahChoice } = await import(`data:text/javascript;base64,${Buffer.from(src).toString("base64")}`);
const cat = fs.readFileSync("app/js/catalogue-data.js", "utf8");

// a hardcoded id is bound back to its own source of truth: the catalogue names each (the lesson of v08.25)
const named = { approach_01: ["Reading (with Tajweed)", "recite"], approach_02: ["Hifz / Memorising", "hifz"], approach_03: ["Reading (with Meaning)", "meaning"], approach_04: ["Reading — Word-by-Word Meaning", "wbw"], approach_05: ["Arabic Writing", "write"], approach_06: ["Language Learning (Basic Grammar)", "grammar"], approach_07: ["Listening Attentively (Arabic only)", "listen"] };
check("each catalogue Approach takes the family written for it (bound to the catalogue's names)", Object.entries(named).every(([id, [name, family]]) => familyIdFor(id) === family && new RegExp(`id: "${id}",[^\\n]*nameLang\\("${name.replace(/[()/]/g, "\\$&")}"`).test(cat)));
check("every one of the 30 catalogue Approaches has a family of its own (none falls to general)", Array.from({ length: 30 }, (_, i) => `approach_${String(i + 1).padStart(2, "0")}`).every((id) => familyIdFor(id) !== "general"));
check("an era Approach (found by name, it has no catalogue id) is read as the scholars' family; an unknown one is general", familyIdFor("x1", "Sahabah") === "scholar" && familyIdFor("x2", "Something new") === "general" && familyFor("x2").question.en.length > 0);
check("Numbers in the Quran (no catalogue id) is found by name, in either language", familyIdFor("x3", "Numbers in the Quran") === "numbers" && familyIdFor("x4", "কুরআনে সংখ্যা") === "numbers" && familyIdFor("x5", "Number theory") === "general");
const has = (o) => !!o && /\S/.test(o.en) && /[ঀ-৿]/.test(o.bn);
check("both languages: every family's title, question, three ways and check", Object.values(FAMILIES).every((f) => has(f.tool) && has(f.question) && has(f.check) && f.steps.length === 3 && f.steps.every(has)));
check("Word by Word asks which āyah on a bigger unit, and not on one āyah", needsAyahChoice(FAMILIES.wbw, "surah") === true && needsAyahChoice(FAMILIES.wbw, "ayah") === false && needsAyahChoice(FAMILIES.meaning, "surah") === false);
// the Owner, 1 Jan 2027 (demo 4): the question and its steps open the card, inside "What is this Approach about?" (this replaced the
// "last on every card" rule of v18.24, so that check is updated in place). What the reader sees is measured in approach-card-browser.mjs.
const card = fs.readFileSync("app/js/approach-card.js", "utf8");
// 2 Jan 2027: "Why this approach?" now stands before it.
check("the question and steps are in the card's About section, above the unit, the three boxes and the two records",
  /const about = fold\("about",[^\n]*family\.question[^\n]*\n[^\n]*family\.steps/.test(card) && /const bodyHtml = `\$\{why\}\$\{about\}\$\{how\}\$\{unitRow\}[\s\S]{0,200}\$\{fold\("record"[\s\S]{0,200}\$\{fold\("difficulty"/.test(card));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
