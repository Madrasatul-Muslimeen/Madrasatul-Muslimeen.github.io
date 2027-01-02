// Shell round 1 (option A, agreed with the owner 8 Aug 2026) — a small
// shared nav strip connecting the separate phase-built pages, since none of
// them link to each other today.
//
// Shell round 3 (11 Aug 2026) — the flat ~19-link list this used to render
// had outgrown itself (wrapped/crowded at ~19 links). Reorganized into five
// categories: Admin / Study Module / Operation / Bookmark / Settings.
//
// Shell round 4 (12 Aug 2026, owner's own layout discussion) — five
// categories was still one too many for a single line on a phone. Down to
// four main buttons: Home / Study / Operation / Bookmark. Admin, About and
// Settings all fold inside Home now instead of being their own top-level
// entries. Home itself is split across two places on purpose:
//   - The sign-in status, Sign In/Out buttons and the Legacy App link stay
//     in each page's own static pre-JS markup, inside a `.nav-cat-home`
//     <details> element the page already renders before any script runs
//     (same reasoning as before — see the v07.08 sign-in-flash note below).
//   - renderHomeExtras() below renders the role-gated part (Admin, About,
//     Settings) as HTML the caller injects into that same <details>, once
//     roles are known — the exact same timing Admin already had before this
//     round, just nested one level deeper now.
// Every category, including Home, starts closed and stays closed until the
// user taps it -- an earlier version of this round auto-opened a category
// when the current page was one of its own links (e.g. Study auto-expanding
// on quranrevival.html), which meant Study was open on effectively every
// visit once quranrevival.html became the landing page too, pushing real
// content down the screen. Removed per the owner's own report. The
// current-page link itself still gets highlighted (nav-current class) once
// a category is opened, so which page you're on is never actually lost.
//
// Each category (Study / Operation / Bookmark, and the page's own Home) is
// a native <details>/<summary> disclosure — no click-handler wiring needed.
// renderNavBar() itself stays a pure renderer per I2 (roles in, HTML out);
// the page's own script never has to attach anything to what it returns.
// Individual links can still carry their own ownerPrimeOnly flag within a
// category that's otherwise open to everyone (Operation: Classes/Curriculum
// are owner/prime-only, Records/Monitor/Homework/Course Offers aren't).
//
// Sign-in status, Sign In/Out and the Legacy App link are deliberately NOT
// part of renderNavBar()'s own output — they live in each page's own static
// Home markup, visible before sign-in resolves, same reason the "who"
// status text is static markup (see CLAUDE.md v07.08 — the sign-in flash
// fix). Folding them into a JS-rendered function would mean they only
// appear once roles are known, i.e. only after sign-in — exactly the flash
// this file must not reintroduce.
//
// I2: a renderer, not a module -- takes roles in, HTML out. Never touches
// Firebase, never computes roles itself; the caller already knows them from
// its own sign-in bootstrap.
//
// Shell round 13 (13 Aug 2026): Settings -> Language is now a real control.
// The one import below is a constant list of languages, not state -- see
// renderSettings() for why that keeps this file's purity intact.

import { NAV_TITLE_IDS, titleMarkup } from "./titles.js";
import { APP_LANGS, getAppLang, mountAppLangControl, mountCardLookControl, onAppLangChange } from "./prefs.js";
import { t, ensureCatalogueReady } from "./i18n.js";
import { roleLabel } from "./labels.js";
import { isHiddenFromQr } from "./hidden-modules.js";

// PCF MSA J74 (the Owner's n72b B): a page opened as a window over the landing screen (page-window.js, ?inWindow=1)
// drops its own menu row -- the window's bar carries ← Back -- and a link back to the Qur'an page leaves the window.
// Every page imports this module, so this is the one place that knows it.
try {
  if (new URLSearchParams(location.search).get("inWindow") === "1" && window.parent !== window) {
    document.documentElement.classList.add("in-window");
    const st = document.createElement("style");
    st.textContent = "html.in-window .app-nav, html.in-window #zabBar, html.in-window [data-bm-back] { display: none !important; }";
    document.head.appendChild(st);
    document.addEventListener("click", (e) => {
      const a = e.target.closest?.("a[href]");
      if (!a || a.target) return;
      const u = new URL(a.getAttribute("href"), location.href);
      if (u.origin === location.origin && /\/(quranrevival|index)\.html$/.test(u.pathname)) a.target = "_top";
    }, true);
  }
} catch { /* not a browser page */ }

const STUDY_LINKS = [
  { href: "quranrevival.html", label: "Quran Study" }, // renamed from "Study" -- see shell round 4
  { href: "deen-study.html", label: "Deen Study" },
  { href: "arabic-study.html", label: "Arabic" },
  { href: "hadith-study.html", label: "Hadith" },
  { href: "dua-study.html", label: "Dua Study" }, // the Dua module's own page (PCF MSA J104, round R1: D19)
  // Stumble to Unlock left this menu for Quran Study's Study menu (the Owner, 1 Jan 2027: "Move stumble to Study"): #tabStumbleLink.
  // The next four are hidden by the one list in hidden-modules.js (QR Stage 1, PCF J30).
  { href: "general-study.html", moduleId: "general", label: "General Study" },
  { href: "naturelife-study.html", moduleId: "naturelife", label: "Nature-Life" },
  { href: "life-skill.html", moduleId: "lifeskill", label: "Life Skill" },
  { href: "health-study.html", moduleId: "health", label: "Health" },
  { href: "ldog-study.html", moduleId: "ldog", label: "Learn Deen On-the-Go" }, // moduleId so an app can hide it (QR hides LDOG, the Owner 13 Dec 2026); MSA shows it as before
  { href: "asma-study.html", label: "Asma ul Husna" }, // Phase 13 round 1
];

// Owner's mockup order: Curriculum, Course Offers, Homework, Record,
// Monitor. Classes (Phase 10) isn't in the mockup -- it postdates it --
// but is the same kind of owner/prime-only scheduling tool as Curriculum,
// so it sits alongside it rather than getting its own category.
const OPERATION_LINKS = [
  { href: "classes.html", label: "Classes", ownerPrimeOnly: true }, // Phase 10 -- classes + real per-student teacher scoping, Stage B2
  { href: "curriculum.html", label: "Curriculum", ownerPrimeOnly: true }, // Phase 11 -- curriculum units + plan, resources, grades, Stage C
  { href: "course-offers.html", label: "Course Offers" }, // Phase 7 round 2 -- offers + enrolments, Stage B1
  { href: "homework.html", label: "Homework" }, // Phase 9 -- assign/mark/score, person-only
  { href: "records.html", label: "Records" },
  { href: "monitor.html", label: "Monitor" }, // Phase 8 -- reads whatever's visible to the signed-in login, same as Records
];

const ADMIN_LINKS = [
  { href: "people.html", label: "People" },
  { href: "catalogue.html", label: "Catalogue" },
];

// Bookmark: real now (enhancement round) -- named/foldered bookmarks, one
// page, reachable from every module's own nav bar, same as this comment
// always said it eventually would be.
//
// Fixes round (23 Aug 2026), items 2/3: the category itself is no longer a
// single link to that page -- it's a live dropdown of every bookmark
// (js/bookmark-nav.js's own mountBookmarkMenu(), the Firebase-touching
// "mount" helper this file's own I2 contract requires living elsewhere,
// same seam mountSyncedAppLangControl() already uses for the language
// picker). This link stays as the one way INTO the full Manager page --
// "opening as a page is needed only when organising/edits... arrangements
// is required," the owner's own words -- so it keeps its own distinct
// label rather than repeating the category's own "Bookmark" heading.
const BOOKMARK_LINKS = [{ href: "bookmarks.html", label: "Manage bookmarks…" }];
// Settings: Language became real in shell round 13 (13 Aug 2026) -- see
// renderSettings() below. "Appearance" was its placeholder; issue #354's
// Card look (Night/Light) is the real control that placeholder was standing
// in for, so it is gone rather than kept alongside a working replacement.
const SETTINGS_PLACEHOLDERS = [];
// Shell round 20: the moving tagline strip's own editing screen. Tenant
// content, so owner/prime only -- see renderSettings().
// Backup is deliberately NOT ownerPrimeOnly, unlike Taglines beside it: the
// page exports exactly what the signed-in account is already allowed to
// read, so a guardian backing up their own children's notes and claims is
// reading nothing new. An admin gets the whole tenant; everyone else gets
// their own corner of it, and the file says which it is.
const SETTINGS_LINKS = [
  { href: "taglines.html", label: "Taglines", ownerPrimeOnly: true },
  { href: "backup.html", label: "Backup" },
];

// Phase 13 round 1: About reads the feature registry live (getFullRegistry()).
const ABOUT_LINKS = [{ href: "about.html", label: "About" }];
// Version History (the Owner, 25 Dec 2026 Sydney): the FIRST link in every page's own static Home markup
// (`data-version-history`, before Screensaver), so it shows before sign-in; not rendered here.
// Study time (15 Dec 2026): your own study time, the weekly leagues and the feedback form, for everyone signed in.
const STUDY_TIME_LINKS = [
  { href: "study-time.html", label: "📊 Study time" },
  { href: "study-time.html?tab=feedback", label: "💬 Feedback" },
];

// MAP Phase 6 (P6-F, issue #199): the Mapping My Journey screen's own entry
// point. Placed under Home rather than Modules -- it is not a study module
// with its own subject tree, it is a whole-app, whole-person screen over
// permanent Notes, the same shape as Records/Monitor/About already are. Home
// is where those whole-app screens already live for a signed-in reader, and
// it is the one category every page's own static pre-JS markup already
// carries (so, like the rest of renderHomeExtras(), this appears the moment
// roles are known rather than waiting on a second render). The Notes screen
// itself (app/notes.html) deliberately has NO entry here -- it is reached
// contextually, scoped to one Study Unit, from the Read screen's own ⋯ menu,
// and adding a second, unscoped route to it is not this round's job.
const JOURNEY_LINKS = [{ href: "journey-map.html", label: "Mapping My Journey" }];

// MAP v4 Phase 7 (P7-B, issue #250): the Dawah printable-pages screen's own
// entry point. Same reasoning as JOURNEY_LINKS immediately above -- it is a
// whole-app, whole-person screen (my own pages, whatever's shared with the
// Madrasah), not a study module with its own subject tree, so it lives under
// Home rather than Modules. The screen itself stays behind the readiness
// gate (js/dawah-readiness.js) regardless of this link's own visibility --
// nothing here depends on whether the Rules are deployed.
const DAWAH_LINKS = [{ href: "dawah.html", label: "Dawah" }];

// Kept exported for reuse -- the literal link lives in each page's own
// static Home markup (see quranrevival.html etc.), not in this renderer's
// output, so it's visible before sign-in resolves same as "who".
export const LEGACY_APP_URL = "https://madrasatul-muslimeen.github.io/legacy/index.html";

function renderLinks(links, currentFile, canAdmin) {
  return links
    .filter((l) => !l.ownerPrimeOnly || canAdmin)
    .filter((l) => !isHiddenFromQr(l.moduleId))
    .map((l) => {
      const isCurrent = l.href === currentFile;
      // PCF MSA J72 (the way-back law, decision 86): a menu link carries navBack=1, and the page it opens shows ← Back to
      // exactly the page it was opened from (bookmark-nav.js mountNavBack). Its own marker, not back=1: several pages give
      // back=1 a meaning of their own, and answering it from the shared menu drew a second ← Back there once.
      const href = isCurrent ? l.href : `${l.href}${l.href.includes("?") ? "&" : "?"}navBack=1`;
      const id = NAV_TITLE_IDS[l.href], title = id ? titleMarkup(id, t(l.label), getAppLang()) : { attrs: "", text: t(l.label) };
      return `<a href="${href}" class="nav-link${isCurrent ? " nav-current" : ""}"${isCurrent ? ' aria-current="page"' : ""}${title.attrs}>${title.text}</a>`;
    })
    .join("");
}

function renderPlaceholders(labels) {
  return labels.map((label) => `<span class="nav-link-disabled">${t(label)} ${t("(coming soon)")}</span>`).join("");
}

// Shell round 4 (12 Aug 2026) -- used to auto-open a category when the
// current page was one of its own links (e.g. Study auto-expanding on
// quranrevival.html). Fine when quranrevival.html was one destination among
// several; now that it's also the landing page, that meant Study was open
// on effectively every visit, pushing the actual content down -- exactly
// what the owner asked to stop. Categories now always start closed; the
// current-page link itself still gets highlighted via renderLinks()'s own
// `nav-current` class, so you can still tell where you are once you open one.
function renderCategory(name, linksHtml, extraClass = "") {
  const title = titleMarkup(`bar.${name.toLowerCase()}`, t(name), getAppLang());
  return `<details class="nav-cat${extraClass ? " " + extraClass : ""}"><summary${title.attrs}>${title.text}</summary><div class="nav-cat-links">${linksHtml}</div></details>`;
}

// Fixes round (23 Aug 2026), items 2/3 -- the Bookmark category's own
// skeleton: a live-list container (js/bookmark-nav.js fills this in, lazily,
// the first time the category is actually opened -- I9, never on page load)
// plus the one link into the full Manager page. `#navBookmarkList`'s starting
// text ("Loading…") is what a person sees for the brief moment between
// opening the category and the fetch resolving; it is replaced outright, not
// left behind, once real content renders.
function renderBookmarkCategory(currentFile, canAdmin) {
  const title = titleMarkup("bar.bookmark", t("Bookmark"), getAppLang());
  return `<details class="nav-cat nav-cat-end nav-cat-bookmark"><summary${title.attrs}>${title.text}</summary><div class="nav-cat-links">
    <div class="nav-bm-sheet-head"><span class="nav-bm-sheet-title">${t("Bookmarks")}</span><button type="button" class="nav-bm-close" data-nav-bm-close>✕ ${t("Close")}</button></div>
    <div id="navBookmarkList" class="nav-bm-list">${t("Loading…")}</div>
    ${renderLinks(BOOKMARK_LINKS, currentFile, canAdmin)}
  </div></details>`;
}

/** roles: this person's roles in the currently-active tenant (e.g. ["owner","prime"]). The Classes/Curriculum links inside Operation only show for owner/prime -- everyone else gets the rest of Operation (+ the always-shown Bookmark link, real since the enhancement round). viewAsRole (round 11): when set, shows a "Previewing as" notice so it's never ambiguous why the page looks scoped down -- change/exit it from the People page's own dropdown. Returns the Study/Operation/Bookmark categories only -- Home is the caller's own static markup; call renderHomeExtras() separately for its role-gated contents. */
export function renderNavBar(roles = [], viewAsRole = null) {
  const canAdmin = roles.includes("owner") || roles.includes("prime");
  const currentFile = location.pathname.split("/").pop();

  const cats = [];
  // Owner, 13 Aug 2026: "Study" -> "Modules". They asked for "Study Module"
  // and asked whether it would fit; measured, it does not -- it needs 97px
  // and gets 75-83px on a phone, so it ellipsised to "Study Mo...", and was
  // still clipped even at an unreadable 8.8px. Wrapping it to two lines cost
  // 13px of nav height and one visible Approach row, which is exactly what
  // shell rounds 9-10 spent themselves reclaiming. Offered both; the owner
  // chose the short word. It still separates the category from its own first
  // link ("Quran Study") and matches the word catalogue.html already uses.
  cats.push(renderCategory("Modules", renderLinks(STUDY_LINKS, currentFile, canAdmin)));
  // nav-cat-end: this category and the one after it sit in the right half
  // of the four-button row -- see shell.css for why their dropdowns hang
  // from their own right edge instead of their left. Left-aligned (the
  // default), Operation's own dropdown ran 35px past the right edge of a
  // 320px phone (measured) -- its own button already sits past the
  // midpoint, so a left-anchored dropdown under it has nowhere to grow but
  // off-screen.
  cats.push(renderCategory("Operation", renderLinks(OPERATION_LINKS, currentFile, canAdmin), "nav-cat-end"));
  cats.push(renderBookmarkCategory(currentFile, canAdmin));
  // J200 (the Owner, 2 Jan 2027: "Add a 'Quick Task' Menu button after Bookmark menu ... adding the floating Zab button
  // there"): what I am memorising now, and the Zab pockets. Its panel is zab-bar.js, loaded on the press.
  cats.push(`<button type="button" class="nav-quick" data-quick-open aria-label="${t("Quick Task (Zab)")}" title="${t("Quick Task (Zab)")}"><span aria-hidden="true">🧰</span><span class="nav-quick-word" aria-hidden="true">${t("Quick")}</span></button>`);

  // Phase 10: real per-student teacher assignment now exists (classes.html
  // + teacherStudentLinks) -- a teacher preview is scoped to whoever
  // they're actually enrolled to teach, not the full roster any more.
  // Follow-up round (11 Aug 2026): Homework/assignments closed the same gap
  // (isAssignmentCreator()/isActiveTeacherInContext() in firestore.rules) --
  // no surface left with the old blanket-tenant-wide teacher shape. Kept as
  // an empty-string constant, not deleted outright, since "View as: teacher"
  // previews on top of the owner's own real access either way (it can't
  // prove the restriction actually holds -- same standing limitation every
  // teacher-scoping round has disclosed, not new here) and a future gap
  // found the same way deserves the same kind of note.
  const teacherGapNote = "";
  // Fixes round -- the owner's own ask: drop "— change this on the People
  // page" (a real instruction, but one that made the badge itself too long
  // to sit comfortably in the corner it's moved to, quranrevival.html's own
  // <h1>) and move the badge there. phase 4: the role id itself is
  // translated too -- the sentence around it was Bangla while the word
  // inside it stayed "teacher".
  // 10 Oct 2026 (the Owner: "Prime now takes another bar space. Place it left to search as only 'Prime'"): the role
  // word and the whole sentence also ride as attributes, so the Quran page's banner can show the word alone beside
  // Search while a screen reader and a hover still get the sentence. Pages without a banner show the sentence, as before.
  const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const previewSentence = viewAsRole ? t("Previewing as: {role}", { role: roleLabel(viewAsRole) }) : "";
  const previewNotice = viewAsRole
    ? `<span class="nav-preview-notice" data-role-label="${attr(roleLabel(viewAsRole))}" data-sentence="${attr(previewSentence)}">${previewSentence}${teacherGapNote}</span>`
    : "";
  return `${cats.join("")}${previewNotice}`;
}

/** Role-gated contents of the Home dropdown (Admin, About, Settings) -- the
 * caller injects this into the static `.nav-cat-home` <details> already
 * present in the page's own pre-JS markup (see shell.css / the per-page
 * `#navHomeExtra` container). Kept separate from renderNavBar() so the
 * sign-in-status/legacy-link portion of Home never has to wait on roles. */
export function renderHomeExtras(roles = []) {
  const canAdmin = roles.includes("owner") || roles.includes("prime");
  const currentFile = location.pathname.split("/").pop();

  const adminHtml = canAdmin
    ? `<div class="nav-cat-group"><div class="nav-cat-group-label">${t("Admin")}</div>${renderLinks(ADMIN_LINKS, currentFile, canAdmin)}</div>`
    : "";
  const accountHtml = `<div class="nav-cat-group"><button type="button" class="nav-link nav-account-btn" data-open-account-card>👤 ${t("My account")}</button></div>`;
  const journeyHtml = `<div class="nav-cat-group">${renderLinks(JOURNEY_LINKS, currentFile, canAdmin)}</div>`;
  const dawahHtml = `<div class="nav-cat-group">${renderLinks(DAWAH_LINKS, currentFile, canAdmin)}</div>`;
  const studyHtml = `<div class="nav-cat-group">${renderLinks(STUDY_TIME_LINKS, currentFile, canAdmin)}</div>`;
  const aboutHtml = `<div class="nav-cat-group">${renderLinks(ABOUT_LINKS, currentFile, canAdmin)}</div>`;
  return accountHtml + adminHtml + journeyHtml + studyHtml + dawahHtml + aboutHtml + renderSettings(canAdmin);
}

// Shell round 13 (13 Aug 2026) -- Language is a real control now, not the
// disabled placeholder it had been since shell round 3. It sits here, under
// Home -> Settings, because it is an ALL-MODULES choice about which language
// user-visible names appear in; it used to live inside the Quran module's
// own Study options purely because nothing global existed to put it in.
//
// This function stays a PURE renderer, exactly like everything else in this
// file (I2): it emits the <select> and nothing more. It does NOT read the
// stored preference and does NOT attach a change handler -- the caller does
// both, in one line, via mountAppLangControl() from js/prefs.js. That keeps
// nav.js free of state and side effects, which is what lets any page render
// it before sign-in resolves without consequence.
//
// APP_LANGS is imported rather than re-typed so the option list and the
// preference reader can never disagree about what languages exist. It is a
// constant, not state -- importing it does not compromise the purity above.
// Shell round 20 (17 Aug 2026): Settings gains its first real LINK, alongside
// the Language control. Taglines edits tenant content (the moving line under
// the app banner), so it is owner/prime-only -- the same gate the Admin group
// above uses. It goes in Settings rather than Admin deliberately: Admin is the
// catalogue and the roster, i.e. what the madrasah teaches and who is in it,
// while this is how this tenant's own app presents itself. That is also where
// LAYOUT-BACKLOG.md item 7 says "Edit banner" belongs when it gets a home, so
// this group is now the natural place for it rather than an empty promise.
// Issue #354 -- Card look sits beside Language, the same "Settings" group,
// same reasoning: an all-modules, per-browser display choice. Two buttons
// (not a <select> -- the issue's own spec), wired by
// js/prefs.js's mountCardLookControl() the same way mountAppLangControl()
// wires the Language select just above. Still a pure renderer (I2): no
// state read, no handler attached here.
function renderCardLookButtons() {
  return `<div class="nav-setting nav-card-look">
    <label>${t("Card look")}</label>
    <div class="nav-card-look-btns">
      <button type="button" data-card-look-btn="night">${t("Night")}</button>
      <button type="button" data-card-look-btn="light">${t("Light")}</button>
    </div>
  </div>`;
}

function renderSettings(canAdmin = false) {
  const options = APP_LANGS.map((l) => `<option value="${l.id}">${l.label}</option>`).join("");
  return `<div class="nav-cat-group"><div class="nav-cat-group-label">${t("Settings")}</div>
    <div class="nav-setting"><label for="navAppLangSelect">${t("Language")}</label><select id="navAppLangSelect">${options}</select></div>
    ${renderCardLookButtons()}
    ${renderLinks(SETTINGS_LINKS, location.pathname.split("/").pop(), canAdmin)}
    ${renderPlaceholders(SETTINGS_PLACEHOLDERS)}</div>`;
}

// Full app translation, phase 4 (13 Aug 2026). Twelve pages/modules each
// carried their OWN identical copy of this sentence, and every one of them
// was still in English -- a signed-in Bangla reader with no account yet got
// the app's most important dead-end explained in a language they cannot
// read. It was invisible to tools/i18n-coverage.mjs (a template literal
// assigned to a const matches none of its extractor patterns), and it was
// found by opening the page, not by the report.
//
// Centralised here rather than translated twelve times: nav.js is already
// imported by every one of those files, and this is shell chrome, which is
// exactly what this file renders. Still a pure renderer (I2) -- HTML out, no
// state, no Firebase.
//
// The caller appends it to the sign-in status line, so it deliberately opens
// with the same " — " continuation the twelve copies did.
export function noAccountMessageHtml() {
  return ` — ${t("no account found yet.")}
    <br>${t("If someone invited you to join an existing madrasah, use the invite link they sent you (check your email) — don't create a new one here.")}
    <br>${t("Starting fresh instead?")} <a href="onboarding.html?navBack=1">${t("Create a new account on the onboarding page")}</a>.`;
}

// PC layout fix: each nav category is a native <details>, and native
// <details> elements never close a sibling just because another one opened
// -- so Home and Modules (or any two) could sit open at the same time, each
// spending its own screen space. This is a single capture-phase listener on
// `document`, added once when this module is first imported (every page
// that renders the nav bar already imports nav.js), rather than something
// each of the 19 pages has to wire up individually.
//
// It works even though Modules/Operation/Bookmark's own <details> elements
// don't exist yet at the moment this code runs (renderNavBar() injects them
// into #navBar later, once roles are known) -- the listener is on
// `document` itself, not on the elements, so it sees every `.nav-cat` that
// exists in the DOM at the time someone actually opens one, regardless of
// when that element was added. `toggle` does not bubble, but a
// capture-phase listener still fires on the way down to the target even for
// a non-bubbling event, which is what makes listening at `document` enough.
document.addEventListener(
  "toggle",
  (e) => {
    const el = e.target;
    if (!(el instanceof Element) || !el.matches(".nav-cat") || !el.open) return;
    document.querySelectorAll(".nav-cat").forEach((other) => {
      if (other !== el) other.open = false;
    });
  },
  true
);

// Fix round (25 Aug 2026), owner report: a category stayed open until a
// DIFFERENT category was clicked (the accordion listener above) -- there
// was no way to just tap elsewhere on the page and have it close, which
// is the more common way to dismiss any dropdown. A bubble-phase click
// listener on `document`, same "attach once here, works for every page
// and every category including ones injected later" shape as the toggle
// listener above. Runs during the ordinary bubble phase, which completes
// BEFORE a <summary> click's native open/close default action fires --
// so clicking a category's own summary (to open OR close it) is always
// still contained by that category's own element and is correctly left
// alone here; only a click genuinely outside every open category reaches
// this far and closes them.
// Owner, 5 Oct 2026: the Bookmark menu opens as a full-screen sheet (see
// shell.css), so there is no "elsewhere" left to tap -- its own Close button
// and Escape close it instead.
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") document.querySelectorAll(".nav-cat[open]").forEach((cat) => { cat.open = false; });
});
document.addEventListener("click", (e) => {
  const close = e.target instanceof Element ? e.target.closest("[data-nav-bm-close]") : null;
  if (close) { const cat = close.closest(".nav-cat"); if (cat) cat.open = false; return; }
  document.querySelectorAll(".nav-cat[open]").forEach((cat) => {
    if (!cat.contains(e.target)) cat.open = false;
  });
});

// Audit part 44 (PCF MSA J29, 23 Oct 2026; students now test on QR): a SIGNED-OUT reader had no Language or Night/Light
// anywhere. Home -> Settings is filled by renderHomeExtras(roles) only once sign-in resolves (every page calls it from its
// signed-in branch), so a student who has not signed in yet saw Home with nothing in it and could not read the sign-in
// words in Bangla. After the page has settled, a Home that is STILL empty gets just those two controls. Timer only: no
// network, nothing on the startup path (I9); a slow sign-in that lands later simply replaces them with the full Home.
const SIGNED_OUT_SETTINGS_MS = 2500;
export function offerSettingsWhileSignedOut() {
  const host = document.getElementById("navHomeExtra");
  if (!host || host.children.length) return false;
  host.innerHTML = `<div class="nav-cat-group"><div class="nav-cat-group-label">${t("Settings")}</div>
    <div class="nav-setting"><label for="navAppLangSelect">${t("Language")}</label><select id="navAppLangSelect">${APP_LANGS.map((l) => `<option value="${l.id}">${l.label}</option>`).join("")}</select></div>
    ${renderCardLookButtons()}</div>`;
  mountAppLangControl(host);
  mountCardLookControl(host);
  return true;
}
if (typeof document !== "undefined") setTimeout(offerSettingsWhileSignedOut, SIGNED_OUT_SETTINGS_MS);

// The Owner, 27 Dec 2026 (a phone screenshot of the home screen: "Enlarge the Home menu to open as shown with a mobile-size full screen
// button for all devices n both MSA n QR"). Open, the Home menu reaches from Home's left edge to Operation's right edge (on a page
// without Operation: three quarters of the menu row; at most a phone's 420px on a tablet or computer) and down to just above the bottom Approach / Study / Explore / The Map bar
// where the page has one (else the screen's foot). A ⛶ at its top right (40px, the Forms ⛶ size) opens it full screen like the
// Bookmark sheet, ⛶ again (or ✕ Close, or Escape) puts it back. Sizes are measured on each open and on resize, so every width fits.
const HOME_GAP = 8;
// The Owner, 27 Dec 2026, after the demo: "Make it same size of a full-screen-mobile-size everywhere." So the menu is never wider than a
// phone (420px): on a phone it still runs Home to Operation; on a tablet or computer it is a phone-width panel, full height.
const HOME_PHONE_W = 420;
// ABR (27 Dec 2026): on a phone held sideways the bar sits close under the menu row, so ANY bar below the menu's top is the floor;
// a bar further down the page than the screen's foot is not (the screen's foot is).
function homeMenuBottom(topPx) {
  const tabs = document.getElementById("tabApproachBtn")?.parentElement;
  const r = tabs && tabs.getClientRects().length ? tabs.getBoundingClientRect() : null;
  const foot = window.visualViewport?.height ?? window.innerHeight;
  return r && r.top > topPx ? Math.min(r.top, foot) : foot;
}
function sizeHomeMenu(cat) {
  const links = cat?.querySelector(":scope > .nav-cat-links");
  if (!links || !cat.open) return;
  const home = cat.getBoundingClientRect();
  const op = [...document.querySelectorAll(".nav-cat.nav-cat-end:not(.nav-cat-bookmark)")].find((e) => e.getClientRects().length);
  const row = cat.parentElement?.getBoundingClientRect();
  const right = op ? op.getBoundingClientRect().right : row ? row.left + row.width * 0.75 : home.right;
  links.style.setProperty("--nav-home-w", `${Math.min(HOME_PHONE_W, Math.max(home.width, Math.round(right - home.left)))}px`);
  // No minimum: where the room above the bar is small (a phone held sideways with large text) the menu stays above the bar and scrolls (ABR).
  links.style.setProperty("--nav-home-h", `${Math.max(0, Math.round(homeMenuBottom(home.bottom) - home.bottom - HOME_GAP))}px`);
}
function homeFullTools(cat) {
  const links = cat.querySelector(":scope > .nav-cat-links");
  if (!links || links.querySelector(":scope > .nav-home-tools")) return;
  const bar = document.createElement("div");
  bar.className = "nav-home-tools";
  bar.innerHTML = `<button type="button" class="nav-home-full-btn" data-nav-home-full aria-pressed="false">⛶</button><button type="button" class="nav-bm-close nav-home-close" data-nav-bm-close>✕ <span>${t("Close")}</span></button>`;
  labelHomeTools(bar);
  links.prepend(bar);
}
// The page that switches language in place (quranrevival.html) keeps this bar, so its words are written again on a switch.
function labelHomeTools(bar) {
  const full = bar.querySelector("[data-nav-home-full]");
  full.setAttribute("aria-label", t("Full screen")); full.title = t("Full screen");
  bar.querySelector(".nav-home-close span").textContent = t("Close");
}
onAppLangChange(async () => { await ensureCatalogueReady(); document.querySelectorAll(".nav-home-tools").forEach(labelHomeTools); });
function setHomeFull(cat, on) {
  cat.classList.toggle("nav-home-full", on);
  cat.querySelector("[data-nav-home-full]")?.setAttribute("aria-pressed", String(on));
}
// J200: one listener for the Quick button, on every page that draws this menu (QR included).
if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => {
    if (!(e.target instanceof Element) || !e.target.closest("[data-quick-open]")) return;
    e.preventDefault();
    import("./zab-bar.js").then((m) => m.openQuickTask()).catch((err) => console.warn("Quick Task could not open:", err.message));
  });
}

if (typeof document !== "undefined") {
  // ABR (27 Dec 2026): the size is set BEFORE the first paint of the open menu. `toggle` fires a task later (after a paint, so the
  // menu showed full length, then shrank); a MutationObserver on `open` runs as a microtask, before the browser paints.
  // The Owner, 27 Dec 2026, choosing from the demo pictures ("Go with 2,3,4"): on a phone (narrower than 600px, or a phone held
  // sideways, under 500px tall) the Home menu opens straight in full screen; on a tablet or computer it opens as the phone-width menu.
  // ⛶ still switches between the two.
  const PHONE_MQ = "(max-width: 599.98px), (max-height: 499.98px)";
  const onHomeOpenChange = (cat) => {
    if (!cat.open) { setHomeFull(cat, false); return; }
    homeFullTools(cat);
    if (window.matchMedia?.(PHONE_MQ).matches) setHomeFull(cat, true);
    sizeHomeMenu(cat);
  };
  new MutationObserver((records) => {
    for (const r of records) if (r.target instanceof Element && r.target.matches(".nav-cat-home")) onHomeOpenChange(r.target);
  }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["open"] });
  document.addEventListener("click", (e) => {
    const btn = e.target instanceof Element ? e.target.closest("[data-nav-home-full]") : null;
    if (!btn) return;
    const cat = btn.closest(".nav-cat-home");
    if (cat) { setHomeFull(cat, !cat.classList.contains("nav-home-full")); sizeHomeMenu(cat); }
  });
  // ABR (27 Dec 2026): a turn of the phone or a resize while it is open re-measures it (once the new layout has settled).
  const resizeOpenHome = () => requestAnimationFrame(() => document.querySelectorAll(".nav-cat-home[open]").forEach(sizeHomeMenu));
  window.addEventListener("resize", resizeOpenHome);
  window.addEventListener("orientationchange", () => { resizeOpenHome(); setTimeout(resizeOpenHome, 300); });
  window.visualViewport?.addEventListener("resize", resizeOpenHome);
}
