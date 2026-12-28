// Phase 6+ — Shared study-screen logic for every "topic" renderer module
// (Architecture s5: Arabic, Hadith, Deen Study, General Study, Nature-Life).
//
// Extracted from deen-study.html once a second, third, fourth and fifth
// call site made the duplication real rather than premature (Deen Study
// proved the pattern; this is that same code, parameterized). Each of
// deen-study.html / arabic-study.html / hadith-study.html /
// general-study.html / naturelife-study.html is now a thin shell: same DOM
// ids, same CSS, one call to initTopicStudyPage() with its own
// {moduleId, trackableId}.
//
// I2-adjacent: this file DOES touch Firebase (it's the page's own
// controller, not a pure renderer like topic-renderer.js/way-modal.js are)
// -- but it never imports another module's page logic, only the shared
// renderer/records/catalogue layer every module already goes through.
//
// Health is deliberately NOT one of these pages -- it uses the "routine"
// renderer (a scheduled habit, not a topic+resource), grouped with Learn
// Deen On-the-Go, which is Phase 7 scope.

import { auth, db } from "./firebase-init.js";
import {
  GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { TENANT } from "./collections.js";
import { getTenantRosterSnap } from "./roster-access.js";
import { langText } from "./lang.js";
import { roleListLabel } from "./labels.js";
import { getAppLang, mountCardLookControl } from "./prefs.js";
import { adoptAppLangFromUserIndex, mountSyncedAppLangControl } from "./lang-sync.js";
import { t, translateStatic } from "./i18n.js";
import { safeWrite, plainMessageFor } from "./errors.js";
import {
  getMyMembershipRoles, hydrateMemberships, pickContext, getActiveContext, setActiveContext,
  effectiveRoles, scopedRoster, getSelectedPersonId, setSelectedPersonId,
} from "./session-context.js";
import { getSubjectTree, getTrackables } from "./catalogue.js";
import { catalogueNeedsSeeding, seedCatalogueNow, repairCatalogueInBackground } from "./catalogue-repair.js";
import {
  listEnrollmentsForPerson, listCourseOffers, programSubjectMapFromEnrollments, allowedSubjectIdsForTeacherStudent,
} from "./course-offers.js";
import { listClasses } from "./classes.js";
import { NO_PROGRAM } from "./bookmarks.js";
import { buildUnitKey, statusLabel } from "./unit-keys.js";
import { confirmStateLabel } from "./labels.js";
import { chunkKeyFor, getRecordsChunk, claimStatus } from "./records.js";
import { escapeHtml } from "./html-escape.js";
import { logActivity } from "./activity.js";
import { getResourcesByIds } from "./resources.js";
import { renderNavBar, renderHomeExtras, noAccountMessageHtml } from "./nav.js";
import { mountBookmarkMenu, mountContinueBack } from "./bookmark-nav.js";
import { renderTopicBreadcrumb, renderTopicChildList, renderTopicResource } from "./topic-renderer.js";
import {
  renderGuideTab, renderTrackTab, renderBreakdownTab, renderWayModalShell, attachWayModalHandlers,
  renderAssignDropdown, wireAssignDropdown, checkedAssignees, buildClaimResultMessage,
} from "./way-modal.js";
import { getBookmarks, touchResume, recentResumeEntries, saveBookmark, removeSavedBookmark, findSavedBookmark, createFolder, flattenFolderTree } from "./bookmarks.js";
import { openBookmarkNamePopover, announceBookmarkSaved, openBookmarkExistsChoice } from "./bookmark-popover.js";
import { saveBookmarkForAssignees, patchSelectedDoc } from "./bookmark-assign.js";
import { renderContinueStrip } from "./continue-strip.js";
import { updateDocument } from "./envelope.js";
import { mountModuleResources } from "./module-resources-ui.js";
import { MODULE_RESOURCES_FIELD, moduleResourcesFromTenantDoc, saveModuleResources } from "./module-resources.js";

/**
 * Wires up a topic-renderer study page. Expects the page to already contain
 * the shared DOM shell (same element ids deen-study.html established):
 * who, signInBtn, signOutBtn, app, navBar, tenantSelect, personSelect,
 * breadcrumbContainer, listContainer, detailContainer, wayModalOverlay,
 * wayModalMount.
 *
 * rootSubjectId is the module's own known top-level subject id (e.g.
 * "deen_study", "general_study") -- passed explicitly rather than found by
 * searching moduleSubjects for "the" node with parentId === null. That
 * search was the actual bug behind the owner's "General Study shows Life
 * Skill" report: two "Enhancement" subjects (deen_enhancement,
 * general_enhancement) had been accidentally reparented to top-level back
 * in Phase 2 testing (31 Jul 2026, long before this page existed to
 * surface it) -- `.find(parentId === null)` then picked whichever of the
 * two real top-level nodes Firestore happened to return first, which isn't
 * guaranteed or stable. Anchoring on a known id sidesteps that whole bug
 * class rather than just fixing this one instance of it.
 *
 * `resources: true` (the Owner, 29 Nov 2026: the Arabic page first) adds a "Resources" menu button into `#moduleToolbar` -- named links to videos,
 * audio and PDFs, added by the owner/prime (module-resources.js). A page without that element, or without the option, is unchanged.
 */
export function initTopicStudyPage({ moduleId, trackableId, rootSubjectId, resources = false }) {
  const whoEl = document.getElementById("who");
  const signInBtn = document.getElementById("signInBtn");
  const signOutBtn = document.getElementById("signOutBtn");
  const appEl = document.getElementById("app");
  const navBar = document.getElementById("navBar");
  const navHomeExtra = document.getElementById("navHomeExtra");
  function renderNav(roles, viewAsRole) {
    navBar.innerHTML = renderNavBar(roles, viewAsRole);
    navHomeExtra.innerHTML = renderHomeExtras(roles);
    mountSyncedAppLangControl(navHomeExtra, { db, uid: auth.currentUser?.uid }); // v07.37 -- Settings -> Language, saved to the account so it follows this person to their other devices
    mountCardLookControl(navHomeExtra);
    mountBookmarkMenu(navBar, { db, getTenantId: () => activeTenantId, getPersonId: () => selectedPersonId, getBookmarksDoc: () => bookmarksDoc, getRoster: () => roster });
    mountContinueBack(); // a Continue chip opened this page with back=1: ← Back to where it was (decision 86)
  }
  const tenantSelect = document.getElementById("tenantSelect");
  const personSelect = document.getElementById("personSelect");
  const breadcrumbContainer = document.getElementById("breadcrumbContainer");
  const listContainer = document.getElementById("listContainer");
  const detailContainer = document.getElementById("detailContainer");
  const wayModalOverlay = document.getElementById("wayModalOverlay");
  const wayModalMount = document.getElementById("wayModalMount");
  // The "Resources" button (module-resources-ui.js): only where the page asks for it AND has the element. `save(change)` re-reads the tenant
  // document, applies `change` to the settings found THERE (so two owners editing at once do not undo each other), and stores the result.
  const resourcesBox = resources ? document.getElementById("moduleToolbar") : null;
  let resourcesUi = null;
  let currentTenantData = null;
  const resourcesCanEdit = () => !!myMemberships.find((m) => m.tenantId === activeTenantId) && currentPreview().effRoles.some((r) => r === "owner" || r === "prime");
  function updateResources() {
    resourcesUi?.update({ moduleId, settings: moduleResourcesFromTenantDoc(currentTenantData), canEdit: resourcesCanEdit() });
  }
  if (resourcesBox) {
    resourcesUi = mountModuleResources({
      container: resourcesBox,
      save: async (change) => {
        if (!activeTenantId || !resourcesCanEdit()) throw new Error(t("Only an owner or prime can change the resources."));
        let fresh = currentTenantData;
        try { const snap = await getDoc(doc(db, TENANT.TENANTS, activeTenantId)); if (snap.exists()) fresh = snap.data(); } catch { /* the copy in the page is used */ }
        const next = change(moduleResourcesFromTenantDoc(fresh));
        const clean = await saveModuleResources(db, activeTenantId, next, updateDocument);
        currentTenantData = { ...(currentTenantData ?? {}), ...(fresh ?? {}), [MODULE_RESOURCES_FIELD]: clean };
        return clean;
      },
    });
  }
  const continueStripContainer = document.getElementById("continueStrip"); // optional -- Phase 7; older shells without this id just skip the strip

  // LOAD SPEED part 4 (issue #280): the tenant picker's real names come from
  // hydrateMemberships(), fired alongside roster/subject-tree/trackables
  // rather than awaited before any of them (see loadContextData()) -- so
  // this renders once with each tenant's raw id as a placeholder label, and
  // is called again the moment real names are in, a beat later rather than
  // a whole extra round trip.
  function renderTenantSelect(memberships) {
    tenantSelect.innerHTML = memberships
      .map((m) => `<option value="${m.tenantId}" ${m.tenantId === activeTenantId ? "selected" : ""}>${escapeHtml(m.tenantName ?? m.tenantId)} (${roleListLabel(m.roles)})</option>`)
      .join("");
  }


  signInBtn.addEventListener("click", () => {
    signInWithPopup(auth, new GoogleAuthProvider().setCustomParameters({ prompt: "select_account" })).catch((err) => {
      whoEl.textContent = t("Sign-in failed: {message}", { message: err.message });
    });
  });
  signOutBtn.addEventListener("click", () => signOut(auth));

  let activeTenantId = null;
  let myMemberships = [];
  let roster = [];
  let tenantWeekStartsOn = 6;
  let selectedPersonId = null;
  let moduleSubjects = [];
  let studiedTrackable = null;
  let currentChunk = null;
  let currentParentId = null; // null until the tree loads, then set to the module's root subject id
  let rootLabel = "";
  // All of this module's topic claims share one chunk (mirrors how Quran's
  // own non-surah unit types all chunk under "subject_quran" -- chunkKeyFor
  // only cares about the subjectId string passed in, not which specific
  // topic was claimed; I5 keeps each topic's own identity in its unitKey
  // regardless of which chunk it lands in). Set once the tree loads and the
  // module's own root subject id is known.
  let chunkSubjectId = null;
  // Follow-up round: Map(subjectId -> courseOffer contextId) for the
  // selected person, refreshed alongside the records chunk whenever the
  // person changes -- see course-offers.js's programSubjectMapFromEnrollments().
  let programBySubjectId = new Map();
  // Follow-up round (subject-level teacher scoping): null = no restriction
  // (admin/guardian/self, or a mixed-role actor whose OTHER role already
  // grants full access); an array = a pure-teacher actor viewing someone
  // else, restricted to the subjectIds they're actually assigned to teach
  // this person. Client-side only -- see course-offers.js's
  // allowedSubjectIdsForTeacherStudent() for why this can't be a hard
  // server-side rule the same way student-level scoping is.
  let allowedSubjectIds = null;
  // Enhancement round -- the Bookmark Manager. Kept in memory (not re-fetched
  // per topic) so the detail view's own star can check "is this already
  // bookmarked" without a round trip every time a topic is opened; refreshed
  // whenever refreshContinueStrip() runs (person change, tree load).
  let bookmarksDoc = { resume: {}, saved: [] };

  function currentPreview() {
    const context = getActiveContext();
    const activeMembership = myMemberships.find((m) => m.tenantId === activeTenantId);
    const realRoles = activeMembership?.roles ?? [];
    const viewAsRole = context?.viewAsRole ?? null;
    return { viewAsRole, effRoles: effectiveRoles(realRoles, viewAsRole), myPersonId: activeMembership?.personId ?? null };
  }

  function currentActingPersonId() {
    const membership = myMemberships.find((m) => m.tenantId === activeTenantId);
    return membership?.personId ?? selectedPersonId;
  }

  /** Who a Claim can be assigned to -- the exact same scoping the Person
      picker already uses (scopedRoster(), non-archived), recomputed on
      demand rather than stored separately so the two can never disagree. */
  function assignableRoster() {
    const { viewAsRole, effRoles, myPersonId } = currentPreview();
    return (viewAsRole ? scopedRoster(roster, effRoles, myPersonId) : roster)
      .filter((p) => p.status !== "archived")
      .map((p) => ({ id: p.id, name: langText(p.name, getAppLang(), p.id), isSelf: p.id === myPersonId }));
  }

  async function loadContextData(hydratedMembershipsPromise) {
    // LOAD SPEED (Aug 2026): one wave, not three. The subject tree and the
    // trackables were previously awaited one after the other, AFTER this
    // roster read had already finished -- three round trips in a row for
    // four reads that do not depend on each other at all.
    //
    // LOAD SPEED part 4 (issue #280): the tenant document itself is no
    // longer a guaranteed second read of the same collection in this wave --
    // the FIRST call into this function, right after sign-in, passes the
    // in-flight hydrateMemberships() promise the sign-in wave already
    // started alongside the roster/subject-tree/trackables reads below (see
    // that call's own comment), so the active tenant's document rides in
    // the SAME round trip as everything else instead of a round trip before
    // it -- the exact repeat quranrevival.html's own issue #278 fix removed.
    // A tenant SWITCH (the picker's own change handler) calls this with no
    // argument on purpose: the person is now looking at that tenant on
    // purpose, so its document is read fresh rather than served from a
    // membership list that could be stale by then.
    const tenantDataPromise = hydratedMembershipsPromise !== undefined
      ? hydratedMembershipsPromise
      : getDoc(doc(db, TENANT.TENANTS, activeTenantId)).then((snap) => (snap.exists() ? snap.data() : null));
    let [rosterSnap, tenantDataResult, tree, trackables] = await Promise.all([
      getTenantRosterSnap(db, activeTenantId),
      tenantDataPromise,
      getSubjectTree(db, activeTenantId),
      getTrackables(db, activeTenantId),
    ]);
    // The seeding check is now made from data this page had to read anyway:
    // if this tenant has no catalogue, or none that covers this module, seed
    // it here and re-read. For a tenant already set up this costs nothing.
    if (catalogueNeedsSeeding(tree, rootSubjectId)) {
      await seedCatalogueNow(db, activeTenantId, auth.currentUser.uid);
      [tree, trackables] = await Promise.all([
        getSubjectTree(db, activeTenantId),
        getTrackables(db, activeTenantId),
      ]);
    }
    roster = rosterSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    // On the FIRST call, `tenantDataResult` is the full hydrated membership
    // list, not just this tenant's document -- `myMemberships` must be set
    // from it HERE, before renderNav()/personSelect below (both read it via
    // currentPreview()/roleListLabel), not later back in the sign-in wave.
    let tenantData;
    if (hydratedMembershipsPromise !== undefined) {
      myMemberships = tenantDataResult;
      tenantData = myMemberships.find((m) => m.tenantId === activeTenantId)?.tenantData ?? null;
      renderTenantSelect(myMemberships);
    } else {
      tenantData = tenantDataResult;
    }
    tenantWeekStartsOn = tenantData?.weekStartsOn ?? 6;
    currentTenantData = tenantData;

    const { viewAsRole, effRoles, myPersonId } = currentPreview();
    renderNav(myMemberships.find((m) => m.tenantId === activeTenantId)?.roles ?? [], viewAsRole);
    updateResources();

    const visibleRoster = (viewAsRole ? scopedRoster(roster, effRoles, myPersonId) : roster).filter((p) => p.status !== "archived");
    personSelect.innerHTML = visibleRoster
      .map((p) => `<option value="${p.id}">${escapeHtml(langText(p.name, getAppLang(), p.id))}</option>`)
      .join("");
    // Fix round (25 Aug 2026): a Person selection now stays chosen across
    // pages and reloads, until manually changed -- fall back to the first
    // visible roster row only when nothing usable is stored yet.
    // Bookmark-issues round: myPersonId (the signed-in login's own person)
    // is a fallback below stored, above the first roster row.
    const storedPersonId = getSelectedPersonId();
    selectedPersonId = visibleRoster.some((p) => p.id === storedPersonId) ? storedPersonId
      : (visibleRoster.some((p) => p.id === myPersonId) ? myPersonId : (visibleRoster[0]?.id ?? null));
    personSelect.value = selectedPersonId ?? "";

    moduleSubjects = tree.filter((n) => (n.moduleIds ?? []).includes(moduleId) && n.status !== "archived");
    studiedTrackable = trackables.find((t) => t.id === trackableId) ?? null;

    const root = moduleSubjects.find((n) => n.id === rootSubjectId);
    currentParentId = rootSubjectId;
    chunkSubjectId = rootSubjectId;
    // Never a raw id (I11): when the root subject is absent, or has no name,
    // fall back to the id read as an English name ("deen_study" -> "Deen Study")
    // and run it through the translation catalogue.
    const idAsName = t(String(rootSubjectId || moduleId).split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "));
    rootLabel = root ? langText(root.name, getAppLang(), idAsName) : idAsName;

    // Four independent reads (records, enrolments, teacher scoping,
    // bookmarks) -- fired together instead of one at a time.
    await Promise.all([
      refreshChunk(),
      refreshProgramMap(),
      refreshSubjectScoping(effRoles, myPersonId),
      refreshContinueStrip(),
    ]);
    renderBrowser();

    // Phase 7 auto-resume: a Continue-strip link lands here as
    // page.html?resume=<subjectId> -- jump straight to that topic's detail
    // instead of leaving the person to re-browse to it. Silently ignored if
    // the id doesn't resolve to a trackable node in this tenant's tree.
    const resumeId = new URLSearchParams(location.search).get("resume");
    if (resumeId) {
      const resumeNode = moduleSubjects.find((n) => n.id === resumeId && n.isTrackable);
      if (resumeNode) await openTopicDetail(resumeId);
    }
  }

  /** Phase 7 — Continue strip: this module's own most-recent position, plus whatever other modules' pages already wrote to this person's bookmarks. Also refreshes the module-level bookmarksDoc (enhancement round), which the detail view's own Bookmark star reads -- kept here rather than a separate fetch since this already loads the same document. Strip rendering itself stays guarded on continueStripContainer so a shell without the id degrades silently; the bookmarksDoc refresh does not, since the Bookmark star has no such guard. */
  async function refreshContinueStrip() {
    if (!selectedPersonId) return;
    bookmarksDoc = await getBookmarks(db, activeTenantId, selectedPersonId);
    if (!continueStripContainer) return;
    const entries = recentResumeEntries(bookmarksDoc, 50).map((e) => {
      const node = e.moduleId === moduleId ? moduleSubjects.find((n) => n.id === e.subjectId) : null;
      // Another module's place name is the one stored with its entry (touchResume `label`); older entries have none.
      return { ...e, subjectLabel: node ? langText(node.name, getAppLang(), node.id) : (e.label || null) };
    });
    continueStripContainer.innerHTML = renderContinueStrip(entries, { currentModuleId: moduleId });
  }

  /** Follow-up round: which of this person's actively-enrolled course offers cover which subject, so touchResume()/logActivity() below can tag a real programId instead of always "none". Best-effort, same risk tolerance as refreshContinueStrip -- a lookup failure here shouldn't block studying. */
  async function refreshProgramMap() {
    if (!selectedPersonId) { programBySubjectId = new Map(); return; }
    const enrollments = await listEnrollmentsForPerson(db, activeTenantId, selectedPersonId);
    programBySubjectId = programSubjectMapFromEnrollments(enrollments);
  }

  /**
   * Follow-up round (subject-level teacher scoping). Conservative on
   * purpose: only restricts when effRoles is EXACTLY ["teacher"] (no
   * owner/prime/guardian/self overlap for this login in this tenant) AND
   * the person being viewed isn't the actor themself -- the same
   * conservative condition Homework's own teacher-scoping round used, so a
   * mixed-role actor's broader (contextId-independent) access is never
   * wrongly narrowed. Sets allowedSubjectIds back to null (no restriction)
   * for every other case.
   */
  async function refreshSubjectScoping(effRoles, myPersonId) {
    const isPureTeacher = effRoles.length === 1 && effRoles[0] === "teacher";
    if (!isPureTeacher || !myPersonId || !selectedPersonId || selectedPersonId === myPersonId) {
      allowedSubjectIds = null;
      return;
    }
    const [teacherEnrollments, studentEnrollments, classes, offers] = await Promise.all([
      listEnrollmentsForPerson(db, activeTenantId, myPersonId),
      listEnrollmentsForPerson(db, activeTenantId, selectedPersonId),
      listClasses(db, activeTenantId),
      listCourseOffers(db, activeTenantId),
    ]);
    allowedSubjectIds = allowedSubjectIdsForTeacherStudent(teacherEnrollments, studentEnrollments, [...classes, ...offers]);
  }

  async function refreshChunk() {
    if (!selectedPersonId || !chunkSubjectId) { currentChunk = null; return; }
    // chunkKeyFor("topic" units) only ever looks at the subjectId argument
    // (see records.js SURAH_CHUNKED_TYPES) -- any topic unitKey produces
    // the same chunk key here, so this reads exactly as `subject_${chunkSubjectId}`.
    const chunkKey = chunkKeyFor(buildUnitKey.topic("_"), chunkSubjectId);
    currentChunk = await getRecordsChunk(db, activeTenantId, selectedPersonId, chunkKey);
  }

  // Root is the breadcrumb's own label (rootLabel) -- never repeated as a
  // path entry, including when currentParentId IS the root (path = [], so
  // only that one non-clickable root crumb shows).
  function ancestorPath(nodeId) {
    if (nodeId === rootSubjectId) return [];
    const node = moduleSubjects.find((n) => n.id === nodeId);
    if (!node) return [];
    return (node.ancestorIds ?? [])
      .filter((id) => id !== rootSubjectId)
      .map((id) => moduleSubjects.find((n) => n.id === id))
      .filter(Boolean)
      .concat([node]);
  }

  function renderBrowser() {
    detailContainer.innerHTML = "";
    if (!currentParentId) {
      listContainer.innerHTML = `<p class="topic-empty">This subject area hasn't been set up in the catalogue for this tenant yet.</p>`;
      breadcrumbContainer.innerHTML = "";
      return;
    }
    breadcrumbContainer.innerHTML = renderTopicBreadcrumb(ancestorPath(currentParentId), rootLabel);
    // Follow-up round (subject-level teacher scoping): branches always stay
    // visible for navigation -- only LEAF topics outside allowedSubjectIds
    // are hidden, same "graceful narrowing, not a broken tree" shape
    // Homework's own context-scoped roster uses.
    const children = moduleSubjects
      .filter((n) => n.parentId === currentParentId)
      .filter((n) => !n.isTrackable || !allowedSubjectIds || allowedSubjectIds.includes(n.id))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    const statusByNodeId = new Map();
    for (const n of children) {
      if (!n.isTrackable) continue;
      const entryKey = `${buildUnitKey.topic(n.id)}::${trackableId}`;
      const status = currentChunk?.entries?.[entryKey]?.claimedStatus ?? null;
      if (status) statusByNodeId.set(n.id, status);
    }
    listContainer.innerHTML = renderTopicChildList(children, statusByNodeId);

    breadcrumbContainer.querySelectorAll(".topic-crumb-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentParentId = btn.dataset.id || rootSubjectId;
        renderBrowser();
      });
    });
    listContainer.querySelectorAll(".topic-row-branch").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentParentId = btn.dataset.id;
        renderBrowser();
      });
    });
    listContainer.querySelectorAll(".topic-row-leaf").forEach((btn) => {
      btn.addEventListener("click", () => openTopicDetail(btn.dataset.id));
    });
  }

  async function openTopicDetail(nodeId) {
    const node = moduleSubjects.find((n) => n.id === nodeId);
    if (!node) return;

    // Follow-up round (subject-level teacher scoping): blocks a direct-navigation
    // bypass of the grid filter above (e.g. a stale ?resume= link from before
    // an assignment changed) -- renderBrowser() already hides this row, but
    // this is the actual gate.
    if (node.isTrackable && allowedSubjectIds && !allowedSubjectIds.includes(node.id)) {
      detailContainer.innerHTML = `<div class="topic-detail"><p class="topic-empty">${t("You're not assigned to teach this subject for this student.")}</p></div>`;
      return;
    }

    // Phase 7 auto-resume: overwrite this module's one "where was I"
    // position every time a topic is opened. Best-effort, same risk
    // tolerance as logActivity() below -- not wrapped in safeWrite(), a
    // failure here doesn't block studying.
    // Audit part 96 (I15): it was awaited unguarded, so a refused write stopped the topic opening at all, in silence.
    // The topic now opens anyway, and the refusal is said in words above it.
    let resumeError = null;
    if (selectedPersonId) {
      // Follow-up round: tag the real course-offer id when this subject is
      // actively enrolled through one, instead of always NO_PROGRAM.
      try {
        await touchResume(db, {
          tenantId: activeTenantId, personId: selectedPersonId, moduleId,
          programId: programBySubjectId.get(node.id) ?? NO_PROGRAM,
          subjectId: node.id, position: node.id, uid: auth.currentUser.uid,
          label: langText(node.name, getAppLang(), node.id),
        });
        await refreshContinueStrip();
      } catch (err) {
        console.error(err);
        resumeError = err;
      }
    }

    detailContainer.innerHTML = `<div class="topic-detail"><p>${t("Loading…")}</p></div>`;
    const resources = await getResourcesByIds(db, activeTenantId, node.resourceIds ?? []);
    const resource = resources[0] ?? null;

    const entryKey = `${buildUnitKey.topic(node.id)}::${trackableId}`;
    const entry = currentChunk?.entries?.[entryKey] ?? null;
    const statusLine = entry
      ? t("Status: {status} · {confirm}", { status: `<strong>${statusLabel(entry.claimedStatus)}</strong>`, confirm: confirmStateLabel(entry.confirmState) })
      : t("Not started yet.");

    const isBookmarked = !!findSavedBookmark(bookmarksDoc, { moduleId, subjectId: node.id, position: node.id });
    detailContainer.innerHTML = `<div class="topic-detail">
      <h2>${langText(node.name, getAppLang(), node.id)} <button type="button" id="bookmarkTopicBtn" class="topic-bookmark-btn${isBookmarked ? " active" : ""}" title="${isBookmarked ? t("Remove bookmark") : t("Bookmark this")}">${isBookmarked ? "★" : "☆"}</button></h2>
      ${renderTopicResource(resource)}
      <p>${statusLine}</p>
      <button type="button" id="trackTopicBtn" ${resource ? "" : "disabled"}>${t("Track my progress")}</button>
    </div>`;

    if (resumeError) {
      const note = document.createElement("p");
      note.className = "topic-empty"; note.setAttribute("role", "alert"); note.dataset.topicResumeError = "";
      note.textContent = plainMessageFor(resumeError); // audit part 102: the same plain, translated words as every other save, never a bare code
      detailContainer.querySelector(".topic-detail")?.prepend(note);
    }
    const trackBtn = document.getElementById("trackTopicBtn");
    trackBtn.addEventListener("click", () => openWayModal(node));
    document.getElementById("bookmarkTopicBtn").addEventListener("click", () => toggleTopicBookmark(node));
  }

  /**
   * Enhancement round -- a real, named entry under the Bookmark menu
   * (bookmarks.html), not just the silent auto-resume touchResume() already
   * writes above. Position is the topic's own id, the same value ?resume=
   * already jumps by -- so a bookmark made here opens the same way a
   * Continue-strip chip already does, no new restore mechanism needed on
   * this page. Unlike Quran, no rich `settings` snapshot: this module has
   * no per-topic reading state to capture, so a bookmark here is exactly
   * "which topic", named by the person.
   */
  /** Patches the star's own DOM directly rather than re-opening the whole
      detail view: openTopicDetail() would re-fetch bookmarksDoc from scratch
      (via refreshContinueStrip()) and re-read resources/records for no
      reason a star click needs -- an unnecessary round trip on top of the
      one this toggle already made. Safe to call whatever the write outcome
      was: it only ever re-derives from bookmarksDoc's own current state. */
  function refreshTopicBookmarkBtn(node) {
    const btn = document.getElementById("bookmarkTopicBtn");
    if (!btn) return;
    const isBookmarked = !!findSavedBookmark(bookmarksDoc, { moduleId, subjectId: node.id, position: node.id });
    btn.textContent = isBookmarked ? "★" : "☆";
    btn.classList.toggle("active", isBookmarked);
    btn.title = isBookmarked ? t("Remove bookmark") : t("Bookmark this");
  }

  async function toggleTopicBookmark(node) {
    if (!auth.currentUser || !selectedPersonId) return;
    const existing = findSavedBookmark(bookmarksDoc, { moduleId, subjectId: node.id, position: node.id });
    // Audit part 87 / the Owner's J22 rule (12 Oct 2026): a tap on an existing bookmark ASKS (Remove my bookmark / Add a
    // bookmark…) instead of removing at once, as the Quran page's 🔖 already does; ✕ or Escape writes nothing.
    let pick = null;
    if (existing) {
      pick = await openBookmarkExistsChoice();
      if (pick !== "remove" && pick !== "add") return;
    }
    if (existing && pick === "remove") {
      const outcome = await safeWrite(
        () => removeSavedBookmark(db, activeTenantId, selectedPersonId, existing.id),
        { collection: TENANT.BOOKMARKS, action: "removeSavedBookmark" }
      );
      if (!outcome.ok) return;
      bookmarksDoc = { ...bookmarksDoc, saved: bookmarksDoc.saved.map((b) => (b.id === existing.id ? { ...b, removed: true } : b)) };
      refreshTopicBookmarkBtn(node);
      return;
    }
    const defaultName = langText(node.name, getAppLang(), node.id);
    const choice = await openBookmarkNamePopover({
      defaultName,
      folders: flattenFolderTree(bookmarksDoc),
      // Fixes round 2 -- tag this bookmark with a person. Defaults to
      // whoever is selected right now (studying WITH a child is the
      // common case, per D10), and "No one in particular" clears it.
      people: roster.map((p) => ({ id: p.id, name: langText(p.name, getAppLang(), p.id) })),
      defaultPersonTagId: selectedPersonId,
      // Multi-student round -- "Assign to", the same roster/scoping rule
      // the Track card's own Claim dropdown already uses.
      roster: assignableRoster(),
      selectedPersonId,
    });
    if (!choice) return;
    // Save the SAME bookmark into every ticked assignee's own document, one
    // write per person on their own document -- bookmark-assign.js, shared with
    // the Qur'an Read view (it also files an existing folder by NAME in a
    // child's document). The Owner, 12 Oct 2026: a bookmark for a child "couldn't
    // add" -- it was saved, silently, where nothing on this screen shows it; the
    // notice now says who it was saved for.
    const outcome = await saveBookmarkForAssignees(db, {
      tenantId: activeTenantId, uid: auth.currentUser.uid, selectedPersonId, choice,
      bookmark: {
        moduleId, subjectId: node.id,
        name: choice.name || defaultName, position: node.id,
      },
    });
    bookmarksDoc = patchSelectedDoc(bookmarksDoc, outcome, selectedPersonId);
    announceBookmarkSaved({ savedFor: outcome.savedFor, selectedPersonId, nameOf: (pid) => { const p = roster.find((r) => r.id === pid); return p ? langText(p.name, getAppLang(), p.id) : pid; } });
    refreshTopicBookmarkBtn(node);
  }

  function openWayModal(node) {
    if (!studiedTrackable || !selectedPersonId) return;
    const unitKey = buildUnitKey.topic(node.id);
    const entryKey = `${unitKey}::${trackableId}`;
    const entry = currentChunk?.entries?.[entryKey] ?? null;
    const statusIdsForTrackable = Object.values(currentChunk?.entries ?? {})
      .filter((e) => e.trackableId === trackableId)
      .map((e) => e.claimedStatus);

    const title = `${langText(node.name, getAppLang(), node.id)} — ${t("Studied")}`;
    const tabBodies = {
      Track: renderTrackTab(entry, entry?.claimedStatus ?? "not_started"),
      Guide: renderGuideTab(studiedTrackable, getAppLang()),
      Breakdown: renderBreakdownTab(statusIdsForTrackable),
    };
    wayModalMount.innerHTML = renderWayModalShell(title, tabBodies, ["Track", "Guide", "Breakdown"], renderAssignDropdown(assignableRoster(), selectedPersonId));
    wayModalOverlay.classList.add("open");
    attachWayModalHandlers(wayModalMount.firstElementChild, {
      onClose: () => wayModalOverlay.classList.remove("open"),
    });

    const claimBtn = wayModalMount.querySelector(".way-claim-btn");
    const statusSelectEl = wayModalMount.querySelector(".way-status-select");
    const resultEl = wayModalMount.querySelector(".way-claim-result");
    wireAssignDropdown(wayModalMount, claimBtn);
    claimBtn.addEventListener("click", async () => {
      claimBtn.disabled = true;
      const assignees = checkedAssignees(wayModalMount, selectedPersonId);
      const outcomes = await Promise.all(assignees.map(async (a) => {
        const r = await safeWrite(
          () => claimStatus(db, {
            tenantId: activeTenantId,
            personId: a.id,
            subjectId: chunkSubjectId,
            unitKey,
            trackableId,
            statusId: statusSelectEl.value,
            notes: "",
            domainIds: [],
            claimedByPersonId: currentActingPersonId(),
            claimedByUid: auth.currentUser.uid,
          }),
          { collection: "records", action: "claimStatus" }
        );
        if (r.ok) {
          // Follow-up round: tag the real course-offer id when this subject is
          // actively enrolled through one, instead of always null.
          await logActivity(db, {
            tenantId: activeTenantId, personId: a.id, date: new Date(),
            weekStartsOn: tenantWeekStartsOn, subjectId: node.id, unitKey,
            trackableId, action: "claimed", uid: auth.currentUser.uid,
            viaProgramId: programBySubjectId.get(node.id) ?? null,
          });
        }
        return { name: a.name, ok: r.ok, needsConfirmation: r.ok ? r.result.needsConfirmation : null, message: r.ok ? null : r.entry.message };
      }));
      const message = buildClaimResultMessage(outcomes);
      if (outcomes.some((o) => o.ok)) {
        await refreshChunk();
        renderBrowser();
        await openTopicDetail(node.id);
        openWayModal(node); // refresh the modal against the new chunk
        const freshResultEl = wayModalMount.querySelector(".way-claim-result");
        if (freshResultEl) freshResultEl.textContent = message;
      } else {
        resultEl.textContent = message;
        claimBtn.disabled = false;
      }
    });
  }

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      whoEl.textContent = t("Not signed in.");
      signInBtn.style.display = "inline-block";
      signOutBtn.style.display = "none";
      appEl.style.display = "none";
      return;
    }
    whoEl.textContent = t("Signed in as {email}", { email: window.mmShownAs?.(user) ?? user.email });
    signInBtn.style.display = "none";
    signOutBtn.style.display = "inline-block";

    async function step(name, fn) {
      try { return await fn(); } catch (err) { err.stepName = err.stepName ?? name; throw err; }
    }

    try {
      // LOAD SPEED part 4 (issue #280), same pattern as quranrevival.html's
      // own issue #278 fix: userIndex and the ROLES-ONLY membership query
      // (not the full getMyMemberships(), which would also hydrate every
      // membership's own tenant document before either could even start)
      // are fired together -- pickContext() below only ever reads
      // tenantId/personId/roles, never tenantName/tenantData.
      const membershipRolesPromise = getMyMembershipRoles(db, user.uid);
      membershipRolesPromise.catch(() => {}); // see the real await below; this only stops a reload (adoptAppLangFromUserIndex) from logging it as unhandled.

      const userIndexSnap = await step("read your userIndex", () => getDoc(doc(db, TENANT.USER_INDEX, user.uid)));
      // v07.37: if this account has a language set on another device, take it
      // and reload. Costs no extra read -- the snapshot is already in hand.
      if (adoptAppLangFromUserIndex(userIndexSnap)) return;
      const defaultTenantId = userIndexSnap.exists() ? userIndexSnap.data().defaultTenantId : null;

      // One membership load, not two: this page used to fetch its own
      // second copy, one round trip later, for the tenant picker -- now it
      // is the very list pickContext() itself chooses from.
      const membershipRoles = await step("load your tenant memberships", () => membershipRolesPromise);
      const context = pickContext(membershipRoles, defaultTenantId);
      if (!context) {
        whoEl.innerHTML += noAccountMessageHtml();
        return;
      }
      activeTenantId = context.tenantId;

      // The tenant picker's real names, and loadContextData()'s own tenant
      // document, both come from the SAME hydration call now -- fired here,
      // alongside tenantPeople/subject-tree/trackables (inside
      // loadContextData), rather than awaited before any of them.
      const hydratedMembershipsPromise = step("load tenant names", () => hydrateMemberships(db, membershipRoles));
      hydratedMembershipsPromise.catch(() => {}); // real failure surfaces via the awaited copy inside loadContextData()/below.

      renderTenantSelect(membershipRoles.map((m) => ({ ...m, tenantName: m.tenantId })));

      appEl.style.display = "block";
      // Still self-repairing, but no longer at the person's expense. The
      // three seeding checks used to run here, one after another, before
      // anything was drawn -- three round trips that found nothing to do for
      // any tenant already set up. loadContextData() now seeds only if the
      // data it reads for itself turns out to be missing, and the full drift
      // check runs in the background once the page is usable. See
      // catalogue-repair.js for the whole reasoning.
      await step("load this module", () => loadContextData(hydratedMembershipsPromise));
      repairCatalogueInBackground(db, activeTenantId, user.uid, loadContextData);
    } catch (err) {
      whoEl.textContent += ` — failed at "${err.stepName ?? "unknown step"}": ${err.code ?? ""} ${err.message}`;
      console.error(err);
    }
  });

  tenantSelect.addEventListener("change", async () => {
    const chosen = myMemberships.find((m) => m.tenantId === tenantSelect.value);
    if (!chosen) return;
    activeTenantId = chosen.tenantId;
    setActiveContext({ tenantId: chosen.tenantId, personId: chosen.personId, roles: chosen.roles, viewAsRole: null });
    renderNav(chosen.roles, null);
    // Switching tenants: same rule as first load -- loadContextData() seeds
    // if the tenant it is switching to has nothing, and the drift check runs
    // behind the page rather than in front of it.
    await loadContextData();
    repairCatalogueInBackground(db, activeTenantId, auth.currentUser.uid, loadContextData);
  });

  personSelect.addEventListener("change", async () => {
    selectedPersonId = personSelect.value;
    setSelectedPersonId(selectedPersonId);
    const { effRoles, myPersonId } = currentPreview();
    // Four independent reads (records, enrolments, teacher scoping,
    // bookmarks) -- fired together instead of one at a time.
    await Promise.all([
      refreshChunk(),
      refreshProgramMap(),
      refreshSubjectScoping(effRoles, myPersonId),
      refreshContinueStrip(),
    ]);
    renderBrowser();
  });
}
