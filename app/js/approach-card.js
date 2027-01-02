// PCF MSA J198 stage 1a -- the ONE Approach Card (the Owner, 28 Dec 2026; demo docs/demos/approach-card-demo.html, "Make sure the JOB is built
// as you shown in DEMO"). It replaces the Approach Walk sheet and the "Track this unit" card: every way into either opens this.
//
// One shell for every Approach: the Approach and unit pickers; status, attempts and difficulty at a glance, expandable; the question, the ways and
// the check; the tools the Approach has today; record your stage; all the Approaches on this unit (squares, list, wheel); and the foot (+1, difficulty, next).
// What differs per Approach is content and lives in approach-tools.js.
//
// This file draws and listens only. It reads and writes nothing itself: the page hands in `host` (below) and every record goes through the page's own
// calls. It can be mounted into any element (`open(id, { mount })`: it fills it and scrolls inside, as the PC's third block wants; `flow: true` lets the
// element's own page scroll it, as the Notes pane does) or over the page (no mount). A mounted card shows ← Back only with `canLeave: true`;
// `onClose` tells whoever lent the element that the card has gone.

import { t, num } from "./i18n.js";
import { getAppLang } from "./prefs.js";
import { escapeHtml } from "./html-escape.js";
import { STATUS_COLORS } from "./mastery-wheel.js";
import { LEVEL_IDS, keyName } from "./ayah-keys.js";
import { familyIdFor, FAMILIES, needsAyahChoice } from "./approach-tools.js";
import { dayAfter } from "./attempts.js";
import { QURAN_DUAS, duaUnit, duaForUnitKey } from "./quran-duas.js";

const DIFF_COLOURS = Object.freeze({
  easy: "#1b6f45", "little-hard": "#7d6c0e", hard: "#b3541e", practice: "#8a4b6b", "not-understood": "#6b2fa0",
  reconcile: "#1f5a9a", clarify: "#0f6b6b", questions: "#a3245f",
});
const NONE_COLOUR = "#4a5673";
const ATTEMPT_COLOURS = Object.freeze([NONE_COLOUR, "#2f6f8f", "#23809a", "#1a8a72", "#13803f"]);

const CSS = `
.ac-root { color: var(--card-text, #13241f); }
.ac-veil { position: fixed; inset: 0; z-index: 1000; background: rgba(10,16,30,.55); display: flex; justify-content: center; }
.ac { display: grid; grid-template-rows: auto auto minmax(0,1fr) auto; grid-template-columns: minmax(0,1fr); background: var(--card-bg, #fff); color: var(--card-text, #13241f); min-width: 0; font-family: 'Inter', system-ui, sans-serif; line-height: 1.45; }
.ac * { box-sizing: border-box; min-width: 0; }
.ac-veil > .ac { width: 100%; max-width: 780px; height: 100dvh; }
@media (min-width: 1100px) { .ac-veil { justify-content: flex-end; } .ac-veil > .ac { max-width: 500px; box-shadow: -8px 0 30px rgba(0,0,0,.3); } }
.ac-mounted { height: 100%; min-height: 0; }
.ac-mounted > .ac { height: 100%; min-height: 0; }
.ac-flow { height: auto; }
.ac-flow > .ac { height: auto; grid-template-rows: auto auto auto auto; border-radius: 12px; overflow: hidden; }
.ac-flow .ac-body { overflow: visible; }
.ac button, .ac select { font: inherit; color: var(--card-text, #13241f); background: var(--card-bg-inset, #f6f2e4); border: 1px solid var(--card-line, #ccc); border-radius: 10px; min-height: 44px; padding: 6px 12px; cursor: pointer; margin: 0; width: auto; }
.ac select { max-width: 100%; text-overflow: ellipsis; }
.ac button:focus-visible, .ac select:focus-visible, .ac input:focus-visible { outline: 3px solid #c9a24b; outline-offset: 2px; }
.ac button.ac-go, .ac button[aria-pressed="true"] { background: var(--card-button-bg, #1F3A6E); color: var(--card-button-text, #fff); border-color: var(--card-button-border, #1F3A6E); font-weight: 600; }
.ac-top { display: flex; gap: 8px; align-items: center; padding: 6px 10px; padding-top: max(6px, env(safe-area-inset-top)); background: #1f3a6e; color: #fff; }
.ac-top b { flex: 1; text-align: center; font: 700 20px/1.1 'Cormorant Garamond', Georgia, serif; }
.ac .ac-top button { background: transparent; color: #fff; border-color: #8fa3cc; }
.ac-pick { display: grid; grid-template-columns: 44px minmax(0,1fr) 44px; gap: 6px; padding: 10px 12px 6px; border-bottom: 1px solid var(--card-line, #ddd); }
.ac .ac-pick > button { padding: 0; font-size: 22px; }
.ac .ac-pick > select { font-weight: 700; font-size: 16px; }
.ac-secname { grid-column: 1 / -1; font-size: 13px; color: var(--card-text-muted, #666); }
.ac-sec { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 4px 12px; justify-content: space-between; align-items: center; font-size: 13px; color: var(--card-text-muted, #666); }
.ac .ac-sec button { min-height: 40px; font-size: 14px; }
.ac-units { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 6px; }
.ac-units label { display: grid; gap: 2px; font-size: 12px; color: var(--card-text-muted, #666); }
.ac-units select { width: 100% !important; font-size: 15px; }
.ac-body { overflow-y: auto; overflow-x: hidden; padding: 12px 12px 24px; display: grid; grid-template-columns: minmax(0,1fr); gap: 14px; align-content: start; }
.ac-fold > summary { display: flex; align-items: center; gap: 10px; min-height: 44px; cursor: pointer; list-style: none; }
.ac-fold > summary::-webkit-details-marker { display: none; }
.ac-fold > summary h3 { flex: 1 1 auto; min-width: 0; }
.ac-fold > summary::after { content: ""; flex: 0 0 auto; width: 34px; height: 18px; border-radius: 9px; background: radial-gradient(circle at 9px 9px, #fff 7px, transparent 7.5px) #6b7a73; }
.ac-fold[open] > summary::after { background: radial-gradient(circle at 25px 9px, #fff 7px, transparent 7.5px) #1F7A4D; }
.ac-fold > div { display: grid; grid-template-columns: minmax(0,1fr); gap: 10px; }
.ac-fold > div [data-ac-record] { display: grid; gap: 10px; }
.ac-fold:not([open]) { padding-block: 4px; }
.ac-unitrow { display: grid; grid-template-columns: minmax(0,1fr); gap: 8px; padding-block: 8px; }
.ac-unitrow .ac-sec { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.ac-unitrow .ac-sec h3 { margin-inline-end: auto; }
.ac-unitrow [data-ac-who] { display: flex; justify-content: flex-end; margin-inline-start: auto; }
.ac-unitrow [data-ac-who] * { margin-block: 0; }
.ac-dua { display: grid; gap: 4px; font-size: 13px; color: var(--card-text-muted, #666); }
.ac-dua select { width: 100%; min-height: 44px; font-size: 15px; }
[data-ac-who]:not(:has([data-claim-for])) { display: none; }
.ac-bars { display: flex; align-items: stretch; gap: 1px; height: 110px; width: 100%; direction: ltr; }
.ac-bars span { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column-reverse; cursor: pointer; }
.ac-bars span[data-on] { outline: 2px solid #fff; }
.ac-bars i { display: block; width: 100%; flex: none; }
.ac-glance { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 8px; }
.ac .ac-glance button { display: grid; gap: 2px; text-align: start; padding: 8px 10px; align-content: start; }
.ac-glance small { font-size: 12px; color: var(--card-text-muted, #666); overflow-wrap: anywhere; }
.ac-glance strong { font-size: 15px; line-height: 1.2; overflow-wrap: anywhere; }
.ac .ac-glance button[aria-expanded="true"] { border-color: #c9a24b; box-shadow: inset 0 -3px #c9a24b; }
.ac-dot { display: inline-block; width: 12px; height: 12px; border-radius: 3px; margin-inline-end: 6px; border: 1px solid #0003; flex: none; }
.ac-panel { background: var(--card-bg-inset, #f6f2e4); border-radius: 12px; padding: 12px; display: grid; grid-template-columns: minmax(0,1fr); gap: 10px; }
.ac-panel h3 { font-size: 15px; margin: 0; color: var(--card-heading, #1F3A6E); }
.ac-panel h4 { margin: 0; font-size: 14px; color: var(--card-heading, #1F3A6E); }
.ac-panel p { margin: 0; overflow-wrap: anywhere; }
.ac-panel .ac button, .ac-panel button { background: var(--card-bg, #fff); }
.ac-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.ac-ar { font: 30px/2 var(--quran-font, 'Amiri', serif); direction: rtl; text-align: center; margin: 0; overflow-wrap: anywhere; }
.ac-pad { display: block; width: 100%; aspect-ratio: 600 / 260; touch-action: none; cursor: crosshair; border: 1px solid var(--card-line, #c9a24b); border-radius: 10px; background: #fbf6ea; }
.ac-ar.ac-covered { filter: blur(9px); cursor: pointer; user-select: none; }
.ac-tr { text-align: center; color: var(--card-text-muted, #666); margin: 0; }
.ac-q { margin: 0; font: 700 23px/1.25 'Cormorant Garamond', Georgia, serif; color: var(--card-heading, #1F3A6E); }
.ac-steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.ac-steps label { display: grid; grid-template-columns: 28px minmax(0,1fr); gap: 8px; align-items: center; min-height: 44px; border-bottom: 1px solid var(--card-line, #ddd); }
.ac-steps input { width: 22px; height: 22px; accent-color: #c9a24b; margin: 0; }
.ac-stages { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; }
.ac .ac-stages button { font-weight: 600; border-width: 2px; }
.ac .ac-stages button[data-ac-stage] { background: var(--stage-bg) !important; color: var(--stage-fg) !important; border-color: transparent; } /* the wheel's own colours, over the night theme's button rule */
.ac .ac-stages button[data-ac-diff] { background: var(--diff-bg) !important; color: #fff !important; border-color: transparent; }
.ac .ac-stages button[data-ac-stage][aria-pressed="true"], .ac .ac-stages button[data-ac-diff][aria-pressed="true"] { border-color: #c9a24b; outline: 2px solid #c9a24b; }
.ac .ac-small button { min-height: 40px; font-size: 13px; }
.ac a.ac-link { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 6px 12px; border-radius: 10px; border: 1px solid var(--card-line, #ccc); background: var(--card-bg, #fff); color: var(--card-text, #13241f); font-weight: 600; text-decoration: none; text-align: center; overflow-wrap: anywhere; }
.ac a.ac-link:focus-visible { outline: 3px solid #c9a24b; outline-offset: 2px; }
.ac-saved { font-weight: 700; color: var(--card-heading, #1F3A6E); }
.ac-result { margin: 0; color: #b3261e; }
.ac-sq { display: grid; grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)); gap: 5px; }
.ac .ac-sq button { padding: 0; font-size: 14px; font-weight: 700; color: #fff; border: 0; position: relative; }
.ac .ac-sq button[aria-current="true"] { outline: 3px solid #c9a24b; outline-offset: 1px; }
.ac-sq sup { position: absolute; top: -6px; inset-inline-end: -3px; background: #f4f6fb; color: #10233a; border-radius: 9px; font-size: 11px; line-height: 1.4; padding: 0 4px; }
.ac-key { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12px; color: var(--card-text-muted, #666); }
.ac-all ul { margin: 0; padding: 0; list-style: none; }
.ac .ac-all button { width: 100%; display: grid; grid-template-columns: 34px minmax(0,1fr) minmax(0,auto); gap: 8px; text-align: start; border: 0; border-bottom: 1px solid var(--card-line, #ddd); border-radius: 0; background: transparent; align-items: center; }
.ac-all button span:last-child { font-size: 12px; color: var(--card-text-muted, #666); text-align: end; }
.ac-all h4 { margin: 12px 0 2px; color: var(--card-heading, #1F3A6E); font-size: 14px; }
.ac-note { font-size: 13px; color: var(--card-text-muted, #666); margin: 0; }
.ac-foot { display: grid; grid-template-columns: minmax(0,1fr); gap: 8px; padding: 8px 12px max(8px, env(safe-area-inset-bottom)); border-top: 1px solid var(--card-line, #ddd); background: var(--card-bg-inset, #fff); }
.ac .ac-foot button { padding: 4px 6px; font-size: 14px; line-height: 1.2; overflow-wrap: anywhere; }
.ac-play { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.ac .ac-play button[data-ac-act="play"] { width: 56px; height: 56px; border-radius: 50%; padding: 0; font-size: 20px; }
.ac-play [data-ac-state] { font-size: 13px; color: var(--card-text-muted, #666); }
.ac-play label, .ac-opts label { display: grid; gap: 2px; font-size: 12px; color: var(--card-text-muted, #666); flex: 1 1 120px; }
.ac-note input[data-ac-topic] { display: block; width: 100%; box-sizing: border-box; min-height: 44px; margin-top: 2px; padding: 8px; font: inherit; font-size: 16px; color: var(--card-text, #111); background: transparent; border: 1px solid currentColor; border-radius: 10px; }
.ac-play label select { width: 100%; }
.ac-listen { display: grid; grid-template-columns: minmax(0,1fr); gap: 4px; }
.ac-listen .opt-cell > label, .ac-listen .opt-note, .ac-listen .recit-off-status { color: var(--card-text-muted, #666); }
.ac-listen .recit-off { margin-top: 0.4rem; }
.ac-listen #drillReadBtn, .ac-listen #drillPlayBtn { display: none; }
.ac .ac-listen .opt-bar-listen > .opt-cell-num { flex: 0 0 5.5rem !important; }
.ac-words { direction: rtl; display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.ac .ac-words button { display: grid; justify-items: center; padding: 4px 10px 8px; background: var(--card-bg, #fff); }
.ac-words i { font: normal 26px/1.8 var(--quran-font, 'Amiri', serif); }
.ac-words small { direction: ltr; font-size: 13px; color: var(--card-text-muted, #666); }
.ac-words button[data-hidden="1"] small { visibility: hidden; }
.ac-ar span.ac-blur { filter: blur(9px); }
.ac input[type="range"] { width: 100%; min-height: 40px; accent-color: #c9a24b; margin: 0; }
.ac-wheel { border: 0; border-radius: 16px; background: #121b2c; color: #f2e8d5; padding: 14px; width: min(640px, 96vw); max-height: 96vh; }
.ac-wheel::backdrop { background: #000a; }
.ac-wheel svg { width: 100%; height: auto; display: block; }
.ac-wheel button { background: transparent; color: #f2e8d5; border: 1px solid #8fa3cc; border-radius: 10px; min-height: 44px; padding: 6px 12px; cursor: pointer; font: inherit; }
.ac-wheel button[aria-pressed="true"] { background: #d9b35c; color: #221904; }
.ac-wheel path { cursor: pointer; }
.ac-wheel svg text { pointer-events: none; font: 600 9px Inter, sans-serif; fill: #fff; }
`;

let styled = false;
function style() {
  if (styled || typeof document === "undefined") return;
  styled = true;
  const el = document.createElement("style");
  el.id = "approachCardStyle";
  el.textContent = CSS;
  document.head.appendChild(el);
}

const pick = (o) => (getAppLang() === "bn" ? (o.bn || o.en) : o.en);

/**
 * host:
 *   approaches()                 -> [{ id, templateId, no, name, sectionName, sectionKey, locked }] in display order
 *   unit(override)               -> { unitKey, unitType, label, chunkKey } (the override, else the unit on screen)
 *   chunk(info)                  -> the records chunk, null (no records yet) or undefined (not loaded); loadChunk(info) -> Promise
 *   statusLabel(id), stages(), stageStyle(id), dateLabel(iso)
 *   status(info, chunk, id), entry(info, chunk, id), attempts(info, chunk, id) -> [iso], difficulty(info, chunk, id) -> levelId | null
 *   unitText(info)               -> { text, translation, words } | null (one āyah units only)
 *   unitAyahs(info)              -> [{ value, label, selected }] for the choose-an-āyah list
 *   pickersHtml(), pick(srcId, value) -> Promise
 *   reviseOn(info, chunk, id) -> "YYYY-MM-DD" | null; setRevise(info, id, on) -> Promise<boolean>
 *   claim(info, id, statusId) -> Promise<boolean>; again(info, id) -> Promise; setDifficulty(info, id, level) -> Promise<boolean>
 *   mountClaimFor(root, selector)
 *   wholeUnitsOnly(id) -> true when marks on single āyāt do not fill a bigger unit for this Approach
 *   quranShares(id, "surah"|"juz"|"hizb") -> Promise<[{ label, parts: [[statusId, share]] }]>
 *   guideHtml(id), breakdownHtml(info, chunk, id), coverageHtml(info, chunk, id)
 *   tools(info, id, family)      -> extra tool buttons [{ act, label, href }]
 *   isUnitOnScreen(info), player() -> { playing, paused, rate, stopAfter, pauseBetween }, playToggle(info, set), playStop(), setRate(n), setPauseBetween(mode), setStopAfter(min)
 *   listened() -> how much of the unit has been listened to, in words ("" when not known)
 *   mountListening(slot) / releaseListening() -> the live reciter, repeat, mode, loop and offline controls move in and back
 *   why (optional, approach-why.js): the "Why this approach?" section, first on the card
 *   act(name, { info, approachId }) -> the page's own actions; showLocked(); chosen(id) (the page's selected Approach)
 */
export function createApproachCard(host) {
  let s = null; // the open card's state
  let holder = null; // the element this instance owns
  let dialog = null; // the wheel dialog
  const ticks = new Map(); // ticked steps, per unit and Approach, for this visit only

  const isOpen = () => !!s;
  const info = () => host.unit(s.unit);
  const list = () => host.approaches();
  const current = () => list().find((a) => a.id === s.id);

  function close() {
    const closed = s?.onClose;
    stopTimer();
    dialog?.close();
    dialog?.remove();
    dialog = null;
    host.releaseListening();
    holder?.remove();
    holder = null;
    s = null;
    closed?.();
  }

  function open(approachId, opts = {}) {
    style();
    if (list().find((a) => a.id === approachId)?.locked) { host.showLocked(); return false; }
    const mount = opts.mount ?? null;
    if (holder && holder.parentElement !== (mount ?? document.body)) { host.releaseListening(); holder.remove(); holder = null; }
    if (!holder) {
      holder = document.createElement("div");
      holder.className = mount ? `ac-root ac-mounted${opts.flow ? " ac-flow" : ""}` : "ac-root ac-over";
      holder.dataset.approachCard = mount ? "mounted" : "over";
      (mount ?? document.body).appendChild(holder);
      wire(holder);
    }
    s = { id: approachId, why: false, how: false, about: false, rec: false, dif: false, level: "surah", bar: null, bars: new Map(), unit: opts.unit ?? null, mounted: !!mount, canLeave: !mount || !!opts.canLeave, onClose: opts.onClose ?? null, backLabel: opts.backLabel ?? t("Back"), back: opts.back ?? null, panel: opts.panel ?? null, sub: opts.sub ?? null, fq: true, fa: true, fs: true, mode: "status", full: false, saved: null, covered: false, coverN: 0, showText: false, hidden: new Set(), hideAll: false, playSet: "unit", listenOpen: false, flow: !!(mount && opts.flow), units: false, pageStudy: null, result: "" };
    resetTools();
    host.chosen(approachId);
    render();
    holder.querySelector("[data-ac-select]")?.focus({ preventScroll: true });
    return true;
  }

  /** Hidden while the reader is away (Word Card, Read, Mushaf); `show()` draws it again where it was. */
  function hide() { if (holder && !s?.mounted) { host.releaseListening(); holder.style.display = "none"; } dialog?.close(); } // mounted, it is part of the page: what opens lies over it
  function show() { if (holder && s) { holder.style.display = ""; render(); } }

  function leave() {
    const back = s?.back;
    close();
    back?.();
  }

  // ---------------------------------------------------------------- drawing

  const colourFor = (mode, chunk, i, id) => {
    if (mode === "attempts") return ATTEMPT_COLOURS[Math.min(4, host.attempts(i, chunk, id).length)];
    if (mode === "difficulty") return DIFF_COLOURS[host.difficulty(i, chunk, id)] ?? NONE_COLOUR;
    const st = host.status(i, chunk, id);
    return st === "not_applicable" ? "repeating-linear-gradient(45deg,#333f5c 0 4px,#5a6685 4px 8px)" : (STATUS_COLORS[st] ?? STATUS_COLORS.not_started);
  };
  const diffName = (id) => (id ? keyName(id, getAppLang()) : t("Not marked"));
  const attemptsWord = (n) => (n === 1 ? t("1 attempt") : t("{n} attempts", { n: num(n) }));
  const valueFor = (mode, chunk, i, id) => (mode === "attempts" ? attemptsWord(host.attempts(i, chunk, id).length)
    : mode === "difficulty" ? diffName(host.difficulty(i, chunk, id)) : host.statusLabel(host.status(i, chunk, id)));
  const modeButtons = () => [["status", t("Status")], ["attempts", t("Attempts")], ["difficulty", t("Difficulty")]]
    .map(([k, l]) => `<button type="button" data-ac-mode="${k}" aria-pressed="${s.mode === k}">${escapeHtml(l)}</button>`).join("");

  function glance(i, chunk) {
    const loading = chunk === undefined;
    const tile = (k, label, colour, value) => `<button type="button" data-ac-panel="${k}" aria-expanded="${s.panel === k}"><small>${escapeHtml(label)} ▾</small><strong>${colour ? `<i class="ac-dot" style="background:${colour}"></i>` : ""}${escapeHtml(value)}</strong></button>`;
    return `<div class="ac-glance">
      ${tile("status", t("Status"), loading ? null : colourFor("status", chunk, i, s.id), loading ? "…" : valueFor("status", chunk, i, s.id))}
      ${tile("attempts", t("Attempts"), loading ? null : colourFor("attempts", chunk, i, s.id), loading ? "…" : num(host.attempts(i, chunk, s.id).length))}
      ${tile("action", t("Action"), null, t("Take it up"))}
    </div>`;
  }

  function panel(i, chunk) {
    if (s.panel !== "attempts" || chunk === undefined) return "";
    {
      const at = host.attempts(i, chunk, s.id);
      return `<div class="ac-panel" data-ac-open="attempts"><h3>${escapeHtml(t("Attempts"))}</h3>
        <p>${at.length ? at.slice().reverse().map((d) => escapeHtml(host.dateLabel(d))).join(", ") : escapeHtml(t("None yet. Recording a stage counts as the first."))}</p>
        <div class="ac-row"><button type="button" class="ac-go" data-ac-act="again">${escapeHtml(t("+1 I did it again"))}</button></div>
        <p class="ac-note">${escapeHtml(t("Many attempts never change your stage by themselves."))}</p></div>`;
    }
    return "";
  }

  /** Status 3 (the Owner, 2 Jan 2027): this Approach in the entire Surah, āyah by āyah, with the way to the wheel. */
  function surahPanel(i, chunk) {
    const entry = chunk === undefined ? null : host.entry(i, chunk, s.id);
    const confirm = chunk === undefined ? "" : entry
      ? `<p class="ac-track-state">${escapeHtml(t("Confirmed:"))} <strong>${escapeHtml(entry.confirmedStatus ? host.statusLabel(entry.confirmedStatus) : "—")}</strong> · <span class="pill pill-${escapeHtml(entry.confirmState ?? "")}">${escapeHtml(entry.confirmState ? t(entry.confirmState) : "")}</span></p>`
      : `<p class="ac-track-state">${escapeHtml(t("Not claimed yet."))}</p>`;
    const body = chunk === undefined ? `<p class="ac-note">${escapeHtml(t("Loading…"))}</p>` : host.coverageHtml(i, chunk, s.id);
    return fold("fs", s.fs, t("Status of this Approach in the entire Surah"), `<div data-ac-open="status">${confirm}${body}</div>${s.flow ? "" : `<div class="ac-row"><button type="button" data-ac-act="exploresurah">${escapeHtml(t("View it in the wheel"))} ›</button></div>`}`);
  }

  /** "What this Approach is" and "Breakdown" stand under the Approach's name, not in Status (the Owner, 2 Jan 2027). */
  function guideRow(i, chunk) {
    const btn = (k, l) => `<button type="button" data-ac-sub="${k}" aria-pressed="${s.sub === k}">${escapeHtml(l)}</button>`;
    const open = s.sub === "guide" ? host.guideHtml(s.id) : s.sub === "breakdown" && chunk !== undefined ? host.breakdownHtml(i, chunk, s.id) : "";
    return `<div class="ac-guiderow"><div class="ac-row">${btn("guide", t("What this Approach is"))}${btn("breakdown", t("Breakdown"))}</div>${open ? `<div class="ac-panel">${open}</div>` : ""}</div>`;
  }

  /** What a tool hid or showed starts afresh on another Approach, unit or āyah. */
  function resetTools() {
    s.covered = false; s.coverN = 0; s.showText = false; s.hidden = new Set(); s.hideAll = false;
    s.tajweed = true; s.meaningEn = getAppLang() !== "bn"; s.meaningBn = !s.meaningEn; s.meaningWbw = false; s.strokes = []; s.topic = null;
  }

  const arLine = (unitText, attrs = "") => `<p class="ac-ar${s.covered ? " ac-covered" : ""}" lang="ar" ${attrs}>${escapeHtml(unitText.text)}</p>`;
  const playerState = (p) => (p.playing ? t("Playing") : p.paused ? t("Paused") : t("Ready"));

  /** The play bar (stage 1b): the app's own player -- Play / Pause, Stop, speed and stop-after. The reciters, repeat, mode, loop and offline
      controls under it are the page's live ones, moved here (host.mountListening) so there is one setting everywhere. */
  function playBar() {
    const p = host.player();
    const rates = [0.75, 1, 1.25];
    return `<div class="ac-play" data-ac-player>
      <button type="button" class="ac-go" data-ac-act="play" aria-label="${escapeHtml(p.playing ? t("Pause") : t("Play"))}">${p.playing ? "⏸" : "▶"}</button>
      <button type="button" data-ac-act="stopplay">⏹ ${escapeHtml(t("Stop"))}</button><span role="status" data-ac-state>${escapeHtml(playerState(p))}</span></div>
      <div class="ac-play ac-opts"><label>${escapeHtml(t("Speed"))}<select data-ac-speed>${rates.map((r) => `<option value="${r}"${r === p.rate ? " selected" : ""}>${escapeHtml(`${num(r)}×`)}</option>`).join("")}</select></label>
      <label>${escapeHtml(t("Pause between"))}<select data-ac-gap>${[["none", t("None")], ["2s", t("2 seconds")], ["ayah", t("Length of the āyah")]].map(([v, l]) => `<option value="${v}"${v === p.pauseBetween ? " selected" : ""}>${escapeHtml(l)}</option>`).join("")}</select></label>
      <label>${escapeHtml(t("Stop after"))}<select data-ac-stopafter>${[0, 10, 20, 30].map((m) => `<option value="${m}"${m === p.stopAfter ? " selected" : ""}>${escapeHtml(m ? t("{n} minutes", { n: num(m) }) : t("When finished"))}</option>`).join("")}</select></label></div>`;
  }
  const listenSlot = () => (s.flow ? "" : `<div class="ac-listen" data-ac-listen-slot></div>`);

  const toggle = (act, on, label) => `<button type="button" data-ac-act="${act}" aria-pressed="${on}">${escapeHtml(label)}</button>`;
  const wordGrid = (words, attr, hidden = () => false) => {
    const bn = getAppLang() === "bn";
    return `<div class="ac-words">${words.map((w) => `<button type="button" ${attr}="${w.position}" data-hidden="${hidden(w) ? 1 : 0}"><i lang="ar">${escapeHtml(w.arabic)}</i><small>${escapeHtml((bn ? w.translation?.bn : "") || w.translation?.en || "")}</small></button>`).join("")}</div>`;
  };
  /** Writing a note opens the app's own note window (The Map); the card comes back when it closes. Nothing is kept here. */
  function noteRow(i) {
    if (s.flow) return ""; // in the Notes pane the reader is already in their notes
    const left = timerLeft();
    return `<div class="ac-row" data-ac-noterow><button type="button" data-ac-act="notenew">📝 ${escapeHtml(t("Write a note"))}</button>${i.unitType === "ayah" ? `<button type="button" data-ac-act="noteold">${escapeHtml(t("Notes on this āyah"))}</button>` : ""}<button type="button" data-ac-act="timer" aria-pressed="${left > 0}">⏱ <span data-ac-timer>${escapeHtml(timerLabel())}</span></button></div>`;
  }

  /** J198 1d: a choice (or a line of the learner's own) that becomes the title of the note they write next. Nothing else keeps it. */
  const TOPICS = Object.freeze({
    reflect: ["Prompt", ["What does it say, plainly?", "What does it teach me about Allah?", "Where does it meet my life today?", "What should I change?"]],
    derive: ["I am looking for", ["A dua", "A Name of Allah", "A lesson about a Prophet", "A miracle"]],
    share: ["With", ["My family", "My class", "A friend", "A group"]],
  });
  const DERIVE_DEFAULT = Object.freeze({ approach_16: 0, approach_17: 1, approach_18: 2, approach_19: 3 });
  function topicRow(a, familyId) {
    if (s.flow) return ""; // no note button there, so a choice would feed nothing
    if (familyId === "live") return `<label class="ac-note">${escapeHtml(t("My one action"))}<input type="text" data-ac-topic maxlength="120" value="${escapeHtml(s.topic ?? "")}"></label>`;
    const [label, items] = TOPICS[familyId];
    // The choice is kept as its place in the list, never as words: a language switch must show (and put in the note) the same choice.
    const def = familyId === "derive" ? DERIVE_DEFAULT[a.templateId] : undefined;
    const chosen = s.topic ?? (def === undefined ? "" : String(def));
    s.topic = chosen;
    return `<div class="ac-play ac-opts"><label>${escapeHtml(t(label))}<select data-ac-topic><option value="">${escapeHtml(t("Choose…"))}</option>${items.map((x, n) => `<option value="${n}"${String(n) === chosen ? " selected" : ""}>${escapeHtml(t(x))}</option>`).join("")}</select></label></div>`;
  }
  /** The words that go into the note title, in the language on screen now. "My one action" stays as typed. */
  function topicWords(a) {
    const set = TOPICS[familyIdFor(a?.templateId, a?.name)];
    if (!set) return (s.topic ?? "").trim();
    return s.topic ? t(set[1][Number(s.topic)]) : "";
  }
  const ayahText = (unitText) => (unitText ? [arLine(unitText), ...(unitText.translation ? [`<p class="ac-tr">${escapeHtml(unitText.translation)}</p>`] : [])] : []);
  const studyNextSlot = (i, onScreen) => (onScreen && i.unitType === "ayah" ? `<div data-ac-studynext></div>` : "");

  const REVISE_STEPS = Object.freeze({ d1: { days: 1 }, d3: { days: 3 }, w1: { days: 7 }, m1: { months: 1 } });
  /** "Revise again" (the demo's Hifz card): a date the learner picks, kept and shown. It is a note to oneself: nothing reminds. */
  function reviseRow(i) {
    const chunk = host.chunk(i);
    if (chunk === undefined) return "";
    const on = host.reviseOn(i, chunk, s.id);
    const opts = [["", t("No date")], ["d1", t("Tomorrow")], ["d3", t("In 3 days")], ["w1", t("In a week")], ["m1", t("In a month")]];
    // The steps are read from today, so none can stand for a date saved earlier: a saved date gets its own selected line.
    const saved = on ? `<option value="keep" selected>${escapeHtml(host.dateLabel(`${on}T12:00:00`))}</option>` : "";
    return `<div class="ac-play ac-opts" data-ac-reviserow><label>${escapeHtml(t("Revise again"))}<select data-ac-revise>${saved}${opts.map(([v, l]) => `<option value="${v}">${escapeHtml(l)}</option>`).join("")}</select></label></div>`;
  }

  /** The tools of the families built so far (stages 1b and 1c), as the approved demo draws them. Returns null for every other family. */
  function familyTools(i, a, family, familyId, unitText) {
    const onScreen = host.isUnitOnScreen(i); // the player and the word list belong to the unit the page is showing
    if (familyId === "listen" || familyId === "listenm") {
      if (!onScreen) return null;
      const parts = [];
      if (a.templateId === "approach_11") {
        const sets = [["unit", t("This unit")], ["fatiha", t("Al-Faatiha")], ["kursi", t("Aayat al-Kursi")], ["quls", t("Al-Ikhlaas, Al-Falaq, An-Naas")]];
        parts.push(`<div class="ac-play ac-opts"><label>${escapeHtml(t("Play set"))}<select data-ac-set>${sets.map(([v, l]) => `<option value="${v}"${v === s.playSet ? " selected" : ""}>${escapeHtml(l)}</option>`).join("")}</select></label></div>`);
      }
      parts.push(playBar());
      const heard = host.listened();
      if (heard) parts.push(`<p class="ac-note" data-ac-heard>${escapeHtml(heard)}</p>`);
      if (familyId === "listenm") parts.push(`<p class="ac-note">${escapeHtml(t("Tick a meaning reciter (English or Bangla) below: each meaning plays after the Arabic."))}</p>`);
      parts.push(listenSlot());
      if (unitText) {
        parts.push(`<div class="ac-row"><button type="button" data-ac-act="showtext" aria-pressed="${s.showText}">${escapeHtml(s.showText ? t("Hide the text") : t("Show the text"))}</button></div>`);
        if (s.showText) parts.push(arLine(unitText) + (familyId === "listenm" && unitText.translation ? `<p class="ac-tr">${escapeHtml(unitText.translation)}</p>` : ""));
      }
      return parts;
    }
    if (familyId === "hifz") {
      if (!onScreen) return null;
      const parts = [];
      const words = unitText?.words ?? [];
      if (words.length) {
        const n = s.covered ? words.length : Math.min(s.coverN, words.length);
        parts.push(`<p class="ac-ar${s.covered ? " ac-covered" : ""}" lang="ar" data-ac-act="uncover" tabindex="0">${words.map((w, k) => `<span class="${k < n && !s.covered ? "ac-blur" : ""}">${escapeHtml(w.arabic)}</span>`).join(" ")}</p>`);
        if (s.covered) parts.push(`<p class="ac-tr">${escapeHtml(t("Tap to uncover"))}</p>`);
        parts.push(`<div class="ac-row"><button type="button" data-ac-act="uncover" aria-pressed="${s.covered || n > 0}">${escapeHtml(s.covered || n > 0 ? t("Show the text") : t("Cover the text"))}</button></div>`);
        parts.push(`<label class="ac-note">${escapeHtml(t("Cover the words, from the start"))}<input type="range" data-ac-cover min="0" max="${words.length}" value="${n}"></label>`);
      }
      parts.push(playBar(), reviseRow(i));
      if (!s.flow) parts.push(`<details data-ac-listenopts${s.listenOpen ? " open" : ""}><summary>${escapeHtml(t("Listening options"))}</summary>${listenSlot()}</details>`);
      return parts;
    }
    if (familyId === "recite") {
      if (!onScreen || !unitText) return null;
      const colour = s.tajweed && unitText.tajweedHtml;
      return [colour ? `<p class="ac-ar" lang="ar" data-ac-tajweed>${unitText.tajweedHtml}</p>` : arLine(unitText),
        ...(unitText.tajweedHtml ? [`<div class="ac-row">${toggle("tajweed", s.tajweed, t("Tajweed colours"))}</div>`] : []),
        playBar(), listenSlot()];
    }
    if (familyId === "meaning") {
      if (!unitText) return null;
      const lines = [s.meaningEn && unitText.translations?.en, s.meaningBn && unitText.translations?.bn].filter(Boolean);
      return [arLine(unitText),
        `<div class="ac-row">${toggle("men", s.meaningEn, "English")}${toggle("mbn", s.meaningBn, "বাংলা")}${unitText.words.length ? toggle("mwbw", s.meaningWbw, t("Word by word")) : ""}</div>`,
        ...lines.map((l) => `<p class="ac-tr">${escapeHtml(l)}</p>`),
        ...(s.meaningWbw ? [wordGrid(unitText.words, "data-ac-gword")] : []), noteRow(i)];
    }
    if (familyId === "write") {
      return [...(unitText ? [arLine(unitText)] : []),
        `<canvas class="ac-pad" data-ac-pad width="600" height="260" role="img" aria-label="${escapeHtml(t("Write here"))}"></canvas>`,
        `<div class="ac-row"><button type="button" data-ac-act="clearpad">${escapeHtml(t("Clear"))}</button><button type="button" data-ac-act="savepad">${escapeHtml(t("Save picture"))}</button></div>`];
    }
    if (familyId === "grammar") {
      if (!unitText?.words?.length) return null;
      return [wordGrid(unitText.words, "data-ac-gword"),
        `<p class="ac-note">${escapeHtml(t("Tap a word to open its Word card: its root and grammar."))}</p>`];
    }
    if (familyId === "journal") return [...(unitText ? [arLine(unitText)] : []), noteRow(i)];
    if (familyId === "wbw" && unitText?.words?.length) {
      return [wordGrid(unitText.words, "data-ac-word", (w) => s.hideAll !== s.hidden.has(w.position)),
        `<div class="ac-row"><button type="button" data-ac-act="hidewords" aria-pressed="${s.hideAll}">${escapeHtml(s.hideAll ? t("Show the meanings") : t("Hide the meanings"))}</button></div>`,
        `<p class="ac-note">${escapeHtml(t("Tap a word to show or hide its meaning. A long press opens its Word card."))}</p>`];
    }
    if (familyId === "story") {
      return [...ayahText(unitText), ...(onScreen ? [playBar(), listenSlot()] : []), noteRow(i)];
    }
    if (familyId === "reflect" || familyId === "derive" || familyId === "share" || familyId === "live") {
      return [...ayahText(unitText), topicRow(a, familyId), noteRow(i)];
    }
    if (familyId === "ruling" || familyId === "scholar") {
      return [...ayahText(unitText), studyNextSlot(i, onScreen), noteRow(i),
        ...(familyId === "ruling" ? [`<p class="ac-note">${escapeHtml(t("A ruling is taken from qualified scholars, so name the source in your note."))}</p>`] : [])];
    }
    if (familyId === "numbers") {
      const words = unitText?.words ?? [];
      return [...ayahText(unitText),
        ...(words.length ? [`<p data-ac-count>${escapeHtml(t("{n} words in this āyah", { n: num(words.length) }))}</p>`, wordGrid(words, "data-ac-gword"),
          `<p class="ac-note">${escapeHtml(t("Tap a word to open its Word card: its root, and where else it comes."))}</p>`] : []), noteRow(i)];
    }
    return null;
  }

  function toolPanel(i, a, family) {
    const unitText = host.unitText(i);
    const choose = needsAyahChoice(family, i.unitType) && !(i.unitType === "page" && s.pageStudy === i.unitKey);
    const parts = [];
    const own = choose ? null : familyTools(i, a, family, familyIdFor(a.templateId, a.name), unitText);
    if (own) parts.push(...own);
    else if (unitText) {
      parts.push(`<p class="ac-ar${s.covered ? " ac-covered" : ""}" lang="ar" ${family.covers ? 'data-ac-act="uncover" tabindex="0"' : ""}>${escapeHtml(unitText.text)}</p>`);
      if (s.covered) parts.push(`<p class="ac-tr">${escapeHtml(t("Tap to uncover"))}</p>`);
      else if (unitText.translation) parts.push(`<p class="ac-tr">${escapeHtml(unitText.translation)}</p>`);
    }
    if (choose && i.unitType === "page") {
      parts.push(`<p data-ac-choose>${escapeHtml(t("Word by Word on the whole page: every āyah, with its words under it."))}</p>`);
      parts.push(`<div class="ac-row"><button type="button" class="ac-go" data-ac-act="studypage">${escapeHtml(t("Study this page"))}</button></div>`);
    } else if (choose) {
      const opts = host.unitAyahs(i).map((o) => `<option value="${o.value}"${o.selected ? " selected" : ""}>${escapeHtml(o.label)}</option>`).join("");
      parts.push(`<p data-ac-choose>${escapeHtml(t("Word by Word studies one āyah at a time. Which āyah of this unit?"))}</p>`);
      parts.push(`<div class="ac-row"><select data-ac-ayah aria-label="${escapeHtml(t("Choose an āyah"))}">${opts}</select><button type="button" class="ac-go" data-ac-act="pickayah">${escapeHtml(t("Study this āyah"))}</button></div>`);
    }
    const buttons = host.tools(i, a.id, family, { pageStudy: s.pageStudy === i.unitKey }).map((b) => (b.href
      ? `<a class="ac-link" href="${escapeHtml(b.href)}" data-ac-stumble>${escapeHtml(b.label)}</a>`
      : `<button type="button" data-ac-act="${escapeHtml(b.act)}" aria-label="${escapeHtml(b.title ?? b.label)}" title="${escapeHtml(b.title ?? b.label)}">${b.icon ? `<span aria-hidden="true">${b.icon}</span> ` : ""}${escapeHtml(b.label)}</button>`));
    if (family.covers && unitText && !own) buttons.unshift(`<button type="button" data-ac-act="uncover" aria-pressed="${s.covered}">${escapeHtml(s.covered ? t("Show the text") : t("Cover the text"))}</button>`);
    if (buttons.length) parts.push(`<div class="ac-row" data-ac-tools>${buttons.join("")}</div>`);
    return parts.length ? `<section class="ac-panel" data-ac-toolpanel><h3>${escapeHtml(pick(family.tool))}</h3>${parts.join("")}</section>` : "";
  }

  function difficultyButtons(i, chunk) {
    const level = chunk === undefined ? null : host.difficulty(i, chunk, s.id);
    return `<div class="ac-stages">${LEVEL_IDS.map((k) => `<button type="button" data-ac-diff="${k}" style="--diff-bg:${DIFF_COLOURS[k]}" aria-pressed="${level === k}">${escapeHtml(keyName(k, getAppLang()))}</button>`).join("")}</div>`;
  }

  /** The Owner, 1 Jan 2027: a section that opens and closes; a redraw keeps the reader's choice. */
  const fold = (key, open, title, body) => `<details class="ac-panel ac-fold" data-ac-fold="${key}"${open ? " open" : ""}><summary><h3>${escapeHtml(title)}</h3></summary><div>${body}</div></details>`;

  /** "This Approach across the whole Quran": one bar per Surah, Juz or Hizb, the share of its āyāt at each stage (Status only). */
  function chartPanel(a) {
    if (!host.quranShares || s.flow) return "";
    const key = `${s.id}|${s.level}`;
    const bars = s.bars.get(key);
    if (bars === undefined) {
      const want = s;
      s.bars.set(key, null);
      Promise.resolve(host.quranShares(s.id, s.level)).then((rows) => { if (s === want) { s.bars.set(key, rows ?? []); render(); } })
        .catch(() => { if (s === want) { s.bars.set(key, "failed"); render(); } });
    }
    const tabs = [["surah", t("Surahs")], ["juz", t("Juz")], ["hizb", t("Hizb")]]
      .map(([k, l]) => `<button type="button" data-ac-level="${k}" aria-pressed="${s.level === k}">${escapeHtml(l)}</button>`).join("");
    const rows = s.bars.get(key);
    const colour = (id) => (STATUS_COLORS[id] === "url(#naHatch)" ? "#5a6685" : STATUS_COLORS[id] ?? STATUS_COLORS.not_started);
    const describe = (r) => `${r.label}: ${r.parts.map(([id, share]) => `${host.statusLabel(id)} ${num(Math.round(share * 100))}%`).join(", ")}`;
    const chart = rows === "failed" ? `<p class="ac-note" role="status">${escapeHtml(t("The chart could not load. Check your connection."))}</p><div class="ac-row"><button type="button" data-ac-act="chartagain">${escapeHtml(t("Try again"))}</button></div>`
      : !rows ? `<p class="ac-note">${escapeHtml(t("Loading…"))}</p>`
      : !rows.length ? `<p class="ac-note">${escapeHtml(t("Nothing to show here yet."))}</p>`
        : `<div class="ac-bars" data-ac-bars>${rows.map((r, k) => `<span title="${escapeHtml(describe(r))}" data-ac-bar="${k}"${s.bar === k ? ' data-on="1"' : ""}>${r.parts.map(([id, share]) => `<i style="height:${(share * 100).toFixed(2)}%;background:${colour(id)}"></i>`).join("")}</span>`).join("")}</div>
          <p class="ac-note" data-ac-barnote>${escapeHtml(rows[s.bar] ? describe(rows[s.bar]) : t("Tap a bar to see that one."))}</p>${host.wholeUnitsOnly?.(s.id) ? `<p class="ac-note" data-ac-wholeonly>${escapeHtml(t("This Approach counts whole units only: a bar fills when you record that Surah, Juz or Hizb as a whole."))}</p>` : ""}`;
    return fold("fq", s.fq, t("Status of this Approach across the whole Quran"), `<div data-ac-chart><div class="ac-row">${tabs}</div>${chart}
      <div class="ac-row"><button type="button" data-ac-act="explore">${escapeHtml(t("Explore it in the wheel"))} ›</button></div></div>`);
  }

  function recordPanel(i, chunk, family) {
    const cur = chunk === undefined ? null : host.status(i, chunk, s.id);
    if (s.saved) {
      const nextOk = i.unitType === "ayah" && host.hasNextAyah(i);
      return `<section class="ac-panel"><div class="ac-saved" data-ac-saved>${escapeHtml(t("Saved as {stage}", { stage: host.statusLabel(s.saved) }))}</div><h3>${escapeHtml(t("What next?"))}</h3>
        <div class="ac-stages">${nextOk ? `<button type="button" data-ac-act="nextayah">${escapeHtml(t("Same Approach on the next āyah"))}</button>` : ""}<button type="button" data-ac-act="another">${escapeHtml(t("Another Approach"))}</button><button type="button" data-ac-act="reading">${escapeHtml(t("Back to reading"))}</button><button type="button" data-ac-act="change">${escapeHtml(t("Change the stage"))}</button></div></section>`;
    }
    const stages = host.stages();
    const btn = (st, extra = "") => `<button type="button" data-ac-stage="${st.id}" style="${st.style}" aria-pressed="${cur === st.id}"${extra}>${escapeHtml(st.label)}</button>`;
    return `<section data-ac-record><p>${escapeHtml(pick(family.check))}</p>
      <div class="ac-stages">${stages.filter((x) => !x.extra).map((x) => btn(x)).join("")}</div>
      <div class="ac-stages ac-small">${stages.filter((x) => x.extra).map((x) => btn(x)).join("")}</div>
      <p class="ac-result" role="alert" data-ac-result>${escapeHtml(s.result)}</p></section>`;
  }

  function allPanel(i, chunk, items) {
    const loading = chunk === undefined;
    const sections = [];
    for (const a of items) {
      let sec = sections.find((x) => x.key === a.sectionKey);
      if (!sec) sections.push(sec = { key: a.sectionKey, name: a.sectionName, items: [] });
      sec.items.push(a);
    }
    const squares = items.map((a) => {
      const n = loading || a.locked ? 0 : host.attempts(i, chunk, a.id).length;
      const value = loading ? "…" : valueFor(s.mode, chunk, i, a.id);
      return `<button type="button" data-ac-go="${escapeHtml(a.id)}" style="background:${loading || a.locked ? NONE_COLOUR : colourFor(s.mode, chunk, i, a.id)}" aria-current="${a.id === s.id}" title="${escapeHtml(`${a.name}: ${value}`)}" aria-label="${escapeHtml(`${num(a.no)}. ${a.name}: ${value}`)}">${a.locked ? "🔒" : escapeHtml(num(a.no))}${s.mode === "attempts" && n ? `<sup>${num(n)}</sup>` : ""}</button>`;
    }).join("");
    const legend = s.mode === "attempts"
      ? escapeHtml(t("Darker blue to green: 1, 2, 3, then 4 or more. The small number is the count."))
      : s.mode === "difficulty"
        ? [[null, t("Not marked")], ...LEVEL_IDS.map((k) => [k, keyName(k, getAppLang())])].map(([k, l]) => `<span><i class="ac-dot" style="background:${DIFF_COLOURS[k] ?? NONE_COLOUR}"></i>${escapeHtml(l)}</span>`).join("")
        : host.stages().map((x) => `<span><i class="ac-dot" style="background:${STATUS_COLORS[x.id] === "url(#naHatch)" ? "#5a6685" : STATUS_COLORS[x.id]}"></i>${escapeHtml(x.label)}</span>`).join("");
    const full = !s.full ? "" : `<div class="ac-all">${sections.map((sec) => `<h4>${escapeHtml(sec.name)}</h4><ul>${sec.items.map((a) => `<li><button type="button" data-ac-go="${escapeHtml(a.id)}"><b>${escapeHtml(num(a.no))}</b><span>${a.locked ? "🔒 " : ""}${escapeHtml(a.name)}</span><span>${loading || a.locked ? "" : `<i class="ac-dot" style="background:${colourFor("status", chunk, i, a.id)}"></i>${escapeHtml(valueFor("status", chunk, i, a.id))}<br>${escapeHtml(`${valueFor("attempts", chunk, i, a.id)}, ${valueFor("difficulty", chunk, i, a.id)}`)}`}</span></button></li>`).join("")}</ul>`).join("")}</div>`;
    return fold("fa", s.fa, i.unitType === "ayah" ? t("Status of this āyah in all Approaches") : t("Status of this unit in all Approaches"), `<div class="ac-row" style="justify-content:space-between">${modeButtons()}<button type="button" data-ac-act="wheel">${escapeHtml(t("Open the wheel"))}</button></div>
      <div class="ac-sq">${squares}</div><div class="ac-key">${legend}</div>
      <button type="button" data-ac-act="full" aria-expanded="${s.full}">${escapeHtml(s.full ? t("Hide the list") : t("Show names and details"))}</button>${full}`);
  }

  function render() {
    if (!s || !holder) return;
    const items = list();
    const a = current();
    if (!a) { close(); return; }
    const i = info();
    let chunk = host.chunk(i);
    if (chunk === undefined) {
      const want = s;
      Promise.resolve(host.loadChunk(i)).then(() => { if (s === want && host.chunk(info()) !== undefined) render(); }).catch(() => {});
    }
    const family = FAMILIES[familyIdFor(a.templateId, a.name)];
    const body = holder.querySelector(".ac-body");
    const scroll = body?.scrollTop ?? 0;
    const focusKey = holder.contains(document.activeElement) ? keyOf(document.activeElement) : null;
    const next = nextOpen(1);
    const optgroups = [];
    for (const x of items) {
      let g = optgroups.find((y) => y.key === x.sectionKey);
      if (!g) optgroups.push(g = { key: x.sectionKey, name: x.sectionName, items: [] });
      g.items.push(x);
    }
    const options = optgroups.map((g) => `<optgroup label="${escapeHtml(g.name)}">${g.items.map((x) => `<option value="${escapeHtml(x.id)}"${x.id === s.id ? " selected" : ""}>${x.locked ? "🔒 " : ""}${escapeHtml(`${num(x.no)}. ${x.name}`)}</option>`).join("")}</optgroup>`).join("");
    const ticked = ticks.get(`${i.unitKey}|${s.id}`);
    // The Owner, 3 Jan 2027: "Choose a Unit" is a title like the others, in one bar with the unit (its pickers open inside the same bar)
    // and the person at the right end.
    const unitRow = `<div class="ac-unitrow ac-panel"><div class="ac-sec"><h3>${escapeHtml(s.unit ? t("Unit") : t("Choose a Unit"))}</h3>${s.unit ? `<span data-ac-unit>${escapeHtml(i.label)}</span>` : `<button type="button" data-ac-act="units" data-ac-unit aria-expanded="${s.units}">${escapeHtml(i.label)} ▾</button>`}<div data-ac-who><span data-ac-who-anchor></span></div></div>
        ${s.units && !s.unit ? `<div class="ac-units" data-ac-units>${host.pickersHtml()}</div>` : ""}</div>`;
    // The Owner, 31 Dec 2026 (10. Dua Memorising): "This should show a list of Dua that are clear to identify and user can select to
    // memorise and track"; 2 Jan 2027: "All 64". Choosing one makes it the card's Study Unit (its āyah, or the Range of its āyāt), so
    // the memorising tools work on it and its stage, attempts and difficulty are saved on it, as for any unit.
    const duaNow = duaForUnitKey(i.unitKey);
    const duaRow = a.templateId !== "approach_09" || s.unit ? "" : `<label class="ac-dua">${escapeHtml(t("Choose a du'ā of the Qur'an"))}<select data-ac-dua>
        <option value="">${escapeHtml(t("Choose…"))}</option>${QURAN_DUAS.map((d) => `<option value="${d.n}"${duaNow?.n === d.n ? " selected" : ""}>${escapeHtml(`${num(d.n)}. ${num(d.surah)}:${num(d.from)}${d.to !== d.from ? `–${num(d.to)}` : ""} · ${d.opening}`)}</option>`).join("")}</select></label>`;
    const about = fold("about", s.about, t("What is this Approach about?"), `${host.why?.aboutHtml(a.templateId) || host.guideHtml(s.id)}<h2 class="ac-q">${escapeHtml(pick(family.question))}</h2>
        <ol class="ac-steps">${family.steps.map((st, n) => `<li><label><input type="checkbox" data-ac-tick="${n}"${ticked?.has(n) ? " checked" : ""}>${escapeHtml(pick(st))}</label></li>`).join("")}</ol>`);
    let panelHtml = "";
    if (s.panel === "status") panelHtml = `${chartPanel(a)}${allPanel(i, chunk, items)}${surahPanel(i, chunk)}`;
    else if (s.panel === "attempts") panelHtml = panel(i, chunk);
    else if (s.panel === "action") panelHtml = toolPanel(i, a, family) || `<p class="ac-note">${escapeHtml(t("No tools for this Approach yet."))}</p>`;
    const why = !host.why ? "" : fold("why", s.why, t("Why this approach?"), s.why ? host.why.html(a.templateId) : "");
    // The Owner, 3 Jan 2027: "How do we do it?" under About, for an Approach that has words for it.
    const howWords = host.why?.howHtml(a.templateId) ?? "";
    const how = howWords ? fold("how", s.how, t("How do we do it?"), howWords) : "";
    const bodyHtml = `${guideRow(i, chunk)}${why}${about}${how}${unitRow}${duaRow}${glance(i, chunk)}${panelHtml}
        ${fold("record", s.rec || !!s.saved, t("Record Your Progress"), recordPanel(i, chunk, family))}
        ${fold("difficulty", s.dif, t("Assess Your Difficulty Level"), `${difficultyButtons(i, chunk)}<p class="ac-result" role="alert">${escapeHtml(s.difResult ?? "")}</p>`)}`;
    const card = `<article class="ac" role="${s.mounted ? "region" : "dialog"}"${s.mounted ? "" : ' aria-modal="true"'} aria-label="${escapeHtml(t("Approach Card"))}">
      <div class="ac-top">${!s.canLeave ? "" : `<button type="button" data-ac-act="leave" title="${escapeHtml(s.backLabel)}">← ${escapeHtml(t("Back"))}</button>`}<b>${escapeHtml(t("Approach Card"))}</b><button type="button" data-ac-act="wheel">${escapeHtml(t("Wheel"))}</button></div>
      <div class="ac-pick"><div class="ac-secname">${escapeHtml(a.sectionName)}</div><button type="button" data-ac-act="prev" aria-label="${escapeHtml(t("Previous Approach"))}">‹</button><select data-ac-select aria-label="${escapeHtml(t("Choose an Approach"))}">${options}</select><button type="button" data-ac-act="next" aria-label="${escapeHtml(t("Next Approach"))}">›</button>
      </div>
      <div class="ac-body">${bodyHtml}</div>
      <div class="ac-foot"><button type="button" class="ac-go" data-ac-act="nx">${escapeHtml(t("Next: {name}", { name: next?.name ?? a.name }))}</button></div>
    </article>`;
    const liveFocus = holder.contains(document.activeElement) && !focusKey ? document.activeElement : null; // a live listening control keeps the focus
    host.releaseListening(); // the live controls go home before this redraw, or it would destroy them
    holder.innerHTML = s.mounted ? card : `<div class="ac-veil">${card}</div>`;
    if (s.why || s.about || s.how) host.why?.load(a.templateId, () => { if (s && s.id === a.id) render(); });
    const slot = holder.querySelector("[data-ac-listen-slot]");
    if (slot) host.mountListening(slot);
    const studyBox = holder.querySelector("[data-ac-studynext]");
    if (studyBox) host.mountStudyNext(studyBox, info());
    paintPad();
    if (liveFocus?.isConnected) liveFocus.focus({ preventScroll: true });
    holder.querySelector(".ac-body").scrollTop = scroll;
    host.mountClaimFor(holder, "[data-ac-who-anchor]");
    if (focusKey) holder.querySelector(focusKey)?.focus({ preventScroll: true });
    if (dialog?.open) drawWheel();
  }

  /** A selector that finds the same control again after a redraw. */
  function keyOf(el) {
    for (const name of ["data-ac-act", "data-ac-level", "data-ac-panel", "data-ac-stage", "data-ac-diff", "data-ac-mode", "data-ac-sub", "data-ac-go", "data-ac-tick", "data-ac-src", "data-ac-dua", "data-ac-select", "data-ac-ayah", "data-ac-revise"]) {
      if (el?.hasAttribute?.(name)) { const v = el.getAttribute(name); return v === "" ? `[${name}]` : `[${name}="${CSS_ESC(v)}"]`; }
    }
    return null;
  }
  const CSS_ESC = (v) => String(v).replace(/["\\]/g, "\\$&");

  function nextOpen(step) {
    const items = list();
    const at = items.findIndex((x) => x.id === s.id);
    for (let k = 1; k <= items.length; k++) {
      const x = items[(at + step * k + items.length * k) % items.length];
      if (x && !x.locked) return x;
    }
    return null;
  }

  function choose(id) {
    const a = list().find((x) => x.id === id);
    if (!a) return;
    if (a.locked) { host.showLocked(); render(); return; }
    host.why?.reset(); s.id = id; s.saved = null; resetTools(); s.result = ""; s.difResult = ""; s.sub = null; s.bar = null; // the open panel (Status, Attempts, Action) stays open
    host.chosen(id);
    render();
    holder.querySelector(".ac-body").scrollTop = 0;
  }

  // ---------------------------------------------------------------- the wheel dialog

  function drawWheel() {
    const items = list();
    const i = info();
    const chunk = host.chunk(i);
    const n = items.length;
    const q = (ang, r) => [Math.sin(ang) * r, -Math.cos(ang) * r].map((v) => v.toFixed(1)).join(" ");
    const slices = items.map((a, k) => {
      const p = (k / n) * Math.PI * 2, z = ((k + 1) / n) * Math.PI * 2, m = (p + z) / 2, deg = (m * 180) / Math.PI - 90 + (m > Math.PI ? 180 : 0);
      const colour = chunk === undefined || a.locked ? NONE_COLOUR : colourFor(s.mode, chunk, i, a.id);
      const fill = String(colour).startsWith("repeating") ? "#5a6685" : colour;
      const name = a.name.length > 21 ? `${a.name.slice(0, 20)}…` : a.name;
      return `<path data-ac-go="${escapeHtml(a.id)}" d="M${q(p, 95)}L${q(p, 228)}A228 228 0 0 1 ${q(z, 228)}L${q(z, 95)}A95 95 0 0 0 ${q(p, 95)}Z" fill="${fill}" stroke="${a.id === s.id ? "#e0bd6b" : "#121b2c"}" stroke-width="${a.id === s.id ? 3 : 1.5}"><title>${escapeHtml(`${num(a.no)}. ${a.name}: ${chunk === undefined ? "…" : valueFor(s.mode, chunk, i, a.id)}`)}</title></path><text transform="translate(${q(m, 162)}) rotate(${deg.toFixed(1)})" text-anchor="middle" dy="3">${escapeHtml(name)}</text><text transform="translate(${q(m, 239)})" text-anchor="middle" dy="3">${escapeHtml(num(a.no))}</text>`;
    }).join("");
    const started = chunk === undefined ? 0 : items.filter((a) => host.status(i, chunk, a.id) !== "not_started").length;
    const attempts = chunk === undefined ? 0 : items.reduce((sum, a) => sum + host.attempts(i, chunk, a.id).length, 0);
    dialog.innerHTML = `<div class="ac-row" style="justify-content:space-between;margin-bottom:8px"><div class="ac-row">${modeButtons()}</div><button type="button" data-ac-act="closewheel">${escapeHtml(t("Close"))}</button></div>
      <svg viewBox="-250 -250 500 500" role="img" aria-label="${escapeHtml(t("Wheel of all Approaches"))}">${slices}<circle r="88" fill="#1b2a41" stroke="#c9a24b" stroke-width="2"/><text text-anchor="middle" y="-6" style="font:700 16px 'Cormorant Garamond',serif;fill:#e0bd6b">${escapeHtml(t("{n} of {total} started", { n: num(started), total: num(n) }))}</text><text text-anchor="middle" y="14" style="font-size:11px">${escapeHtml(attemptsWord(attempts))}</text></svg>
      <p class="ac-note" style="color:#b9c2d4">${escapeHtml(t("Tap a slice to open its Approach Card."))}</p>`;
  }

  function openWheel() {
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "ac-wheel";
      dialog.setAttribute("aria-label", t("Wheel of all Approaches"));
      document.body.appendChild(dialog);
      dialog.addEventListener("click", (e) => {
        const go = e.target.closest("[data-ac-go]");
        if (go) { const id = go.getAttribute("data-ac-go"); dialog.close(); choose(id); return; }
        const mode = e.target.closest("[data-ac-mode]");
        if (mode) { s.mode = mode.dataset.acMode; drawWheel(); render(); return; }
        if (e.target.closest("[data-ac-act=closewheel]")) dialog.close();
      });
    }
    drawWheel();
    dialog.showModal();
  }

  // ---------------------------------------------------------------- input

  // ---------------------------------------------------------------- writing paper and the 5 minute timer (nothing is kept)
  const PAD_W = 600, PAD_H = 260;
  function paintPad() {
    const pad = holder?.querySelector("[data-ac-pad]");
    if (!pad || !s) return;
    const g = pad.getContext("2d");
    g.fillStyle = "#fbf6ea"; g.fillRect(0, 0, PAD_W, PAD_H);
    g.strokeStyle = "#1b2233"; g.lineWidth = 4; g.lineCap = "round"; g.lineJoin = "round";
    for (const line of s.strokes) {
      g.beginPath(); g.moveTo(line[0][0], line[0][1]);
      for (const [x, y] of line.length > 1 ? line : [line[0], line[0]]) g.lineTo(x, y);
      g.stroke();
    }
  }
  const padPoint = (pad, e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * PAD_W / r.width, (e.clientY - r.top) * PAD_H / r.height]; };
  function savePad() {
    const pad = holder?.querySelector("[data-ac-pad]");
    pad?.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `writing-${String(info().unitKey).replace(/[^a-z0-9]+/gi, "-")}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, "image/png");
  }
  let timerEnd = 0, timerTick = null, timerDone = false;
  const timerLeft = () => Math.max(0, Math.round((timerEnd - Date.now()) / 1000));
  function timerLabel() {
    const left = timerLeft();
    if (left > 0) return `${num(Math.floor(left / 60))}:${num(Math.floor((left % 60) / 10))}${num(left % 10)}`;
    return timerDone ? t("Time is up") : t("5 minute timer");
  }
  function paintTimer() { const e = holder?.querySelector("[data-ac-timer]"); if (e) { e.textContent = timerLabel(); e.parentElement.setAttribute("aria-pressed", String(timerLeft() > 0)); } }
  function stopTimer() { clearInterval(timerTick); timerEnd = 0; timerDone = false; }
  function toggleTimer() {
    if (timerLeft() > 0) { stopTimer(); paintTimer(); return; }
    stopTimer();
    timerEnd = Date.now() + 5 * 60000;
    timerTick = setInterval(() => { if (!timerLeft()) { clearInterval(timerTick); timerEnd = 0; timerDone = true; } paintTimer(); }, 500);
    paintTimer();
  }

  let pressTimer = null, longPressed = false;
  const openWord = (el) => { longPressed = true; host.act("wordcard", { info: info(), approachId: s.id, value: Number(el.dataset.acWord) }); };
  function wire(root) {
    // A long press (or a right click) on a word opens its Word card; a tap only shows or hides its meaning.
    root.addEventListener("pointerdown", (e) => {
      const w = e.target.closest("[data-ac-word]");
      if (!s || !w || e.button !== 0) return;
      longPressed = false;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => openWord(w), 550);
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) root.addEventListener(type, () => clearTimeout(pressTimer), true);
    let line = null;
    root.addEventListener("pointerdown", (e) => {
      const pad = e.target.closest("[data-ac-pad]");
      if (!s || !pad || e.button !== 0) return;
      e.preventDefault(); pad.setPointerCapture?.(e.pointerId);
      line = [padPoint(pad, e)]; s.strokes.push(line); paintPad();
    });
    root.addEventListener("pointermove", (e) => { const pad = line && e.target.closest("[data-ac-pad]"); if (pad) { line.push(padPoint(pad, e)); paintPad(); } });
    for (const type of ["pointerup", "pointercancel"]) root.addEventListener(type, () => { line = null; });
    root.addEventListener("contextmenu", (e) => {
      const w = e.target.closest("[data-ac-word]");
      if (!s || !w) return;
      e.preventDefault(); clearTimeout(pressTimer);
      if (!longPressed) openWord(w);
    });
    root.addEventListener("input", (e) => {
      if (s && e.target.matches("input[data-ac-topic]")) { s.topic = e.target.value; return; }
      if (!s || !e.target.matches("[data-ac-cover]")) return;
      s.covered = false; s.coverN = Number(e.target.value);
      // Only the blur and the button change while dragging: redrawing would drop the slider from under the finger.
      root.querySelectorAll(".ac-ar span").forEach((sp, k) => sp.classList.toggle("ac-blur", k < s.coverN));
      root.querySelector(".ac-ar")?.classList.remove("ac-covered");
      const b = root.querySelector('button[data-ac-act="uncover"]');
      if (b) { b.textContent = s.coverN > 0 ? t("Show the text") : t("Cover the text"); b.setAttribute("aria-pressed", String(s.coverN > 0)); }
    });
    root.addEventListener("toggle", (e) => {
      if (!s) return;
      if (e.target.matches?.("[data-ac-listenopts]")) s.listenOpen = e.target.open;
      const f = e.target.dataset?.acFold;
      if (f === "why" || f === "how" || f === "about") { if (s[f] !== e.target.open) { s[f] = e.target.open; render(); } return; } // the text loads when the section is first opened
      if (f === "fq" || f === "fa" || f === "fs") { s[f] = e.target.open; return; }
      if (f === "record") s.rec = e.target.open; else if (f === "difficulty") s.dif = e.target.open;
    }, true);
    root.addEventListener("input", (e) => { host.why?.input(e); });
    root.addEventListener("change", (e) => { if (host.why?.input(e) && e.target.dataset.whyF === "t") render(); });
    root.addEventListener("click", async (e) => {
      if (!s) return;
      if (e.target.closest("[data-why]")) { const a = list().find((x) => x.id === s.id); await host.why?.click(e, a?.templateId, () => { if (s) render(); }); return; }
      const gw = e.target.closest("[data-ac-gword]");
      if (s && gw && root.contains(gw)) { await host.act("wordcard", { info: info(), approachId: s.id, value: Number(gw.dataset.acGword) }); return; }
      const el = e.target.closest("[data-ac-act],[data-ac-panel],[data-ac-stage],[data-ac-diff],[data-ac-mode],[data-ac-sub],[data-ac-go],[data-ac-word],[data-ac-gword],[data-ac-level],[data-ac-bar]");
      if (!el || !root.contains(el)) return;
      const d = el.dataset;
      if (d.acWord) {
        if (longPressed) { longPressed = false; return; }
        const p = Number(d.acWord);
        if (s.hidden.has(p)) s.hidden.delete(p); else s.hidden.add(p);
        render(); return;
      }
      if (d.acStage) {
        el.disabled = true;
        const want = s;
        const ok = await host.claim(info(), s.id, d.acStage).catch(() => false);
        if (s !== want) return;
        if (ok) { s.saved = d.acStage; s.result = ""; s.bars.clear(); /* the whole-Quran chart is read afresh with this stage in it */ } else s.result = t("That save did not go through.");
        render();
        return;
      }
      if (d.acDiff) {
        el.disabled = true;
        const want = s;
        const i = info();
        const now = host.difficulty(i, host.chunk(i), s.id);
        const ok = await host.setDifficulty(i, s.id, now === d.acDiff ? null : d.acDiff).catch(() => false);
        if (s !== want) return;
        s.difResult = ok ? "" : t("That save did not go through.");
        render();
        return;
      }
      if (d.acPanel) { s.panel = s.panel === d.acPanel ? null : d.acPanel; s.fq = s.fa = s.fs = true; render(); return; }
      if (d.acLevel) { s.level = d.acLevel; s.bar = null; render(); return; }
      if (d.acBar !== undefined) { s.bar = Number(d.acBar); render(); return; }
      if (d.acSub) { s.sub = s.sub === d.acSub ? null : d.acSub; render(); return; }
      if (d.acMode) { s.mode = d.acMode; render(); return; }
      if (d.acGo) { choose(d.acGo); return; }
      switch (d.acAct) {
        case "leave": leave(); return;
        case "prev": { const x = nextOpen(-1); if (x) choose(x.id); return; }
        case "next": case "nx": { const x = nextOpen(1); if (x) choose(x.id); return; }
        case "units": s.units = !s.units; render(); return;
        case "wheel": openWheel(); return;
        case "full": s.full = !s.full; render(); return;
        case "uncover": { const on = !(s.covered || s.coverN > 0); s.covered = on; s.coverN = 0; render(); return; }
        case "showtext": s.showText = !s.showText; render(); return;
        case "tajweed": s.tajweed = !s.tajweed; render(); return;
        case "men": s.meaningEn = !s.meaningEn; render(); return;
        case "mbn": s.meaningBn = !s.meaningBn; render(); return;
        case "mwbw": s.meaningWbw = !s.meaningWbw; render(); return;
        case "clearpad": s.strokes = []; paintPad(); return;
        case "savepad": savePad(); return;
        case "timer": toggleTimer(); return;
        case "hidewords": s.hideAll = !s.hideAll; s.hidden = new Set(); render(); return;
        case "play": await host.playToggle(info(), s.playSet); return;
        case "stopplay": host.playStop(); return;
        case "change": s.saved = null; render(); return;
        case "chartagain": s.bars.delete(`${s.id}|${s.level}`); render(); return;
        case "again": {
          el.disabled = true;
          const want = s;
          await host.again(info(), s.id).catch(() => {});
          if (s === want) render();
          return;
        }
        case "studypage": s.pageStudy = info().unitKey; s.saved = null; await host.act("studypage", { info: info(), approachId: s.id }); return;
        case "pickayah": {
          const n = Number(holder.querySelector("[data-ac-ayah]")?.value);
          if (!n) return;
          s.saved = null; await host.act("pickayah", { info: info(), approachId: s.id, value: n }); render(); return;
        }
        case "notenew": await host.act("notenew", { info: info(), approachId: s.id, value: topicWords(list().find((a) => a.id === s.id)) }); return;
        case "nextayah": s.saved = null; resetTools(); await host.act("nextayah", { info: info(), approachId: s.id }); render(); return;
        case "another": leave(); return;
        default: await host.act(d.acAct, { info: info(), approachId: s.id });
      }
    });
    root.addEventListener("change", async (e) => {
      if (!s) return;
      if (e.target.matches("[data-ac-select]")) { choose(e.target.value); return; }
      if (e.target.matches("[data-ac-revise]")) {
        const want = s, v = e.target.value, i = info();
        if (v === "keep") return;
        e.target.disabled = true;
        const ok = await host.setRevise(i, s.id, v ? dayAfter(new Date(), REVISE_STEPS[v]) : null).catch(() => false);
        if (s !== want) return;
        s.result = ok ? "" : t("That save did not go through.");
        render();
        return;
      }
      if (e.target.matches("select[data-ac-topic]")) { s.topic = e.target.value; return; }
      if (e.target.matches("[data-ac-speed]")) { host.setRate(Number(e.target.value)); return; }
      if (e.target.matches("[data-ac-gap]")) { host.setPauseBetween(e.target.value); return; } // applies from the next Play
      if (e.target.matches("[data-ac-stopafter]")) { host.setStopAfter(Number(e.target.value)); return; }
      if (e.target.matches("[data-ac-set]")) { host.playStop(); s.playSet = e.target.value; return; }
      if (e.target.matches("[data-ac-tick]")) {
        const key = `${info().unitKey}|${s.id}`;
        const set = ticks.get(key) ?? new Set();
        const n = Number(e.target.dataset.acTick);
        if (e.target.checked) set.add(n); else set.delete(n);
        ticks.set(key, set);
        return;
      }
      if (e.target.matches("[data-ac-dua]")) {
        const d = QURAN_DUAS.find((x) => String(x.n) === e.target.value);
        if (!d) return;
        const want = s;
        await host.act("pickdua", { info: info(), approachId: s.id, value: duaUnit(d) });
        if (s !== want) return;
        s.saved = null; resetTools(); s.result = "";
        render();
        holder.querySelector("[data-ac-dua]")?.focus();
        return;
      }
      if (e.target.matches("[data-ac-src]")) {
        const want = s, srcId = e.target.dataset.acSrc;
        await host.pick(srcId, e.target.value);
        if (s !== want) return;
        s.saved = null; resetTools(); s.result = "";
        render();
        holder.querySelector(`[data-ac-src="${srcId}"]`)?.focus();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !s || s.mounted || holder?.style.display === "none" || dialog?.open) return;
    leave();
  });

  return {
    open, close, hide, show, leave, isOpen,
    repaint: () => render(),
    paintPlayer: () => {
      if (!s || !holder) return;
      const p = host.player(), b = holder.querySelector('[data-ac-act="play"]'), st = holder.querySelector("[data-ac-state]");
      if (b) { b.textContent = p.playing ? "⏸" : "▶"; b.setAttribute("aria-label", p.playing ? t("Pause") : t("Play")); }
      if (st) st.textContent = playerState(p);
    },
    state: () => (s ? { id: s.id, pageStudy: s.pageStudy } : null),
    isHidden: () => holder?.style.display === "none",
  };
}
