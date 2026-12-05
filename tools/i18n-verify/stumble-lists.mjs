// Stumble to Unlock -- the pillar lists: the pure model (app/js/stumble-lists.js) and the data (data/stumble/pillar-lists.json).
// Run from the repository root:  node tools/i18n-verify/stumble-lists.mjs [--mutate=NAME]. Each mutation must make a named check FAIL.
// Model mutations (a temporary copy of the module):
//   drafthidden   drafts show without the Owner-review switch          -> "drafts are hidden from ordinary readers"
//   prefsrestore  saved switches are trusted blindly                    -> "restoring saved switches keeps only well-formed rows"
//   termpref      a term's list ignores the term's own pillar            -> "a term opens its own pillar's list first"
//   ayatall       every prompt counts as 'where I met this entry'       -> "an entry shows only the āyāt that brought its terms up"
//   quizanswer    the quiz leaves out the right answer                   -> "the quiz always offers the right answer"
//   formrows      the verb-form rows skip a form read from the Word Card -> "the ten verb forms are read from the Word Card's own table"
// Data mutations (in memory): unknownterm, dupentry, copyforms, nosection, badsource, livedraft, qurankey, missingcell, nopillar
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const SRC = "app/js/stumble-lists.js";
const MUT = {
  drafthidden: ['if (!includeDraft && list.status !== "live") continue;', ""],
  prefsrestore: ['if (/^[1-9]$/.test(k) && v === true) p.off[k] = true;', "p.off[k] = true;"],
  termpref: ["return hits.find((l) => l.pillar === pillar) ?? hits[0] ?? null;", "return hits[0] ?? null;"],
  ayatall: ["if (p.terms.some((id) => want.has(id)))", "if (true)"],
  formrows: ["for (let n = 1; n <= 10; n++) {", "for (let n = 1; n <= 9; n++) {"],
  quizanswer: ["const ids = [right.id, ...picks.map((e) => e.id)];", "const ids = [...picks.map((e) => e.id)];"],
};
const DATA_MUT = ["unknownterm", "dupentry", "copyforms", "copycell", "nosection", "badsource", "livedraft", "qurankey", "missingcell", "nopillar"];
if (MUTATE && !MUT[MUTATE] && !DATA_MUT.includes(MUTATE)) throw new Error(`unknown mutation ${MUTATE}`);
let file = SRC;
if (MUT[MUTATE]) {
  const text = fs.readFileSync(SRC, "utf8"); const [a, b] = MUT[MUTATE];
  if (text.split(a).length !== 2) throw new Error(`mutation anchor missing or not unique: ${MUTATE}`);
  file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "stumble-lists-")), "stumble-lists.js");
  fs.writeFileSync(file, text.split(a).join(b));
}
const Lm = await import(pathToFileURL(path.resolve(file)).href);
const M = await import(pathToFileURL(path.resolve("app/js/stumble-model.js")).href);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); } };
const data = JSON.parse(fs.readFileSync("data/stumble/pillar-lists.json", "utf8"));
const { FORM_NAMES } = await import(pathToFileURL(path.resolve("app/js/word-grammar-tables.js")).href);
const registry = JSON.parse(fs.readFileSync("data/stumble/term-registry.json", "utf8"));
const surah = JSON.parse(fs.readFileSync("data/stumble/surah-001.json", "utf8"));
const nineOf = (d) => d.lists.find((l) => l.pillar === 9);
if (MUTATE === "unknownterm") data.lists[0].entries[0].termIds.push("t_nope");
if (MUTATE === "dupentry") data.lists[0].entries[1].id = data.lists[0].entries[0].id;
if (MUTATE === "copyforms") nineOf(data).entries.push({ id: "pe_p9_form_x", status: "draft", title: "Form X", cells: { form: "X", pattern: "x", meaning: "x", example: "x" }, hint: { en: "x" }, termIds: [] });
if (MUTATE === "copycell") nineOf(data).entries[0].cells.pattern = FORM_NAMES[10].past;
if (MUTATE === "nosection") delete nineOf(data).sections;
if (MUTATE === "badsource") nineOf(data).sections[0].source.export = "OTHER";
if (MUTATE === "livedraft") data.lists[0].status = "draft"; // 5 Dec 2026: the lists are live, so this mutation sets one back to draft
if (MUTATE === "qurankey") data.lists[0].entries[0].cells.uthmaniText = "x";
if (MUTATE === "missingcell") delete data.lists[0].entries[0].cells.example;
if (MUTATE === "nopillar") data.lists = data.lists.filter((l) => l.pillar !== 4);

// --- the data
const problems = Lm.validateLists(data, registry, { formNames: FORM_NAMES });
const has = (re) => problems.some((p) => re.test(p));
check("the lists validate (no problems)", problems.length === 0, problems.join(" | "));
check("every term id an entry names is in the registry (unknown ids fail)", !has(/unknown term/));
check("entry ids are unique", !has(/duplicate entry id/));
check("a list exists for each of the nine pillars", data.lists.length === 9 && !has(/no list for pillar/), String(data.lists.length));
check("the lists hold no copy of the verb forms (no entry, no cell: one home, the Word Card's table)", !has(/verb-form entry is stored|copies a verb-form pattern/));
check("the Roots & Patterns list has a verb-forms section that names the Word Card's own table", !has(/no verb-forms section|must read from/) && nineOf(data)?.sections?.[0]?.source?.module === Lm.VERB_FORMS_SOURCE.module);
const rows = Lm.verbFormRows(FORM_NAMES, { termIdsByForm: nineOf(data)?.sections?.[0]?.termIdsByForm ?? {} });
check("the ten verb forms are read from the Word Card's own table", rows.length === 10 && rows.map((r) => r.roman).join() === "I,II,III,IV,V,VI,VII,VIII,IX,X" && rows.every((r, i) => r.past === FORM_NAMES[i + 1].past && r.present === FORM_NAMES[i + 1].present), String(rows.length));
check("a form ties to its lesson term (IV and X), so a row can open where it was met", rows[3]?.termId === "t_wazn_afala" && rows[9]?.termId === "t_wazn_istafala" && rows[0]?.termId === null);
check("Bangla meaning is read from the same table", Lm.verbFormRows(FORM_NAMES, { lang: "bn" })[1].meaning === FORM_NAMES[2].bn);
check("no live list holds a draft entry", !has(/live list .* holds draft entry/));
check("every entry has a cell for every column (and no stray cell)", !has(/no cell for column|unknown column/));
check("no Qur'an text keys are stored in the lists", !has(/Qur'an text keys/));
check("Person is the fourteen pronoun forms", nineOf(data) && data.lists.find((l) => l.pillar === 2)?.entries.length === 14);
check("every list and entry is live: the Owner approved all nine on 5 Dec 2026", data.lists.every((l) => l.status === "live") && data.lists.every((l) => l.entries.every((e) => e.status === "live")));

// --- the model
const live = Lm.visibleLists(data);
const all = Lm.visibleLists(data, { includeDraft: true });
// With no draft left in the real data, the draft gate is proved on a copy of it with every list and entry set back to draft.
const drafted = { lists: data.lists.map((l) => ({ ...l, status: "draft", entries: l.entries.map((e) => ({ ...e, status: "draft" })) })) };
check("drafts are hidden from ordinary readers", Lm.visibleLists(drafted).length === 0, String(Lm.visibleLists(drafted).length));
check("the approved lists show to ordinary readers: all nine", live.length === 9, String(live.length));
check("with the Owner-review switch all nine lists show, in pillar order", all.length === 9 && all.map((l) => l.pillar).join() === "1,2,3,4,5,6,7,8,9");
const synthetic = { lists: [{ ...data.lists[0], status: "live", entries: [{ ...data.lists[0].entries[0], status: "live" }, { ...data.lists[0].entries[1], status: "draft" }] }] };
check("a draft list is hidden even if its entries say live (the list gate is its own gate)", Lm.visibleLists({ lists: [{ ...data.lists[0], status: "draft", entries: data.lists[0].entries.map((e) => ({ ...e, status: "live" })) }] }).length === 0);
check("a live list never shows its draft entries", Lm.visibleLists(synthetic)[0].entries.length === 1);
let prefs = Lm.createPrefs();
check("every category starts switched on", all.every((l) => Lm.isListOn(prefs, l.pillar)) && Lm.shownLists(all, prefs).length === 9);
prefs = Lm.setListOn(prefs, 3, false);
check("switching a category off leaves it out, the others stay", !Lm.isListOn(prefs, 3) && Lm.shownLists(all, prefs).map((l) => l.pillar).join() === "1,2,4,5,6,7,8,9");
check("switching it back on restores it", Lm.shownLists(all, Lm.setListOn(prefs, 3, true)).length === 9);
check("switching never changes the earlier prefs (pure)", Lm.isListOn(Lm.createPrefs(), 3));
const rp = Lm.restorePrefs({ off: { 3: true, 12: true, x: true, 5: "yes" } });
check("restoring saved switches keeps only well-formed rows", Object.keys(rp.off).join() === "3", JSON.stringify(rp));
check("restoring nothing gives every category on", Lm.shownLists(all, Lm.restorePrefs(null)).length === 9);
check("a term opens its own pillar's list first", Lm.listForTerm(all, "t_jam_mudhakkar_salim", 3)?.pillar === 3 && Lm.listForTerm(all, "t_jam_mudhakkar_salim", 7)?.pillar === 7, String(Lm.listForTerm(all, "t_jam_mudhakkar_salim", 3)?.pillar));
check("a term with no entry has no list to prompt (no empty promise)", Lm.listForTerm(all, "t_khabar", 1) === null);
check("the entry for a term is found inside its list", Lm.entryForTerm(Lm.listForTerm(all, "t_majrur", 7), "t_majrur")?.id === "pe_p7_majrur");
const lessonAll = M.visibleLesson(surah, registry, { includeDraft: true });
const lessonLive = M.visibleLesson(surah, registry);
const maj = Lm.listForTerm(all, "t_majrur", 7).entries.find((e) => e.id === "pe_p7_majrur");
const ayat = Lm.entryAyat(maj, lessonAll);
check("an entry shows only the āyāt that brought its terms up", ayat.length >= 2 && ayat.every((x) => lessonAll.ayat.find((a) => a.ayah === x.ayah).words.find((w) => w.position === x.position).prompts.some((p) => p.id === x.promptId && p.terms.some((id) => maj.termIds.includes(id)))), JSON.stringify(ayat));
// Only 1:2 and 1:5 live in a copy of the lesson (the draft gate is proved on it; the real lesson is all live since 5 Dec 2026).
const lessonPartial = M.visibleLesson({ ...surah, ayat: surah.ayat.map((a) => ({ ...a, status: [2, 5].includes(a.ayah) ? "live" : "draft" })) }, registry);
check("a reader without the review switch sees only the live āyāt for an entry", Lm.entryAyat(maj, lessonPartial).every((x) => [2, 5].includes(x.ayah)) && Lm.entryAyat(maj, lessonPartial).length >= 1 && Lm.entryAyat(maj, lessonLive).some((x) => ![2, 5].includes(x.ayah)));
const quiz = Lm.quizFor(all.find((l) => l.pillar === 5), 2);
check("the quiz always offers the right answer", quiz && quiz.options.includes(quiz.answer) && new Set(quiz.options).size === quiz.options.length && quiz.options.length >= 2 && quiz.options.length <= 3, JSON.stringify(quiz));
check("the quiz question is the answer entry's hint, and it is deterministic", quiz.question === all.find((l) => l.pillar === 5).entries.find((e) => e.id === quiz.answer).hint.en && JSON.stringify(Lm.quizFor(all.find((l) => l.pillar === 5), 2)) === JSON.stringify(quiz));
check("a list too small to quiz gives none", Lm.quizFor({ entries: [{ id: "pe_p1_x", hint: { en: "x" } }] }, 0) === null);

console.log(`\n==== Stumble lists: ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
