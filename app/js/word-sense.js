// The Owner, 2 Jan 2027 ("WordCard: Progress A, Meaning C, Title B", then "Title, with ring"): a word can be marked as
// having one meaning, two, or many. Three PERMANENT ids (I5) in the word's own `ayahKeyMarks.entries` list, so no new
// field and no Rules change. Only one at a time; tapping the lit one takes it off (the list is rewritten, nothing else).
// PURE: no imports, no reads, no writes.

export const SENSES = Object.freeze([
  { id: "sense-one", dots: "●", names: { en: "Single", bn: "একক" }, tag: { en: "Single meaning", bn: "একক অর্থ" }, line: { en: "one meaning", bn: "একটি অর্থ" } }, // ?
  { id: "sense-two", dots: "●●", names: { en: "Dual", bn: "দ্বৈত" }, tag: { en: "Dual meaning", bn: "দ্বৈত অর্থ" }, line: { en: "two meanings", bn: "দুটি অর্থ" } }, // ?
  { id: "sense-many", dots: "●●●", names: { en: "Multiple", bn: "একাধিক" }, tag: { en: "Multiple meanings", bn: "একাধিক অর্থ" }, line: { en: "many meanings", bn: "অনেক অর্থ" } }, // ?
]);
export const SENSE_IDS = Object.freeze(SENSES.map((s) => s.id));

const HEADING = { en: "Meanings of this word", bn: "এই শব্দের অর্থ" }; // ?
const pick = (names, lang) => (lang === "bn" ? names.bn : names.en);

export function senseOf(keys) {
  return SENSES.find((s) => (Array.isArray(keys) ? keys : []).includes(s.id)) ?? null;
}

/** The whole next key list after tapping `id`. Every other key of the word is kept as it is. */
export function tapSense(keys, id) {
  const list = Array.isArray(keys) ? keys : [];
  const rest = list.filter((k) => !SENSE_IDS.includes(k));
  return !SENSE_IDS.includes(id) || list.includes(id) ? rest : [...rest, id];
}

/** The chip under the word: "Dual meaning", or null. */
export const senseTag = (keys, lang) => { const s = senseOf(keys); return s ? pick(s.tag, lang) : null; };

export function senseRowHtml({ unitKey, keys = [], lang = "en", busy = false } = {}) {
  const on = senseOf(keys);
  const heading = pick(HEADING, lang);
  return `<div class="we-sense" data-word-sense data-marks-unit="${unitKey}"><p class="we-label">${heading}</p>` +
    `<div class="we-sense-row" role="group" aria-label="${heading}">` +
    SENSES.map((s) => `<button type="button" class="we-sense-btn" data-word-sense-btn="${s.id}" aria-pressed="${on?.id === s.id}"${busy ? " disabled" : ""}><span class="we-sense-dots" aria-hidden="true">${s.dots}</span> ${pick(s.names, lang)}</button>`).join("") +
    `</div>${on ? `<p class="we-sense-line" data-word-sense-line><span aria-hidden="true">${on.dots}</span> ${pick(on.line, lang)}</p>` : ""}</div>`;
}

export function wireSenseRow(root, onTap) {
  root?.querySelectorAll?.("[data-word-sense]").forEach((row) => {
    row.addEventListener("click", (e) => {
      const b = e.target.closest?.("[data-word-sense-btn]");
      if (!b || b.disabled) return;
      e.stopPropagation();
      onTap?.(row.dataset.marksUnit, b.dataset.wordSenseBtn);
    });
  });
}
