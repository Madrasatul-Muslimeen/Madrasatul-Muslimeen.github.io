// Issue #348 -- the Unit Card: acting on and tracking a Ruku', Page, Hizb,
// Juz, Surah or Range from the Read view, the Owner's own question ("we can
// act on an Ayah. But how about other units?") answered with decisions 18
// and 19 (docs/governance/2026-09-27-owner-decisions.md).
//
// I2: pure renderer, HTML in/out plus callback hooks -- exactly the shape
// ayah-action-sheet.js and page-approach-card.js already use, and this file
// reuses both of theirs rather than inventing a second claim mechanism or a
// second "strip of squares": renderApproachStagePickerHtml/
// wireApproachStagePicker (the four-stage picker) and approachStatusRowHtml
// (the 30-dot Approach strip) come straight from ayah-action-sheet.js;
// renderUnitLadderHtml/wireUnitLadder come from unit-ladder.js, the same
// ladder the Ayah Card itself now carries at its own top.
//
// Mounts into the SAME overlay/mount the Ayah Card and the "This page" card
// already share (ayahActionSheetOverlayEl/ayahActionSheetMountEl in
// quranrevival.html) -- one shared ".ayah-sheet" shell, three renderers,
// mutually exclusive by construction.
//
// This file never computes a ladder, a status count or an "Inside" list
// itself -- quranrevival.html already holds the surah/ayah/juz/hizb/ruku/
// page boundary data and the in-memory records chunk, so it builds every
// one of those as plain data and hands it in here, the same split
// approachStatusesForAyah()/currentUnitInfo() already keep from the render
// functions that consume them.

import { titleText } from "./titles.js";
import { getAppLang } from "./prefs.js";
import { t, num } from "./i18n.js";
import {
  renderApproachStagePickerHtml, wireApproachStagePicker,
  approachStatusRowHtml, wireApproachSquares, actionItemHtml, ayahSectionHtml, wireCardSections,
} from "./ayah-action-sheet.js";
import { renderUnitLadderHtml, wireUnitLadder } from "./unit-ladder.js";
import { wireMarksRow as wireMarksClicks } from "./marks-ui.js";

function escapeHtml(s) {
  return (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/* PCF MSA J196 stage 3 (the Owner approved the mock-up, 27 Dec 2026): the Unit card is laid out like the Āyah card, each part a
   titled section, all closed at first, one open at a time. Which one is open is remembered per unit, across the card's redraws. */
let unitSec = { key: null, open: null };
const unitTypeTitles = { ruku: "Inside this rukuʿ", page: "Inside this page", surah: "Inside this sūrah", juz: "Inside this juz", hizb: "Inside this ḥizb", range: "Inside this range" };
const NEXT_LABELS = { ruku: "Study the next rukuʿ", page: "Study the next page", surah: "Study the next sūrah", juz: "Study the next juz", hizb: "Study the next ḥizb", range: "Study the next range" };

function sectionHtml(id, icon, title, body, opts = {}) {
  return `<div class="ayah-status-block ayah-sec-group">${ayahSectionHtml({ id, icon, title, open: unitSec.open === id, body, ...opts })}</div>`;
}

/* J196 (the Owner's approved demo): "Related and Connected" on a Page, Rukuʿ, Sūrah or range card lists the hadith quoting its
   āyāt and the āyāt the reader's own Notes and folders connect to them; a Juz or Ḥizb gives counts per sūrah, with a way to
   open each. Loaded only when the section is opened (I9). `data`: null (loading) | { error } | see the page's loadUnitRelated(). */
export function unitRelatedHtml(data) {
  const say = (text) => `<p class="ayah-status-empty">${escapeHtml(text)}</p>`;
  if (data == null) return say(t("Finding related āyāt and hadith…"));
  if (data.error) return say(t("Couldn't load related āyāt just now."));
  const head = (text) => `<p class="ayah-related-sub">${escapeHtml(text)}</p>`;
  const list = (items) => `<div class="ayah-related-list">${items.join("")}</div>`;
  const item = (attr, ref, why, extra = "") => `<button type="button" class="ayah-related-item${extra ? " ayah-hadith-item" : ""}" ${attr}>
      <span class="ayah-related-ref">${escapeHtml(ref)}</span>${extra}<span class="ayah-related-why">${escapeHtml(why)}</span></button>`;
  const credit = `<p class="ayah-related-sub" data-unit-rel-credit>${escapeHtml(t("Source: OpenITI (CC BY-NC-SA 4.0)"))}</p>`;
  const restricted = data.connected?.restricted ? say(t("Connections are shown for your own Notes.")) : "";
  if (data.surahs) {
    if (!data.surahs.length) return restricted || say(t("No related hadith or connected āyāt found."));
    return list(data.surahs.map((s) => item(`data-unit-rel-surah="${Number(s.surah)}"`, s.name,
      [s.hadith ? t("{count} hadith quote its āyāt", { count: num(s.hadith) }) : "",
        s.connected ? t("{count} connected āyāt", { count: num(s.connected) }) : "", t("Open the sūrah")].filter(Boolean).join(" · ")))) + restricted + (data.anyHadith ? credit : "");
  }
  const hadith = data.hadith.items.length
    ? head(t("Hadith that quote these āyāt")) + list(data.hadith.items.map((h, i) => item(`data-unit-rel-hadith="${i}"`, `${h.label} · ${h.ref}`, t("quotes this āyah"),
        h.firstLine ? `<span class="ayah-hadith-line" dir="rtl" lang="ar" data-i18n-skip>${escapeHtml(h.firstLine)}</span>` : "")))
      + (data.hadith.more ? head(t("and {count} more", { count: num(data.hadith.more) })) : "") + credit
    : "";
  const connected = data.connected.items?.length
    ? head(titleText("connected.ayat", t("Connected āyāt"), getAppLang())) + list(data.connected.items.map((c) => item(`data-unit-rel-jump="${Number(c.surah)}:${Number(c.ayah)}"`, c.ref, c.reason)))
    : "";
  return hadith + connected + restricted || say(t("No related hadith or connected āyāt found."));
}

/** The buttons inside "Related and Connected" (filled in after the card is drawn, like the Inside chips). */
export function wireUnitRelated(root, callbacks) {
  root.querySelectorAll("[data-unit-rel-jump]").forEach((b) => b.addEventListener("click", () => {
    const [s, a] = b.dataset.unitRelJump.split(":").map(Number);
    callbacks.onRelatedJump?.(s, a);
  }));
  root.querySelectorAll("[data-unit-rel-hadith]").forEach((b) => b.addEventListener("click", () => callbacks.onRelatedHadith?.(Number(b.dataset.unitRelHadith))));
  root.querySelectorAll("[data-unit-rel-surah]").forEach((b) => b.addEventListener("click", () => callbacks.onRelatedSurah?.(Number(b.dataset.unitRelSurah))));
}

/** "Inside this page" and its chips. The page fills it in once the records behind the colours have loaded. */
export function unitInsideBodyHtml(items) {
  return `<div class="unit-card-inside" data-unit-card-inside-block><div class="unit-card-inside-row">${items.map(insideChipHtml).join("")}</div></div>`;
}

/**
 * One tappable "Inside" chip -- a Ruku's āyāt, a Surah's Ruku's, a Juz/Hizb's
 * Surah pieces. Coloured by the chosen Approach's own status on that piece
 * (the caller passes the same STATUS_COLORS value the wheel/Ayah Card
 * already use), never a second colour scheme.
 */
function insideChipHtml(item) {
  return `<button type="button" class="unit-card-inside-chip" style="background:${item.color}" data-unit-card-inside="${escapeHtml(item.unitKey ?? "")}" data-unit-card-jump="${escapeHtml(item.jump ?? "")}">${escapeHtml(item.label)}</button>`;
}

/**
 * `markAsRead`: `{ enabled, reason }` -- enabled=true for Surah/Range/Ruku'/
 * Page (ADR-008's own EVIDENCE_UNIT_TYPES, widened by issue #349's Amendment
 * 3 to include Ruku'/Page), false with a words-said reason when a second,
 * narrower gate keeps Ruku'/Page off pending the Owner's Rules publish, and
 * false with "later" for Hizb/Juz, per the issue's own wording (Owner
 * decision 20: "Ruku' and Page: yes. Hizb and Juz: later.").
 * `aria-disabled`, never the native `disabled` attribute -- this app's own
 * standing rule (CLAUDE.md): a truly disabled control cannot explain why.
 */
function markAsReadItemHtml(markAsRead) {
  const { enabled = false, reason = "" } = markAsRead ?? {};
  return actionItemHtml({
    attr: `data-unit-card-mark-read aria-disabled="${enabled ? "false" : "true"}"`,
    icon: "✓",
    label: t("Mark as read"),
    disabled: !enabled,
    hint: enabled ? "" : reason,
  });
}

function bookmarkItemHtml(isBookmarked) {
  return actionItemHtml({
    attr: "data-unit-card-bookmark",
    icon: isBookmarked ? "★" : "🔖",
    label: isBookmarked ? t("Remove bookmark") : t("Bookmark this unit"),
  });
}

function noteItemHtml() {
  return actionItemHtml({ attr: "data-unit-card-note", icon: "📝", label: t("Note on this unit") });
}

function playItemHtml() {
  return actionItemHtml({ attr: "data-unit-card-play", icon: "▶", label: t("Play this unit") });
}

/**
 * `countsForEachAyahYes`: `true`/`false`/`null` (no Approach chosen yet) --
 * read straight from approach-coverage.js's own countsForEachAyah(), said in
 * the reader's own words directly under the stage buttons (spec: "one line
 * says whether this Approach's rule is Yes ... or No").
 */
function countsForEachAyahLineHtml(countsForEachAyahYes) {
  if (countsForEachAyahYes == null) return "";
  const text = countsForEachAyahYes
    ? t("This Approach's claims count for each āyah inside.")
    : t("This Approach's claims count for this unit as a whole.");
  return `<p class="unit-card-counts-line">${escapeHtml(text)}</p>`;
}

/**
 * `achievedLine`/`wbwLine`: already-composed strings ("Āyāt Achieved or
 * Mastered: 4 of 7", "Known 12 of 20 words", or an explanatory sentence when
 * the figure can't be shown here) -- built by the caller from
 * effectiveStatus()/the loaded surah's own word data, never recomputed here.
 */
export function renderUnitCardHtml({
  unitType, unitKey, unitLabel = "", ref = "",
  ladderHtml = "",
  approachOptionsHtml = "", selectedApproachId = null, selectedApproachStatusId = "not_started", approachSummary = null, canConfirm = false,
  countsForEachAyahYes = null,
  isBookmarked = false, bookmarkAvailable = true,
  markAsRead = { enabled: false, reason: "" },
  approachStatuses = [],
  achievedLine = "", wbwLine = "",
  insideItems = [],
  relatedHtml = "",
  // J196 stage 3: the Level of Understanding marks row ("" while the marks are not loaded or for someone else's record).
  marksHtml = "",
  fullTextHtml = "",
  canStep = false, // the Owner, 2 Dec 2026: ‹ › to the previous / next unit of the same kind, offered when the card IS the chosen Study Unit
} = {}) {
  if (unitSec.key !== unitKey) unitSec = { key: unitKey, open: null };
  const actionsHtml = [
    noteItemHtml(),
    bookmarkAvailable ? bookmarkItemHtml(isBookmarked) : "",
    playItemHtml(),
  ].join("");
  const statusSec = sectionHtml("status", "📊", titleText("approach.status", t("Status of Approach:").replace(/\s*[:：]\s*$/, ""), getAppLang()),
    `${approachStatusRowHtml(approachStatuses, unitKey)}<p class="unit-card-count-line" data-unit-card-achieved-line>${escapeHtml(achievedLine)}</p>`);
  const pickerHtml = renderApproachStagePickerHtml({ approachOptionsHtml, selectedApproachId, selectedApproachStatusId, selectId: "unitCardApproachSelect", approachSummary, canConfirm,
    sections: { open: unitSec.open, recordExtra: countsForEachAyahLineHtml(countsForEachAyahYes) + markAsReadItemHtml(markAsRead) } });
  const levelSec = marksHtml ? sectionHtml("understanding", "🧠", titleText("understanding.mark", t("Mark Your Level of Understanding"), getAppLang()), marksHtml,
    { subHtml: `<span class="st-tr">Mustawa al-Fahm</span> <span class="st-ar" lang="ar" dir="rtl">مستوى الفهم</span>` }) : "";
  const wbwSec = sectionHtml("wbw", "🔤", t("Word by Word"), `<p class="unit-card-count-line" data-unit-card-wbw-line>${escapeHtml(wbwLine)}</p>`);
  const insideSec = sectionHtml("inside", "🧩", t(unitTypeTitles[unitType] ?? "Inside this unit"),
    `<div data-unit-card-inside-body>${insideItems.length ? unitInsideBodyHtml(insideItems) : `<p class="ayah-status-empty" data-unit-card-inside-none>${escapeHtml(selectedApproachId ? t("Loading…") : t("Choose an Approach to see each part's colour."))}</p>`}</div>`);
  const relatedSec = sectionHtml("related", "🔗", titleText("related.connected", t("Related and Connected"), getAppLang()),
    `<div data-unit-card-related-body>${relatedHtml || unitRelatedHtml(null)}</div>`);
  // "Study the next page" only when the card is the chosen Study Unit -- the same rule the header's ‹ › follow.
  const nextSec = canStep ? sectionHtml("next", "➡️", t("Study Next"),
    `<button type="button" class="qm-item unit-card-next" data-unit-card-next>${escapeHtml(t(NEXT_LABELS[unitType] ?? "Study the next unit"))} ›</button>`) : "";
  // The Owner, 23 Oct 2026 ("all tabs should render same view as the Ayah in the Ayah Card view"): the same bars and
  // the same two panes as the Āyah card (ayah-action-sheet.js), so on a PC ayah-card-window.js opens it as the same
  // large window -- the unit's āyāt on the left (filled in by the page once the card is open: `fullTextHtml`), its
  // Approach, Record, actions and Status on the right. Below 900px the panes are invisible wrappers and the text pane
  // is hidden, so a phone keeps exactly the one column it had.
  return `
    <div class="ayah-sheet unit-card" data-unit-card data-unit-type="${escapeHtml(unitType)}" data-unit-key="${escapeHtml(unitKey)}" role="dialog" aria-modal="true" aria-label="${escapeHtml(unitLabel || ref)}">
      <div class="ayah-sheet-handle" aria-hidden="true"></div>
      ${ladderHtml}
      <div class="ayah-sheet-header">
        ${canStep ? `<span class="ayah-sheet-nav-pair unit-card-nav-pair"><button type="button" class="ayah-sheet-nav" data-unit-card-step="-1" aria-label="${escapeHtml(t("Previous unit"))}" title="${escapeHtml(t("Previous unit"))}">‹</button><button type="button" class="ayah-sheet-nav" data-unit-card-step="1" aria-label="${escapeHtml(t("Next unit"))}" title="${escapeHtml(t("Next unit"))}">›</button></span>` : ""}
        <button type="button" class="ayah-sheet-homeback" data-unit-card-close data-unit-card-homeback aria-label="${escapeHtml(t("Back"))}" title="${escapeHtml(t("Back"))}">←</button>
        <span class="ayah-sheet-ref">${escapeHtml(unitLabel)}${ref ? ` · ${escapeHtml(ref)}` : ""}</span>
        <button type="button" class="ayah-sheet-close" data-unit-card-close aria-label="${escapeHtml(t("Close"))}">×</button>
      </div>
      <div class="ayah-sheet-panes" data-ayah-sheet-panes>
      <section class="ayah-sheet-pane-text" data-ayah-sheet-text>
        <button type="button" class="ayah-sheet-squeezed" data-ayah-sheet-showboth data-squeezed-for="text"><span aria-hidden="true">📖</span> ${escapeHtml(titleText("full.text", t("Full text"), getAppLang()))} <span class="ayah-sheet-squeezed-hint">${escapeHtml(t("Show both halves"))}</span></button>
        <div class="ayah-sheet-pane-head"><h3 class="ayah-sheet-section-title">${escapeHtml(titleText("full.text", t("Full text"), getAppLang()))}</h3>
          <button type="button" class="ayah-sheet-pane-max" data-ayah-sheet-textfull aria-label="${escapeHtml(t("Full text across the whole card"))}" title="${escapeHtml(t("Full text across the whole card"))}">⤢</button></div>
        <div class="ayah-sheet-ft" data-unit-card-ft>${fullTextHtml || `<p class="ayah-status-empty">${escapeHtml(t("Loading…"))}</p>`}</div>
      </section>
      <div class="ayah-sheet-splitter" data-ayah-sheet-splitter role="separator" aria-orientation="vertical" tabindex="0" aria-label="${escapeHtml(t("Drag to resize the two halves"))}" title="${escapeHtml(t("Drag to resize the two halves"))}"></div>
      <div class="ayah-sheet-pane-info" data-ayah-sheet-paneinfo>
      <button type="button" class="ayah-sheet-squeezed" data-ayah-sheet-showboth data-squeezed-for="info"><span aria-hidden="true">🎯</span> ${escapeHtml(t("Status, Approach and Info"))} <span class="ayah-sheet-squeezed-hint">${escapeHtml(t("Show both halves"))}</span></button>
      <div class="ayah-sheet-status ayah-sheet-status-top" data-unit-card-status data-ayah-sheet-status-top>${statusSec}</div>
      <div class="ayah-sheet-body">
        ${pickerHtml}
        ${actionsHtml}
      </div>
      <div class="ayah-sheet-status ayah-sheet-info" data-unit-card-info>${levelSec}${wbwSec}${insideSec}${relatedSec}${nextSec}</div>
      </div>
      </div>
    </div>`;
}

/**
 * The left pane of the unit card as a window: every āyah of the unit, its Arabic and (in one remembered
 * "Translations" section per āyah, the same `data-ayah-ft-sec="tr"` as the Āyah card) its English and Bangla.
 * `ayahs`: [{ surah, ayah, arabic, en, bn }] in order; null: could not be loaded (said in words).
 */
export function unitFullTextHtml(ayahs) {
  if (!ayahs) return `<p class="ayah-status-empty">${escapeHtml(t("Couldn't load this unit's text just now."))}</p>`;
  const tr = (text, lang, label) => text ? `<div class="ayah-ft-tr"><span class="ayah-ft-label">${escapeHtml(label)}</span><p lang="${lang}">${escapeHtml(text)}</p></div>` : "";
  return ayahs.map((a) => {
    const trs = tr(a.en, "en", t("English")) + tr(a.bn, "bn", t("Bangla"));
    return `<div class="unit-ft-ayah" data-unit-ft-ayah="${escapeHtml(`${a.surah}:${a.ayah}`)}">
        <span class="unit-ft-ref">${escapeHtml(`${num(a.surah)}:${num(a.ayah)}`)}</span>
        <p class="ayah-ft-ar" dir="rtl" lang="ar" data-i18n-skip>${escapeHtml(a.arabic ?? "")}</p>
        ${trs ? `<details class="ayah-ft-sec" data-ayah-ft-sec="tr" open><summary>${escapeHtml(t("Translations"))}</summary>${trs}</details>` : ""}
      </div>`;
  }).join("");
}

/**
 * `callbacks`: onClose(), onRung(unitKey) (ladder), onApproachPicked(approachId),
 * onStageChoice(approachId, statusId), onNote(unitKey), onBookmark(unitKey),
 * onPlay(unitKey), onMarkAsRead(unitKey), onInsideJump(item), onRelatedOpen(), onRelatedJump(surah, ayah),
 * onRelatedHadith(i), onRelatedSurah(surah).
 * Same fire-closes-first shape as attachAyahActionSheetHandlers() for every
 * action except the stage picker and the ladder, which redraw the card in
 * place instead of closing it (issue #325's own precedent).
 */
export function attachUnitCardHandlers(container, callbacks = {}) {
  const card = container.querySelector("[data-unit-card]");
  if (!card) return;
  const unitKey = card.dataset.unitKey;
  const fire = (fn) => { callbacks.onClose?.(); fn?.(unitKey); };
  const fireUnlessDisabled = (btn, fn) => {
    if (!btn) return;
    btn.addEventListener("click", () => {
      // A disabled press still answers in words (issue #348: "a press says in
      // words that recording ... is coming"), without closing the card.
      if (btn.getAttribute("aria-disabled") === "true") { callbacks.onMarkAsReadRefused?.(); return; }
      fire(fn);
    });
  };
  // The Owner, 2 Nov 2026 (a screenshot: "the corner's cross button doesn't work"): querySelector wired only the FIRST close
  // button (← Back), so the corner × never closed the Unit card. Every close button is wired.
  card.querySelectorAll("[data-unit-card-close]").forEach((b) => b.addEventListener("click", () => callbacks.onClose?.()));
  card.querySelectorAll("[data-unit-card-step]").forEach((b) => b.addEventListener("click", () => callbacks.onStep?.(Number(b.dataset.unitCardStep))));
  wireApproachSquares(card, { onAgain: (approachId) => callbacks.onAgain?.(unitKey, approachId) });
  wireUnitLadder(card, (rungUnitKey) => callbacks.onRung?.(rungUnitKey));
  const openSection = wireCardSections(card, () => unitSec.open, (id) => { unitSec.open = id; if (id === "related") callbacks.onRelatedOpen?.(); });
  wireUnitRelated(card, callbacks);
  if (unitSec.open === "related") callbacks.onRelatedOpen?.();
  wireMarksClicks(card, callbacks.onMark);
  card.querySelector("[data-unit-card-next]")?.addEventListener("click", () => callbacks.onStep?.(1));
  wireApproachStagePicker(card, {
    // Choosing an Approach is step one; Record Your Progress (step two) opens next, as on the Āyah card.
    onApproachPicked: (approachId) => { openSection("record"); callbacks.onApproachPicked?.(approachId); },
    onStageChoice: (approachId, statusId) => callbacks.onStageChoice?.(approachId, statusId),
  });
  card.querySelector("[data-unit-card-note]")?.addEventListener("click", () => (callbacks.staysOpen?.() ? callbacks.onNote?.(unitKey) : fire(callbacks.onNote))); // J199: on a PC the Note opens in block 3 and the card stays
  card.querySelector("[data-unit-card-bookmark]")?.addEventListener("click", () => fire(callbacks.onBookmark));
  card.querySelector("[data-unit-card-play]")?.addEventListener("click", () => fire(callbacks.onPlay));
  fireUnlessDisabled(card.querySelector("[data-unit-card-mark-read]"), callbacks.onMarkAsRead);
  wireUnitInsideChips(card, callbacks);
}

/** The "Inside" chips (they are filled in after the card is drawn, so this is also called then). */
export function wireUnitInsideChips(root, callbacks) {
  root.querySelectorAll("[data-unit-card-inside-block] .unit-card-inside-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      callbacks.onClose?.();
      callbacks.onInsideJump?.({ unitKey: chip.dataset.unitCardInside || null, jump: chip.dataset.unitCardJump || null });
    });
  });
}
