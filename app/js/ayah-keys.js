// Keys to Understanding -- the key vocabulary (PCF J03, Builder round K2, 14 Oct 2026; K0, 4 Nov 2026).
//
// A "key" is a way of understanding an āyah that a person (or the madrasah) can
// mark on it. The ids below are PERMANENT once written (I5): a stored mark names
// the id, never the English or Bangla name, so renaming a name never erases a
// mark. Every name is language-keyed from day one (I11).
//
// The list is data in this one module: adding a key the Owner names later (J03 Q1
// is still open) is one line here, plus the same id in ayah-keys.mjs's binding
// check. Do not invent keys. Pure: imports nothing, reads and writes nothing.
// Nothing imports this module but ayah-keys-data.js yet (K0 puts nothing on screen).
//
// K0 (4 Nov 2026, the Owner's J03 ticks of 12:04 pm: "1A, add done (means known/ studied)"): the three MARKS a
// reader puts on an āyah, a hadith or a word are Difficult, Need practice and Done. "Difficult" is the existing
// permanent id `hard` (only its NAME changed, from "Hard for me"; I5 keeps every mark already written under it);
// `practice` and `done` are new and permanent from today.

/** The three meaning counts a word can be marked with (js/word-sense.js holds their names; the same three ids, checked by
 *  tools/i18n-verify/word-sense-browser.mjs). PERMANENT (I5). */
export const SENSE_IDS = Object.freeze(["sense-one", "sense-two", "sense-many"]);

export const KEY_IDS = Object.freeze([
  { id: "hard", names: { en: "Difficult", bn: "কঠিন" } },
  { id: "gharib", names: { en: "The dictionary (Gharīb)", bn: "অভিধান (গারীব)" } },
  { id: "hadith", names: { en: "Hadith", bn: "হাদীস" } },
  { id: "scholars", names: { en: "The scholars, by era", bn: "যুগ অনুযায়ী আলেমগণ" } },
  { id: "other-ayat", names: { en: "Other āyāt", bn: "অন্যান্য আয়াত" } },
  { id: "passage", names: { en: "Its passage", bn: "এর অংশ" } },
  { id: "asbab", names: { en: "The reason it came down", bn: "নাযিলের কারণ" } },
  { id: "practice", names: { en: "Need practice", bn: "অনুশীলন দরকার" } },
  { id: "done", names: { en: "Done", bn: "সম্পন্ন" } },
  // J183 (the Owner, 26 Dec 2026): the levels of understanding. Six new PERMANENT ids (I5), appended; the Bangla names are new
  // wording for the Owner's check (// ?).
  { id: "easy", names: { en: "Easy", bn: "সহজ" } }, // ?
  { id: "little-hard", names: { en: "A little hard", bn: "একটু কঠিন" } }, // ?
  { id: "not-understood", names: { en: "Didn't understand", bn: "বুঝিনি" } }, // ?
  { id: "reconcile", names: { en: "Need Reconciliation", bn: "সমন্বয় দরকার" } }, // ?
  { id: "clarify", names: { en: "Need Clarification", bn: "ব্যাখ্যা দরকার" } }, // ?
  { id: "questions", names: { en: "Have questions", bn: "প্রশ্ন আছে" } }, // ?
]);

/** The three marks of PCF J03 (K0), in the order a card shows them and the Status wheel's bands run (outer to inner). */
export const MARK_IDS = Object.freeze(["hard", "practice", "done"]);

/**
 * J183 (the Owner, 26 Dec 2026): the eight LEVELS OF UNDERSTANDING, in the order a card shows them (the Wheel's bands will run
 * outer to inner in the same order): Easy, A little hard, Difficult, Need practice, Didn't understand, Need Reconciliation,
 * Need Clarification, Have questions. `hard` and `practice` keep their permanent ids and names (I5). The old `done` mark
 * ("known / studied") is READ as Easy -- at read time only; nothing already saved is rewritten (I4).
 */
export const LEVEL_IDS = Object.freeze(["easy", "little-hard", "hard", "practice", "not-understood", "reconcile", "clarify", "questions"]);

/** The levels among a list of stored key ids, in LEVEL_IDS order; a stored `done` counts as `easy`; unknown ids are dropped. */
export function levelsIn(keyIds) {
  const have = Array.isArray(keyIds) ? keyIds : [];
  return LEVEL_IDS.filter((m) => have.includes(m) || (m === "easy" && have.includes("done")));
}

/** True when `keyId` is one of the three marks. */
export function isMarkId(keyId) {
  return MARK_IDS.includes(keyId);
}

/** The marks among a list of stored key ids, in MARK_IDS order (an unknown or non-mark id is dropped). */
export function marksIn(keyIds) {
  const have = Array.isArray(keyIds) ? keyIds : [];
  return MARK_IDS.filter((m) => have.includes(m));
}

/** The scope word that marks the madrasah's own keys (a personId marks a person's). */
export const MADRASAH_SCOPE = "madrasah";

/** True when `keyId` is one of the permanent ids above, or one of word-sense.js's three meaning counts (the Owner, 2 Jan
 * 2027). Those three are not "keys to understanding": they are not in KEY_IDS, so no key list, level or wheel shows them. */
export function isKeyId(keyId) {
  return typeof keyId === "string" && (SENSE_IDS.includes(keyId) || KEY_IDS.some((k) => k.id === keyId));
}

/** A key's name in `lang` ("en" | "bn"), falling back to English; null for an unknown id. */
export function keyName(keyId, lang = "en") {
  const k = KEY_IDS.find((x) => x.id === keyId);
  return k ? (k.names[lang] || k.names.en) : null;
}
