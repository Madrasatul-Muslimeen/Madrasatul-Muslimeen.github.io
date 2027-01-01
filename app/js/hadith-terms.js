/**
 * The Hadith Study translation-terms fold (the Owner's rule of 8 Nov 2026, docs/governance/hadith-translation-terms-rule.md):
 *   Rabb stays Rabb (never "Lord"); Allah stays Allah (never "God", only ilah may be "God");
 *   our Prophet is written Rasulullah Sallallahu A'laihi Wa Sallam.
 * A DISPLAY-TIME fold over a sourced English text: the data is never edited and the reader can switch the fold off ("as sourced").
 * Each change is made only where the hadith's own ARABIC says what the rule needs, so a word is never changed by guess:
 *   Lord   -> Rabb     when the Arabic has رب (ربه, ربي, ربك, ربنا, رب العالمين…)
 *   God    -> Allah    unless it stands for an ilah ("no god", "any other god"): that "God" is kept
 *   the Prophet / Prophet / (the) Messenger of Allah / Allah's Messenger, with or without a "(may Allah's peace and
 *   blessings be upon him)" after it -> Rasulullah Sallallahu A'laihi Wa Sallam, when the Arabic has النبي / نبي / رسول الله
 *   ("O Messenger of Allah", a call to him, becomes "O Rasulullah")
 *   and the word is not "a prophet", "the Prophets" or a named other prophet ("the Prophet Musa").
 * The Owner, 13 Dec 2026, for every Hadith book: "'Apostle of Allah' replace by 'Rasulullah Sallallahu A'laihi Wa Sallam' and
 * 'Lord' be replaced by 'Rabb'", then "change only where it means Allah", "All forms", and a salutation already after the
 * title is dropped. So TITLE_RE takes every form of the title in any case ("the apostle of Allah", "Allah's Messenger's",
 * "O Messenger of Allah", "Prophet of Allah") with whatever salutation follows it ((ﷺ), [SAW], (s.a.w), (may peace be upon
 * him) and its typos, Malik's ", may Allah bless him and grant him peace,"), a call included ("O Rasulullah Sallallahu
 * A'laihi Wa Sallam"); it leaves "a messenger of Allah" and the title said to another prophet ("O Moses! You are Allah's
 * Messenger"). "lord" in small letters is folded too, and a "Lord" that is a person is left (HUMAN_LORD).
 * Pure: no DOM, no network.
 */
import { normaliseArabic } from "./hadith-words.js";

export const RASULULLAH = "Rasulullah Sallallahu A'laihi Wa Sallam";

const PEACE = "(?:\\s*\\((?=[^)]{0,100}peace)[^)]{0,100}\\)|\\s*\\(\\s*[\u200e\u200f\ufe0f]*\ufdfa\\s*\\)|\\s*\ufdfa|,\\s*may Allah['’]s peace and blessings? be upon him)?"; // a short parenthetical about peace, or the ﷺ sign (alone or in brackets): the sources spell it many ways (typos, hidden marks)
// "the Prophet", "Prophet", "the Messenger of Allah", "Messenger of Allah", "Allah's Messenger": never "a Prophet", "Prophets",
// "O Prophet" (a Qur'an address inside a quoted āyah, left as the translation has it), "Prophet Musa" (another prophet by name). Prophet Muhammad is left as written (a name, not the bare title).
// Every form of the title (13 Dec 2026), with any salutation after it and a possessive kept.
const SAL_IN = String.raw`(?:[‎‏️]*ﷺ|[Ss]\.?\s?[Aa]\.?\s?[Ww]\.?\s?[Ss]?\.?|[Ss]\.?[Ww]\.?[Aa]\.?[Ss]\.?|[Ss]awa|[Ss]aas|[Ss]|[Pp]\.?\s?[Bb]\.?\s?[Uu]\.?\s?[Hh]\.?|[^()\[\]]{0,40}(?:[Pp]ea[cs]e|upon him)[^()\[\]]{0,50})`; // (ﷺ), [SAW], (s.a.w), (SWAS), (pbuh), (may peace be upon him) and its typos
const SAL = String.raw`(?:\s*[(\[]\s*${SAL_IN}\s*[)\]]|\s*\(\s*\ufdfa\s*0?(?=\s)|\s*\ufdfa|\s*,\s*may Allah bless him and grant him peace(?:,(?=\s))?|,\s*may Allah['’]s peace and blessings? be upon him)`;
const PROPHET_RE = new RegExp(`(?<![Aa] )(?<!\\bO )\\b(?:[Tt]he )?(?:Holy )?(?:Prophet)(?![a-z])(?!\\s+(?:[A-Z][a-z]+))(?!\\s+of\\s+Allah)${PEACE}(?:${SAL})?`, "g"); // and any other salutation form (13 Dec 2026)
const TITLE_CORE = String.raw`(?:alla{1,2}h['’]s\s+(?:apostle|messenger|prophet)|(?:apostle|messenger|prophet)\s+of\s+alla{1,2}h)(?![a-z])(?!\s+(?:Moses|Musa|Jesus|Isa|Abraham|Ibrahim|Noah|Nuh|Salih|Hud|Lot|Lut|David|Dawud|Solomon|Sulaiman|Jonah|Yunus|Joseph|Yusuf|Adam|Idris|Job|Ayyub)\b)`;
const TITLE_RE = new RegExp(String.raw`(\b(?:the|a|an)\s+)?\b${TITLE_CORE}(['’]s\b)?(${SAL})?(['’]s\b)?`, "gi");
const BARE_RE = new RegExp(String.raw`(?<![Aa] )\b[Tt]he (?:[Hh]oly )?(?:Apostle|Messenger|[Pp]rophet)(?:${SAL})`, "g");
const OTHER_PROPHET_CALL = /\bO (?:Moses|Musa|Jesus|['‘’]?Isa|Abraham|Ibrahim|Noah|Nuh)\b|came to (?:Moses|Musa)\b/;
// A "lord" that is a person, checked by hand over the eight books on 13 Dec 2026: sayyid, a slave's master (the hadith
// that forbid calling a master "my lord"), a man's mistaken "I am Thine Lord", and "Jesus is her Lord" (not Allah).
const HUMAN_LORD_NEAR = /\(sayyid\)|\(Rabbaka\)|rabbi or rabbati|instead of lord|feed your lord|drink to your lord|help your lord/i;
const HUMAN_LORD_BEFORE = /(?:should not say|not say to his chief|none of you should say)\s*:?\s*My\s$|I am Thine\s$|Jesus is her\s$/i;
const isHumanLord = (L, off, s) => (L === "l" && HUMAN_LORD_NEAR.test(s.slice(Math.max(0, off - 140), off + 124)))
  || HUMAN_LORD_BEFORE.test(s.slice(Math.max(0, off - 40), off));

// 2 Jan 2027 (the Owner: older books use the full title): where the English itself says whom it means, no Arabic is needed:
// a salutation after the title ((ﷺ), [SAW], "may peace be upon him"), or "the Holy Prophet". Another prophet named or
// addressed is still left (the checks in TITLE_RE, PROPHET_RE and OTHER_PROPHET_CALL).
const SELF_EVIDENT = new RegExp(String.raw`Holy Prophet|\ufdfa|(?:${SAL})$|(?:${PEACE.slice(0, -1)})$`); // PEACE without its final "?": an empty match would pass every title

/** What the hadith's Arabic permits. */
export function arabicFacts(arabic) {
  const a = normaliseArabic(arabic ?? "");
  return { rabb: /رب/.test(a), prophet: /النبي|نبي|رسول الله|رسول/.test(a) };
}

/**
 * Folds one English text. `arabic` is the same hadith's Arabic. Returns the folded text and what it changed and left,
 * so a check can count every "Lord" and "God" that is left on a card against the Arabic.
 */
export function foldTerms(english, arabic) {
  const src = String(english ?? "");
  const f = arabicFacts(arabic);
  const did = { rabb: 0, allah: 0, rasulullah: 0 }, left = { lord: 0, god: 0, lordPerson: 0 };
  let out = src.replace(/\b([Ll])ord(?![a-zA-Z])/g, (m, L, off, whole) => {
    if (isHumanLord(L, off, whole)) { left.lordPerson++; return m; } // a person, not Allah: as sourced
    if (f.rabb) { did.rabb++; return "Rabb"; } left.lord++; return m; });
  out = out.replace(/\bGod\b(?!s)/g, (m, off, whole) => {
    const before = whole.slice(Math.max(0, off - 14), off);
    if (/\b(no|any|another|other|false|a)\s+$/i.test(before)) { left.god++; return m; } // an ilah ("there is no God but You"): "God" is allowed
    did.allah++; return "Allah";
  });
  // Every form of the title, a call to him included ("O Rasulullah Sallallahu A'laihi Wa Sallam", the Owner 13 Dec 2026: "All forms").
  out = out.replace(TITLE_RE, (m, art, pos1, sal, pos2, off, whole) => {
    if ((!f.prophet && !sal && !/(?:Apostle|Messenger|Prophet)/.test(m)) || (art && /^an?\s/i.test(art)) || OTHER_PROPHET_CALL.test(whole.slice(Math.max(0, off - 60), off))) return m;
    did.rasulullah++; return RASULULLAH + (pos1 || pos2 ? "'s" : "");
  });
  out = out.replace(PROPHET_RE, (m, off, whole) => {
    if (!f.prophet && (!SELF_EVIDENT.test(m) || OTHER_PROPHET_CALL.test(whole.slice(Math.max(0, off - 60), off)))) return m;
    did.rasulullah++; return RASULULLAH;
  });
  // "the Apostle (ﷺ)" / "the Messenger [SAW]": the bare title, only with its salutation.
  out = out.replace(BARE_RE, (m, off, whole) => {
    if (OTHER_PROPHET_CALL.test(whole.slice(Math.max(0, off - 60), off))) return m;
    did.rasulullah++; return RASULULLAH;
  });
  return { text: out, did, left };
}

/** Just the folded text. */
export const foldedText = (english, arabic) => foldTerms(english, arabic).text;
