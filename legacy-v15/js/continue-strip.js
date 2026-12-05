// F-074 — Continue strip (Phase 7, Bookmarks/programs/routines)
//
// I2: pure renderer, HTML in/out, never touches Firebase or bookmarks.js
// itself -- same contract every other renderer file holds. The Architecture
// doc (s5) ties "Continue strip" to a card-grid landing page ("2+ modules ->
// card grid + Continue strip") that hasn't been built (flagged since Phase
// 5 round 8, still open -- a separate decision, not part of this round).
// Scoped here instead as a strip embedded directly in every study page's
// own shell, right under the nav bar -- delivers the same "jump back to
// where I left off" value without also being the landing-page rebuild.
//
// Full app translation, phase 4: the chip's own wording and the module name
// in it are translated at render time. MODULE_LABELS below stays English --
// it is the translation KEY (the same eight module names phase 3 already put
// in the catalogue), not the text drawn on screen. Importing t() does not
// cost this file its I2 purity: still HTML in, HTML out, no Firebase.

import { t } from "./i18n.js";
import { isHiddenFromQr } from "./hidden-modules.js";

// Every module's own study page -- kept here (not in nav.js) since this is
// the one place that needs to turn a moduleId back into a URL.
export const MODULE_PAGES = {
  quranrevival: "quranrevival.html",
  deen: "deen-study.html",
  arabic: "arabic-study.html",
  hadith: "hadith-study.html",
  general: "general-study.html",
  naturelife: "naturelife-study.html",
  lifeskill: "life-skill.html",
  health: "health-study.html",
  ldog: "ldog-study.html",
};

// A Dua bookmark is a Hadith-module bookmark at position "dua:<n>" (hadith-study-actions.js): since the Dua page
// (v12.126, Dua round R4 / D06) it opens there, at that Dua; every other bookmark opens its module's own page.
export function resumePageFor(moduleId, position) {
  if (moduleId === "hadith" && /^dua:\d{1,5}$/.test(position ?? "")) return "dua-study.html";
  return MODULE_PAGES[moduleId];
}

// Small display-label mirror (matches catalogue-data.js's MODULE_TEMPLATES
// names) -- avoids an extra blocking modules-collection read on every study
// page just to label a strip; ensureModulesSeeded already reads that
// collection for seeding, this doesn't need to duplicate it.
export const MODULE_LABELS = {
  quranrevival: "QuranRevival",
  deen: "Deen Study",
  arabic: "Arabic",
  hadith: "Hadith",
  general: "General Study",
  naturelife: "Nature-Life",
  lifeskill: "Life Skill",
  health: "Health",
  ldog: "Learn Deen On-the-Go",
};

function escapeHtml(s) {
  return (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * The Owner, 1 Dec 2026 (option A): ONE chip per OTHER module -- the newest place in each -- with that place's name.
 * Pure. `entries` newest first. The module the reader is on is left out (the page they are on IS that place); a page that
 * does not say which module it is keeps its own chip, still one per module.
 */
export function onePerModule(entries, currentModuleId = null) {
  const seen = new Set();
  const out = [];
  for (const e of entries ?? []) {
    if (!e || !e.moduleId || e.moduleId === currentModuleId || seen.has(e.moduleId)) continue;
    seen.add(e.moduleId);
    out.push(e);
  }
  return out;
}

/**
 * entries: [{moduleId, subjectId, subjectLabel?}], newest first -- caller
 * (each page's own controller) has already sorted/capped these from
 * bookmarks.recentResumeEntries() and resolved subjectLabel via its own
 * already-loaded subject tree, if it wants one. moduleLabel comes from
 * MODULE_LABELS above, not the caller.
 */
export function renderContinueStrip(entries, { currentModuleId = null, max = 5 } = {}) {
  const chips = onePerModule(entries, currentModuleId)
    .map((e) => {
      if (isHiddenFromQr(e.moduleId)) return ""; // QR Stage 1, PCF J30
      const href = MODULE_PAGES[e.moduleId];
      const moduleLabel = MODULE_LABELS[e.moduleId];
      if (!href || !moduleLabel) return "";
      // subjectLabel is already tenant-authored text the caller resolved
      // through langText(), so it is in the reader's language already.
      const label = e.subjectLabel ? `${t(moduleLabel)} — ${e.subjectLabel}` : t(moduleLabel);
      return `<a class="continue-chip" href="${href}?resume=${encodeURIComponent(e.subjectId ?? "")}&back=1">
        <span class="continue-chip-label">${escapeHtml(t("Continue: {what}", { what: label }))}</span>
      </a>`;
    })
    .filter(Boolean)
    .slice(0, max);
  if (!chips.length) return "";
  return `<div class="continue-strip">${chips.join("")}</div>`;
}
