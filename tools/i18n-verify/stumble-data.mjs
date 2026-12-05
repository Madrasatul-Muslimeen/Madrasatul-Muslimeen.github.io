// Stumble to Unlock -- the DATA (data/stumble/*.json): schema, binding to the Qur'an files, the term registry, and the Owner's review gate.
// Run from the repository root:  node tools/i18n-verify/stumble-data.mjs [--mutate=NAME]   Each mutation damages a copy of the data in memory and must FAIL a named check:
//   unknownterm  a prompt names a term that is not in the registry          -> "every prompt term is in the registry"
//   dupterm      two registry rows share an id                               -> "term ids are unique"
//   badid        a term id is not a t_<slug>                                 -> "term ids follow the t_<slug> scheme"
//   livedraft    a live prompt uses a draft term (a term is set back to draft)  -> "no live prompt uses a draft term"
//   draftlive    an approved ayah is set back to draft                       -> "all seven āyāt are live: the Owner's 1:2 and 1:5, and 1:1, 1:3, 1:4, 1:6, 1:7 he approved on 5 Dec 2026"
//   suggestedlive a suggested (Claude) term is live with no recorded Owner approval -> "every suggested term is a draft unless the Owner approved it (approvedBy)"
//   retype       Qur'an text is stored in the module's own data              -> "no Qur'an text is stored in the module data"
//   ownerchange  one of the Owner's rules is altered                         -> "the Owner's 1:2 and 1:5 terms are verbatim"
//   lettersdrift a word's letter count no longer matches the Qur'an data     -> "words bind to the Qur'an data"
//   orphan       a registry term no prompt uses                              -> "every registry term is used by a prompt"
//   spanout      a span runs outside its word                                -> "spans stay inside their word"
import fs from "node:fs";
import { validateData, TERM_ID_PATTERN, PILLAR_IDS, visibleLesson } from "../../app/js/stumble-model.js";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`); } };
const load = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const surah = load("data/stumble/surah-001.json"), registry = load("data/stumble/term-registry.json"), quran = load("tools/quran-data-pull/output/surahs/surah_001.json");
const MUTS = {
  unknownterm: () => { surah.ayat[1].words[0].prompts[0].terms.push("t_nope"); },
  dupterm: () => { registry.terms.push({ ...registry.terms[0] }); },
  badid: () => { registry.terms[0].id = "Ism"; },
  livedraft: () => { registry.terms.find((t) => t.id === "t_fil").status = "draft"; },
  draftlive: () => { surah.ayat[2].status = "draft"; },
  suggestedlive: () => { delete registry.terms.find((t) => t.suggested && t.status === "live").approvedBy; },
  retype: () => { surah.ayat[1].words[0].arabic = "ٱلْحَمْدُ"; },
  ownerchange: () => { registry.terms.find((t) => t.id === "t_ism").rule = "Only nouns accept al-."; },
  lettersdrift: () => { surah.ayat[1].words[0].letters += 1; },
  orphan: () => { registry.terms.push({ id: "t_unused", term: "Unused", lens: "Nahw", pillar: 1, rule: "x", status: "live" }); },
  spanout: () => { surah.ayat[1].words[0].prompts[0].spans.push({ kind: "letters", from: 4, n: 3 }); },
};
if (MUTATE) { if (!MUTS[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`); MUTS[MUTATE](); }

// The Owner's own JSON for 1:2 and 1:5, verbatim (id, term, lens, pillar, rule). Changing any of these needs the Owner.
const OWNER = [
 [
  "t_ism",
  "Ism (Noun)",
  "Nahw",
  1,
  "Only nouns accept the definite prefix اَلْـ (al-); verbs never do."
 ],
 [
  "t_marifa",
  "Ma'rifa (Definite)",
  "Nahw",
  6,
  "Adding اَلْـ makes a noun definite (here encompassing all praise)."
 ],
 [
  "t_marfu",
  "Marfū' (Nominative Case)",
  "Nahw",
  7,
  "The ـُ (-u) ending acts as a name tag marking the default subject role."
 ],
 [
  "t_mubtada",
  "Mubtada' (Subject of Nominal Sentence)",
  "Nahw",
  1,
  "A definite noun starting a sentence is the Mubtada' and takes the Marfū' (-u) ending."
 ],
 [
  "t_harf_jarr",
  "Harf Jarr (Preposition)",
  "Nahw",
  1,
  "Particles like لِـ (for/to) do not change their own endings, but they alter the noun after them."
 ],
 [
  "t_majrur",
  "Majrūr (Genitive Case)",
  "Nahw",
  7,
  "Any noun immediately following a Harf Jarr is forced into the Majrūr case, typically shown with ـِ (-i)."
 ],
 [
  "t_khabar",
  "Khabar (Predicate)",
  "Nahw",
  1,
  "Completes the Mubtada' (Al-ḥamdu) to create an implied 'is' in present-tense nominal sentences."
 ],
 [
  "t_idafa",
  "Iḍāfa (Possessive Chain)",
  "Nahw",
  6,
  "In an 'X of Y' chain, the first noun drops al- and tanwīn and borrows definiteness from the noun attached after it."
 ],
 [
  "t_nat",
  "Na't / Ṣifah (Descriptor / Follower)",
  "Nahw",
  7,
  "A word describing another noun copies its case ending; because لِلَّهِ is Majrūr (-i), رَبِّ must also be Majrūr (-i)."
 ],
 [
  "t_jam_mudhakkar_salim",
  "Jam' Mudhakkar Sālim (Sound Masculine Plural)",
  "Sarf",
  3,
  "Sound Masculine Plurals show grammatical case using letters instead of short vowels: ـُونَ for Marfū' (subject) and ـِينَ for Majrūr/Mansūb."
 ],
 [
  "t_mudaf_ilayhi",
  "Muḍāf Ilayhi (Second Half of Possessive Chain)",
  "Nahw",
  7,
  "The second noun in an Iḍāfa ('Lord OF the worlds') is always Majrūr (Genitive), triggering the ـِينَ ending."
 ],
 [
  "t_damir_mansub_munfasil",
  "Ḍamīr Manṣūb Munfaṣil (Detached Accusative Pronoun)",
  "Nahw",
  2,
  "When an object pronoun is detached and placed before the verb (Taqdīm), it creates exclusivity: 'You ALONE'."
 ],
 [
  "t_maful_bihi_muqaddam",
  "Maf'ūl Bihi Muqaddam (Fronted Direct Object)",
  "Nahw",
  7,
  "Even though it appears first in the sentence, إِيَّاكَ is in the Accusative (Mansūb) object position."
 ],
 [
  "t_fil_mudari",
  "Fi'l Muḍāri' (Present/Imperfect Verb)",
  "Sarf",
  5,
  "Present-tense verbs use prefixes (أ، ن، ي، ت) to show who is doing the action; نَـ (na-) means 'we' (1st Person Plural)."
 ],
 [
  "t_fail_mustatir",
  "Fā'il Mustatir (Hidden Doer Pronoun)",
  "Nahw",
  2,
  "Every verb carries its doer inside it; here 'we' (naḥnu) is built directly into نَعْبُدُ."
 ],
 [
  "t_mabni_malum",
  "Mabnī lil-Ma'lūm (Active Voice)",
  "Sarf",
  8,
  "The vowel pattern (na‘budu) is Active Voice because the subject ('we') is actively performing the worship."
 ],
 [
  "t_harf_atf",
  "Harf 'Aṭf (Conjunction Particle)",
  "Nahw",
  1,
  "وَ ('and') links two clauses together so the second clause shares the grammatical focus of the first."
 ],
 [
  "t_wazn_istafala",
  "Wazn Istaf'ala (Derived Verb Form X)",
  "Sarf",
  9,
  "Adding the letters سْتَ (-sta-) to a root shifts the meaning to 'seeking or asking for' that action (from 'help' to 'seeking help')."
 ]
];

const problems = validateData(surah, registry, { quranAyahs: quran.ayahs });
const has = (re) => problems.some((p) => re.test(p));
check("the data validates against the schema and the Qur'an files (no problems)", problems.length === 0, problems.join(" | "));
check("term ids follow the t_<slug> scheme", registry.terms.every((t) => TERM_ID_PATTERN.test(t.id)), registry.terms.filter((t) => !TERM_ID_PATTERN.test(t.id)).map((t) => t.id).join());
check("term ids are unique", new Set(registry.terms.map((t) => t.id)).size === registry.terms.length && !has(/duplicate term id/));
check("every prompt term is in the registry (unknown ids fail)", !has(/unknown term/));
const ids = new Set(registry.terms.map((t) => t.id));
const used = new Set(surah.ayat.flatMap((a) => a.words.flatMap((w) => w.prompts.flatMap((p) => p.terms))));
check("every prompt term is in the registry", [...used].every((id) => ids.has(id)));
check("every registry term is used by a prompt (no orphans)", registry.terms.every((t) => used.has(t.id)), registry.terms.filter((t) => !used.has(t.id)).map((t) => t.id).join());
check("no live prompt uses a draft term", !has(/live prompt .* uses draft term/) && surah.ayat.every((a) => a.words.every((w) => w.prompts.every((p) => ((p.status ?? a.status) !== "live") || p.terms.every((id) => registry.terms.find((t) => t.id === id)?.status === "live")))));
// 5 Dec 2026 (the Owner, chat tick boxes): lessons 1:1, 1:3, 1:4, 1:6, 1:7 approved live, so all seven are live; the draft MECHANISM is still proved by the model and page suites on synthetic drafts.
check("all seven āyāt are live: the Owner's 1:2 and 1:5, and 1:1, 1:3, 1:4, 1:6, 1:7 he approved on 5 Dec 2026", surah.ayat.every((a) => a.status === "live") && surah.ayat.length === 7, surah.ayat.map((a) => `${a.ayah}:${a.status}`).join());
check("every suggested term is a draft unless the Owner approved it (approvedBy)", registry.terms.filter((t) => t.suggested).length >= 1 && registry.terms.filter((t) => t.suggested).every((t) => t.status === "draft" || /^Owner, /.test(t.approvedBy ?? "")));
const QURAN_KEYS = ["arabic", "uthmaniText", "transliteration", "translation", "translations", "text"];
const walk = (o, hit = []) => { if (Array.isArray(o)) o.forEach((x) => walk(x, hit)); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (QURAN_KEYS.includes(k)) hit.push(k); walk(v, hit); } return hit; };
check("no Qur'an text is stored in the module data (it comes from the Qur'an files)", walk(surah).length === 0, walk(surah).join());
check("words bind to the Qur'an data (position and base-letter count)", !has(/Qur'an data/) && !has(/letters recorded/));
check("spans stay inside their word", !has(/runs outside|names letter/));
// t_mudhakkar stays a draft: its only lesson use is the Gender clue in 1:5, which the Owner did not tick on 5 Dec 2026.
check("the Owner's 1:2 and 1:5 terms are verbatim, and every term is live except t_mudhakkar (the unticked Gender clue)", OWNER.every(([id, term, lens, pillar, rule]) => { const t = registry.terms.find((x) => x.id === id); return t && t.term === term && t.lens === lens && t.pillar === pillar && t.rule === rule && t.status === "live"; }) && registry.terms.filter((t) => t.status !== "live").map((t) => t.id).join() === "t_mudhakkar", registry.terms.filter((t) => t.status !== "live").map((t) => t.id).join() + " not live");
const live = visibleLesson(surah, registry);
check("a reader sees all seven approved āyāt and their live prompts (no draft term leaks)", live.ayat.map((a) => a.ayah).join() === "1,2,3,4,5,6,7" && live.ayat.every((a) => a.words.every((w) => w.prompts.every((p) => p.termObjs.every((t) => t.status === "live")))));
check("all nine pillars exist in the registry (so the dashboard has something for each, once reviewed)", PILLAR_IDS.every((id) => registry.terms.some((t) => t.pillar === id)));
check("the registry says plainly that drafts wait for the Owner", /draft/.test(registry.note ?? "") && /Qur'an/.test(surah.note ?? ""));

console.log(`\n==== Stumble data: ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
process.exit(fail ? 1 : 0);
