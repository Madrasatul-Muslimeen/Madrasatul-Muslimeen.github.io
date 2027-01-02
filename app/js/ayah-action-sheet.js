// Issue #286 -- "This āyah" action sheet: two ways in (tap the Mushaf
// page's own ayah-end marker, or the Word Card's "This āyah ⋯" button),
// one shared component out. I2: pure renderer, HTML in/out plus callback
// hooks, exactly like ayah-note-renderer.js's own renderQuickMenu.
//
// Every action reuses a function quranrevival.html already has --
// toggleAyahBookmark, openNoteView, openAsmaXAttachPopover, the QCR
// membership drawer, quickPlayAyah, buildAyahText/copyToClipboard/
// shareText -- this file never talks to Firebase, records or the Note
// Foundation itself. This module only decides WHAT the sheet offers and
// wires a click to a callback; the caller decides what each callback does.
//
// "File in folder(s)…" is the one new action (spec item 3); its own picker
// lives in ayah-folder-filing-renderer.js, and the create/retire calls it
// leads to are the existing Note Foundation / Mapping My Journey functions
// -- nothing here knows about Firestore.
//
// Presented as a bottom sheet at phone widths and a popover beside the
// āyah on a wide screen; the CSS in quranrevival.html decides which, this
// file only marks up the content once, the same split every other overlay
// in that page already uses (the Asma attach popover, the QCR drawer).
//
// Issue #295 -- "Ayah Card (part 1)": this "This āyah" sheet IS the Ayah
// Card's Actions part (A). This round grows it with two more actions (Take
// an Approach, Make a poster) and a whole new Status part (B) -- Approach
// colours, Word by Word, Hifz -- plus an empty, translated stub for the
// Info part (C), which waits on an Owner decision (a later round). Every
// new action still fires through the same fire()/fireUnlessDisabled() shape
// below; nothing about the two existing entry points changes.

import { t, num } from "./i18n.js";
import { getAppLang } from "./prefs.js";
import { titleText } from "./titles.js";
import { statusLabel } from "./unit-keys.js";
import { wireUnitLadder } from "./unit-ladder.js";
import { sectionTitleHtml, iconHeadingHtml } from "./title-line.js";
import { STATUS_COLORS } from "./mastery-wheel.js";
import { isStumblePublic, hasStumbleLesson, stumbleLessonHref } from "./stumble-gate.js";

function escapeHtml(s) {
  return (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function actionItemHtml({ attr, icon, label, disabled = false, hint = "" }) {
  return `
        <button type="button" class="qm-item ayah-sheet-item${disabled ? " is-disabled" : ""}" aria-disabled="${disabled ? "true" : "false"}" ${attr}>${icon} ${escapeHtml(label)}</button>
        ${hint ? `<p class="ayah-sheet-hint">${escapeHtml(hint)}</p>` : ""}`;
}

// Issue #325 -- all four stages, not a one-shot "choosing claims Learning".
// The Owner's own decision (docs/governance/2026-09-27-owner-decisions.md,
// #5: "Keep all 4 stage"). Mastered sits off this row on purpose -- it is
// never a status a person CLAIMS, only one confirmEntry() (the data layer's
// own confirm step, elsewhere entirely) can reach, same as the wheel's own
// ramp treats it.
export const APPROACH_STAGE_IDS = Object.freeze(["not_started", "learning", "practising", "achieved"]);

// Owner, 1 Oct 2026 (a photo of the Read view's Track panel): "Record has N/A
// tab missing. Fix. Also 'Mastered' should appear for the user, the note about
// Mastered availability criteria should only appear to a student account."
// So Not Applicable always shows (I7: it is excluded from totals, never
// counted as zero), and Mastered shows to anyone whose own claim is not
// waiting on a teacher -- owner, prime, teacher, guardian, or a self-learner
// with no student role. A student sees the four stages, N/A and the
// "confirmed by a teacher" note instead. claimStatus() already accepts all
// six statuses and decides confirmation itself, so this is markup only.
export function approachStageIdsFor(canConfirm) {
  return canConfirm
    ? [...APPROACH_STAGE_IDS, "mastered", "not_applicable"]
    : [...APPROACH_STAGE_IDS, "not_applicable"];
}

// Owner, 2 Oct 2026 (a photo of Record Your Progress with Learning pressed in
// gold): "Make the color of selected progress as the color of legend in
// wheel." The pressed button takes its stage's colour from STATUS_COLORS --
// the same table the wheel and its legend paint from, so the two cannot drift
// -- with the text colour that reads on it (measured: white on Not started
// 10.5:1, Learning 5.0:1, N/A; dark on Practising 7.4:1, Achieved 4.7:1,
// Mastered 6.4:1). N/A uses the legend's own stripe.
const STAGE_TEXT_DARK = new Set(["practising", "achieved", "mastered"]);
const NA_STRIPE = "repeating-linear-gradient(45deg,#1b2338 0 3px,rgba(201,162,75,0.55) 3px 4px)";
export function stageColourStyle(id) {
  const bg = id === "not_applicable" ? NA_STRIPE : STATUS_COLORS[id];
  if (!bg) return "";
  const edge = id === "not_applicable" ? "#C9A24B" : STATUS_COLORS[id];
  return `--stage-bg:${bg};--stage-edge:${edge};--stage-fg:${STAGE_TEXT_DARK.has(id) ? "#111827" : "#ffffff"}`;
}

function approachStageButtonsHtml(currentStatusId, disabled = false, canConfirm = false) {
  const buttons = approachStageIdsFor(canConfirm)
    .map((id) => `<button type="button" class="approach-stage-btn" data-approach-stage-btn="${id}" aria-pressed="${!disabled && id === currentStatusId}" style="${stageColourStyle(id)}"${disabled ? " disabled" : ""}>${escapeHtml(statusLabel(id))}</button>`)
    .join("");
  return `<div class="approach-stage-row" role="group" aria-label="${escapeHtml(t("Status"))}">${buttons}</div>`;
}

/** Marks the one <option> whose value is `selectedId` as selected, without asking the caller's buildTrackableOptionsHtml() to know anything about this file's own selection state (I2 -- one source of truth for what Approaches exist, this file only marks which one is picked). A value that isn't present (an archived Approach, a stale id) is left unmarked rather than thrown on. */
function withSelectedOption(optionsHtml, selectedId) {
  if (!selectedId) return optionsHtml;
  // Matches the option however many attributes follow its value (3 Oct 2026:
  // each option now also carries data-approach-status for the coloured list).
  const marker = `<option value="${selectedId}"`;
  let idx = optionsHtml.indexOf(marker);
  while (idx !== -1 && !/[\s>]/.test(optionsHtml[idx + marker.length] ?? "")) idx = optionsHtml.indexOf(marker, idx + 1);
  if (idx === -1) return optionsHtml;
  const at = idx + marker.length;
  return optionsHtml.slice(0, at) + " selected" + optionsHtml.slice(at);
}

/**
 * QR A3 -- one titled section of the Āyah card: a header row (icon, title, a short note of what is chosen, an on/off switch
 * drawn on the right) over a body that is hidden while the section is closed. The title is a real button (aria-expanded);
 * a tap anywhere on the row toggles it, except on the 👥 picker that mountClaimForPicker() puts beside the Record title
 * (`recordAnchor` marks that title as its anchor, data-gac-record-title, exactly as the old title was).
 */
export function ayahSectionHtml({ id, icon, title, open = false, sub = "", subHtml = "", body = "", recordAnchor = false }) {
  const bodyId = `ayahSec-${id}`;
  return `<section class="ayah-sec${open ? " is-open" : ""}" data-ayah-sec="${id}">
            <div class="ayah-sec-head" data-ayah-sec-head="${id}">
              <button type="button" class="ayah-sec-toggle" data-ayah-sec-toggle="${id}" aria-expanded="${open ? "true" : "false"}" aria-controls="${bodyId}"${recordAnchor ? " data-gac-record-title" : ""}><span class="ayah-sec-icon" aria-hidden="true">${icon}</span><span class="ayah-sec-title">${escapeHtml(title)}</span>${subHtml ? `<span class="ayah-sec-sub st-side" data-ayah-sec-sub data-i18n-skip>${subHtml}</span>` : sub ? `<span class="ayah-sec-sub" data-ayah-sec-sub>${escapeHtml(sub)}</span>` : ""}</button>
              <span class="ayah-sec-switch" aria-hidden="true"><span></span></span>
            </div>
            <div class="ayah-sec-body" id="${bodyId}" data-ayah-sec-body="${id}"${open ? "" : " hidden"}>${body}</div>
          </section>`;
}

/**
 * "Take an Approach" (issue #295), grown into the full four-stage picker
 * (issue #325) -- `approachOptionsHtml` is whatever <option>/<optgroup>
 * markup the caller's own buildTrackableOptionsHtml() already builds for the
 * canonical Approach picker (this tenant's active Approaches, section order,
 * reader's language) -- I2 reuse, not a second source of truth for what
 * Approaches exist. Choosing an Approach no longer claims anything by
 * itself (the old one-shot "choosing claims Learning" -- spec: "Replace the
 * old one-shot Learning behaviour"); it only reveals the four stage buttons
 * below it, one of them already pressed for whatever this unit's current
 * claim is. Pressing a stage button is the only thing that writes. Never
 * gated on isSelf -- claiming an Approach follows the broader
 * canRecordFor() rule (a teacher/guardian may claim for whoever is
 * currently selected on the page, D10), and the caller only ever opens this
 * card for a person already legitimate to record for.
 *
 * Exported (and `selectId` made overridable) so the Mushaf "This page" card
 * (issue #325 point 2, page-approach-card.js) can reuse the identical
 * picker+stage-row markup and wiring for its OWN, separate unit key --
 * one claim mechanism, two entry points, never a second one invented for
 * the page card.
 */
export function renderApproachStagePickerHtml({
  approachOptionsHtml = "", selectedApproachId = null, selectedApproachStatusId = "not_started",
  selectId = "ayahSheetApproachSelect", approachSummary = null, canConfirm = false,
  // QR A3 (the Owner, via the Architect, 12 Dec 2026): the Āyah card gives each part its own titled on/off section, all
  // closed at first, one open at a time. `sections` = { open } turns that on (the Āyah card and, J196 stage 3, the Unit card);
  // the Page card passes nothing and keeps today's open layout. `recordExtra` is markup added under the stages.
  sections = null,
} = {}) {
  // Issue #370 (Global Approach Card): "Mastered is confirmed by a teacher"
  // under the four stages -- the fifth stage is never a button here.
  // Owner, 30 Sep 2026 (decision 39, a photo of the Page card with the gap
  // above the stage buttons marked): "As approach has the title. Give the
  // title to record as well above the progress Tabs: (Icon) 'Record Your
  // Progress'. Make it look elegant. Keep proper space." Same face as the
  // 🎯 Take an Approach title above it, with its own breathing room.
  // Owner, 1 Oct 2026 (a photo of the Ayah Card with the place under the
  // pull-down marked): "'Record Your Progress' (earlier known as Track) is
  // missing in Ayah Card, should be here." It was rendered only AFTER an
  // Approach was chosen, so a card opened with none chosen had no Record step
  // at all. The title and the four stages now always show; with no Approach
  // chosen the stages are disabled and a line says what to do first. Nothing
  // is written until an Approach is chosen and a stage is pressed (the click
  // handler below still refuses an empty select).
  const recordTitleHtml = `<p class="ayah-sheet-select-label gac-record-title" data-gac-record-title>✅ ${escapeHtml(titleText("record", t("Record Your Progress"), getAppLang()))}</p>`;
  const stageRowHtml = selectedApproachId
    ? recordTitleHtml
      + approachStageButtonsHtml(selectedApproachStatusId, false, canConfirm)
      + (canConfirm ? "" : `<p class="gac-mastered-note">${escapeHtml(t("Mastered is confirmed by a teacher."))}</p>`)
    : recordTitleHtml
      + approachStageButtonsHtml(null, true, canConfirm) + `<p class="gac-mastered-note" data-gac-record-needs-approach>${escapeHtml(t("Choose an Approach above first, then tap your stage."))}</p>`;
  // Issue #370 -- the chosen Approach named in full with its section, above
  // the pull-down (which a phone cuts on a long name).
  const summaryHtml = approachSummary
    ? `<p class="gac-approach-summary" data-gac-approach-summary><span class="gac-approach-name">${escapeHtml(approachSummary.name)}</span>${approachSummary.section ? `<span class="gac-approach-section">${escapeHtml(approachSummary.section)}</span>` : ""}</p>`
    : "";
  const selectHtml = `
          <div class="gac-approach-pick">
          <select class="ayah-sheet-approach-select" id="${selectId}" data-approach-stage-select aria-label="${escapeHtml(titleText("approach.take", t("Take an Approach"), getAppLang()))}">
            <option value="" ${selectedApproachId ? "" : "selected"} disabled hidden>${escapeHtml(t("Choose an Approach…"))}</option>
            ${withSelectedOption(approachOptionsHtml, selectedApproachId)}
          </select>
          <button type="button" class="gac-approach-pick-btn" data-approach-list-open tabindex="-1" aria-hidden="true"></button>
          </div>`;
  if (sections) {
    // The stage buttons and their note, without the old title (the section's own title names them now). With no Approach
    // chosen, the note is a button that opens "Take an Approach", since that section is closed while this one is open.
    const stagesHtml = selectedApproachId
      ? approachStageButtonsHtml(selectedApproachStatusId, false, canConfirm)
        + (canConfirm ? "" : `<p class="gac-mastered-note">${escapeHtml(t("Mastered is confirmed by a teacher."))}</p>`)
      : approachStageButtonsHtml(null, true, canConfirm)
        + `<button type="button" class="gac-mastered-note ayah-sec-goto" data-gac-record-needs-approach data-ayah-sec-goto="approach">${escapeHtml(t("Choose an Approach above first, then tap your stage."))}</button>`;
    return `
        <div class="ayah-sheet-item ayah-sheet-select-item ayah-sec-group">
          ${ayahSectionHtml({ id: "approach", icon: "🎯", title: titleText("approach.take", t("Take an Approach"), getAppLang()), open: sections.open === "approach", sub: approachSummary?.name ?? "", body: summaryHtml + selectHtml })}
          ${ayahSectionHtml({ id: "record", icon: "✅", title: titleText("record", t("Record Your Progress"), getAppLang()), open: sections.open === "record", recordAnchor: true, body: stagesHtml + (sections.recordExtra ?? "") })}
        </div>`;
  }
  return `
        <div class="ayah-sheet-item ayah-sheet-select-item">
          <label class="ayah-sheet-select-label" for="${selectId}">🎯 ${escapeHtml(titleText("approach.take", t("Take an Approach"), getAppLang()))}</label>
          ${summaryHtml}
          <div class="gac-approach-pick">
          <select class="ayah-sheet-approach-select" id="${selectId}" data-approach-stage-select aria-label="${escapeHtml(titleText("approach.take", t("Take an Approach"), getAppLang()))}">
            <option value="" ${selectedApproachId ? "" : "selected"} disabled hidden>${escapeHtml(t("Choose an Approach…"))}</option>
            ${withSelectedOption(approachOptionsHtml, selectedApproachId)}
          </select>
          <button type="button" class="gac-approach-pick-btn" data-approach-list-open tabindex="-1" aria-hidden="true"></button>
          </div>
          ${stageRowHtml}
        </div>`;
}

/**
 * Wires the Approach select (a change picks which Approach's stage row shows
 * -- never a write) and the four stage buttons (a click IS the write) on
 * whatever root element contains a renderApproachStagePickerHtml() block.
 * Shared verbatim by the Ayah Card sheet below and page-approach-card.js's
 * own attach function -- I2, one wiring, two callers.
 */
export function wireApproachStagePicker(rootEl, { onApproachPicked, onStageChoice } = {}) {
  const select = rootEl.querySelector("[data-approach-stage-select]");
  if (!select) return;
  select.addEventListener("change", () => {
    const approachId = select.value;
    if (!approachId) return;
    onApproachPicked?.(approachId);
  });
  // Owner, 3 Oct 2026 ("this approach list should mark those which are
  // already had some progress done ... make it with the color of the
  // progress"): a phone's own pick-list cannot colour its dots, so a tap
  // opens the app's own list instead. The <select> stays the source of the
  // value (a keyboard still uses it), and a choice here is a plain change on it.
  rootEl.querySelector("[data-approach-list-open]")?.addEventListener("click", () => openApproachList(select));
  // Deliberately data-approach-stage-BTN, not just "-stage": the pure-node
  // boundary suite's own DOM stand-in finds elements by a substring regex
  // over the raw HTML, not a real attribute-selector engine, so
  // "data-approach-stage" would also match inside
  // "data-approach-stage-select"'s own attribute name. A real browser's
  // querySelectorAll would not have this problem, but naming the two
  // attributes so neither is a prefix of the other costs nothing here.
  rootEl.querySelectorAll("[data-approach-stage-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const approachId = select.value;
      if (!approachId) return;
      onStageChoice?.(approachId, btn.dataset.approachStageBtn);
    });
  });
}

/** The app's own Approach list: every option of `select`, grouped as its
 *  optgroups are, each with a dot in its stage's colour (the same colours as
 *  the stage buttons, STATUS_COLORS). Choosing one sets the select and fires
 *  its change event -- the existing wiring does the rest; nothing is written. */
export function openApproachList(select) {
  document.querySelector("[data-approach-list]")?.remove();
  const current = select.value;
  const row = (opt) => {
    const st = opt.dataset.approachStatus || "";
    const colour = st && st !== "not_started" && st !== "not_applicable" ? STATUS_COLORS[st] : null;
    const dot = colour ? ` style="--dot:${colour}"` : "";
    return `<button type="button" class="gac-list-row" role="radio" aria-checked="${opt.value === current}" data-approach-list-pick="${escapeHtml(opt.value)}"${st ? ` data-approach-list-status="${escapeHtml(st)}"` : ""}>` +
      `<span class="gac-list-name">${escapeHtml(opt.textContent)}</span><span class="gac-list-dot${colour ? " has-progress" : ""}"${dot} aria-hidden="true"></span></button>`;
  };
  const parts = [...select.children].map((el) => el.tagName === "OPTGROUP"
    ? `<p class="gac-list-group">${escapeHtml(el.label)}</p>${[...el.children].map(row).join("")}`
    : el.value ? row(el) : "").join("");
  const legend = ["learning", "practising", "achieved", "mastered"]
    .map((id) => `<span><i style="--dot:${STATUS_COLORS[id]}"></i>${escapeHtml(statusLabel(id))}</span>`).join("");
  const wrap = document.createElement("div");
  wrap.className = "gac-list-overlay";
  wrap.setAttribute("data-approach-list", "");
  // The card's colour tokens live under its [data-card-look]; the list sits on
  // <body>, so it takes the look of the card it was opened from.
  wrap.dataset.cardLook = select.closest("[data-card-look]")?.dataset.cardLook || "light";
  wrap.innerHTML = `<div class="gac-list" role="radiogroup" aria-label="${escapeHtml(titleText("approach.take", t("Take an Approach"), getAppLang()))}">` +
    `<div class="gac-list-head"><p>${escapeHtml(titleText("approach.take", t("Take an Approach"), getAppLang()))}</p><button type="button" class="gac-list-close" data-approach-list-close aria-label="${escapeHtml(t("Close"))}">✕</button></div>` +
    `<div class="gac-list-body">${parts}</div><div class="gac-list-legend">${legend}</div></div>`;
  const close = () => { wrap.remove(); document.removeEventListener("keydown", onKey, true); select.focus({ preventScroll: true }); };
  const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
  wrap.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-approach-list-pick]");
    if (pick) {
      close();
      if (select.value !== pick.dataset.approachListPick) {
        select.value = pick.dataset.approachListPick;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
      return;
    }
    if (e.target === wrap || e.target.closest("[data-approach-list-close]")) close();
  });
  document.addEventListener("keydown", onKey, true);
  document.body.append(wrap);
  (wrap.querySelector('[aria-checked="true"]') ?? wrap.querySelector("[data-approach-list-pick]"))?.focus({ preventScroll: false });
  return wrap;
}

/** Owner, 7 Oct 2026 (a photo of the Āyah card, the actions circled): "all these choices/ actions could be placed
    below the Ayah name/ number in a row." So every one-tap action is a small icon button in ONE row straight under
    the header -- the short word under the icon, the full name as its tooltip and its spoken name. ONE array, so a
    future action is one more entry (issue #295's own instruction). A dimmed item still explains itself: its reason
    is printed under the row (spec item 4: "shown ... with an explanation ... not hidden"). */
function actionRowDefs({ isBookmarked, isSelf, noteWhy, hasPosterNote = null }) {
  const defs = [
    // The Owner, 9 Oct 2026 (decision 94; a photo with 📝 Note, ✍ Take Note and 📖 Note view circled: "we got 3
    // notes. It's confusing"): ONE 📝 Note. With no Note on this āyah yet it is the "take a note" door (the Note view
    // ready to write: data-ayah-sheet-note-new -> onTakeNote); with one, it opens the Note view as it is (onNote).
    hasPosterNote === false
      ? { attr: "data-ayah-sheet-note data-ayah-sheet-note-new", icon: "📝", short: t("Note"), label: t("Take Note"), title: t("You don't have a Note on this āyah yet."), disabled: !isSelf, hint: isSelf ? "" : noteWhy }
      : { attr: "data-ayah-sheet-note", icon: "📝", short: t("Note"), label: t("Note & more…"), disabled: !isSelf, hint: isSelf ? "" : noteWhy },
    // MSA · QR phone layout part 2 (the Owner, 11 Nov 2026): the Writing sheet for this āyah, beside Note.
    { attr: "data-ayah-sheet-writing", icon: "✍", short: titleText("menu.writing", t("Writing sheet"), getAppLang()), label: titleText("menu.writing", t("Writing sheet"), getAppLang()) },
    { attr: "data-ayah-sheet-qcr", icon: "📚", short: t("QCR"), label: t("QCR collection(s)…") },
    { attr: "data-ayah-sheet-bookmark", icon: isBookmarked ? "★" : "🔖", short: isBookmarked ? t("Bookmarked") : t("Bookmark"), label: isBookmarked ? t("Remove bookmark") : t("Bookmark this āyah") },
    { attr: "data-ayah-sheet-quick", icon: "⚡", short: t("Quick Task"), label: t("Add to Quick Task") },
    { attr: "data-ayah-sheet-poster", icon: "🖨", short: t("Poster"), label: t("Make a poster") },
    { attr: "data-ayah-sheet-asma", icon: "✦", short: t("Asma"), label: t("Asma ul Husna Name(s)…") },
    { attr: "data-ayah-sheet-file-folder", icon: "🗂", short: t("Folder"), label: t("File in folder(s)…"), disabled: !isSelf, hint: isSelf ? "" : noteWhy, title: t("Files your Note on this āyah (creates one if you have none).") },
    { attr: "data-ayah-sheet-copy", icon: "📋", short: t("Copy"), label: t("Copy") },
    { attr: "data-ayah-sheet-share", icon: "📤", short: t("Share"), label: t("Share") },
  ];
  // History: 8 Oct 2026 a separate ✍ Take Note joined the row when there was no Note yet, with its own door (the Note
  // view ready to write). 9 Oct 2026 (decision 94) it merged into 📝 Note above, which keeps that door.
  return defs;
}

function actionRowHtml({ isBookmarked, isSelf, noteWhy, hasPosterNote, onlyBookmarkAndNote = false }) {
  let defs = actionRowDefs({ isBookmarked, isSelf, noteWhy, hasPosterNote });
  // PCF J26: Aʿūdhu billāh is not an āyah -- no audio, poster, Asma/QCR or folder filing of its own; the Bookmark and the Note stay.
  if (onlyBookmarkAndNote) defs = defs.filter((d) => /data-ayah-sheet-(bookmark|note)\b/.test(d.attr));
  // MSA · QR phone layout part 2 (the Owner, 11 Nov 2026): the 📝 Note (J131 put it in the bar) is the first tile of the ONE ⋮ menu again,
  // and ▶ Play lives in the ‹ ▶ › group of the main row, so it is not a tile.
  const buttons = defs.map((d) => `<button type="button" class="ayah-sheet-act${d.disabled ? " is-disabled" : ""}" aria-disabled="${d.disabled ? "true" : "false"}" ${d.attr} aria-label="${escapeHtml(d.label)}" title="${escapeHtml(d.title ? `${d.label} ${d.title}` : d.label)}"><span class="ayah-sheet-act-icon" aria-hidden="true">${d.icon}</span><span class="ayah-sheet-act-label" aria-hidden="true">${escapeHtml(d.short)}</span></button>`).join("");
  // The reasons a dimmed item gives (each printed once), and the poster's own "no Note yet" offer.
  const hints = [...new Set(defs.filter((d) => d.disabled && d.hint).map((d) => d.hint))].map((h) => `<p class="ayah-sheet-hint">${escapeHtml(h)}</p>`).join("");
  return `<div class="ayah-sheet-actrow" data-ayah-sheet-actions>${buttons}</div>${hints}`;
}

/**
 * Status part B.1, "Approach" (issue #295), as numbered squares (PCF MSA J196 stage 1, the Owner's own sketch): one square per
 * Approach, its number (the one the Approach list shows) inside, its attempts above, coloured exactly as the wheel colours it (the
 * caller passes the same STATUS_COLORS values, read from the surah chunk already in memory -- no new read). Only the tried ones
 * show at first, with "Show all"; a tap on a square names the Approach underneath. `attempts` is printed only when above 0.
 * Which unit is open, "Show all" and the picked square are remembered so the card's redraws keep them.
 */
let squaresUi = { key: null, all: false, pick: null };
const UNTRIED = ["not_started", "not_applicable"];
/** One square's words: "3. Reading — Achieved · Attempts: 4 · last 27 Dec". */
function squareLine(number, a) {
  const count = Number(a.attempts) > 0 ? Number(a.attempts) : 0;
  const last = count && a.lastAt ? new Date(a.lastAt).toLocaleDateString(getAppLang() === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short" }) : "";
  return `${number}. ${a.name} — ${a.label}${count ? ` · ${t("Attempts: {n}", { n: num(count) })}` : ""}${last ? ` · ${t("last {date}", { date: last })}` : ""}`;
}
export function approachStatusRowHtml(approachStatuses, unitKey = "") {
  if (!approachStatuses?.length) return `<p class="ayah-status-empty">${escapeHtml(t("No Approaches yet."))}</p>`;
  if (squaresUi.key !== unitKey) squaresUi = { key: unitKey, all: false, pick: null };
  const tried = (a) => Number(a.attempts) > 0 || !UNTRIED.includes(a.statusId);
  let anyTried = false; let anyUntried = false;
  const squares = approachStatuses.map((a, i) => {
    const number = a.number ? num(a.number) : num(i + 1);
    const count = Number(a.attempts) > 0 ? Number(a.attempts) : 0;
    const isTried = tried(a);
    anyTried ||= isTried; anyUntried ||= !isTried;
    const line = squareLine(number, a);
    return `<button type="button" class="ayah-approach-sq" data-approach-sq="${escapeHtml(a.id)}" data-status="${escapeHtml(a.statusId ?? "not_started")}" data-line="${escapeHtml(line)}"${isTried ? "" : ' data-untried'}${isTried || squaresUi.all ? "" : " hidden"} style="--sq:${a.color}" aria-pressed="${squaresUi.pick === a.id}" aria-label="${escapeHtml(line)}" title="${escapeHtml(line)}">${number}${count ? `<span class="ayah-approach-count" aria-hidden="true">${num(count)}</span>` : ""}</button>`;
  }).join("");
  const picked = approachStatuses.findIndex((a) => a.id === squaresUi.pick);
  const pickedLine = picked < 0 ? "" : squareLine(num(approachStatuses[picked].number || picked + 1), approachStatuses[picked]);
  const showAll = anyUntried
    ? `<button type="button" class="ayah-approach-all" data-approach-sq-all data-all-text="${escapeHtml(t("Show all {n}", { n: num(approachStatuses.length) }))}" data-tried-text="${escapeHtml(t("Show tried only"))}" aria-expanded="${squaresUi.all}">${escapeHtml(squaresUi.all ? t("Show tried only") : t("Show all {n}", { n: num(approachStatuses.length) }))}</button>`
    : "";
  const legend = ["learning", "practising", "achieved", "mastered"]
    .map((id) => `<span><i style="--sq:${STATUS_COLORS[id]}"></i>${escapeHtml(statusLabel(id))}</span>`).join("");
  return `<div class="ayah-approach-squares">
    ${anyTried ? "" : `<p class="ayah-status-empty" data-approach-none${squaresUi.all ? " hidden" : ""}>${escapeHtml(t("No Approach tried yet."))}</p>`}
    <div class="ayah-approach-row">${squares}</div>
    <p class="ayah-approach-line" data-approach-sq-line aria-live="polite"${pickedLine ? "" : " hidden"}>${escapeHtml(pickedLine)}</p>
    <button type="button" class="ayah-approach-again" data-approach-again="${escapeHtml(picked < 0 ? "" : squaresUi.pick)}"${picked < 0 ? " hidden" : ""}>＋1 ${escapeHtml(t("I did it again"))}</button>
    ${showAll}
    <p class="ayah-approach-legend">${legend}</p>
  </div>`;
}

/** The squares' two buttons: a square names its Approach underneath, "Show all" shows the untried ones too. Painted in place. */
export function wireApproachSquares(rootEl, { onAgain } = {}) {
  rootEl.querySelectorAll(".ayah-approach-squares").forEach((box) => {
    const line = box.querySelector("[data-approach-sq-line]");
    box.querySelectorAll("[data-approach-sq]").forEach((sq) => sq.addEventListener("click", () => {
      squaresUi.pick = sq.dataset.approachSq;
      box.querySelectorAll("[data-approach-sq]").forEach((o) => o.setAttribute("aria-pressed", String(o === sq)));
      if (line) { line.textContent = sq.dataset.line; line.hidden = false; }
      const again = box.querySelector("[data-approach-again]");
      if (again) { again.dataset.approachAgain = sq.dataset.approachSq; again.hidden = false; }
    }));
    const again = box.querySelector("[data-approach-again]");
    again?.addEventListener("click", async () => {
      again.disabled = true; // one press at a time; the card is redrawn when the write is back
      await onAgain?.(again.dataset.approachAgain);
      again.disabled = false;
    });
    const all = box.querySelector("[data-approach-sq-all]");
    all?.addEventListener("click", () => {
      squaresUi.all = !squaresUi.all;
      box.querySelectorAll("[data-approach-sq][data-untried]").forEach((sq) => { sq.hidden = !squaresUi.all; });
      const none = box.querySelector("[data-approach-none]"); if (none) none.hidden = squaresUi.all;
      all.textContent = squaresUi.all ? all.dataset.triedText : all.dataset.allText;
      all.setAttribute("aria-expanded", String(squaresUi.all));
    });
  });
}

/**
 * Status part B.2, "Word by Word" (issue #295) -- `wordStatus` is
 * `{ known, total, words: [{ position, arabic, known, occurrenceId }] }` or
 * `null` while it hasn't loaded yet (same read-on-first-use shape as the
 * Word Card's own coverage figure -- see quranrevival.html's own
 * ensureAyahSheetWordStatusLoaded()). Each word is a real button carrying
 * `data-word-occurrence`, the identical attribute arabicWordButtonHtml()
 * stamps in the normal flowing Read view, so the caller's own delegated
 * click handler (attachAyahActionSheetHandlers below) can open the Word
 * Card from it without this file knowing anything about that mechanism.
 */
function wordByWordStatusHtml(wordStatus) {
  if (!wordStatus) return `<p class="ayah-status-empty">${escapeHtml(t("Loading…"))}</p>`;
  if (!wordStatus.words.length) return `<p class="ayah-status-empty">${escapeHtml(t("No word-by-word data for this ayah."))}</p>`;
  const countLine = t("Known {known} of {total} words", { known: num(wordStatus.known), total: num(wordStatus.total) });
  const chips = wordStatus.words
    .map((w) => `<button type="button" class="ayah-wbw-chip${w.known ? " is-known" : ""}" data-word-occurrence="${escapeHtml(w.occurrenceId)}" aria-label="${escapeHtml(w.arabic)}${w.known ? ` — ${escapeHtml(t("known"))}` : ""}"><span dir="rtl" lang="ar">${escapeHtml(w.arabic)}</span></button>`)
    .join("");
  return `<p class="ayah-wbw-count">${escapeHtml(countLine)}</p><div class="ayah-wbw-row">${chips}</div>`;
}

/* PCF J151 (the Owner, 20 Dec 2026: "Remove 'Status of Hifz', it's already in the approaches"): the card's "Status of Hifz" block and its
   renderer are gone. Hifz is Approach 2 (`approach_02`), whose status the card already shows under Status of Approach. `hifzStatus` is still
   accepted by renderAyahActionSheetHtml() (and ignored) so no caller breaks. */

/**
 * Section C, "Related āyāt" (ayah-related.js decides what is related; the
 * caller labels each item in the reader's language). `related`:
 *   null                         -> still loading
 *   { error: true }              -> said in words, never a blank
 *   { lists: [...], shared: [...] } -- each item { surah, ayah, ref, reason }
 * Every item is a real button jumping to that āyah.
 */
function relatedItemHtml(item) {
  return `<button type="button" class="ayah-related-item" data-ayah-related-jump="${Number(item.surah)}:${Number(item.ayah)}">
            <span class="ayah-related-ref">${escapeHtml(item.ref)}</span>
            <span class="ayah-related-why">${escapeHtml(item.reason)}</span>
          </button>`;
}
function relatedInfoHtml(related) {
  if (related == null) return `<p class="ayah-status-empty">${escapeHtml(t("Finding related āyāt…"))}</p>`;
  if (related.error) return `<p class="ayah-status-empty">${escapeHtml(t("Couldn't load related āyāt just now."))}</p>`;
  const lists = related.lists ?? [];
  const shared = related.shared ?? [];
  if (!lists.length && !shared.length) return `<p class="ayah-status-empty">${escapeHtml(t("No related āyāt found."))}</p>`;
  const part = (title, items) => items.length
    ? `<p class="ayah-related-sub">${escapeHtml(title)}</p><div class="ayah-related-list">${items.map(relatedItemHtml).join("")}</div>`
    : "";
  const body = part(t("In the same QCR collection or Asma Name"), lists) + part(t("Share this āyah's rarer words"), shared);
  // PCF MSA J70 (22 Oct 2026) made more than 2 a pull-down; PCF J151 (the Owner, 20 Dec 2026: "resemble the '9 Related Ayat' line like the
  // above 4 (with an icon at the left, toggle at right)") makes the whole of Related āyāt a section row with its own switch, so the list
  // shows straight in that section's body and the inner pull-down is gone.
  return body;
}
/** The count shown on the Related āyāt row ("" while loading, on an error, or when there are none). */
function relatedCount(related) {
  if (!related || related.error) return "";
  const n = (related.lists?.length ?? 0) + (related.shared?.length ?? 0);
  return n > 0 ? num(n) : "";
}

/** Stumble to Unlock: "Study this āyah's grammar" -- only when the module is public AND this āyah has a live lesson. The page opens with back=1 (way-back law). */
function stumbleLinkHtml(unitKey, intro) {
  if (intro || !isStumblePublic()) return "";
  const m = /^ayah:(\d+):(\d+)$/.exec(unitKey ?? "");
  if (!m || !hasStumbleLesson(+m[1], +m[2])) return "";
  return `
        <div class="ayah-status-block" data-ayah-sheet-stumble>
          <h4 class="ayah-status-heading">${escapeHtml(t("Grammar"))}</h4>
          <p><a class="ayah-stumble-link" data-ayah-sheet-stumble-link href="${stumbleLessonHref(+m[1], +m[2])}">${escapeHtml(t("Study this āyah's grammar"))} →</a></p>
        </div>`;
}

/** PCF MSA J70 -- the left pane of the card as a window: the āyah's full text (Arabic, English, Bangla). */
// The stored āyah text with each word a tap (data-word-occurrence), or null where its pieces do not line up with the words.
export function tapWordsHtml(arabic, words) {
  if (!words.length || words.some((w) => !w.occurrenceId)) return null;
  const toks = String(arabic).replace(/\uFEFF/g, "").trim().split(/\s+/).filter(Boolean);
  const need = words.reduce((n, w) => n + String(w.arabic).trim().split(/\s+/).length, 0);
  let i = toks.length - need;
  // Only a Bismillah stored in front of the āyah's first word (2:1, 95:1 ...) may stand before the words.
  if (i !== 0 && !(i === 4 && /^\u0628\u0651?\u0650?\u0651?\u0633/.test(toks[0]))) return null;
  const parts = i ? [escapeHtml(toks.slice(0, i).join(" "))] : [];
  for (const w of words) {
    const k = String(w.arabic).trim().split(/\s+/).length;
    const seg = toks.slice(i, i + k).join(" "); i += k;
    parts.push(`<span class="ayah-ft-word" role="button" tabindex="0" data-word-occurrence="${escapeHtml(w.occurrenceId)}" aria-label="${escapeHtml(w.en ? `${seg} — ${w.en}` : seg)}">${escapeHtml(seg)}</span>`);
  }
  return parts.join(" ");
}

function fullTextPaneHtml(fullText) {
  if (!fullText) return `<p class="ayah-status-empty">${escapeHtml(t("Open the āyah's sūrah to see its full text here."))}</p>`;
  const tr = (text, lang, label) => text ? `<div class="ayah-ft-tr"><span class="ayah-ft-label">${escapeHtml(label)}</span><p lang="${lang}">${escapeHtml(text)}</p></div>` : "";
  // PCF MSA J70 (the Owner, 22 Oct 2026): "Enable the full text with translations and WbW expand/collapse" -- two
  // sections under the Arabic, each opened and closed by its own heading; the card remembers which (ayah-card-window.js).
  const words = (fullText.words ?? []).filter((w) => w?.arabic);
  const wbw = words.length
    ? `<details class="ayah-ft-sec" data-ayah-ft-sec="wbw"><summary>${escapeHtml(t("Word by word"))} <span class="ayah-ft-count">${escapeHtml(String(words.length))}</span></summary>
        <div class="ayah-ft-wbw" dir="rtl">${words.map((w) => `<span class="ayah-ft-w"><b dir="rtl" lang="ar">${escapeHtml(w.arabic)}</b>${w.translit ? `<i dir="ltr">${escapeHtml(w.translit)}</i>` : ""}${w.en ? `<small dir="ltr" lang="en">${escapeHtml(w.en)}</small>` : ""}${w.bn ? `<small dir="ltr" lang="bn">${escapeHtml(w.bn)}</small>` : ""}</span>`).join("")}</div></details>`
    : "";
  const trs = tr(fullText.en, "en", t("English")) + tr(fullText.bn, "bn", t("Bangla"));
  // The Owner, 26 Dec 2026 ("connect the words of the Ayah Card to the Word Card"): with the āyah's words to hand, the Full text is
  // drawn word by word, each word a tap that opens its Word Card (the same data-word-occurrence the reader's words carry). The āyah's
  // own text stays for a screen reader's single reading and when the words are missing.
  // What shows is ALWAYS the stored āyah text (ABR, 26 Dec 2026: drawn from the word list, 2:1 lost the Bismillah stored in front of it,
  // and 3,500 āyāt differ in spelling, e.g. the word list's tatweel). So the stored text is cut at its spaces and each word takes its
  // own pieces of it: a Bismillah stored in front stays plain, and where the pieces do not line up the āyah is drawn plain, without taps.
  const arHtml = tapWordsHtml(fullText.arabic ?? "", words) ?? escapeHtml(fullText.arabic ?? "");
  return `<p class="ayah-ft-ar" dir="rtl" lang="ar" data-i18n-skip>${arHtml}</p>` +
    (trs ? `<details class="ayah-ft-sec" data-ayah-ft-sec="tr" open><summary>${escapeHtml(t("Translations"))}</summary>${trs}</details>` : "") + wbw;
}

/**
 * "Related hadith" (Keys to Understanding, Round 1): the hadith in our books that quote this āyah, from the
 * āyah–hadith index (ayah-hadith.js). `hadith`:
 *   null                         -> still loading
 *   { error: true }              -> said in words, never a blank
 *   { items: [{ label, firstLine }], more } -- label is "book number" in the reader's language
 * Both tests (the book's own label, the five matching words) are shown with the same plain words. Finding is not
 * grading: no grade is shown here.
 */
function hadithItemHtml(item, i) {
  return `<button type="button" class="ayah-related-item ayah-hadith-item" data-ayah-hadith-open="${i}">
            <span class="ayah-related-ref">${escapeHtml(item.label)}</span>
            ${item.firstLine ? `<span class="ayah-hadith-line" lang="ar" dir="rtl">${escapeHtml(item.firstLine)}</span>` : ""}
            <span class="ayah-related-why">${escapeHtml(t("quotes this āyah"))}</span>
          </button>`;
}
function hadithInfoHtml(hadith) {
  if (hadith == null) return `<p class="ayah-status-empty">${escapeHtml(t("Finding hadith that quote this āyah…"))}</p>`;
  if (hadith.error) return `<p class="ayah-status-empty">${escapeHtml(t("Couldn't load the related hadith just now."))}</p>`;
  const items = hadith.items ?? [];
  if (!items.length) return `<p class="ayah-status-empty" data-ayah-hadith-none>${escapeHtml(t("No hadith in our books quotes this āyah word for word."))}</p>`;
  const more = hadith.more > 0 ? `<p class="ayah-related-sub">${escapeHtml(t("and {count} more", { count: num(hadith.more) }))}</p>` : "";
  // The related hadith all come from OpenITI (the āyah–hadith index is built from its books), whose CC BY-NC-SA 4.0 licence
  // requires the credit wherever its text shows (PCA, QR J02 S1c). The same words as the Hadith library's credit line.
  const credit = `<p class="ayah-related-sub" data-ayah-hadith-credit>${escapeHtml(t("Source: OpenITI (CC BY-NC-SA 4.0)"))}</p>`;
  return `<div class="ayah-related-list">${items.map(hadithItemHtml).join("")}</div>${more}${credit}`;
}

/**
 * Section C part 2, "Connected āyāt" (issue #318) -- ayah-related.js's own
 * connectedThroughNotes() decides which āyāt and why; this only labels the
 * studied marker in the reader's language and marks up each row. `studied`
 * is `true` / `false` / `null` ("not checked" -- see that function's own
 * comment for why a surah's records may genuinely be unknown here).
 */
function connectedStudiedLabel(studied) {
  if (studied === true) return t("Studied");
  if (studied === false) return t("Not studied yet");
  return t("Not checked");
}
function connectedStudiedClass(studied) {
  if (studied === true) return "is-studied";
  if (studied === false) return "is-not-studied";
  return "is-unchecked";
}
function connectedItemHtml(item) {
  return `<button type="button" class="ayah-related-item ayah-connected-item" data-ayah-related-jump="${Number(item.surah)}:${Number(item.ayah)}">
            <span class="ayah-related-ref">${escapeHtml(item.ref)}</span>
            <span class="ayah-related-why">${escapeHtml(item.reason)}</span>
            <span class="ayah-connected-studied ${connectedStudiedClass(item.studied)}">${escapeHtml(connectedStudiedLabel(item.studied))}</span>
          </button>`;
}
/**
 * `connected`:
 *   null                 -> still loading
 *   { error: true }      -> said in words, never a blank
 *   { restricted: true } -> viewing someone else's own Notes and the
 *                           deployed Rules do not let this reader see them
 *                           (spec item 4) -- said in words, not silently
 *                           hidden and not silently guessed empty.
 *   { items: [...] }     -- each item { surah, ayah, ref, reason, studied }
 */
function connectedInfoHtml(connected) {
  if (connected == null) return `<p class="ayah-status-empty">${escapeHtml(t("Finding connected āyāt…"))}</p>`;
  if (connected.error) return `<p class="ayah-status-empty">${escapeHtml(t("Couldn't load connected āyāt just now."))}</p>`;
  if (connected.restricted) return `<p class="ayah-status-empty">${escapeHtml(t("Connections are shown for your own Notes."))}</p>`;
  const items = connected.items ?? [];
  if (!items.length) return `<p class="ayah-status-empty">${escapeHtml(t("No connected āyāt found."))}</p>`;
  return `<div class="ayah-related-list">${items.map(connectedItemHtml).join("")}</div>`;
}

/**
 * `isSelf` -- the same isSelfSelected() rule notes.html/journey-map.html
 * already use for their own write actions (isNoteOwner() in
 * firestore.rules is deliberately stricter than canRecordFor(): a Note is
 * a person's own private writing, never a record kept about them). When
 * false, "Note & more…" and "File in folder(s)…" stay on screen, dimmed,
 * with the reason printed right beside them (spec item 4: "shown ... with
 * an explanation ... not hidden" -- the standing lesson in CLAUDE.md is
 * `aria-disabled`, never the native `disabled` attribute, because a truly
 * disabled control cannot be focused or explain itself). Every other
 * action (Bookmark/Asma/QCR/Play/Copy/Share/Take an Approach/Make a
 * poster) is unaffected by isSelf -- see each one's own comment above.
 */
// Owner, 2 Oct 2026 (a phone photo of the Āyah card): "Take this to the
// top". Status of this āyah comes first, straight under the header, then the
// actions (Play, Copy, Share, ...), then Info.
/** MSA · QR phone layout part 2: whether the Location card and the ⋮ menu are open. Kept here so the card's later redraws (as its data
 *  arrives) keep them as the reader left them; a new āyah (‹ ›), a close, or an action puts both away. */
const uiOpen = { loc: false, menu: false, key: null, sec: null };

/* The Owner, 2 Dec 2026 ("Enable the WbW section toggle on/off") gave Word by Word its own switch, kept per device under
   "qr.ayahSheet.wbwSection". QR A3 (12 Dec 2026) folds it into the card's sections: every section has the same switch,
   all start closed and one is open at a time (uiOpen.sec), so that device setting is no longer read (it is left as it is). */

export function renderAyahActionSheetHtml({
  unitKey, ref = "", hasNote = false, isBookmarked = false, isSelf = true,
  approachOptionsHtml = "", selectedApproachId = null, selectedApproachStatusId = "not_started", hasPosterNote = null, approachSummary = null, canConfirm = false,
  approachStatuses = [], wordStatus = null, hifzStatus = null, related = null,
  connected = null, hadith = null, ladderHtml = "", canPrev = true, canNext = true,
  // PCF J26 -- `intro` = { arabic, translation, backLabel, opening } turns this into the card of a "Before Al-Fātiḥah" item:
  // the full Arabic and a translation under the header, a visible ← Back, and (opening: true) only the parts that fit a non-āyah.
  intro = null,
  // PCF MSA J70 -- { arabic, en, bn } for the left pane of the card as a window (null: not loaded; the pane says so).
  fullText = null,
  // PCF MSA J03 K2 -- the three marks (Difficult / Need practice / Done) for this āyah: ready-made HTML from marks-ui.js,
  // "" when the card has none to show (the Before Al-Fātiḥah item, or the marks not loaded yet).
  marksHtml = ""
} = {}) {
  if (uiOpen.key !== unitKey) { uiOpen.loc = false; uiOpen.menu = false; uiOpen.sec = null; uiOpen.key = unitKey; }
  void hasNote; // kept for callers that already pass it (icon/wording decisions belong to isBookmarked/isSelf above, not this flag)
  const noteWhy = t("Only your own record can create or file a Note.");
  const actionRow = actionRowHtml({ isBookmarked, isSelf, noteWhy, hasPosterNote, onlyBookmarkAndNote: !!intro?.opening });
  const introHtml = intro ? `
      <div class="ayah-sheet-intro" data-ayah-sheet-intro>
        <button type="button" class="ayah-sheet-back" data-ayah-sheet-close data-ayah-sheet-back>← ${escapeHtml(intro.backLabel)}</button>
        <p class="ayah-sheet-intro-ar" dir="rtl" lang="ar" data-i18n-skip>${escapeHtml(intro.arabic)}</p>
        <p class="ayah-sheet-intro-tr">${escapeHtml(intro.translation)}</p>
      </div>` : "";
  const statusBlocksHtml = intro?.opening ? "" : `
        <div class="ayah-status-block ayah-sec-group" data-ayah-sheet-wbwblock>
          ${ayahSectionHtml({ id: "wbw", icon: "🔤", title: t("Word by Word"), open: uiOpen.sec === "wbw", body: `<div data-ayah-sheet-wbwbody>${wordByWordStatusHtml(wordStatus)}</div>` })}
        </div>`;
  // PCF MSA J177: the Status of Approach block, built once. On the Āyah card it sits ABOVE Take an Approach in its own
  // wrapper; the opening intro card (Status heading, no wheel button) keeps it where it was.
  const approachStatusBlockHtml = `
        <div class="ayah-status-block ayah-sec-group">
          ${ayahSectionHtml({ id: "status", icon: "📊", title: titleText("approach.status", t("Status of Approach:").replace(/\s*[:：]\s*$/, ""), getAppLang()), open: uiOpen.sec === "status", body: approachStatusRowHtml(approachStatuses, unitKey)
            + (intro?.opening ? "" : `<button type="button" class="qm-item ayah-sheet-wheel-btn" data-ayah-sheet-see-wheel><span aria-hidden="true">🎡</span> ${escapeHtml(t("See on the wheel"))}</button>`) })}
        </div>`;
  const pickerHtml = renderApproachStagePickerHtml({ approachOptionsHtml, selectedApproachId, selectedApproachStatusId, approachSummary, canConfirm, sections: { open: uiOpen.sec } });
  return `
    <div class="ayah-sheet" data-ayah-sheet data-unit-key="${escapeHtml(unitKey)}" role="dialog" aria-modal="true" aria-label="${escapeHtml(ref || t("This āyah"))}">
      <div class="ayah-sheet-handle" aria-hidden="true"></div>
      <div class="ayah-sheet-header">
        <span class="ayah-sheet-ref">${escapeHtml(ref)}</span>
        ${intro?.opening ? "" : `<button type="button" class="ayah-sheet-pick" data-ayah-sheet-pick aria-haspopup="dialog" aria-label="${escapeHtml(t("Choose an āyah or search"))}" title="${escapeHtml(t("Choose an āyah or search"))}"><span aria-hidden="true">🔍</span></button>`}<!-- the Owner, 3 Jan 2027: choose or search another āyah from the card -->
        <span class="ayah-sheet-head-tools"${intro?.opening ? " hidden" : ""}>
          <button type="button" class="ayah-sheet-loc" data-ayah-sheet-location-btn aria-expanded="${uiOpen.loc ? "true" : "false"}" aria-controls="ayahSheetLocation" aria-label="${escapeHtml(t("Location"))}" title="${escapeHtml(t("Location"))}"><span aria-hidden="true">📍</span><span class="ayah-sheet-loc-label"> ${escapeHtml(t("Location"))}</span><span aria-hidden="true"> ▾</span></button>
          <button type="button" class="ayah-sheet-noteview" data-ayah-sheet-noteview aria-label="${escapeHtml(t("See this āyah's full text"))}" title="${escapeHtml(t("See this āyah's full text"))}"><span aria-hidden="true">📖</span> ${escapeHtml(t("Ayah"))}</button>
          <span class="ayah-sheet-nav-pair">
            <button type="button" class="ayah-sheet-nav" data-ayah-sheet-step="-1" aria-label="${escapeHtml(t("Previous āyah"))}" title="${escapeHtml(t("Previous āyah"))}"${canPrev ? "" : " disabled"}>‹</button>
            <button type="button" class="ayah-sheet-nav ayah-sheet-nav-play" data-ayah-sheet-play aria-label="${escapeHtml(t("Play this āyah"))}" title="${escapeHtml(t("Play this āyah"))}">▶</button>
            <button type="button" class="ayah-sheet-nav" data-ayah-sheet-step="1" aria-label="${escapeHtml(t("Next āyah"))}" title="${escapeHtml(t("Next āyah"))}"${canNext ? "" : " disabled"}>›</button>
          </span>
          <button type="button" class="ayah-sheet-more" data-ayah-sheet-more aria-expanded="${uiOpen.menu ? "true" : "false"}" aria-controls="ayahSheetMenu" aria-label="${escapeHtml(t("More"))}" title="${escapeHtml(t("More"))}">⋮</button>
        </span>
        ${intro ? "" : `<button type="button" class="ayah-sheet-homeback" data-ayah-sheet-close data-ayah-sheet-homeback aria-label="${escapeHtml(t("Back"))}" title="${escapeHtml(t("Back"))}">←</button>`}<!-- PCF MSA J72: a way back to where the card was opened -->
        ${intro?.opening ? "" : `<button type="button" class="ayah-sheet-homebtn" data-ayah-sheet-home aria-label="${escapeHtml(t("Home"))}" title="${escapeHtml(t("Home"))}">🏠</button>`}<!-- the Owner, 2 Dec 2026: 🏠 Home beside × -->
        <button type="button" class="ayah-sheet-close" data-ayah-sheet-close aria-label="${escapeHtml(t("Close"))}">×</button>
      </div>
      ${introHtml}
      ${intro?.opening ? "" : `<div class="ayah-sheet-location" id="ayahSheetLocation" data-ayah-sheet-location${uiOpen.loc ? "" : " hidden"}>${ladderHtml}</div>`}
      <div class="ayah-sheet-tilebar"${intro?.opening ? "" : ` id="ayahSheetMenu" data-ayah-sheet-menu${uiOpen.menu ? "" : " hidden"}`}>${actionRow}</div>
      <div class="ayah-sheet-panes" data-ayah-sheet-panes>
      <section class="ayah-sheet-pane-text" data-ayah-sheet-text${intro?.opening ? " hidden" : ""}>
        <button type="button" class="ayah-sheet-squeezed" data-ayah-sheet-showboth data-squeezed-for="text"><span aria-hidden="true">📖</span> ${escapeHtml(titleText("full.text", t("Full text"), getAppLang()))} <span class="ayah-sheet-squeezed-hint">${escapeHtml(t("Show both halves"))}</span></button>
        <div class="ayah-sheet-pane-head"><h3 class="ayah-sheet-section-title">${escapeHtml(titleText("full.text", t("Full text"), getAppLang()))}</h3>
          <button type="button" class="ayah-sheet-pane-max" data-ayah-sheet-textfull aria-label="${escapeHtml(t("Full text across the whole card"))}" title="${escapeHtml(t("Full text across the whole card"))}">⤢</button></div>
        <div class="ayah-sheet-ft" data-ayah-sheet-ft>${fullTextPaneHtml(fullText)}</div>
      </section>
      <div class="ayah-sheet-splitter" data-ayah-sheet-splitter role="separator" aria-orientation="vertical" tabindex="0" aria-label="${escapeHtml(t("Drag to resize the two halves"))}" title="${escapeHtml(t("Drag to resize the two halves"))}"></div>
      <div class="ayah-sheet-pane-info" data-ayah-sheet-paneinfo>
      <button type="button" class="ayah-sheet-squeezed" data-ayah-sheet-showboth data-squeezed-for="info"><span aria-hidden="true">🎯</span> ${escapeHtml(t("Status, Approach and Info"))} <span class="ayah-sheet-squeezed-hint">${escapeHtml(t("Show both halves"))}</span></button>
      ${intro?.opening ? "" : `<div class="ayah-sheet-status ayah-sheet-status-top" data-ayah-sheet-status-top>${approachStatusBlockHtml}
      </div>`}<!-- PCF MSA J177 (the Owner, 25 Dec 2026): "Move 'Status...' above the 'Take...'" -->
      <div class="ayah-sheet-body">${pickerHtml}</div>
      <div class="ayah-sheet-status" data-ayah-sheet-status>
        ${intro?.opening ? `<h3 class="ayah-sheet-section-title">${escapeHtml(t("Status"))}</h3>` : ""}
        ${marksHtml && !intro?.opening ? `<div class="ayah-status-block ayah-sec-group" data-ayah-sheet-marks>
          ${ayahSectionHtml({ id: "understanding", icon: "🧠", title: titleText("understanding.mark", t("Mark Your Level of Understanding"), getAppLang()), subHtml: `<span class="st-tr">Mustawa al-Fahm</span> <span class="st-ar" lang="ar" dir="rtl">مستوى الفهم</span>`, /* J183's markup kept (ABR): the transliteration is never translated, the Arabic is marked Arabic */ open: uiOpen.sec === "understanding", body: marksHtml })}
        </div>` : ""}<!-- The Owner, 26 Dec 2026: "Hide all these sections under the title with toggle switch n open closed by default like others" --
             Mark Your Level of Understanding, Related hadith and Connected āyāt are titled sections with the card's own switch, closed at first
             (J183's transliteration and Arabic now ride on the closed row, beside the title). Study Next does the same (read-next-ui.js). -->
        ${intro?.opening ? approachStatusBlockHtml : ""}${statusBlocksHtml}
      </div>
      <div class="ayah-sheet-status ayah-sheet-info" data-ayah-sheet-info${intro?.opening ? " hidden" : ""}>
        <div class="ayah-status-block ayah-sec-group" data-ayah-sheet-related>
          ${ayahSectionHtml({ id: "related", icon: "🔗", title: titleText("related.ayat", t("Related āyāt"), getAppLang()), sub: relatedCount(related), open: uiOpen.sec === "related", body: relatedInfoHtml(related) })}
        </div>
        <div class="ayah-status-block ayah-sec-group" data-ayah-sheet-hadith>
          ${ayahSectionHtml({ id: "hadith", icon: "📜", title: titleText("related.hadith", t("Related hadith"), getAppLang()), open: uiOpen.sec === "hadith", body: hadithInfoHtml(hadith) })}
        </div>
        <div class="ayah-status-block ayah-sec-group" data-ayah-sheet-connected>
          ${ayahSectionHtml({ id: "connected", icon: "🧵", title: titleText("connected.ayat", t("Connected āyāt"), getAppLang()), open: uiOpen.sec === "connected", body: connectedInfoHtml(connected) })}
        </div>${stumbleLinkHtml(unitKey, intro)}
      </div>
      </div>
      </div>
    </div>`;
}

/**
 * `callbacks`: onQuickTask(unitKey, button), onBookmark(unitKey), onNote(unitKey), onAsma(unitKey),
 * onQcr(unitKey), onFileInFolder(unitKey), onPlay(unitKey), onCopy(unitKey),
 * onShare(unitKey), onApproachPicked(unitKey, approachId),
 * onStageChoice(unitKey, approachId, statusId), onPoster(unitKey),
 * onSeeOnWheel(unitKey), onWordTap(occurrenceId), onRelatedJump(surah, ayah),
 * onRung(unitKey) (issue #348 -- the ladder), onClose(). Every action
 * callback fires onClose() FIRST -- several of them (Bookmark, Note, Asma,
 * QCR, File in folder, Make a poster, See on the wheel, a word tap) trigger
 * a re-render of whatever's underneath the sheet, and closing first means
 * that re-render never has to fight this file for a DOM node it is about to
 * remove. A dimmed (`aria-disabled="true"`) item never fires its callback --
 * the explanation beside it is the whole of what it does.
 *
 * Issue #325 -- onApproachPicked/onStageChoice are the two exceptions: they
 * do NOT close the sheet (the whole point is trying more than one stage
 * without reopening the card), so they are wired straight to
 * wireApproachStagePicker() below rather than through fire().
 */
/** QR Lead audit 9, 1 Nov 2026: the tool tiles' columns are a fixed 58px (64px in the window) while their words grow with
    the text, so at 150% "Bookmark" was cut on every phone and tablet, and at 200% Poster, Folder, Share and Asma too
    (320-390px). Measured, never guessed: the row's own sizes are cleared first; only while a word is really wider than
    its tile are all the words made a little smaller together (to 7/10 of their size at most, never below ordinary), and
    only if one is still cut does the row get columns as wide as its widest word, so the tiles take more lines. At ordinary text, on a computer and in Bangla (whose two-word labels wrap at their space)
    nothing is cut and nothing changes. */
export function fitAyahActionRow(row) {
  if (!row) return;
  row.style.removeProperty("grid-template-columns");
  const labels = [...row.querySelectorAll(".ayah-sheet-act-label")];
  labels.forEach((l) => l.style.removeProperty("font-size"));
  if (!row.getClientRects().length) return;
  const shown = labels.filter((l) => l.getClientRects().length);
  const isCut = () => shown.some((l) => l.scrollWidth > l.clientWidth + 1);
  if (!shown.length || !isCut()) return;
  // 1. Every word together a little smaller: no less than 7/10 of its large size, and never below its ordinary size.
  const px = parseFloat(getComputedStyle(shown[0]).fontSize), ordinary = 0.68 * 16;
  const widest = Math.max(...shown.map((l) => l.scrollWidth)), room = Math.min(...shown.map((l) => l.clientWidth));
  const scale = Math.min(1, Math.max(0.7, ordinary / px, room / widest));
  if (scale < 1) shown.forEach((l) => { l.style.fontSize = (px * scale).toFixed(2) + "px"; });
  if (!isCut()) return;
  // 2. Still cut: columns as wide as the widest word (never wider than the row), so the tiles take more lines.
  let need = 0;
  for (const l of shown) {
    const cs = getComputedStyle(l.closest(".ayah-sheet-act"));
    need = Math.max(need, l.scrollWidth + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth));
  }
  row.style.gridTemplateColumns = `repeat(auto-fit, minmax(min(100%, ${Math.ceil(need) + 2}px), 1fr))`;
}
function watchAyahActionRow(row) {
  if (!row || typeof ResizeObserver !== "function") return;
  let lastW = -1;
  // Only a change of the row's WIDTH re-fits it: the fit itself changes only its height. A± changes it too (the card's
  // sides are in rem), so the words are fitted again after A± with no watcher of their own.
  new ResizeObserver(() => { const w = Math.round(row.getBoundingClientRect().width); if (w !== lastW) { lastW = w; fitAyahActionRow(row); } }).observe(row);
  requestAnimationFrame(() => fitAyahActionRow(row));
  if (document.fonts?.ready) document.fonts.ready.then(() => fitAyahActionRow(row));
}

/* QR Lead audit 10 (1 Nov 2026): the pinned header's lines, counted rather than guessed. The header is first laid out as
   ever; only if its items fall on three lines or more does it get .ayah-head-stack (the buttons on line one, the
   reference on line two), and it keeps that only if the header is then really shorter. Never in the computer window
   (data-ayah-win), whose header is one line. */
function headerLines(header) {
  const items = [];
  for (const c of header.children) {
    if (c.getClientRects().length) items.push(c);
  }
  const boxes = items.map((el) => el.getBoundingClientRect()).sort((a, b) => a.top - b.top);
  let lines = 0, bottom = -Infinity;
  for (const b of boxes) { if (b.top >= bottom - 1) { lines++; bottom = b.bottom; } else bottom = Math.max(bottom, b.bottom); }
  return lines;
}
export function fitAyahSheetHeader(header) {
  // MSA · QR phone layout part 2 (11 Nov 2026): the stacking this used to do (audit 10: buttons on line one, the reference on line two) is
  // retired. The header is now always the reference and ✕ on line one and the ONE row [Location][Ayah][‹ ▶ ›][⋮] on line two, so there is
  // nothing left to stack; this only takes off a class a previous version may have left.
  header?.classList.remove("ayah-head-stack");
}
function watchAyahSheetHeader(header) {
  if (!header || typeof ResizeObserver !== "function") return;
  let lastW = -1;
  // A change of WIDTH re-fits it (A± too: the card's sides are rem), and so does a button joining it (– Minimise is
  // added by minimise.js after the card opens). The fit itself changes only the header's height and class.
  new ResizeObserver(() => { const w = Math.round(header.getBoundingClientRect().width); if (w !== lastW) { lastW = w; fitAyahSheetHeader(header); } }).observe(header);
  new MutationObserver(() => fitAyahSheetHeader(header)).observe(header, { childList: true });
  requestAnimationFrame(() => fitAyahSheetHeader(header));
  if (document.fonts?.ready) document.fonts.ready.then(() => fitAyahSheetHeader(header));
}

/** A tap on a section's row opens it and closes the others; a second tap closes it. Painted in place (no redraw).
    `getOpen`/`setOpen` keep which one is open in the caller's own memory. Returns openSection(id). Shared by the Āyah and Unit cards. */
export function wireCardSections(sheet, getOpen, setOpen) {
  const paint = () => sheet.querySelectorAll("[data-ayah-sec]").forEach((sec) => {
    const open = sec.dataset.ayahSec === getOpen();
    sec.classList.toggle("is-open", open);
    sec.querySelector("[data-ayah-sec-toggle]")?.setAttribute("aria-expanded", String(open));
    const body = sec.querySelector("[data-ayah-sec-body]"); if (body) body.hidden = !open;
  });
  const openSection = (id) => { setOpen(id); paint(); };
  sheet.querySelectorAll("[data-ayah-sec-head]").forEach((head) => head.addEventListener("click", (e) => {
    if (e.target.closest("[data-claim-for]")) return; // the 👥 picker beside the Record title is its own control
    const id = head.dataset.ayahSecHead;
    openSection(getOpen() === id ? null : id);
  }));
  sheet.querySelectorAll("[data-ayah-sec-goto]").forEach((b) => b.addEventListener("click", () => openSection(b.dataset.ayahSecGoto)));
  return openSection;
}

export function attachAyahActionSheetHandlers(container, callbacks = {}) {
  const sheet = container.querySelector("[data-ayah-sheet]");
  if (!sheet) return;
  watchAyahActionRow(sheet.querySelector("[data-ayah-sheet-actions]"));
  watchAyahSheetHeader(sheet.querySelector(".ayah-sheet-header"));
  const unitKey = sheet.dataset.unitKey;
  wireApproachSquares(sheet, { onAgain: (approachId) => callbacks.onAgain?.(unitKey, approachId) });
  const putAway = () => { uiOpen.loc = false; uiOpen.menu = false; uiOpen.sec = null; };
  // J199: on a PC the Note, the Writing sheet and the Poster open in block 3, and the card stays in block 2 (`staysOpen`).
  const fire = (fn, beside = false) => { if (!(beside && callbacks.staysOpen?.())) { putAway(); callbacks.onClose?.(); } fn?.(unitKey); };
  const fireUnlessDisabled = (btn, fn, beside = false) => {
    if (!btn) return;
    btn.addEventListener("click", () => {
      if (btn.getAttribute("aria-disabled") === "true") return;
      fire(fn, beside);
    });
  };
  sheet.querySelectorAll("[data-ayah-sheet-close]").forEach((b) => b.addEventListener("click", () => { putAway(); callbacks.onClose?.(); }));
  // The Owner, 2 Dec 2026: 🏠 Home beside ×: the card goes away and the reader is on the landing page.
  // Stumble to Unlock's "Study this āyah's grammar" leaves the page: the page writes this card's place into its own address first (the way-back law, decision 86), so ← Back reopens this card.
  sheet.querySelector("[data-ayah-sheet-stumble-link]")?.addEventListener("click", () => callbacks.onLeave?.(unitKey));
  sheet.querySelector("[data-ayah-sheet-home]")?.addEventListener("click", () => { putAway(); callbacks.onClose?.(); callbacks.onHome?.(); });
  // QR A3: the card's titled sections (Take an Approach, Record Your Progress, Status of Approach, Word by Word), remembered in
  // uiOpen.sec so the card's own redraws (data arriving, a stage pressed) keep the reader's section open.
  const openSection = wireCardSections(sheet, () => uiOpen.sec, (id) => { uiOpen.sec = id; });
  // The Location card (the six unit buttons) and the ⋮ menu: each opens under the row; opening one puts the other away.
  const locBtn = sheet.querySelector("[data-ayah-sheet-location-btn]"), locBox = sheet.querySelector("[data-ayah-sheet-location]");
  const moreBtn = sheet.querySelector("[data-ayah-sheet-more]"), menuBox = sheet.querySelector("[data-ayah-sheet-menu]");
  const paintOpen = () => {
    if (locBox) locBox.hidden = !uiOpen.loc;
    if (menuBox) menuBox.hidden = !uiOpen.menu;
    locBtn?.setAttribute("aria-expanded", String(uiOpen.loc));
    moreBtn?.setAttribute("aria-expanded", String(uiOpen.menu));
    if (uiOpen.menu) fitAyahActionRow(sheet.querySelector("[data-ayah-sheet-actions]"));
  };
  locBtn?.addEventListener("click", () => { uiOpen.loc = !uiOpen.loc; if (uiOpen.loc) uiOpen.menu = false; paintOpen(); });
  moreBtn?.addEventListener("click", () => { uiOpen.menu = !uiOpen.menu; if (uiOpen.menu) uiOpen.loc = false; paintOpen(); });
  // Owner, 7 Oct 2026: ‹ › step the card itself to the previous / next āyah, and 📖 shows this āyah
  // as the Note view does, in a pop-up over the card. Neither closes the card (the caller re-renders
  // it for the new āyah, or lays the pop-up over it, so its Back lands on this same card).
  sheet.querySelectorAll("[data-ayah-sheet-step]").forEach((btn) => {
    btn.addEventListener("click", () => { if (!btn.disabled) callbacks.onStep?.(unitKey, Number(btn.dataset.ayahSheetStep)); });
  });
  sheet.querySelector("[data-ayah-sheet-noteview]")?.addEventListener("click", () => callbacks.onNoteView?.(unitKey));
  sheet.querySelector("[data-ayah-sheet-pick]")?.addEventListener("click", () => callbacks.onPick?.(unitKey));
  // Issue #348 -- the ladder at the card's own top (present only when the
  // caller passed a ladderHtml; wireUnitLadder() itself is a no-op when
  // there is no ".unit-ladder" in the markup). Does not close the sheet --
  // the āyah rung's own callback decides whether tapping it should (the
  // caller treats it as a no-op, since this IS the Ayah Card already).
  wireUnitLadder(sheet, (rungUnitKey) => callbacks.onRung?.(rungUnitKey));
  sheet.querySelectorAll("[data-ayah-related-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [s, a] = btn.dataset.ayahRelatedJump.split(":").map(Number);
      callbacks.onClose?.();
      callbacks.onRelatedJump?.(s, a);
    });
  });
  sheet.querySelectorAll("[data-ayah-hadith-open]").forEach((btn) => {
    btn.addEventListener("click", () => callbacks.onHadithOpen?.(Number(btn.dataset.ayahHadithOpen)));
  });
  sheet.querySelector("[data-ayah-sheet-bookmark]")?.addEventListener("click", () => fire(callbacks.onBookmark));
  // J200: adds without closing the card; the button itself says what happened.
  const quickBtn = sheet.querySelector("[data-ayah-sheet-quick]");
  quickBtn?.addEventListener("click", () => callbacks.onQuickTask?.(unitKey, quickBtn));
  // Decision 94: one 📝 Note; with no Note yet it opens the Note view ready to write.
  const noteBtn = sheet.querySelector("[data-ayah-sheet-note]");
  fireUnlessDisabled(noteBtn, noteBtn?.getAttribute("data-ayah-sheet-note-new") != null ? (callbacks.onTakeNote ?? callbacks.onNote) : callbacks.onNote, true);
  sheet.querySelector("[data-ayah-sheet-writing]")?.addEventListener("click", () => fire(callbacks.onWriting, true));
  sheet.querySelector("[data-ayah-sheet-asma]")?.addEventListener("click", () => fire(callbacks.onAsma));
  sheet.querySelector("[data-ayah-sheet-qcr]")?.addEventListener("click", () => fire(callbacks.onQcr));
  fireUnlessDisabled(sheet.querySelector("[data-ayah-sheet-file-folder]"), callbacks.onFileInFolder);
  sheet.querySelector("[data-ayah-sheet-play]")?.addEventListener("click", () => fire(callbacks.onPlay));
  sheet.querySelector("[data-ayah-sheet-copy]")?.addEventListener("click", () => fire(callbacks.onCopy));
  sheet.querySelector("[data-ayah-sheet-share]")?.addEventListener("click", () => fire(callbacks.onShare));
  // Issue #325 -- "Take an Approach" grown into the full four-stage picker.
  // Neither the select nor a stage button closes the sheet (see this
  // function's own doc comment above) -- the caller re-renders the sheet in
  // place after a stage write lands, so the just-pressed button shows as
  // pressed without the card ever disappearing.
  wireApproachStagePicker(sheet, {
    // QR A3: choosing an Approach is step one; Record Your Progress (step two) opens next.
    onApproachPicked: (approachId) => { if (sheet.querySelector('[data-ayah-sec="record"]')) openSection("record"); callbacks.onApproachPicked?.(unitKey, approachId); },
    onStageChoice: (approachId, statusId) => callbacks.onStageChoice?.(unitKey, approachId, statusId),
  });
  sheet.querySelector("[data-ayah-sheet-poster]")?.addEventListener("click", () => fire(callbacks.onPoster, true));
  // The row's own "Take Note" button (8 Oct 2026; it was the poster hint's button until then) shares data-ayah-sheet-note
  // with the main "Note & more…" item on purpose (I2 -- one callback, two
  // doors in). fireUnlessDisabled() above already wired the FIRST element
  // that attribute matches; querySelectorAll here reaches every remaining
  // one (there is at most one more: the poster hint's own button, and only
  // when it is on screen at all).
  sheet.querySelectorAll("[data-ayah-sheet-note]").forEach((btn, i) => { if (i > 0) fireUnlessDisabled(btn, callbacks.onNote, true); });
  sheet.querySelector("[data-ayah-sheet-see-wheel]")?.addEventListener("click", () => fire(callbacks.onSeeOnWheel));
  // Word-by-Word chips -- one delegated listener rather than one per word
  // (an āyah can carry dozens), the same shape the shared readView/noteView
  // click handler already uses for data-word-occurrence elsewhere.
  sheet.querySelector("[data-ayah-sheet-status]")?.addEventListener("click", (e) => {
    const chip = e.target?.closest?.("[data-word-occurrence]");
    if (!chip) return;
    callbacks.onClose?.();
    callbacks.onWordTap?.(chip.dataset.wordOccurrence);
  });
  // The Owner, 26 Dec 2026: a word of the Full text opens its Word Card, the same way (the card goes, "Back to Āyah card" brings it back).
  // Enter and Space open it as a click does (the words are role="button" spans, so the Arabic flows as one line of text).
  const ft = sheet.querySelector("[data-ayah-sheet-ft]");
  ft?.addEventListener("click", (e) => {
    const w = e.target?.closest?.("[data-word-occurrence]");
    if (!w) return;
    callbacks.onClose?.();
    callbacks.onWordTap?.(w.dataset.wordOccurrence);
  });
  ft?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const w = e.target?.closest?.("[data-word-occurrence]");
    if (!w) return;
    e.preventDefault();
    w.click();
  });
}
