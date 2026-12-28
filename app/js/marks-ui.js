// Keys to Understanding, K2 (PCF MSA J03, QR Lead, 4 Nov 2026) -- the three marks on screen.
//
// PURE: HTML in, HTML out, plus a delegated click wiring. It never reads or writes Firestore (I2): the page
// loads a sūrah's marks with ayah-keys-data.js (loadSurahKeys, ONE call per sūrah, only when a card or the
// Marks wheel first shows -- never at start-up, I9) and saves with setAyahKey / setWordKey.
//
//  * marksRowHtml()      Difficult / Need practice / Done for ONE āyah or ONE word (the Āyah card, the Word card)
//  * wireMarksRow()      one delegated listener; the caller decides what a tap does
//  * marksWheelHtml()    the Status wheel's three views, three bands per piece: outer Difficult, middle Need
//                        practice, inner Done. A piece is a button; tapping it opens that āyah's or word's card.
//  * wheelPieces()       the pieces of each view, from the same one map of marks
//
// The view names and the marks' colours are the Owner's J03 demo v2 (docs/reference/2026-11-04-keys-demo).

import { MARK_IDS, LEVEL_IDS, marksIn, levelsIn, keyName } from "./ayah-keys.js";
import { buildUnitKey } from "./unit-keys.js";
import { t, num } from "./i18n.js";
import { titleText } from "./titles.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The Status wheel's three views, in the order the switch shows them. */
export const MARKS_WHEEL_VIEWS = Object.freeze(["ayat", "ayah-words", "all-words"]);

/** One row of the three marks. `keys` = the stored key ids of this item; `disabled` = a read-only viewer. */
export function marksRowHtml({ unitKey, keys = [], lang = "en", disabled = false, heading = "", busy = false, names = null, ariaLabel = "", levels = false } = {}) {
  // MSA · QR J135: `names` ({ keyId: label }) renames buttons for ONE surface (the Word card says Learn / Learned); the saved key ids never change.
  // J183: `levels: true` shows the eight LEVELS OF UNDERSTANDING (the Āyah card first; the Word card, hadith cards and the Wheel follow), an old
  // `done` reading as Easy; without it the row is the three marks, exactly as before.
  const on = levels ? levelsIn(keys) : marksIn(keys);
  const buttons = (levels ? LEVEL_IDS : MARK_IDS).map((id) => `<button type="button" class="mk-btn mk-${id}" data-mark-key="${id}" aria-pressed="${on.includes(id)}"${disabled || busy ? " disabled" : ""}>${esc(names?.[id] ?? keyName(id, lang))}</button>`).join("");
  return `<div class="marks-row" data-marks-row data-marks-unit="${esc(unitKey)}" role="group" aria-label="${esc(ariaLabel || heading || t("Marks"))}">`
    + `${heading ? `<span class="marks-row-label">${esc(heading)}</span>` : ""}<span class="marks-row-buttons">${buttons}</span></div>`;
}

/** Delegated wiring: `onToggle(unitKey, keyId, turnOn)` on a tap of an enabled mark button inside `root`. */
export function wireMarksRow(root, onToggle) {
  root?.querySelectorAll?.("[data-marks-row]").forEach((row) => {
    row.addEventListener("click", (e) => {
      const b = e.target.closest?.("[data-mark-key]");
      if (!b || b.disabled) return;
      e.stopPropagation();
      onToggle?.(row.dataset.marksUnit, b.dataset.markKey, b.getAttribute("aria-pressed") !== "true");
    });
  });
}

/**
 * The pieces of one view of the wheel, in reading order.
 *   ayat        every āyah of the sūrah:            { key, label, group, go: {kind:"ayah", ayah} }
 *   ayah-words  the words of one āyah:              { key, label, group, go: {kind:"word", ayah, position} }
 *   all-words   the words of every āyah (grouped):  same, group = the āyah number
 * `surahData` is the page's loaded sūrah ({ surahNumber, ayahs:[{ ayah, words:[{ position, arabic }] }] }).
 */
export function wheelPieces(view, surahData, ayahNum) {
  const s = surahData?.surahNumber;
  const ayahs = surahData?.ayahs ?? [];
  if (!s) return [];
  if (view === "ayat") return ayahs.map((a) => ({ key: buildUnitKey.ayah(s, a.ayah), label: String(a.ayah), group: a.ayah, go: { kind: "ayah", ayah: a.ayah } }));
  const wordsOf = (a) => (a.words ?? []).map((w) => ({ key: buildUnitKey.qword(s, a.ayah, w.position), label: w.arabic ?? String(w.position), group: a.ayah, go: { kind: "word", ayah: a.ayah, position: w.position } }));
  if (view === "ayah-words") { const a = ayahs.find((x) => x.ayah === ayahNum); return a ? wordsOf(a) : []; }
  if (view === "all-words") return ayahs.flatMap(wordsOf);
  return [];
}

function arc(cx, cy, r0, r1, a0, a1) {
  const p = (r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  const big = a1 - a0 > Math.PI ? 1 : 0;
  const f = (n) => n.toFixed(2);
  const [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
  return `M${f(x0)} ${f(y0)}A${r1} ${r1} 0 ${big} 1 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${r0} ${r0} 0 ${big} 0 ${f(x3)} ${f(y3)}Z`;
}

/** Counts of each LEVEL across the pieces: { easy, "little-hard", hard, practice, ... } (J183 step 3: an old `done` counts as easy). */
export function countMarks(pieces, entries, levels = true) {
  // The Owner (26 Dec 2026): the eight levels are only for the Ayah card and the Hadith card; a WORD keeps the three old marks.
  const ids = levels ? LEVEL_IDS : MARK_IDS, read = levels ? levelsIn : marksIn;
  const c = Object.fromEntries(ids.map((id) => [id, 0]));
  for (const p of pieces) for (const m of read(entries?.[p.key])) c[m]++;
  return c;
}

/**
 * The wheel as one SVG string. `entries` = the reader's map of unit key to key ids. A single full-circle piece
 * (a sūrah of one āyah, an āyah of one word) is drawn as two halves so the arc is never degenerate.
 * Each piece is `<g class="mk-piece" data-mk-go="<index>" role="button" tabindex="0" aria-label="…">`.
 */
export function marksWheelHtml(pieces, entries, { lang = "en", centreTop = "", centreSub = "", effort = null, title = "", levels = true, known = null, here = "" } = {}) {
  const S = 360, c = S / 2, n = pieces.length;
  if (!n) return `<p class="mk-wheel-empty" data-mk-wheel-empty>${esc(t("Nothing to show here yet."))}</p>`;
  const gap = n > 200 ? 0 : Math.min(0.012, 0.6 / n);
  // J183 step 3 (the Owner, 26 Dec 2026): eight bands, outer to inner in the order of the levels (Easy outermost). The old `done` band is the Easy band.
  // A word view (levels = false) keeps the three bands it always had: outer Difficult, middle Need practice, inner Done.
  const bands = levels ? LEVEL_IDS.map((id, i) => [id, 176 - i * 8.5 - 7.2, 176 - i * 8.5]) : [["hard", 150, 174], ["practice", 126, 148], ["done", 104, 124]];
  const innerId = levels ? "easy" : "done", read = levels ? levelsIn : marksIn, inR = levels ? 108 : 104, outR = levels ? 178 : 176;
  const pathsFor = (a0, a1, r0, r1) => (a1 - a0 > Math.PI * 1.99
    ? [arc(c, c, r0, r1, 0, Math.PI), arc(c, c, r0, r1, Math.PI, 2 * Math.PI - 0.0001)]
    : [arc(c, c, r0, r1, a0, a1)]);
  let lastGroup = null;
  const segs = pieces.map((p, i) => {
    const a0 = (i / n) * 2 * Math.PI + gap, a1 = ((i + 1) / n) * 2 * Math.PI - gap;
    const have = read(entries?.[p.key]);
    const names = have.map((m) => keyName(m, lang)).join(", ");
    const effName = effort?.[p.key] === "known" ? "Already Known" : effort?.[p.key] === "little" ? "Little Hard" : effort?.[p.key] === "very" ? "Very Hard" : "";
    // The Owner, 26 Dec 2026 ("'How You already Knew this Word' should show in wheel under the 'Know Your Status'"): `known` = the reader's map of
    // word key -> the titles of the groups the word is known through (the Word card's How You Already Knew this Word). A word in one lights a gold
    // ring just inside the three bands, and its name says which groups.
    const knew = !levels && Array.isArray(known?.[p.key]) && known[p.key].length ? known[p.key] : null;
    const knewName = knew ? `${knewTitle(lang)}: ${knew.join(", ")}` : "";
    const label = `${p.label}${names || effName || knewName ? ` · ${[names, effName, knewName].filter(Boolean).join(", ")}` : ""}`;
    // MSA · QR J136: a word whose stored effort is "known" or "very" lights the INNER band in its own colour (blue / purple);
    // Learned Easy is the `done` key and keeps the green it always had. `effort` is the reader's map of unit key -> word.
    const eff = effort?.[p.key] === "known" || effort?.[p.key] === "little" || effort?.[p.key] === "very" ? effort[p.key] : null;
    const paths = bands.map(([id, r0, r1]) => pathsFor(a0, a1, r0, r1).map((d) => `<path d="${d}" class="mk-band mk-band-${id}${have.includes(id) || (id === innerId && eff) ? " on" : ""}${id === innerId && eff ? ` mk-eff-${eff}` : ""}"/>`).join("")).join("");
    const knewRing = known && !levels ? pathsFor(a0, a1, 94, 100).map((d) => `<path d="${d}" class="mk-knew${knew ? " on" : ""}"/>`).join("") : "";
    const tick = p.group !== lastGroup && lastGroup !== null && n > 1 ? `<path d="${arc(c, c, inR, outR, a0 - 0.003, a0 + 0.003)}" class="mk-tick"/>` : "";
    lastGroup = p.group;
    return `<g class="mk-piece${here && p.key === here ? " mk-here" : ""}" data-mk-go="${i}" data-mk-key="${esc(p.key)}" data-mk-marks="${esc(have.join(" "))}" role="button" tabindex="0" aria-label="${esc(label)}"${knew ? " data-mk-knew" : ""}><title>${esc(label)}</title>${paths}${knewRing}${tick}${here && p.key === here ? pathsFor(a0, a1, inR, outR).map((d) => `<path d="${d}" class="mk-here-edge"/>`).join("") : ""}</g>`;
  }).join("");
  const cnt = countMarks(pieces, entries, levels);
  // The names of the eight counts are in the legend (marksLegendHtml, which also prints the counts).
  const line = (y, id, text) => `<text x="${c}" y="${y}" text-anchor="middle" class="mk-count mk-count-${id}" font-size="13">${esc(text)}</text>`;
  const centre = !levels ? (centreTop ? `<text x="${c}" y="${c - 34}" text-anchor="middle" class="mk-centre-top" font-size="22">${esc(centreTop)}</text>` : "")
    + (centreSub ? `<text x="${c}" y="${c - 12}" text-anchor="middle" class="mk-centre-sub" font-size="13">${esc(centreSub)}</text>` : "")
    + line(c + 8, "hard", `${keyName("hard", lang)} ${num(cnt.hard)}`)
    + line(c + 26, "practice", `${keyName("practice", lang)} ${num(cnt.practice)}`)
    + line(c + 44, "done", `${keyName("done", lang)} ${num(cnt.done)}`)
    + `<text x="${c}" y="${c + 62}" text-anchor="middle" class="mk-count-total" font-size="11">/ ${num(n)}</text>`
    : (centreTop ? `<text x="${c}" y="${c - 44}" text-anchor="middle" class="mk-centre-top" font-size="22">${esc(centreTop)}</text>` : "")
    + (centreSub ? `<text x="${c}" y="${c - 24}" text-anchor="middle" class="mk-centre-sub" font-size="13">${esc(centreSub)}</text>` : "")
    + `<text x="${c}" y="${c - 6}" text-anchor="middle" class="mk-count-total" font-size="12">/ ${num(n)}</text>`
    // The eight counts: two rows of four coloured numbers in the band colours (names are in the legend and in each number's title).
    + LEVEL_IDS.map((id, i) => `<text x="${c + ((i % 4) - 1.5) * 38}" y="${c + 22 + Math.floor(i / 4) * 20}" text-anchor="middle" class="mk-num mk-num-${id}" font-size="15"><title>${esc(keyName(id, lang))}</title>${esc(num(cnt[id]))}</text>`).join("");
  return `${title ? `<p class="mk-wheel-title" data-mk-wheel-title>${esc(title)}</p>` : ""}<svg class="mk-wheel" data-mk-wheel viewBox="0 0 ${S} ${S}" role="group" aria-label="${esc(t("Marks wheel"))}">${segs}${centre}</svg>`;
}

/** Wire the pieces of a rendered wheel: `onGo(piece)` on a tap, Enter or Space. */
export function wireMarksWheel(root, pieces, onGo) {
  root?.querySelectorAll?.("[data-mk-go]").forEach((g) => {
    const go = () => { const p = pieces[Number(g.dataset.mkGo)]; if (p) onGo?.(p); };
    g.addEventListener("click", go);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });
}

/** The Owner's title for the Word card's group (26 Dec 2026); Bangla drafted, the Owner: "Go ahead with your translation for now". */
const KNEW_TITLE = Object.freeze({ en: "How You Already Knew this Word", bn: "এই শব্দটি আপনি কীভাবে আগে থেকেই জানতেন" });
// J195: the Owner's own words for this title when he has written some (titles.js).
const knewTitle = (lang) => titleText("known.how", KNEW_TITLE[lang === "bn" ? "bn" : "en"], lang);
/** How many pieces of a word view are known through a group (the gold ring). */
export function countKnew(pieces, known) { return known ? pieces.filter((p) => Array.isArray(known[p.key]) && known[p.key].length).length : 0; }

/** The legend under the wheel (colour swatches with the mark names). `knewCount` (a word view): the gold ring's item with its count. */
export function marksLegendHtml(lang = "en", counts = null, levels = true, knewCount = null) {
  // MSA · QR J136: the word views also show Already Known (blue) and Very Hard (purple) on the inner band.
  const extra = [["known", lang === "bn" ? "আগে থেকেই জানা" : "Already Known"], ["little", lang === "bn" ? "একটু কঠিন" : "Little Hard"], ["very", lang === "bn" ? "খুব কঠিন" : "Very Hard"]]
    .map(([id, name]) => `<span class="mk-legend-item mk-legend-eff"><i class="mk-swatch mk-swatch-eff-${id}"></i>${esc(name)}</span>`).join("")
    + (knewCount != null && !levels ? `<span class="mk-legend-item mk-legend-knew" data-mk-legend-knew><i class="mk-swatch mk-swatch-knew"></i>${esc(knewTitle(lang))} ${esc(num(knewCount))}</span>` : "");
  return `<p class="mk-legend" data-mk-legend>${(levels ? LEVEL_IDS : MARK_IDS).map((id) => `<span class="mk-legend-item mk-count-${id}" data-mk-level="${id}"><i class="mk-swatch mk-swatch-${id}"></i>${esc(keyName(id, lang))}${counts ? ` ${esc(num(counts[id] ?? 0))}` : ""}</span>`).join("")}${extra}</p>`;
}

/** CSS for everything above, in the page's own colours; one place, appended once by the page. */
export const MARKS_CSS = `
.marks-row { display:flex; flex-wrap:wrap; align-items:center; gap:.4rem .6rem; margin:.4rem 0; }
.marks-row { --mk-label:#c9d3ea; --mk-hard:#f89480; --mk-practice:#e5b04a; --mk-done:#58c08c; --mk-on:#0e1630;
  --mk-easy:#58c08c; --mk-little-hard:#cfc85a; --mk-not-understood:#c9a2f2; --mk-reconcile:#86b6f2; --mk-clarify:#62d3d3; --mk-questions:#f293c4; }
[data-card-look="light"] .marks-row { --mk-label:#46536b; --mk-hard:#b3321d; --mk-practice:#7a5410; --mk-done:#1b6f45; --mk-on:#ffffff;
  --mk-easy:#1b6f45; --mk-little-hard:#6b6a0a; --mk-not-understood:#6b2fa0; --mk-reconcile:#1f5a9a; --mk-clarify:#0f6b6b; --mk-questions:#a3245f; }
.marks-row-label { font-size:.82rem; color:var(--mk-label); }
.marks-row-buttons { display:flex; flex-wrap:wrap; gap:.4rem; }
.mk-btn { min-height:40px; padding:.3rem .8rem; border-radius:999px; border:1.5px solid currentColor; background:transparent; font:inherit; font-size:.9rem; cursor:pointer; }
.mk-btn:disabled { opacity:.55; cursor:default; }
/* MSA · QR J136 (Architect 94L, 10 Nov 2026): the marks-row text met only 2.6-4.3:1 (global-approach-card-browser, 8 fails). One palette per card look,
   every text colour 4.5:1 or better on its own card (a palette belongs to a SURFACE): light tones on the Night card, deep tones on the Light card. */
.marks-row .mk-hard { color:var(--mk-hard); } .marks-row .mk-practice { color:var(--mk-practice); } .marks-row .mk-done { color:var(--mk-done); }
.marks-row .mk-hard[aria-pressed="true"] { background:var(--mk-hard); color:var(--mk-on); border-color:var(--mk-hard); }
.marks-row .mk-practice[aria-pressed="true"] { background:var(--mk-practice); color:var(--mk-on); border-color:var(--mk-practice); }
.marks-row .mk-done[aria-pressed="true"] { background:var(--mk-done); color:var(--mk-on); border-color:var(--mk-done); }
.marks-row .mk-easy { color:var(--mk-easy); } .marks-row .mk-easy[aria-pressed="true"] { background:var(--mk-easy); color:var(--mk-on); border-color:var(--mk-easy); }
.marks-row .mk-little-hard { color:var(--mk-little-hard); } .marks-row .mk-little-hard[aria-pressed="true"] { background:var(--mk-little-hard); color:var(--mk-on); border-color:var(--mk-little-hard); }
.marks-row .mk-not-understood { color:var(--mk-not-understood); } .marks-row .mk-not-understood[aria-pressed="true"] { background:var(--mk-not-understood); color:var(--mk-on); border-color:var(--mk-not-understood); }
.marks-row .mk-reconcile { color:var(--mk-reconcile); } .marks-row .mk-reconcile[aria-pressed="true"] { background:var(--mk-reconcile); color:var(--mk-on); border-color:var(--mk-reconcile); }
.marks-row .mk-clarify { color:var(--mk-clarify); } .marks-row .mk-clarify[aria-pressed="true"] { background:var(--mk-clarify); color:var(--mk-on); border-color:var(--mk-clarify); }
.marks-row .mk-questions { color:var(--mk-questions); } .marks-row .mk-questions[aria-pressed="true"] { background:var(--mk-questions); color:var(--mk-on); border-color:var(--mk-questions); }
.mk-wheel-wrap { width:100%; flex:1 1 100%; min-width:0; }
.mk-wheel-for { display:block; width:100%; box-sizing:border-box; margin:.25rem 0 .1rem; text-align:center; overflow-wrap:anywhere; }
.mk-wheel { width:100%; max-width:420px; height:auto; display:block; margin:0 auto; }
.mk-piece { cursor:pointer; outline:none; } .mk-piece:focus-visible .mk-band { stroke:#fff; stroke-width:1.5; }
.mk-band { fill:rgba(143,160,194,.22); } .mk-band-hard.on { fill:#c8553d; } .mk-band-practice.on { fill:#d99a2b; } .mk-band-easy.on { fill:#2e8b57; }
.mk-band-little-hard.on { fill:#b8b13a; } .mk-band-not-understood.on { fill:#9a6fd0; } .mk-band-reconcile.on { fill:#4f8fd6; } .mk-band-clarify.on { fill:#2fb3b3; } .mk-band-questions.on { fill:#d0629f; }
.mk-num-easy { fill:#5cc58a; } .mk-num-little-hard { fill:#d6cf5a; } .mk-num-hard { fill:#e0806b; } .mk-num-practice { fill:#e3b04b; } .mk-num-not-understood { fill:#b794e6; } .mk-num-reconcile { fill:#7fb0ee; } .mk-num-clarify { fill:#5fd0d0; } .mk-num-questions { fill:#ee8fc0; }
.mk-wheel-title { text-align:center; font-weight:700; margin:.2rem 0 .3rem; }
.mk-band.mk-eff-known.on { fill:#2f6fb3; } .mk-band.mk-eff-little.on { fill:#8a8a1c; } .mk-band.mk-eff-very.on { fill:#6b3aa6; }
.mk-tick { fill:#0e1630; }
.mk-here-edge { fill:none; stroke:#ffffff; stroke-width:3.5; pointer-events:none; } /* J199: the word or āyah whose card is open beside the wheel */
.mk-knew { fill:rgba(143,160,194,.22); } .mk-knew.on { fill:#c9a24b; } .mk-piece:focus-visible .mk-knew { stroke:#fff; stroke-width:1.5; } .mk-swatch-knew { background:#c9a24b; } /* the Owner, 26 Dec 2026: How You Already Knew this Word, the card's gold; its own class, not .mk-band (ABR: the three bands stay three) */
.mk-centre-top { fill:#e8ecf7; font-family:"Amiri Quran","Amiri",serif; } .mk-centre-sub, .mk-count-total { fill:#8fa0c2; }
.mk-count-hard { fill:#e0806b; } .mk-count-practice { fill:#e3b04b; } .mk-count-done { fill:#5cc58a; }
.wheel-stage-wrap.wheel-veiled.wheel-marks #wheelContainer svg { filter:none; }
.mk-view-switch .wheel-look-btn { font-size:.74rem; padding:.2rem .55rem; min-height:36px; }
.mk-view-switch { display:flex; flex-wrap:wrap; gap:.3rem; justify-content:center; margin:.4rem 0; }
.mk-legend { display:flex; flex-wrap:wrap; gap:.3rem .9rem; justify-content:center; font-size:.85rem; margin:.4rem 0; }
.mk-swatch { display:inline-block; width:.8rem; height:.8rem; border-radius:50%; margin-inline-end:.3rem; vertical-align:-1px; }
.mk-swatch-eff-known { background:#2f6fb3; } .mk-swatch-eff-little { background:#8a8a1c; } .mk-swatch-eff-very { background:#6b3aa6; }
.mk-swatch-hard { background:#c8553d; } .mk-swatch-practice { background:#d99a2b; } .mk-swatch-done, .mk-swatch-easy { background:#2e8b57; }
.mk-swatch-little-hard { background:#b8b13a; } .mk-swatch-not-understood { background:#9a6fd0; } .mk-swatch-reconcile { background:#4f8fd6; } .mk-swatch-clarify { background:#2fb3b3; } .mk-swatch-questions { background:#d0629f; }
.mk-wheel-msg, .mk-wheel-empty { text-align:center; color:#8fa0c2; margin:1rem 0; }
`;
