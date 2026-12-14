// Fixes round (23 Aug 2026), items 2/3 -- the nav bar's own Bookmark
// category becomes a real, live dropdown of every bookmark, not just a
// single link into bookmarks.html. The owner's own words: "opening as a
// page is needed only when organising/edits... arrangements is required,"
// so the ordinary case -- jumping straight back to a saved spot -- should
// be reachable in the same two clicks that used to only open the category.
//
// Fixes round 2 (24 Aug 2026) adds the two things that round got wrong or
// did not cover:
//   * The EXPANDED/COLLAPSED OPTION the owner actually asked for. The first
//     attempt read "enable the option for [the] Bookmark menu opening the
//     bookmark list as expanded/collapsed" as per-folder collapsing, which
//     is a different thing and was already there. It is a real setting now
//     (prefs.js's getBookmarkMenuExpanded()), deciding whether every group
//     is already open when the dropdown appears. Per-folder tapping still
//     works; the option only decides the STARTING state.
//   * GROUP BY PERSON. A bookmark can be tagged with a person now
//     (bookmarks.js's setBookmarkPersonTag()), and this dropdown can group
//     by that tag instead of by folder.
//
// Bookmark-issues round adds a third mode, GROUP BY MODULE (bookmarks.js's
// groupBookmarksByModule()) -- "everything from Deen Study," ignoring
// folders/tags entirely.
//
// I2: nav.js itself stays the pure renderer its own contract requires
// (renderBookmarkCategory() there emits only a skeleton -- a "Loading..."
// placeholder and the one link into the Manager page). This file is the
// Firebase-touching "mount" helper injected into that already-rendered DOM
// afterwards, the exact same seam js/lang-sync.js's own
// mountSyncedAppLangControl() already uses for the language picker.
//
// I9: nothing is fetched until the category is actually opened -- a
// toggle listener on the category's own <details>, not a call made at
// mount time.
//
// Two data sources, and the caller picks which one applies to it via the
// optional getBookmarksDoc (sync OR async -- awaited either way): every
// study page (topic-study.js/routine-study.js/asma-study.js,
// bookmarks.html) already loads and keeps patching its OWN bookmarksDoc
// in memory the moment a star is toggled or the Manager edits something --
// for those, this module reads that live copy straight back, for free (no
// read at all -- I9 in its strongest form) and with zero lag behind
// whatever just happened on the SAME page. quranrevival.html is the one
// exception among those: it loads bookmarksDoc LAZILY, only once the
// reading/note screen is actually opened (its own
// ensureAyahNoteDataLoaded(), a deliberate I9 choice of its own) -- so its
// getBookmarksDoc is an ASYNC function that ensures that load happens
// first, rather than a plain getter that could return the still-empty
// placeholder to someone who opens the nav dropdown from the wheel/landing
// view without ever having visited the reading screen. A page with no
// local copy at all (an admin screen that never otherwise touches
// bookmarks) omits getBookmarksDoc and falls back to a real
// getBookmarks() fetch, made fresh on every open -- the only source that
// can ever reflect a bookmark added on a different device or a different
// tab (item 4), since there is no local copy there to have gone stale.
//
// Grouping matches bookmarks.html exactly, because both read it off the
// same shared tree helpers (bookmarks.js's rootFolders/childFolders/
// bookmarksInFolder/unfiledBookmarks/groupBookmarksByPerson) -- and in
// BOTH modes the ungrouped remainder (unfiled in folder mode, untagged in
// person mode) is rendered as direct links rather than inside a fold, so it
// stays one click away exactly as the owner asked for "when there are only
// a few bookmarks (before placing them [in] organised folders)".

import { placeInDock } from "./back-dock.js";
import {
  getBookmarks, rootFolders, childFolders, bookmarksInFolder, unfiledBookmarks, groupBookmarksByPerson,
  groupBookmarksByModule, livePresets, renameFolder, saveFolderOrder, lastPlaceOf, lastActOf, markBookmarkUsed,
  setSavedBookmarkRemoved, setFolderRemoved, setBuiltInHidden, folderSectionOf, setFolderSection,
} from "./bookmarks.js";
import {
  overlayBuiltIn, builtInFromTenantDoc, withFolderBuiltIn, withBookmarkBuiltIn, withBuiltInRetired, isMadeBuiltIn,
  hiddenBuiltInOf, withBuiltInHidden, removedBuiltIn, saveBuiltInSettings, isBuiltInId, builtInIdFor, BUILT_IN_FIELD,
} from "./built-in-bookmarks.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { TENANT } from "./collections.js";
import { updateDocument } from "./envelope.js";
import { auth } from "./firebase-init.js";
import { getActiveContext, effectiveRoles } from "./session-context.js";
import { MODULE_PAGES, MODULE_LABELS, resumePageFor } from "./continue-strip.js";
import {
  getBookmarkMenuExpanded, setBookmarkMenuExpanded,
  getBookmarkMenuGroupBy, setBookmarkMenuGroupBy, BOOKMARK_GROUP_BYS, getAppLang,
} from "./prefs.js";
import { langText } from "./lang.js";
import { t, surahName, num } from "./i18n.js";
import { plainMessageFor } from "./errors.js";

// Escapes quotes too: names go inside attributes (aria-label), and a built-in's name is shown to the whole tenant (Codex review of #1821).
import { escapeHtml } from "./html-escape.js";

function bookmarkHref(b) {
  const page = resumePageFor(b.moduleId, b.position);
  if (!page) return null;
  // Same split quranrevival.html's own bookmarkHref()/bookmarks.html use:
  // Quran carries a full settings snapshot worth restoring by id, every
  // other module reuses the Continue strip's own ?resume=<position>.
  return b.moduleId === "quranrevival"
    ? `${page}?bookmark=${encodeURIComponent(b.id)}`
    : `${page}?resume=${encodeURIComponent(b.position ?? "")}`;
}

// The Owner, 5 Oct 2026: "Put a distinctive mark on each bookmark. Also put
// the date and time of the last act after each bookmark. Keep an option to
// show/hide timing." Every bookmark row carries 🔖 (folders keep 📁), and after
// its name the time it was last opened, changed or made (lastActOf()). The
// 🕘 Times button above the list shows or hides the times, per device.
const TIMES_KEY = "mmsa.bookmarkMenu.showTimes";
export function getBookmarkTimesShown() { try { return localStorage.getItem(TIMES_KEY) !== "0"; } catch { return true; } }
function setBookmarkTimesShown(on) { try { localStorage.setItem(TIMES_KEY, on ? "1" : "0"); } catch { /* private mode: it just doesn't stick */ } }
/** "5 Oct 2026, 20:40" -- in Bangla with Bangla digits and a 24-hour clock (the Note pane's own rule). */
export function bookmarkTimeText(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return getAppLang() === "bn"
    ? new Intl.DateTimeFormat("bn-BD-u-nu-beng", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d)
    : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
// The Owner, 17 Nov 2026: a saved Quran bookmark is SHOWN as "Al-Hadid - 57:1-6 - 12.Oct.26" (surah, place, day made), old ones too.
// Display only (the stored name is kept as the tooltip and is never rewritten). The two small tables load on first use of a list
// that holds a Quran bookmark, never at startup (I9); until they arrive, or for a unit they cannot resolve, the stored name shows.
let captionTables = null;
async function loadCaptionTables() {
  if (!captionTables) {
    captionTables = Promise.all([
      fetch("/tools/quran-data-pull/output/surah-index.json").then((r) => (r.ok ? r.json() : [])),
      fetch("/tools/quran-data-pull/output/page-index.json").then((r) => (r.ok ? r.json() : [])),
    ]).then(([surahIndex, pageRows]) => ({ surahIndex, pageRows })).catch(() => { captionTables = null; return null; });
  }
  return captionTables;
}
async function paintCaptions(listEl, doc) {
  const spans = [...listEl.querySelectorAll("[data-bm-cap]")];
  if (!spans.length) return;
  const tables = await loadCaptionTables();
  if (!tables?.surahIndex?.length) return;
  const [{ savedBookmarkCaption }, { resolveUnitInfo }] = await Promise.all([import("./bookmark-caption.js"), import("./unit-resolve.js")]);
  const byId = new Map((doc?.saved ?? []).map((x) => [x.id, x]));
  // QR check lang-switch-browser (5 Dec 2026): the caption was always English, so a Bangla reader kept English text in this menu after the switch.
  // In Bangla the surah name, digits, month and "Page"/"Ruku'" words come from the app's own i18n (surahName, num, t) and the same Intl month the times above use; English passes nothing and is unchanged.
  const loc = getAppLang() === "bn"
    ? { surahName, num, t, monthShort: (d) => new Intl.DateTimeFormat("bn-BD-u-nu-beng", { month: "short" }).format(d) }
    : null;
  for (const span of spans) {
    const b = byId.get(span.dataset.bmCap);
    const cap = b && savedBookmarkCaption(b, tables, resolveUnitInfo, loc);
    if (cap && span.isConnected) { span.title = b.name ?? ""; span.textContent = cap; }
  }
}
let linkCtx = { doc: null, times: true, editor: false, made: new Set() }; // set by renderBookmarkList() for the rows it renders

/** Built-in bookmarks (the Owner, 30 Nov 2026): the little buttons a row carries. A built-in row (everyone's, read-only) says so and offers "Remove" (from MY list only);
 *  an owner/prime also gets the 🏷 toggle that makes a folder/bookmark built-in for everyone, or stops it. */
function builtInBadge() { return `<span class="nav-bm-builtin-badge" data-bm-builtin-badge>${escapeHtml(t("Built-in"))}</span>`; }
function builtInToggleHtml(kind, id, name, builtIn) {
  const made = builtIn || linkCtx.made.has(id);
  const label = made ? t("Stop being built-in for everyone") : t("Make built-in for everyone");
  return `<button type="button" class="nav-bm-pin" data-bm-builtin-toggle="${escapeHtml(id)}" data-bm-builtin-kind="${kind}" aria-pressed="${made ? "true" : "false"}" aria-label="${escapeHtml(label)}: ${name}" title="${escapeHtml(label)}">🏷 ${escapeHtml(label)}</button>`;
}
function builtInHideHtml(id, name, kind) {
  const label = t("Remove from my list");
  return `<button type="button" class="nav-bm-del" data-bm-builtin-hide="${escapeHtml(id)}" data-bm-builtin-kind="${kind}" aria-label="${escapeHtml(label)}: ${name}" title="${escapeHtml(label)}">🗑 ${escapeHtml(label)}</button>`;
}
/** The Owner, 15 Dec 2026 ("Tidy the menus in bookmark card", layout C of the demo): a row no longer carries ✎ 🗑 🏷 side by
 *  side. It has ONE ⋮ that opens a small menu holding them, with their words, and the two tabs' Put in / Take out. */
function rowMenuHtml(name, items) {
  if (!items) return "";
  const more = t("More");
  return `<span class="nav-bm-more-wrap"><button type="button" class="nav-bm-more" data-bm-more aria-haspopup="menu" aria-expanded="false" aria-label="${escapeHtml(more)}: ${name}" title="${escapeHtml(more)}">⋮</button><span class="nav-bm-menu" data-bm-menu role="menu" hidden>${items}</span></span>`;
}
const SECTION_WORDS = {
  go: ["🎒", "Put in My Study On-the-Go", "Take out of My Study On-the-Go"],
  list: ["📋", "Put in My List", "Take out of My List"],
};
function sectionItemsHtml(id, name) {
  const cur = folderSectionOf(linkCtx.doc, id);
  return Object.entries(SECTION_WORDS).map(([sec, [icon, put, out]]) => {
    const label = t(cur === sec ? out : put);
    return `<button type="button" class="nav-bm-menu-item" role="menuitem" data-bm-section="${sec}" data-bm-section-id="${escapeHtml(id)}" data-bm-section-on="${cur === sec ? "1" : ""}" aria-label="${escapeHtml(label)}: ${name}">${icon} ${escapeHtml(label)}</button>`;
  }).join("");
}
function bookmarkLinkHtml(b) {
  const href = bookmarkHref(b);
  if (!href) return "";
  const at = linkCtx.times ? lastActOf(linkCtx.doc, b) : null;
  const when = at ? `<small class="nav-bm-when" data-bm-when>${escapeHtml(bookmarkTimeText(at))}</small>` : "";
  // The Owner, 7 Oct 2026 (a screenshot of this list): "Enable bookmark n folder delete here (handy)". A 🗑 on every
  // bookmark: it is only marked removed (I4, D6), Undo is offered at once, and Manage bookmarks can restore it later.
  const name = escapeHtml(b.name);
  const controls = b.builtIn
    ? builtInBadge() + rowMenuHtml(name, (linkCtx.editor ? builtInToggleHtml("bookmark", b.id, name, true) : "") + builtInHideHtml(b.id, name, "bookmark"))
    : rowMenuHtml(name, `<button type="button" class="nav-bm-del" data-bm-remove-bookmark="${escapeHtml(b.id)}" aria-label="${escapeHtml(t("Remove bookmark"))}: ${name}" title="${escapeHtml(t("Remove bookmark"))}">🗑 ${escapeHtml(t("Remove bookmark"))}</button>` +
      (linkCtx.editor ? builtInToggleHtml("bookmark", b.id, name, false) : ""));
  return `<div class="nav-bm-row" data-bm-row-id="${escapeHtml(b.id)}"><a class="nav-bm-link nav-bm-item" data-bm-open-id="${escapeHtml(b.id)}" href="${href}"><span class="nav-bm-mark" aria-hidden="true">🔖</span><span class="nav-bm-name"${b.moduleId === "quranrevival" ? ` data-bm-cap="${escapeHtml(b.id)}"` : ""}>${name}</span>${when}</a>` +
    controls + `</div>`;
}

// The Owner, 5 Oct 2026: "Place a back button to go where bookmark is clicked
// from." Opening a bookmark (here, or Open on the Manage bookmarks page) keeps
// the page it was opened FROM in this tab's sessionStorage; the page it opens
// shows "← Back to <that page>" once, floating at the bottom-left above every window. Nothing is stored
// anywhere else.
const RETURN_KEY = "mmsa.bookmarkReturn";
const RETURN_MAX_MS = 6 * 60 * 60 * 1000;
/** The page's own name: its heading's words only. The Owner, 6 Oct 2026 (a screenshot reading "← Back to QuranRevival
 *  v09.98SearchPreviewing as:…"): the heading also holds the version, the Search button and the "Previewing as" note,
 *  and textContent ran them all together. Buttons, the version and anything marked as chrome are left out. */
export function pageLabelOf(doc = document) {
  const h1 = doc.querySelector("h1");
  if (!h1) return "";
  const copy = h1.cloneNode(true);
  copy.querySelectorAll("button, select, input, nav, .app-version, [id$='Version'], .nav-preview-notice, [data-preview-badge], script, style").forEach((x) => x.remove());
  return (copy.textContent || "").replace(/\s+/g, " ").trim();
}
function pageLabel() {
  // Tabs read "MSA — …" since J36 (17 Oct 2026); the old "QuranRevival — …" prefix is still stripped for cached pages.
  const own = pageLabelOf(document);
  const title = (own || document.title.replace(/^(?:QuranRevival|MMSA|MSA)\s*[—-]\s*/, "") || document.title).trim();
  return title.length > 40 ? `${title.slice(0, 39)}…` : title;
}
/**
 * Everything that happens when a bookmark is opened, before the browser goes
 * there: remember where it was opened from, and stamp its last-used time.
 * The stamp is not waited for beyond a moment -- with the app's offline cache
 * a write that has not reached the server yet is kept and sent on the next
 * page -- but a refusal that comes back in that moment is said in words (I15).
 * Resolves with the error sentence, or null.
 */
export async function noteBookmarkOpened(db, { tenantId, personId, bookmarkId, href }) {
  try {
    const to = new URL(href, location.href);
    sessionStorage.setItem(RETURN_KEY, JSON.stringify({ from: location.href, label: pageLabel(), toPath: to.pathname, at: Date.now() }));
  } catch { /* private mode: no Back button, the bookmark still opens */ }
  if (!tenantId || !personId || !bookmarkId) return null;
  let refused = null;
  const write = markBookmarkUsed(db, tenantId, personId, bookmarkId).catch((err) => { refused = err; });
  await Promise.race([write, new Promise((r) => setTimeout(r, 700))]);
  return refused ? plainMessageFor(refused) : null;
}
/** On the page a bookmark opened: "← Back to <page>", once, floating bottom-left. */
export function mountBookmarkBack(navBarEl) {
  let r = null;
  try { r = JSON.parse(sessionStorage.getItem(RETURN_KEY) || "null"); } catch { r = null; }
  if (!r || typeof r.from !== "string" || r.shown || Date.now() - (r.at || 0) > RETURN_MAX_MS) return null;
  if (r.toPath !== location.pathname || r.from === location.href) return null;
  try { sessionStorage.setItem(RETURN_KEY, JSON.stringify({ ...r, shown: true })); } catch { /* once is best-effort */ }
  return mountBackRow(`← ${t("Back to {page}", { page: r.label || t("the previous page") })}`, { href: r.from, viaHistory: true });
}

/**
 * The way-back law (decision 86) for the Continue strip: a chip opens a study page with back=1, and that page shows
 * ← Back to the page the chip was on. Nothing is shown without back=1, so a page opened from the menu looks as before.
 * Called ONLY by the study pages that have no way back of their own (topic-study.js): quranrevival.html, asma-study.html,
 * bookmarks.html and others already answer back=1 themselves, and calling this from the shared menu drew a second ← Back there.
 */
export function mountContinueBack() {
  if (new URLSearchParams(location.search).get("back") !== "1") return null;
  if (document.querySelector("[data-bm-back]")) return null;
  let from = "";
  try { const u = new URL(document.referrer); if (u.origin === location.origin && u.href !== location.href) from = u.href; } catch { from = ""; }
  return mountBackRow(`← ${t("Back")}`, from ? { href: from, viaHistory: true } : { onBack: () => { if (history.length > 1) history.back(); else location.href = "./index.html"; } });
}

/**
 * PCF MSA J72 (the Owner, 22 Oct 2026: every screen opened by a click "must have a back button/ arrow to come back to
 * home screen where it was click from"): a page opened from the app's menu (navBack=1, nav.js) shows ← Back to the
 * page it was opened from. Run by the shared menu (mountBookmarkMenu) and by the pages without it; once per page.
 * A page that answers navBack=1 itself (quranrevival.html, its own Back pill) passes navBack: false to the menu.
 */
export function mountNavBack() {
  if (new URLSearchParams(location.search).get("navBack") !== "1") return null;
  if (document.querySelector("[data-bm-back]")) return null;
  let from = "";
  try { const u = new URL(document.referrer); if (u.origin === location.origin && u.href !== location.href) from = u.href; } catch { from = ""; }
  return mountBackRow(`← ${t("Back")}`, from ? { href: from, viaHistory: true } : { onBack: () => { if (history.length > 1) history.back(); else location.href = "./index.html"; } });
}

/**
 * The floating "← Back …" chip, shared (6 Oct 2026): a bookmark's return to the page it was opened from (above),
 * and, inside one page, a return to the window something was opened from (e.g. Explore opened from Know Your
 * Status). `href` makes it a link; `onBack` a button that removes the chip and calls back. ✕ only removes it.
 */
export function mountBackRow(text, { href = null, onBack = null, id = null, viaHistory = false } = {}) {
  if (id) document.getElementById(id)?.remove();
  const row = document.createElement("div");
  row.className = "bm-back-row";
  row.dataset.bmBack = "";
  if (id) row.id = id;
  const back = document.createElement(href ? "a" : "button");
  back.className = "bm-back";
  back.dataset.bmBackLink = "";
  if (href) back.href = href;
  // Audit part 95 (PR #1189): following the link reloads the page it came from at the TOP, so the reader lost their place
  // (About scrolled 500px -> Catalogue -> ← Back landed at 0). When the page has added no history entry of its own since
  // the chip was mounted, the entry before it IS that page: history.back() returns there with its scroll restored by the
  // browser. Otherwise (the page pushed views of its own, or opened in a new tab) the link is followed as before.
  if (href && viaHistory) {
    const lenAtMount = history.length;
    back.addEventListener("click", (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (history.length > 1 && history.length === lenAtMount) { e.preventDefault(); history.back(); }
    });
  }
  else { back.type = "button"; back.addEventListener("click", () => { row.remove(); onBack?.(); }); }
  // The Owner, 25 Oct 2026 (a phone screenshot): "For back button show only the back arrow". The arrow and the words are
  // two spans so shell.css can hide the words below 600px (as J63 does for the Āyah-card pill); the words stay as the
  // control's aria-label and title.
  const words = String(text).replace(/^←\s*/, "");
  const arrow = document.createElement("span");
  arrow.className = "bm-back-arrow"; arrow.setAttribute("aria-hidden", "true"); arrow.textContent = "←";
  const label = document.createElement("span");
  label.className = "bm-back-text"; label.textContent = ` ${words}`;
  back.append(arrow, label);
  back.setAttribute("aria-label", words); back.title = words;
  const x = document.createElement("button");
  x.type = "button"; x.className = "bm-back-x"; x.dataset.bmBackClose = "";
  x.textContent = "✕"; x.setAttribute("aria-label", t("Close")); x.title = t("Close");
  x.addEventListener("click", () => row.remove());
  row.append(back, x);
  document.body.appendChild(row);
  // Sit just above a bar fixed to the bottom of the screen (the Qur'an page's Study / Explore tabs), never on it.
  const pageFixed = new Set(), settleUntil = Date.now() + 1500;
  // Audit part 95 (the QR Lead's request, 25 Oct 2026): a page may mark a sheet the chip may float OVER
  // ([data-back-float-over], the Qur'an page's full-screen notes pane on a phone). Such a sheet is neither a bottom bar
  // to sit above nor a window to step aside for, so the way back stays on screen while it is open.
  const FLOAT_OVER = "[data-back-float-over]";
  const lift = () => {
    // The Owner, 8 Oct 2026: beside ✓ on the Read bar whenever the page offers a place for it (back-dock.js).
    const wasDocked = row.classList.contains("bm-back-docked");
    if (placeInDock(row, "bm-back-docked")) {
      row.style.bottom = ""; row.style.display = ""; row.style.visibility = ""; row.dataset.bmBackAside = "";
      return;
    }
    // Just left the dock: the view is still switching, so what covers the spot now may be the view going away.
    if (wasDocked) { setTimeout(lift, 300); setTimeout(lift, 900); }
    row.style.visibility = "hidden";
    let top = window.innerHeight;
    for (const x of [16, window.innerWidth / 2]) {
      for (let el = document.elementFromPoint(x, window.innerHeight - 6); el && el !== document.body; el = el.parentElement) {
        if (el.closest(FLOAT_OVER)) break;
        const pos = getComputedStyle(el).position;
        if (pos === "fixed" || pos === "sticky") { top = Math.min(top, el.getBoundingClientRect().top); break; }
      }
    }
    // The Owner, 6 Oct 2026 (a screenshot): with the Word Card open, the "bar" found at the bottom was the card itself,
    // which fills the screen, so the chip jumped to the TOP and covered the card's header. Something fixed that reaches
    // past the middle of the screen is a sheet over the page, not a bar: the chip steps aside until it closes.
    // On a PC the card is a large window instead, and the chip sat over its corner. A page may itself be built of
    // fixed areas (the Qur'an page's wheel area is one, at the same z-index as the Word Card), so "fixed" alone cannot
    // tell a page from a window: the fixed areas under the chip's spot while the page settles are THE PAGE; one that
    // appears there later is a window opened over it, and the chip steps aside until it goes.
    // A page's pinned bottom bar ([data-zab-lift], the Qur'an page's Study / Explore / Approach tabs) is never covered.
    for (const bar of document.querySelectorAll("[data-zab-lift]")) {
      const b = bar.getBoundingClientRect();
      if (b.width > 0 && b.height > 0 && b.bottom > window.innerHeight * 0.5 && b.top < window.innerHeight) top = Math.min(top, b.top);
    }
    row.style.display = "";
    row.style.bottom = top < window.innerHeight ? `${Math.round(window.innerHeight - top + 8)}px` : "";
    let covered = top < window.innerHeight * 0.5;
    const r = row.getBoundingClientRect();
    const spots = [[r.left + 4, r.top + 4], [r.right - 4, r.top + 4], [r.left + 4, r.bottom - 4], [r.right - 4, r.bottom - 4], [(r.left + r.right) / 2, (r.top + r.bottom) / 2]];
    const fixedHere = new Set();
    for (const [x, y] of spots) {
      for (let el = document.elementFromPoint(x, y); el && el !== document.body; el = el.parentElement) {
        if (el.closest(FLOAT_OVER)) break;
        if (getComputedStyle(el).position === "fixed") fixedHere.add(el);
      }
    }
    if (Date.now() < settleUntil) fixedHere.forEach((el) => pageFixed.add(el));
    else if (!covered) covered = [...fixedHere].some((el) => !pageFixed.has(el));
    row.style.display = covered ? "none" : "";
    row.dataset.bmBackAside = covered ? "1" : "";
    row.style.visibility = "";
  };
  lift();
  window.addEventListener("resize", lift);
  // A sheet opening or closing changes nothing the window reports, so watch the page for it (one check per frame at most;
  // the chip's own changes are ignored, or it would watch itself forever).
  let queued = false;
  const watch = new MutationObserver((list) => {
    if (!row.isConnected) { watch.disconnect(); return; }
    if (queued || list.every((m) => row.contains(m.target))) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; if (row.isConnected) lift(); });
  });
  watch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "class", "open", "style"] });
  const gone = new MutationObserver(() => { if (!row.isConnected) { window.removeEventListener("resize", lift); gone.disconnect(); } });
  gone.observe(document.body, { childList: true });
  setTimeout(lift, 600); // after the page has laid itself out
  setTimeout(lift, 1600); // and once more, just after the page's own fixed areas are learnt
  return row;
}


/** One collapsible group. `expanded` is the option's own value -- it decides the STARTING state only; tapping the summary still opens/shuts this one group afterwards. */
function groupHtml(icon, label, innerHtml, expanded, depth = 0) {
  if (!innerHtml) return ""; // nothing live in here -- no empty fold to click through for nothing
  return `<details class="nav-bm-folder"${expanded ? " open" : ""} style="margin-left:${depth * 0.6}rem;">
    <summary>${icon} ${escapeHtml(label)}</summary>
    ${innerHtml}
  </details>`;
}

// The Owner, 5 Oct 2026: "Enable a quick folder edit n handler to move
// folders here." Every folder row carries a drag handle (⠿, also moved by the
// arrow keys) and a rename pencil (✎), always on: being able to edit IS the
// condition, with no Edit mode to switch on first (this codebase's own "a mode
// toggle in front of a menu is one tap too many"). The handle reorders a
// folder among the folders sharing its parent; nesting a folder inside
// another stays on the Manage bookmarks page. Unlike groupHtml(), an EMPTY
// folder still gets a row here, so it can be renamed or moved too.
function folderNodeHtml(bookmarksDoc, folder, depth, expanded) {
  const items = bookmarksInFolder(bookmarksDoc, folder.id, { includeRemoved: false });
  const children = childFolders(bookmarksDoc, folder.id, { includeRemoved: false });
  const inner =
    items.map(bookmarkLinkHtml).join("") +
    children.map((f) => folderNodeHtml(bookmarksDoc, f, depth + 1, expanded)).join("");
  const name = escapeHtml(folder.setForYou ? t(folder.name) : folder.name);
  // A built-in folder (everyone's, read-only, 30 Nov 2026) has no move handle and no rename; it can be removed from MY list. An owner/prime also gets 🏷.
  const head = folder.setForYou
    ? `<span class="nav-bm-folder-name">\u{1F4C1} <span data-bm-folder-label>${name}</span></span>`
    : folder.builtIn
    ? `<span class="nav-bm-folder-name">\u{1F4C1} <span data-bm-folder-label>${name}</span></span>${builtInBadge()}${rowMenuHtml(name, sectionItemsHtml(folder.id, name) + (linkCtx.editor ? builtInToggleHtml("folder", folder.id, name, true) : "") + builtInHideHtml(folder.id, name, "folder"))}`
    : `<button type="button" class="nav-bm-handle" data-bm-folder-handle aria-label="${escapeHtml(t("Move folder"))}: ${name}" title="${escapeHtml(t("Move folder"))}">⠿</button><span class="nav-bm-folder-name">\u{1F4C1} <span data-bm-folder-label>${name}</span></span>${rowMenuHtml(name, `<button type="button" class="nav-bm-rename" data-bm-folder-rename aria-label="${escapeHtml(t("Rename folder"))}: ${name}" title="${escapeHtml(t("Rename folder"))}">✎ ${escapeHtml(t("Rename folder"))}</button>` + sectionItemsHtml(folder.id, name) + (linkCtx.editor ? builtInToggleHtml("folder", folder.id, name, false) : "") + `<button type="button" class="nav-bm-del" data-bm-remove-folder="${escapeHtml(folder.id)}" aria-label="${escapeHtml(t("Remove folder"))}: ${name}" title="${escapeHtml(t("Remove folder"))}">🗑 ${escapeHtml(t("Remove folder"))}</button>`)}`;
  return `<details class="nav-bm-folder" data-bm-folder-id="${escapeHtml(folder.id)}" data-bm-parent-id="${escapeHtml(folder.parentId ?? "")}"${folder.builtIn ? " data-bm-builtin" : ""}${folder.setForYou ? " data-bm-set-for-you" : ""}${expanded ? " open" : ""} style="margin-left:${depth * 0.6}rem;">
    <summary><span class="nav-bm-folder-head">${head}</span></summary>
    ${inner}
  </details>`;
}

/** The live folders this menu shows at the top level: no parent, a parent that does not exist, or a parent that is
 *  removed. Removing a folder here (7 Oct 2026) must never hide the live folders inside it; like its bookmarks
 *  (unfiled once their folder is removed, bookmarks.js), they come up a level. */
function menuRootFolders(bookmarksDoc) {
  const all = bookmarksDoc?.folders ?? [];
  const live = (id) => all.some((p) => p.id === id && !p.removed);
  return all.filter((f) => !f.removed && (!f.parentId || !live(f.parentId)));
}

function personName(roster, personTagId) {
  const p = roster.find((r) => r.id === personTagId);
  // A tag whose person is no longer on the roster still renders -- with the
  // id itself rather than a blank heading, so the bookmarks under it are
  // never orphaned into an unlabelled group (I4).
  return p ? langText(p.name, getAppLang(), p.id) : personTagId;
}

function renderBookmarkList(bookmarksDoc, { expanded, groupBy, roster, editor = false, made = new Set() }) {
  linkCtx = { doc: bookmarksDoc, times: getBookmarkTimesShown(), editor, made };
  if ((bookmarksDoc?.saved ?? []).filter((b) => !b.removed).length === 0 && (bookmarksDoc?.folders ?? []).filter((f) => !f.removed).length === 0) {
    return `<p class="nav-bm-empty">${t("No bookmarks yet.")}</p>`;
  }
  if (groupBy === "person") {
    const { untagged, groups } = groupBookmarksByPerson(bookmarksDoc, roster.map((p) => p.id));
    return (
      untagged.map(bookmarkLinkHtml).join("") +
      groups
        .map((g) => groupHtml("\u{1F464}", personName(roster, g.personTagId), g.bookmarks.map(bookmarkLinkHtml).join(""), expanded))
        .join("")
    );
  }
  // Bookmark-issues round -- "everything from one module," ignoring the
  // folder tree entirely. Headings come off MODULE_LABELS, translated at
  // render time the same way every other module chip in this app already
  // is (continue-strip.js's own renderContinueStrip()).
  if (groupBy === "module") {
    return groupBookmarksByModule(bookmarksDoc, Object.keys(MODULE_PAGES))
      .map((g) => groupHtml("\u{1F4D6}", MODULE_LABELS[g.moduleId] ? t(MODULE_LABELS[g.moduleId]) : g.moduleId, g.bookmarks.map(bookmarkLinkHtml).join(""), expanded))
      .join("");
  }
  return (
    unfiledBookmarks(bookmarksDoc, { includeRemoved: false }).map(bookmarkLinkHtml).join("") +
    menuRootFolders(bookmarksDoc)
      .map((f) => folderNodeHtml(bookmarksDoc, f, 0, expanded))
      .join("")
  );
}

// The Owner, 15 Dec 2026 (layout C): three tabs under Last read / Last played. My Study On-the-Go and My List show only the folders
// put in them (folderSections, bookmarks.js); All is the whole card as it was, with its controls and Saved settings. The tab is
// remembered on this device; the first time, the card opens on On-the-Go when it has something in it, otherwise on All.
const TAB_KEY = "mmsa.bookmarkMenuTab";
const TABS = [["go", "🎒", "On-the-Go"], ["list", "📋", "My List"], ["all", "📁", "All"]];
function sectionFolders(bookmarksDoc, sec) {
  const live = (bookmarksDoc?.folders ?? []).filter((f) => !f.removed && !f.setForYou);
  const inSec = new Set(live.filter((f) => folderSectionOf(bookmarksDoc, f.id) === sec).map((f) => f.id));
  const byId = new Map(live.map((f) => [f.id, f]));
  // A folder whose parent (or any folder above it) is in the same tab is already shown inside it.
  const coveredByParent = (f) => { let p = byId.get(f.parentId); const seen = new Set(); while (p && !seen.has(p.id)) { if (inSec.has(p.id)) return true; seen.add(p.id); p = byId.get(p.parentId); } return false; };
  return live.filter((f) => inSec.has(f.id) && !coveredByParent(f));
}
function bookmarkMenuTab(bookmarksDoc) {
  let v = null; try { v = localStorage.getItem(TAB_KEY); } catch { /* private mode */ }
  if (TABS.some(([id]) => id === v)) return v;
  return sectionFolders(bookmarksDoc, "go").length ? "go" : "all";
}
function setBookmarkMenuTab(v) { try { localStorage.setItem(TAB_KEY, v); } catch { /* private mode: it just doesn't stick */ } }
function tabsHtml(tab) {
  return `<div class="nav-bm-tabs" role="tablist">${TABS.map(([id, icon, label]) => `<button type="button" role="tab" class="nav-bm-tab" data-bm-tab="${id}" aria-selected="${id === tab ? "true" : "false"}">${icon} ${escapeHtml(t(label))}</button>`).join("")}</div>`;
}
const TAB_HINTS = {
  go: "Your study for every day, like ONE PAGE after Fajr. Put a folder here from its ⋮ menu in All.",
  list: "Your lists of āyāt on one subject, like Ayat of Saqinah. Put a folder here from its ⋮ menu in All.",
};
function sectionPaneHtml(bookmarksDoc, sec, expanded, editor, made) {
  linkCtx = { doc: bookmarksDoc, times: getBookmarkTimesShown(), editor, made };
  const title = sec === "go" ? `🎒 ${t("My Study On-the-Go")}` : `📋 ${t("My List")}`;
  const rows = sectionFolders(bookmarksDoc, sec).map((f) => folderNodeHtml(bookmarksDoc, f, 0, expanded)).join("");
  return `<div class="nav-bm-pane nav-bm-pane-${sec}"><p class="nav-bm-sec-title">${escapeHtml(title)}</p>${rows}<p class="nav-bm-hint">${escapeHtml(t(TAB_HINTS[sec]))}</p></div>`;
}
/** The controls above the list. Rendered with the list (not once at mount) so they always show the current stored value even after another tab changed it.
    Fix round -- the owner's own report: choosing Expanded/Collapsed from a
    native <select> is genuinely TWO taps on a touchscreen (open the picker,
    then tap the option), which is exactly the "double tap" they meant by
    "we don't need double tap to change from collapse to expand and vice
    versa." Replaced with a single real toggle BUTTON, which needs only one
    tap and reads its own current/next state in its own label -- "if it is
    on collapse [i.e. currently showing Collapse-all, meaning it's expanded],
    one tap should enable it to expand [collapse everything] and vice versa."
    Same underlying getBookmarkMenuExpanded()/setBookmarkMenuExpanded()
    storage as before -- only the control shape changed, not the mechanism. */
function controlsHtml() {
  const expanded = getBookmarkMenuExpanded();
  const groupBy = getBookmarkMenuGroupBy();
  const times = getBookmarkTimesShown();
  return `<div class="nav-bm-controls">
    <button type="button" class="nav-bm-expand-toggle" data-bm-nav-expand-toggle aria-pressed="${expanded ? "true" : "false"}">
      ${expanded ? "▾ " + t("Collapse all") : "▸ " + t("Expand all")}
    </button>
    <button type="button" class="nav-bm-expand-toggle nav-bm-times-toggle" data-bm-nav-times aria-pressed="${times ? "true" : "false"}" title="${escapeHtml(times ? t("Hide the times") : t("Show the times"))}">🕘 ${escapeHtml(times ? t("Hide times") : t("Show times"))}</button>
    <label class="nav-bm-control"><span>${t("Group by")}</span>
      <select data-bm-nav-groupby>
        ${BOOKMARK_GROUP_BYS.map((g) => `<option value="${g.id}" ${g.id === groupBy ? "selected" : ""}>${t(g.label)}</option>`).join("")}
      </select>
    </label>
  </div>`;
}

/**
 * Mounts the live dropdown into nav.js's own skeleton (`#navBookmarkList`
 * inside `.nav-cat-bookmark`). `getPersonId`/`getTenantId` are functions,
 * not plain values -- the active tenant/person can change after mount
 * (switching tenants, switching who's selected), and the next time the
 * category is opened should read whichever is current then, not whatever
 * was current at mount time. `getBookmarksDoc` is optional -- see this
 * file's own header comment for which pages should pass it. `getRoster` is
 * optional too: pages that already hold the tenant roster pass it so the
 * person-tag headings can be real names; the two that never load one
 * (about.html, taglines.html) leave it out and this file falls back to
 * fetching it, once, and only if someone actually selects person grouping.
 */
// The Owner, 5 Oct 2026: "Add a last read and last play button in bookmark."
// Two buttons at the top of the menu: 📖 Last read and ▶ Last played, each
// naming the place. On the Qur'an page (which passes onLastPlace) they act in
// place -- Play starts inside this same tap, as a browser requires; on every
// other page they are links into it (?last=read / ?last=play). With nothing
// saved yet, the button is still there and says so (a control that explains
// itself beats a missing one).
function lastPlacesHtml(bookmarksDoc, onLastPlace) {
  const one = (kind, icon, label, none) => {
    const p = lastPlaceOf(bookmarksDoc, kind);
    const where = p ? `${surahName(p.surahNum, p.surahNameEn ?? "")} ${num(p.surahNum)}:${num(p.ayahNum)}` : t(none);
    const inner = `<span class="nav-bm-last-icon" aria-hidden="true">${icon}</span><span class="nav-bm-last-text"><b>${escapeHtml(t(label))}</b><small>${escapeHtml(where)}</small></span>`;
    if (!p) return `<button type="button" class="nav-bm-last" data-bm-last="${kind}" disabled>${inner}</button>`;
    return onLastPlace
      ? `<button type="button" class="nav-bm-last" data-bm-last="${kind}">${inner}</button>`
      : `<a class="nav-bm-last" data-bm-last="${kind}" href="${MODULE_PAGES.quranrevival}?last=${kind}">${inner}</a>`;
  };
  return `<div class="nav-bm-lasts">${one("read", "📖", "Last read", "Nothing read yet")}${one("play", "▶", "Last played", "Nothing played yet")}</div>`;
}

export function mountBookmarkMenu(navBarEl, { db, getTenantId, getPersonId, getBookmarksDoc = null, getRoster = null, onApplyPreset = null, onLastPlace = null, navBack = true }) {
  const details = navBarEl.querySelector(".nav-cat-bookmark");
  const listEl = navBarEl.querySelector("#navBookmarkList");
  if (!details || !listEl) return;
  mountBookmarkBack(navBarEl);
  if (navBack) mountNavBack(); // J72: opened from the menu -> ← Back

  let loading = false;
  let fetchedRoster = null; // only ever populated on the fallback path below

  // Built-in bookmarks (the Owner, 30 Nov 2026; built-in-bookmarks.js): the tenant's built-ins, read ONCE when the menu is first opened (not at startup).
  let builtInSettings = { folders: [], items: [] };
  let builtInTenantId = null;
  async function loadBuiltIn(tenantId) {
    if (builtInTenantId === tenantId) return;
    try {
      const snap = await getDoc(doc(db, TENANT.TENANTS, tenantId));
      builtInSettings = builtInFromTenantDoc(snap.exists() ? snap.data() : null);
      builtInTenantId = tenantId; // marked read only on success, so a failed read (offline) is tried again the next time the menu opens
    } catch { builtInSettings = { folders: [], items: [] }; builtInTenantId = null; } // no built-ins is a safe answer; the person's own bookmarks still show
  }
  /** Only an owner or prime may make something built-in (the tenant document's Rules say the same; this only decides whether to OFFER it). */
  function canMakeBuiltIn() {
    try {
      const c = getActiveContext();
      if (!c || c.tenantId !== getTenantId()) return false;
      return effectiveRoles(c.roles ?? [], c.viewAsRole ?? null).some((r) => r === "owner" || r === "prime");
    } catch { return false; }
  }

  async function rosterNow(tenantId) {
    if (getRoster) return getRoster() ?? [];
    if (getBookmarkMenuGroupBy() !== "person") return []; // folder mode never needs names -- don't spend a read on it
    if (fetchedRoster) return fetchedRoster;
    try {
      const { getTenantRosterSnap } = await import("./roster-access.js");
      const snap = await getTenantRosterSnap(db, tenantId);
      fetchedRoster = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      return fetchedRoster;
    } catch {
      return []; // a heading falls back to the id -- see personName()
    }
  }

  // Issue #410 -- a page that can APPLY a saved Study-options preset (only
  // the Quran page today) passes onApplyPreset; every other page omits it and
  // sees no such group. Rows are buttons, not links: applying a preset changes
  // settings on the page the reader is already on.
  function presetsHtml(bookmarksDoc, expanded) {
    if (!onApplyPreset) return "";
    const rows = livePresets(bookmarksDoc)
      .map((p) => `<button type="button" class="nav-bm-link nav-bm-preset" data-bm-nav-preset="${escapeHtml(p.id)}">${escapeHtml(p.name)}</button>`)
      .join("");
    return groupHtml("☆", t("Saved settings"), rows, expanded);
  }

  function closeRowMenus() {
    listEl.querySelectorAll("[data-bm-menu]:not([hidden])").forEach((m) => { m.hidden = true; m.previousElementSibling?.setAttribute("aria-expanded", "false"); });
  }
  // A row's ⋮ menu shuts when one of its items is used (the item's own handler still runs: hiding does not detach it), and on any
  // tap elsewhere in the card; Escape shuts it and goes back to its ⋮. Bound ONCE: listEl outlives every render.
  listEl.addEventListener("click", (e) => {
    if (e.target.closest?.("[data-bm-more]")) return;
    if (e.target.closest?.("[data-bm-menu]")) { setTimeout(closeRowMenus, 0); return; }
    closeRowMenus();
  }, true);
  listEl.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const menu = e.target.closest?.("[data-bm-menu]");
    if (!menu) return;
    e.preventDefault(); e.stopPropagation(); // Escape here shuts the menu, not the whole sheet (nav.js)
    closeRowMenus();
    menu.previousElementSibling?.focus();
  });

  // 7 Oct 2026: the last removal, offered back for a few seconds ("Removed … · Undo"). Kept here, not in the DOM,
  // because every render replaces the list.
  let undo = null;
  let undoTimer = 0;
  function offerUndo(text, act, bookmarksDoc, roster) {
    clearTimeout(undoTimer);
    undo = { text, act };
    undoTimer = setTimeout(() => {
      undo = null;
      listEl.querySelector("[data-bm-undo]")?.remove();
    }, 8000);
    render(bookmarksDoc, roster, { keepOpen: true });
  }

  function render(bookmarksDoc, roster, { keepOpen = false } = {}) {
    // A removal or its Undo (7 Oct 2026) must not shut the folder the reader opened: read which are open off the
    // DOM one line before it is replaced, and open them again (CLAUDE.md: "Re-render wipes UI state").
    const openIds = keepOpen ? new Set([...listEl.querySelectorAll("details[data-bm-folder-id][open]")].map((d) => d.dataset.bmFolderId)) : null;
    const hiddenIds = hiddenBuiltInOf(bookmarksDoc);
    const shown = overlayBuiltIn(bookmarksDoc, builtInSettings, hiddenIds); // a copy for DRAWING; every write below still goes to the person's own document
    const editor = canMakeBuiltIn();
    const made = new Set([...builtInSettings.folders, ...builtInSettings.items].filter((x) => !x.retired).map((x) => x.id.slice(3)));
    const removed = removedBuiltIn(builtInSettings, hiddenIds);
    const tab = bookmarkMenuTab(shown);
    listEl.innerHTML =
      lastPlacesHtml(bookmarksDoc, onLastPlace) +
      tabsHtml(tab) +
      `<p class="nav-bm-error" data-bm-nav-error role="alert" hidden></p>` +
      (undo ? `<div class="nav-bm-undo" data-bm-undo role="status"><span>${escapeHtml(undo.text)}</span><button type="button" data-bm-undo-btn>${escapeHtml(t("Undo"))}</button></div>` : "") +
      (tab !== "all" ? sectionPaneHtml(shown, tab, getBookmarkMenuExpanded(), editor, made) : controlsHtml() +
      presetsHtml(bookmarksDoc, getBookmarkMenuExpanded()) +
      renderBookmarkList(shown, {
        expanded: getBookmarkMenuExpanded(),
        groupBy: getBookmarkMenuGroupBy(),
        roster,
        editor,
        made,
      }) +
      (removed.length
        ? `<details class="nav-bm-removed" data-bm-builtin-removed><summary>${escapeHtml(t("Removed built-in"))} (${removed.length})</summary>${removed.map((r) => `<div class="nav-bm-row"><span class="nav-bm-name">${r.kind === "folder" ? "\u{1F4C1}" : "🔖"} ${escapeHtml(r.name)}</span><button type="button" class="nav-bm-restore" data-bm-builtin-restore="${escapeHtml(r.id)}">${escapeHtml(t("Restore"))}</button></div>`).join("")}</details>`
        : ""));
    if (openIds?.size) listEl.querySelectorAll("details[data-bm-folder-id]").forEach((d) => { if (openIds.has(d.dataset.bmFolderId)) d.open = true; });
    wireControls(bookmarksDoc, roster);
    paintCaptions(listEl, shown);
  }

  // Changing either option re-renders from the SAME document already in
  // hand -- these are display choices, so there is nothing to re-fetch.
  //
  // Fix round -- the real cause behind the owner's own "double tap" report:
  // render() replaces listEl.innerHTML SYNCHRONOUSLY, inside the very click
  // handler that's still mid-dispatch -- which destroys the button/select
  // that was actually clicked. The click event then keeps bubbling (its own
  // default behaviour) up to nav.js's own outside-click-closes listener on
  // `document`, which checks `cat.contains(e.target)` -- but `e.target` is
  // now a DETACHED node from the old render, so `contains()` reads false and
  // the whole Bookmark dropdown closes on what looked like its own first
  // tap. e.stopPropagation() here is what actually fixes "one tap should
  // enable it to expand and vice versa" -- confirmed by reproducing the
  // dropdown genuinely closing without this, not assumed.
  function wireControls(bookmarksDoc, roster) {
    listEl.querySelectorAll("[data-bm-nav-preset]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        details.open = false;
        onApplyPreset?.(btn.dataset.bmNavPreset);
      });
    });
    listEl.querySelectorAll("button[data-bm-last]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        details.open = false;
        onLastPlace?.(btn.dataset.bmLast);
      });
    });
    listEl.querySelector("[data-bm-nav-times]")?.addEventListener("click", (e) => {
      e.stopPropagation();
      setBookmarkTimesShown(!getBookmarkTimesShown());
      render(bookmarksDoc, roster);
    });
    listEl.querySelectorAll("a[data-bm-open-id]").forEach((a) => {
      a.addEventListener("click", async (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.button > 0) return; // a new tab: the browser's own way
        e.preventDefault();
        const id = a.dataset.bmOpenId;
        const problem = await noteBookmarkOpened(db, { tenantId: getTenantId(), personId: getPersonId(), bookmarkId: isBuiltInId(id) ? null : id, href: a.href });
        const at = new Date().toISOString();
        if (!problem && bookmarksDoc && !isBuiltInId(id)) bookmarksDoc.usedAt = { ...(bookmarksDoc.usedAt ?? {}), [id]: at };
        if (problem) {
          const el = listEl.querySelector("[data-bm-nav-error]");
          if (el) { el.textContent = problem; el.hidden = false; }
          await new Promise((r) => setTimeout(r, 1500));
        }
        location.href = a.href;
      });
    });
    listEl.querySelector("[data-bm-nav-expand-toggle]")?.addEventListener("click", (e) => {
      e.stopPropagation();
      setBookmarkMenuExpanded(!getBookmarkMenuExpanded());
      render(bookmarksDoc, roster);
    });
    listEl.querySelectorAll("[data-bm-tab]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        setBookmarkMenuTab(btn.dataset.bmTab);
        render(bookmarksDoc, roster);
        listEl.querySelector(`[data-bm-tab="${btn.dataset.bmTab}"]`)?.focus();
      });
    });
    listEl.querySelectorAll("[data-bm-more]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault(); e.stopPropagation(); // inside a <summary>: must not open/shut the folder
        const menu = btn.nextElementSibling;
        const open = menu.hidden;
        closeRowMenus();
        menu.hidden = !open;
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) menu.querySelector("button")?.focus();
      });
    });
    // A tap on the menu's own edge (not an item) sits inside the folder's <summary>: it must not open/shut the folder.
    listEl.querySelectorAll("[data-bm-menu]").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) { e.preventDefault(); e.stopPropagation(); } }));
    listEl.querySelectorAll("[data-bm-section]").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.preventDefault(); e.stopPropagation();
        const id = btn.dataset.bmSectionId, sec = btn.dataset.bmSection, on = btn.dataset.bmSectionOn === "1";
        const next = on ? null : sec;
        let uid = null; try { uid = auth.currentUser?.uid ?? null; } catch { /* no uid: the stamp stays empty */ }
        try {
          await setFolderSection(db, { tenantId: getTenantId(), personId: getPersonId(), folderId: id, section: next, uid });
          if (bookmarksDoc) bookmarksDoc.folderSections = { ...(bookmarksDoc.folderSections ?? {}), [id]: next }; // the page's own copy
          render(bookmarksDoc, roster, { keepOpen: true });
        } catch (err) { showError(err, true); }
      });
    });
    wireFolderEdits(bookmarksDoc);
    wireRemovals(bookmarksDoc, roster);
    wireBuiltIn(bookmarksDoc, roster);
    listEl.querySelector("[data-bm-nav-groupby]")?.addEventListener("change", async (e) => {
      e.stopPropagation();
      setBookmarkMenuGroupBy(e.target.value);
      // Person mode may need names this page never loaded -- resolve them
      // before re-rendering, or the first switch would show bare ids once.
      render(bookmarksDoc, await rosterNow(getTenantId()));
    });
  }

  // The Owner, 7 Oct 2026: 🗑 on a bookmark or a folder. Nothing is erased (I4, D6): `removed` is set, the page's own
  // copy is patched (the stub never mutates its data), the list re-renders, and Undo puts it back. Every handler
  // stops the click, because the re-render detaches the button and nav.js would read the tap as outside the menu.
  function wireRemovals(bookmarksDoc, roster) {
    const patch = (list, id, removed) => { const x = (bookmarksDoc?.[list] ?? []).find((v) => v.id === id); if (x) x.removed = removed; return x; };
    const act = async (list, id, removed) => {
      const write = list === "saved" ? setSavedBookmarkRemoved : setFolderRemoved;
      await write(db, getTenantId(), getPersonId(), id, removed);
      return patch(list, id, removed);
    };
    const remove = async (e, list, id, words) => {
      e.preventDefault(); e.stopPropagation();
      try {
        const x = await act(list, id, true);
        const label = x?.name ?? "";
        offerUndo(t(words, { name: label }), async () => {
          try { await act(list, id, false); undo = null; render(bookmarksDoc, roster, { keepOpen: true }); } catch (err) { showError(err, true); }
        }, bookmarksDoc, roster);
      } catch (err) { showError(err, true); }
    };
    listEl.querySelectorAll("[data-bm-remove-bookmark]").forEach((btn) => {
      btn.addEventListener("click", (e) => remove(e, "saved", btn.dataset.bmRemoveBookmark, "Removed “{name}”"));
    });
    listEl.querySelectorAll("[data-bm-remove-folder]").forEach((btn) => {
      btn.addEventListener("click", (e) => remove(e, "folders", btn.dataset.bmRemoveFolder, "Removed the folder “{name}”. Its bookmarks are now at the top."));
    });
    listEl.querySelector("[data-bm-undo-btn]")?.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      clearTimeout(undoTimer);
      undo?.act();
    });
  }

  // Built-in bookmarks (the Owner, 30 Nov 2026). Three things: a person REMOVES a built-in from THEIR list (and can restore it); an owner/prime MAKES a folder or
  // bookmark built-in for everyone, or stops it. Nothing is deleted (I4/D6). A failed write is shown where the reader is (I15).
  async function saveBuiltIn(change) {
    const tenantId = getTenantId();
    if (!tenantId || !canMakeBuiltIn()) throw new Error(t("Only an owner or prime can change the built-in bookmarks."));
    let fresh = null;
    try { const snap = await getDoc(doc(db, TENANT.TENANTS, tenantId)); fresh = snap.exists() ? snap.data() : null; } catch { /* the copy in the menu is used */ }
    const next = change(fresh ? builtInFromTenantDoc(fresh) : builtInSettings);
    builtInSettings = await saveBuiltInSettings(db, tenantId, next, updateDocument);
    builtInTenantId = tenantId;
    return builtInSettings;
  }
  function wireBuiltIn(bookmarksDoc, roster) {
    const nameOf = (id) => {
      const own = [...(bookmarksDoc?.saved ?? []), ...(bookmarksDoc?.folders ?? [])].find((x) => x.id === id);
      return own?.name ?? [...builtInSettings.folders, ...builtInSettings.items].find((x) => x.id === builtInIdFor(id))?.name ?? "";
    };
    const setHidden = async (id, hide) => {
      let uid = null; try { uid = auth.currentUser?.uid ?? null; } catch { /* no uid: the stamp stays empty */ }
      const next = await setBuiltInHidden(db, { tenantId: getTenantId(), personId: getPersonId(), change: (cur) => withBuiltInHidden(cur, id, hide), uid });
      if (bookmarksDoc) bookmarksDoc.hiddenBuiltIn = next; // the page's own copy (the stub never mutates its data)
    };
    listEl.querySelectorAll("[data-bm-builtin-hide]").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.preventDefault(); e.stopPropagation();
        const id = btn.dataset.bmBuiltinHide;
        try {
          await setHidden(id, true);
          offerUndo(t("Removed “{name}” from your list", { name: nameOf(id) }), async () => {
            try { await setHidden(id, false); undo = null; render(bookmarksDoc, roster, { keepOpen: true }); } catch (err) { showError(err, true); }
          }, bookmarksDoc, roster);
        } catch (err) { showError(err, true); }
      });
    });
    listEl.querySelectorAll("[data-bm-builtin-restore]").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.preventDefault(); e.stopPropagation();
        try { await setHidden(btn.dataset.bmBuiltinRestore, false); render(bookmarksDoc, roster, { keepOpen: true }); } catch (err) { showError(err, true); }
      });
    });
    listEl.querySelectorAll("[data-bm-builtin-toggle]").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.preventDefault(); e.stopPropagation();
        const id = btn.dataset.bmBuiltinToggle, kind = btn.dataset.bmBuiltinKind;
        const before = builtInSettings, wasMade = isMadeBuiltIn(before, id), name = nameOf(id);
        try {
          await saveBuiltIn((cur) => (wasMade ? withBuiltInRetired(cur, id) : kind === "folder" ? withFolderBuiltIn(cur, bookmarksDoc, id) : withBookmarkBuiltIn(cur, bookmarksDoc, id)));
          offerUndo(t(wasMade ? "“{name}” is no longer built-in" : "“{name}” is now built-in for everyone", { name }), async () => {
            try { await saveBuiltIn(() => before); undo = null; render(bookmarksDoc, roster, { keepOpen: true }); } catch (err) { showError(err, true); }
          }, bookmarksDoc, roster);
        } catch (err) { showError(err, true); }
      });
    });
  }

  // I15 -- a failed write must reach the reader, in words, where they are.
  function showError(err, general = false) {
    const el = listEl.querySelector("[data-bm-nav-error]");
    if (!el) return;
    // Audit part 103: the plain, translated sentence every safeWrite failure shows, never a bare "permission-denied".
    el.textContent = plainMessageFor(err);
    el.hidden = false;
  }

  // The folder handle (drag, or ArrowUp/ArrowDown) and the rename pencil.
  // Both act on the DOM in place rather than re-rendering, so the control
  // under the finger is never detached mid-gesture (see the stopPropagation
  // note above).
  function wireFolderEdits(bookmarksDoc) {
    const siblingsOf = (row) => [...row.parentElement.children].filter((x) => x.matches?.("details[data-bm-folder-id]:not([data-bm-builtin])"));
    const save = async (row, before) => {
      const parentId = row.dataset.bmParentId || null;
      const order = siblingsOf(row).map((x) => x.dataset.bmFolderId);
      try {
        const folders = await saveFolderOrder(db, getTenantId(), getPersonId(), parentId, order);
        // The page's own copy (and the stub, which never mutates its data)
        // must show the new order the next time this menu opens.
        if (folders && bookmarksDoc) bookmarksDoc.folders = folders;
      } catch (err) {
        // Not saved: put the rows back, so the screen never shows an order
        // that is not the stored one, and say why.
        const parent = row.parentElement;
        const anchor = siblingsOf(row).at(-1)?.nextSibling ?? null;
        for (const el of before) parent.insertBefore(el, anchor);
        showError(err);
      }
    };
    listEl.querySelectorAll("[data-bm-folder-handle]").forEach((handle) => {
      const row = handle.closest("details[data-bm-folder-id]");
      // A handle inside a <summary> must not open/shut its folder.
      handle.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); });
      handle.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault(); e.stopPropagation();
        const sibs = siblingsOf(row); const i = sibs.indexOf(row);
        const j = e.key === "ArrowUp" ? i - 1 : i + 1;
        if (j < 0 || j >= sibs.length) return;
        const before = [...sibs];
        if (e.key === "ArrowUp") row.parentElement.insertBefore(row, sibs[j]); else sibs[j].after(row);
        handle.focus();
        save(row, before);
      });
      handle.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        // Followed on the DOCUMENT, not by pointer capture on the handle:
        // moving the row in the DOM (which is the whole point) drops a
        // capture, and the drag would stop after its first step.
        row.classList.add("nav-bm-dragging");
        const before = siblingsOf(row);
        let moved = false;
        const onMove = (ev) => {
          const sibs = siblingsOf(row).filter((x) => x !== row);
          const before = sibs.find((x) => { const r = x.querySelector("summary").getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
          const target = before ?? null;
          if (target ? row.nextElementSibling !== target : sibs.at(-1)?.nextElementSibling !== row) {
            if (target) row.parentElement.insertBefore(row, target); else sibs.at(-1)?.after(row);
            moved = true;
          }
        };
        const onUp = (ev) => {
          ev?.preventDefault?.(); ev?.stopPropagation?.();
          document.removeEventListener("pointermove", onMove);
          document.removeEventListener("pointerup", onUp, true);
          document.removeEventListener("pointercancel", onUp, true);
          row.classList.remove("nav-bm-dragging");
          if (moved) save(row, before);
        };
        document.addEventListener("pointermove", onMove);
        document.addEventListener("pointerup", onUp, true);
        document.addEventListener("pointercancel", onUp, true);
      });
    });
    listEl.querySelectorAll("[data-bm-folder-rename]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault(); e.stopPropagation();
        const row = btn.closest("details[data-bm-folder-id]");
        const label = row.querySelector("[data-bm-folder-label]");
        if (row.querySelector("[data-bm-folder-input]")) return;
        const old = label.textContent;
        const input = document.createElement("input");
        input.type = "text"; input.value = old; input.className = "nav-bm-rename-input";
        input.setAttribute("data-bm-folder-input", ""); input.setAttribute("aria-label", t("Folder name"));
        label.hidden = true; label.after(input); input.focus(); input.select();
        let done = false;
        const finish = async (keep) => {
          if (done) return; done = true;
          const name = input.value.trim();
          input.remove(); label.hidden = false;
          if (!keep || !name || name === old) return;
          label.textContent = name;
          try {
            await renameFolder(db, getTenantId(), getPersonId(), row.dataset.bmFolderId, name);
            const f = bookmarksDoc?.folders?.find((x) => x.id === row.dataset.bmFolderId);
            if (f) f.name = name;
          } catch (err) { label.textContent = old; showError(err); }
        };
        // Typing in a <summary> must not toggle the folder, and Escape here
        // cancels the rename rather than closing the whole sheet (nav.js).
        input.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); });
        input.addEventListener("keydown", (ev) => {
          ev.stopPropagation();
          if (ev.key === " ") return; // a space is a character here, not a summary toggle
          if (ev.key === "Enter") { ev.preventDefault(); finish(true); }
          if (ev.key === "Escape") { ev.preventDefault(); finish(false); }
        });
        input.addEventListener("keyup", (ev) => { if (ev.key === " ") ev.preventDefault(); });
        input.addEventListener("blur", () => finish(true));
      });
    });
  }

  async function load() {
    const tenantId = getTenantId();
    const personId = getPersonId();
    if (!tenantId || !personId) {
      listEl.innerHTML = `<p class="nav-bm-empty">${t("No bookmarks yet.")}</p>`;
      return;
    }
    loading = true;
    listEl.innerHTML = `<p class="nav-bm-empty">${t("Loading…")}</p>`;
    try {
      const [liveDoc] = await Promise.all([getBookmarksDoc ? getBookmarksDoc() : null, loadBuiltIn(tenantId)]);
      const bookmarksDoc = liveDoc ?? (await getBookmarks(db, tenantId, personId));
      render(bookmarksDoc, await rosterNow(tenantId));
    } catch (err) {
      listEl.innerHTML = `<p class="nav-bm-empty">${t("No bookmarks yet.")}</p>`;
    } finally {
      loading = false;
    }
  }

  details.addEventListener("toggle", () => {
    if (details.open && !loading) load();
  });
}

/**
 * Audit part 115 (PCF MSA J29, the way-back law): ← Back returns to the place the reader LEFT. Going back through
 * history the browser restores the scroll position at once, but a page that draws its content later (Bookmarks reads
 * its list first) is still only one screen tall at that moment, so the position clamps to 0. Measured at 390px in
 * Bangla: scrollHeight 844 at first paint against a saved 105, 1163 some 250ms later (English happens to draw sooner).
 * So every page that loads this module keeps {scrollY, open <details>} for the address it is leaving, and on a
 * back/forward arrival waits for the content to be tall enough, then puts the reader back. A reader who scrolls first
 * is never overruled. Session only, nothing stored on a server.
 */
const PLACE_KEY = "mmsa.wayBackPlace";
const PLACE_MAX_AGE_MS = 30 * 60 * 1000;
const placeDetails = () => [...document.querySelectorAll("details")].filter((d) => !d.closest("nav, #navBar, .nav-bar, .nav-cat"));
// A pop-up is remembered by WHO it is (its id, else its summary's words), never by its position: on a late page the
// list is not drawn yet when the restore starts, so position 5 can briefly be a different, static <details>.
const detailsSig = (d) => d.id ? `#${d.id}` : (d.querySelector(":scope > summary")?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 120);
function readPlaces() { try { return JSON.parse(sessionStorage.getItem(PLACE_KEY) || "{}") || {}; } catch { return {}; } }
function keepPlace() {
  try {
    const all = readPlaces();
    all[location.href] = { y: Math.round(window.scrollY), open: placeDetails().filter((d) => d.open).map(detailsSig).filter(Boolean), at: Date.now() };
    const keep = Object.entries(all).sort((a, b) => b[1].at - a[1].at).slice(0, 20);
    sessionStorage.setItem(PLACE_KEY, JSON.stringify(Object.fromEntries(keep)));
  } catch { /* private mode: the browser's own restoration is all there is */ }
}
function restorePlace() {
  if (window.__mmsaNoPlaceRestore) return; // the audit's --mutate=no-place-restore
  let nav = null;
  try { nav = performance.getEntriesByType("navigation")[0]; } catch { nav = null; }
  if (!nav || nav.type !== "back_forward") return;
  const p = readPlaces()[location.href];
  if (!p || !(p.y > 0) || Date.now() - p.at > PLACE_MAX_AGE_MS) return;
  let moved = false, done = false, timer = 0;
  const USER = ["wheel", "touchstart", "keydown", "pointerdown"];
  const stop = () => { done = true; clearInterval(timer); USER.forEach((e) => window.removeEventListener(e, onUser)); };
  const onUser = () => { moved = true; stop(); };
  USER.forEach((e) => window.addEventListener(e, onUser, { passive: true }));
  const startedAt = Date.now();
  const want = new Set((p.open || []).filter((x) => typeof x === "string"));
  const tick = () => {
    if (done) return;
    // reopen first (identity-matched, so safe before the list is drawn): a place inside a pop-up needs it open to exist
    if (!moved && want.size) for (const d of placeDetails()) if (!d.open && want.has(detailsSig(d))) d.open = true;
    const tall = document.documentElement.scrollHeight >= p.y + window.innerHeight;
    if (tall && !moved) {
      if (Math.abs(window.scrollY - p.y) > 2) window.scrollTo(0, p.y);
      // done once it has held a moment: content still arriving may move it again
      if (Math.abs(window.scrollY - p.y) <= 2 && Date.now() - startedAt > 600) stop();
    }
    if (Date.now() - startedAt > 6000) stop();
  };
  timer = setInterval(tick, 100);
  tick();
}
window.addEventListener("pagehide", keepPlace);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", restorePlace, { once: true }); else restorePlace();
