// The Owner, 3 Dec 2026 (Image 3, "Fix Bangla text"): 44 āyāt of the packaged Bangla translation carry a numeric character reference whose "&" was lost on the
// way into the data, leaving a stray foreign character and the number printed out, e.g. 16:44 "নিꦣ2503;দশাবলী" (2503 is the vowel sign ে). The reference names the
// character, so it is decoded here, at the one place the sūrah data is loaded. Only the Bengali block (U+0980–U+09FF) and the two joiners are ever produced, so
// nothing else can be injected. Pure: no page, no network. (The source text is also missing some letters in a few of these words; that is a data-source
// matter for the Owner, not something a display fix can invent.)
const BENGALI = /^(?:[ঀ-৿]|‌|‍)$/;
// the danda (U+0964/5) sits just below the block; "&#2404;" is a full stop in 30:18
const ALLOWED = /^(?:[\u0980-\u09FF\u0964\u0965]|\u200C|\u200D)$/;
// "&#2503;", "#2503;", and a stray foreign character (not ASCII, Bengali, whitespace or ordinary punctuation) standing where the "&" was, with or without its "#".
const REF = /(?:&|[^\u0000-\u007F\u0964\u0965ঀ-৿\s -⁯])?#?(\d{4});/g;
// A third spelling, "?482;" (the "&#2" of "&#2482;" lost to a "?"): every Bengali code point starts with 2, so a three-digit number gets its 2 back.
const SHORT = /\?(\d{3});/g;
// A lone combining double tilde (U+0360-U+0362) sits in 3:33 and means nothing.
const STRAY = /[\u0360-\u0362]/g;
// What is left after that: one foreign character standing alone between two words (20:59 "পূর্বাহেߠলোকজন") is where a space was; it becomes one.
const JUNK = /[^\u0000-\u007F\u0964\u0965\u0980-\u09FF\s\u2000-\u206F]+/g;
const decode = (digits) => { const ch = String.fromCodePoint(Number(digits)); return ALLOWED.test(ch) ? ch : null; };
export function repairBanglaText(text) {
  if (typeof text !== "string" || !(/\d{3,4};/.test(text) || /[^\u0000-\u007F\u0964\u0965\u0980-\u09FF\s\u2000-\u206F]/.test(text))) return text;
  return text
    .replace(REF, (whole, digits) => decode(digits) ?? whole)
    .replace(SHORT, (whole, digits) => decode("2" + digits) ?? whole)
    .replace(STRAY, "")
    .replace(JUNK, " ");
}
/** Repairs `translations.bn` on every āyah of a loaded sūrah, in place; returns the sūrah. */
export function repairSurahBangla(surah) {
  for (const a of surah?.ayahs ?? []) {
    const bn = a?.translations?.bn;
    if (typeof bn === "string") a.translations.bn = repairBanglaText(bn);
  }
  return surah;
}
