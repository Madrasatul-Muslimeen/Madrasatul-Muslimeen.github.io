// One thin gold title line (the Owner, 11 Nov 2026, the phone-layout demo "yes build now"): a short title in three
// scripts, "Transliteration · Arabic · English", set over a group of controls in place of the several headings that used to
// say the same thing. Used over the Āyah card's three difficulty marks ("Mustawa al-Ṣuʿūbah · مستوى الصعوبة · Level of
// Difficulty") and over the Word Card's five level tabs ("Tadarruj · تدرج · Step-by-Step Learning").
// The transliteration and the Arabic are the title itself and stay as they are in every app language
// (data-i18n-skip); the English part is the one that is translated.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// PCF MSA J157 (QR Lead 12, 20 Dec 2026): the line sits in a box that measures its own width (a size container), so its type can be
// capped against the CARD it is in, not the screen: with the phone's text set larger (20-24px) the Āyah card's line was cut by up to
// 145px on a phone and 151px in the card's panel on a computer. The cap acts only when the line would otherwise be cut.
export function titleLineHtml({ key, translit, ar, label }) {
  return `<div class="title-line-box"><div class="title-line" data-title-line="${esc(key)}"><span class="tl-tr" data-i18n-skip>${esc(translit)}</span><span class="tl-ar" lang="ar" dir="rtl" data-i18n-skip>${esc(ar)}</span><span class="tl-en">${esc(label)}</span></div></div>`;
}

export const TITLE_LINE_CSS = `
/* One thin row at every width, never cut: the type scales with the screen (the three parts together need about 290px at 11px), the decorative rules give way first. */
.title-line-box { container-type: inline-size; min-width: 0; margin: 0 0 0.4rem; }
.title-line { display: flex; align-items: center; gap: min(clamp(0.25rem, 1.6vw, 0.5rem), 0.65em); min-width: 0; overflow: hidden; white-space: nowrap; margin: 0; font: 600 clamp(0.62rem, 2.9vw, 0.78rem)/1.3 'Inter', system-ui, sans-serif; font-size: min(clamp(0.62rem, 2.9vw, 0.78rem), var(--tl-fit, 100cqi)); color: var(--title-line-gold, #d9b25f); }
/* J157: the most the type may be for the line to fit its card. 100cqi is the card's width; the short rule and the four gaps take at most
   the same clamp() sizes they are given below and above (subtracted as written); the three words take, measured on 20 Dec 2026, 28.5 times the type size in English ("Level of Difficulty")
   and 24.1 in Bangla, or 26.75 and 22.6 on the narrowest phones, where the Arabic is smaller. At normal text size the screen-based size
   above is already the smaller, so nothing changes there; the cap acts only for larger text. */
[data-title-line="difficulty"] { --tl-fit: calc((100cqi - clamp(0rem, 2vw, 0.8rem) - 4 * clamp(0.25rem, 1.6vw, 0.5rem)) / 28.5); }
html[lang="bn"] [data-title-line="difficulty"] { --tl-fit: calc((100cqi - clamp(0rem, 2vw, 0.8rem) - 4 * clamp(0.25rem, 1.6vw, 0.5rem)) / 24.1); }
@media (max-width: 340px) { [data-title-line="difficulty"] { --tl-fit: calc((100cqi - clamp(0rem, 2vw, 0.8rem) - 4 * clamp(0.25rem, 1.6vw, 0.5rem)) / 26.75); } html[lang="bn"] [data-title-line="difficulty"] { --tl-fit: calc((100cqi - clamp(0rem, 2vw, 0.8rem) - 4 * clamp(0.25rem, 1.6vw, 0.5rem)) / 22.6); } }

.title-line::before, .title-line::after { content: ""; height: 1px; background: currentColor; opacity: 0.55; }
.title-line::before { flex: 0 0 min(clamp(0rem, 2vw, 0.8rem), 1.03em); }
.title-line::after { flex: 1 1 0; min-width: 0; }
.title-line .tl-ar { font-family: 'Amiri Quran', 'Scheherazade New', serif; font-size: 1.56em; font-weight: 500; line-height: 1; }
/* The Owner, 13 Nov 2026: the Arabic 20% bigger. At 320px that pushed the line 18px past its row (the Latin and English stay as they were), so the very narrowest phones keep the old size. */
@media (max-width: 340px) { .title-line .tl-ar { font-size: 1.3em; } }
.title-line .tl-en { font-weight: 500; color: var(--card-text, inherit); }
/* the light card look: the night gold (#d9b25f) is 2.0:1 on white, so the line takes the deep gold the card already uses for its carets (#7a5410, over 6:1) */
[data-card-look="light"] .title-line { color: #7a5410; }
`;
