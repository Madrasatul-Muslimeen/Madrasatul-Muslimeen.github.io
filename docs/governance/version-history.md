# QuranRevival version history

Moved out of `app/js/version.js` on 25 Sep 2026 (issue #272, load speed) --
that file was 40KB and nearly all of it was this history, sitting in a
module every page imports before first paint. `app/js/version.js` now
holds only the `APP_VERSION` constant and a two-line pointer here.

Everything below is moved word for word from the comments that used to sit
above `export const APP_VERSION` in that file, oldest first, unedited --
this is a historical record, not rewritten to read differently now.

---
QuranRevival's own version number (confirmed with the owner 9 Aug 2026;
the v08 line opened 6 Sep 2026): first two digits bump on a big overhaul
-- 08 = this overhaul, opened after the v07 line was closed and frozen at
`legacy-v07/` (07 was the cutover to production, 9 Aug 2026) -- and the
last two digits bump on every new feature within it.
Single source of truth -- every place that shows the version imports
this, never retypes the string.
v08.29 on the unmerged Hadith branch `feature/hadith-study`; `main` is on
v08.27. NEITHER v08.28 NOR v08.29 HAS EVER BEEN DEPLOYED -- both are
development milestones: v08.28 is Hadith Stage A, v08.29 is Hadith Stage B
and the final integration-candidate version.

The jump past v08.27 is a COLLISION RESOLVED rather than a gap. This branch
reserved v08.27 while `main` was on v08.25; `main` then merged v08.26 (the
nav fit) and shipped its own v08.27 (the number pickers), so for a while two
different builds carried one number -- exactly the thing a version number
exists to prevent. Resolved by moving to v08.28 and then v08.29, each read
off `main` and every other branch at the time of the bump rather than
assumed. This comment led with "08.28" after Stage B had already moved the
constant to 08.29: a stale comment on the single source of truth is how the
next reader is misled, so read the constant, and read the next free number
off `main` at the time of a bump.
08.30, allocated by the Master Architect for the QuranRevival MAP Phase 4
tranche (D1 Reading, D2 Listening, D4 WbW). Read off `main` at the time of
the bump, not assumed, and allocated centrally rather than chosen here --
two independent builds carried 08.27 on 18 Sep 2026, which is exactly what a
version number exists to prevent.

BUILT, NOT SHIPPED. The Activity evidence Rules are not deployed (E1), so the
subcollection is closed to every client and the tranche must not be released.
08.32: Basic Arabic lemma occurrence navigation, allocated by the MMSA Master Architect on 21 Sep 2026.
08.33: three Study-options-panel truncations fixed at phone width --
tenantSelect (own row below 580px, since its content is free text of any
length and cannot safely be shortened), Study Unit/Surah (wrap to two
lines below 480px, a genuine shortage of space per Owner Control Gate item
O3b), and the Bangla-only drillModeSelect (same wrap, same breakpoint).
Allocated by the MMSA Architect on 22 Sep 2026, under the Owner's own
standing authorisation for fix-list work (issue "the fix list").
08.34: MAP Phase 4 Activity evidence persistence ENABLED -- the governed
decision in app/js/study-evidence-readiness.js flipped ready:false to
ready:true, now that the Phase 3-6 Rules are deployed (confirmed by the
Owner in the Firebase Console) and Phase 3 word-by-word progress was
proven to save and reload on a real phone the same day ("It worked,
switch on Phase 4."). The ✓ on #readBar, the Listening gate and the
Word-by-Word gate all start persisting real Activity evidence from this
version onward. Allocated by the MMSA Architect on 22 Sep 2026; see
docs/reports/2026-09-22-map-phase4-evidence-persistence-enabled.md.
08.35: tap a word on the Mushaf-page Read view to open its Word Card
(issue #188, PR #190). hifz-renderer.js's per-word glyph spans already
carried real word identity (w.loc); this attaches the same
data-word-occurrence id the rest of the app's word-tap already uses, so
the existing shared click listener opens the card with no new wiring.
Word-position parity verified across all 6,236 ayahs (3 real
divergences found and corrected). Allocated by the MMSA Architect.
08.36: the same tap-to-open-Word-Card treatment for the normal, everyday
Arabic text -- Read view and Note view both (issue #189, PR #191). The
flowing Arabic becomes word-tappable when Tajweed display is off;
Tajweed-on stays exactly as it was (tajweed assimilation colours across
a word boundary on ~65% of ayahs, measured, so it cannot be safely
split per word without data that doesn't exist here). Allocated by the
MMSA Architect.
08.37: MAP Phase 6 (P6-F) Mapping My Journey round 1 -- a real, reachable
screen (app/journey-map.html) over the already-accepted Phase 6 data
layer, which had sat built and unreached since P6-A/P6-E. All three
screen options the Owner asked for ("don't wait for my design, build all
three with a toggle") in one switchable shell over one shared data load:
Folders (system folders first, then the person's own; create/file/move),
Timeline (newest-first, grouped by day, filter chips) and Path (an
honest first pass -- a straight date-ordered track; the region/
side-trail metaphor is explicitly not built, reason recorded in code and
CHANGELOG.md, since a Note filed in two folders at once cannot honestly
occupy two places on one line). Nav entry under Home, alongside Records/
Monitor/About. Read-only for everyone but the Note owner, mirroring
firestore.rules; every write gated on isSelfSelected(); Note bodies only
ever rendered through sanitizeNoteHtml(). Full Bangla translation from
the first commit (33 keys, verified programmatically). No new exported
function on journey-map-service.js or note-foundation.js; no Rules,
index or schema change. Independently re-verified by the Architect
before merging (fresh full-history checkout, all 10 relevant suites --
the 8 governance suites plus journey-map-boundary.mjs and the new
journey-map-screen.mjs -- re-run clean, diff read by hand). Layout was
NOT measured in a real browser -- this sandbox had no Playwright package
installed at all, a harder form of the same environment gap v08.35/
v08.36 recorded; a real-phone check at 320/360/390/412px in both
languages, across all three views, is the recommended substitute.
Allocated by the MMSA Architect.
08.38: Asma ul Husna -- Groups/Dual Names generalized into an open,
owner-defined set of classifications (issue #202, PR #203). The Owner's
own ask, after approving an interactive demo: "a name card should show
the names of all LISTS it belongs to... enable me to edit/add/move/
delete these lists." `kind` on a collection is any non-empty string now
(was a closed "group"/"dual" set), defaulting to "group" so every
existing tenant's data reads unchanged; a new classifications registry
on the same asmaCollections/{tenantId} document (no new collection, no
new read, no Rules change -- the deployed rule carries no hasOnly()
restriction, confirmed by reading firestore.rules directly) is seeded
with exactly "Group" and "Dual Names", so nothing changes for an
existing tenant until the owner adds a third. A Name card gains a
"Belongs to" section (every list, any classification, it is filed
under) and a Names-level list row gains an "also in..." chip for a Name
filed elsewhere too, both navigating straight to the other list. Manage
mode gains "+ New classification". Deliberately NOT seeded: any real
theological assignment ("Unique to Allah"/"Shared"/"By Act"/"By
Essence") -- the issue's own explicit instruction was that curatorial
work is the Owner's, not this round's, and the seed carries only the
two mechanism entries every tenant already implicitly used. The
reference-adding mechanism, poster view, Track-my-progress, extra-Name
editing, drag-reposition and asma-study.html's own separate panel are
all untouched, read and proven rather than assumed. New
asma-classifications-boundary.mjs suite (26 checks) covers open `kind`,
classifications CRUD, membershipsOfName() correctness across 3+ lists,
I4 (archiving a classification never drops a membership), and a
positive control on a freshly-added THIRD classification being
reachable exactly like the seeded two. Independently re-verified by the
Architect (fresh checkout, all 8 governance suites plus the new suite
re-run clean, full diff read by hand, no protected path touched;
behaviour.mjs re-run against both this branch and main under an
available substitute Chromium build -- 785/787 identical either side,
the 2 differences (27i, 31e) and the section-40 Mushaf crash point all
pre-existing and environmental, none introduced by this round). This
PR was opened by the Architect from the Builder's already-pushed,
already-checked branch (its own PR-opening step did not execute), then
merged by the unattended Architect workflow once `verify` reported
green -- confirmed sound by this independent review after the fact.
Allocated by the MMSA Architect.
08.39: Asma ul Husna -- the closing half of the open-classifications
round (issue #205, PR #207), completing #202/v08.38. Two disclosed gaps
from that review, both closed, same file, same mechanism, no new
data-layer work. (1) Rename/archive for a classification TAB itself
(asmaXRenameClassBtn/asmaXArchiveClassBtn, "renC"/"archC" icons), next
to the classification switcher, owner/prime only -- the data-layer
functions (renameClassification/setClassificationStatus) were already
built and tested in #202, only their UI was missing. Archiving is I4
(archive, never delete): a classification's own lists and every Name
filed in them stay in the data, they just stop being offered as
somewhere new; the existing "Show archived" toggle now also reveals an
archived classification's own switcher field rather than adding a
second toggle. (2) The brand-new-Name "file it under" row (reachable
from the Note view's own "+ New Name"/"+ New Dual Name" buttons)
generalized from a hardcoded group/dual pair to a real Classification
field built from the live registry, cascading into the file-under list
picker on change -- openAsmaXGroupsPopover() itself, the issue's own
"likely" guess for where the gap was, turned out to already be fully
generalized by #202 and was left untouched. Both are UI wiring against
the already-authorized asmaCollections document: no new Firestore read
on any startup path (I9), no firestore.rules/firebase.json/index
change. No new theological content.
asma-classifications-boundary.mjs extended 26 -> 36 checks.
Independently re-verified by the Architect (fresh checkout of the
Builder's branch, all 8 governance suites plus the extended boundary
suite re-run clean, full diff read by hand, no protected path touched,
clean fast-forward against main); behaviour.mjs could not run in this
sandbox (chromium_headless_shell-1243 missing, only -1194 present) --
the identical, twice-already-documented Playwright build-version gap
from v08.35/v08.36, not a code defect; a real-phone check of the
Explore panel's ... menu, both languages, is the recommended
substitute. This PR was opened by the Architect from the Builder's
already-pushed branch (its own PR-opening step again did not execute,
the same gap v08.38 recorded). Allocated by the MMSA Architect.
08.40: Word Card -- the "Back to Word Card" round trip actually works
(issue #113, PR #135). Every existing suite stopped at "the return bar
appears" and never pressed it; doing that in a real browser found two
real, narrowly-scoped defects in the Basic Arabic lemma/root feature's
own return mechanism (built v08.20-v08.22). (1) The Basic tab's
"lemma-linked occurrences" list did not survive the round trip -- it
always collapsed on reopen, even when the reader had it expanded before
following an occurrence link away. Fixed with a one-shot restore signal
(quranWordCardRestoreLemmaExpanded), the same treatment the Depth tab's
own expandedForm already gets. (2) The scroll-position restore could
never have worked at all: window.scrollY is always 0 in this app's
shell (body { overflow: hidden }). The first fix attempt targeted the
wrong element (#readScroll) -- sideways paging is this app's own
default (getSidewaysReading() in prefs.js), and in that mode
#ayahPanels is what actually scrolls, not #readScroll; caught by a
debug run against the real fixture before shipping.
readViewScrollContainer()/readViewScrollTop()/setReadViewScrollTop()
pick the right element for the current rendering mode. Sideways/Mushaf
flow mode (Whole Surah/Range) and a Note-view origin are explicitly NOT
covered -- both fall back to the pre-existing no-op, never a
regression -- and are flagged rather than silently left broken.
New quran-word-card-return.mjs suite, 55 checks: full round trip in
both languages, Depth-tab regression, Prev/Next no-leak regression,
keyboard operability, language-switch-while-visible, geometry at
320/390/412px. Independently re-verified by the Architect before
merging: fresh checkout, clean merge with no conflicts against current
main, all 8 CI-gated governance suites clean, the focused suite re-run
clean at 55/0 under an available substitute Chromium build
(chromium-1194's own chrome binary -- chromium_headless_shell-1243 is
missing from this sandbox, the same documented gap as v08.35/v08.36/
v08.39), full diff read by hand, no protected path touched. No
Firestore write, Rule or index; no new translation string.
Allocated by the MMSA Architect.
08.41: Hadith -- the current breadcrumb crumb carries aria-current="page"
(issue #114 Gate A/B, PR #149). Reproduced live: neither the current
breadcrumb crumb nor its containing <nav> carried any accessible signal
for "this is where you are", confirmed null at every level on both
breadcrumb call sites (Collections tab and Topic tab) -- more
load-bearing now the trail runs a level deeper than it used to. Fixed
in app/js/hadith-browser.js, both call sites. Zero new translatable
strings -- aria-current's value is a fixed ARIA token, not user-facing
text. A real, separate multi-edition breadcrumb-ambiguity question was
found and reproduced during the same investigation (two editions of one
collection would render byte-identical breadcrumb text) but is
deliberately NOT fixed here -- today's committed corpus carries exactly
one edition per collection, so it is not a live defect, and it would
need a real product/data decision this round has no authority to make.
6 new mutation-proven checks in hadith-source-navigation-browser.mjs
(36 -> 42), both languages. Independently re-verified by the Architect
before merging: fresh checkout, clean merge with no conflicts against
main, all 8 CI-gated governance suites clean, the focused suite re-run
clean at 42/42 under an available substitute Chromium build, and the
full behaviour.mjs suite run against both PR #149's own merged tree and
a clean origin/main baseline (via a disposable git worktree, same
substitute browser): 987 pass/6 fail vs 984 pass/9 fail, every failure
on both sides pre-existing and environmental (27i, 31e, 40g x4
confirmed byte-identical pixel coordinates on both sides, 22g x3 the
documented intermittent archive.org class) -- zero introduced by this
diff, which touches only app/js/hadith-browser.js. No protected path,
no Rules/index change. Allocated by the MMSA Architect.
08.42: Word-by-Word whole-Qur'an/Juz percentage running counter, BUILT
AND GATED (issue #206, PR #209). A new, additive Firestore collection
(quranWordTotals) backs a gold ring around the Explore wheel (whole-
Qur'an known/total) and an Approach/Word-by-Word wedge-colour toggle at
the Juz level, plus a gate-free Word Card "Appears N times -- X% of all
words" line. NOTHING CHANGES FOR A REAL READER YET -- same shape as
v08.30's Activity evidence before v08.34 turned it on. The gate,
app/js/study-wbw-total-readiness.js, copies study-evidence-readiness.js's
shape exactly: ready:false as a literal, a governed-decision requirement
(closed authority set, real date, existing reference) before it can ever
read true, and it IMPORTS NOTHING AT ALL -- confirmed by reading the
file, not merely asserted. Both the counter write (in
quran-word-total-data.js, called from the same word-tap action in
quranrevival.html that already writes the real per-occurrence state) and
the counter read consult the gate FIRST and never touch Firestore while
it is closed -- verified directly: applyWordTotalCounterDelta() returns
before calling recordWordTotalDelta() whenever the pre-write snapshot is
null (gate closed), and recordWordTotalDelta()/getWordTotals() each
independently re-check the gate at their own top as well. An ordinary
WbW tap today can never throw over this undeployed collection -- the
exact defect class v08.31 had to fix for Activity evidence was not
reintroduced here. The counter only moves on genuine countsAsKnown
transitions, the same definition computeArabicCoverage() uses. Per-Juz
totals (30 rows, summing to the real 77,429) are derived from the real
packaged corpus by tools/quran-data-pull/build-juz-word-totals.js, not
hand-typed -- independently re-run by the Architect against the real
corpus and reproduces the shipped file byte-for-byte. The Rules
candidate lives only at docs/governance/2026-09-23-wbw-total-counter-
rules-candidate.rules; firestore.rules and firebase.json are untouched.
The Approach wheel's own pooled-status colouring is provably unchanged
(fill/ring are strictly opt-in renderScopedWheel() params). New
tools/i18n-verify/quran-word-total-boundary.mjs (25 checks) covers the
gate's shape, the write/read gate-order, a claim -> confirm -> return ->
re-claim -> confirm correctness reconciliation against an independent
recount, and the Juz-total derivation. Independently re-verified by the
Architect (fresh worktree off origin/main, all 8 CI-gated governance
suites plus this new suite re-run clean, full diffs read by hand, no
protected path touched, clean merge against main -- re-checked
immediately before each merge attempt, since 08.40 and then 08.41 were
both taken by other concurrently-landing rounds while this allocation
was in flight); behaviour.mjs could not run in this sandbox
(chromium_headless_shell-1243 missing, only -1194 present -- the same,
now recurring, documented Playwright build-version gap from v08.35/
v08.36/v08.38/v08.39/v08.40). This PR was opened by the Architect from
the Builder's already-pushed branch (its own PR-opening step again did
not execute, the same recurring gap). Turning this on for real needs a
Rules Console publish PLUS a separate governed enablement decision,
exactly the same two-step shape v08.34 used for Activity evidence --
neither has happened. Allocated by the MMSA Architect.
08.43: Health Atlas -- a References index, one new top-level view mode
alongside Body Systems (issue #115 Gate A/B, PR #146, tranche 9). Each
of the 8 HEALTH_ATLAS_REFERENCES rows now lists which organs in this
dataset cite it (organsForReference(), the reverse of the existing
referencesFor() -- reads only the existing organ.refs[] field, no new
field). An organ pill is a real link into the existing organ detail
column (reuses the same onSelectOrgan() path the sections list and the
wheel already use), not a fabricated <a> into a route that cannot
resolve it -- this app has no URL-addressable per-organ route. The
source app's own References tab is a flat id/name/url table with no
organ links at all, so this deliberately goes beyond source parity;
investigated as Gate A before building, not assumed safe. The index's
own note text explicitly disclaims that a listed reference backs an
organ's material in general, never any one function statement
individually, and the index never itself decides a statement is
cited-evidence -- that distinction stays health-atlas-claims.js's job
alone, asserted by a new static positive control. One reference (USDA
FoodData Central) genuinely cites zero organs in this dataset -- a real
edge case exercised by both the static guard and the new browser suite,
not a hypothetical. Still 100% read-only, same DRAFT/internal-review
status as every other Health Atlas screen -- nothing here is linked
from shared nav or deployed to a real reader. New
references-index-browser.mjs suite (12 checks, desktop/tablet/phone,
mouse + keyboard + real touch tap()), mutation-proven two ways.
This is the FIRST global version number ever allocated to the Health
stream -- the ledger's own "health" stream record was found stale at
this allocation (it had recorded EXTERNAL_PENDING_ACQUISITION /
repository UNKNOWN, though real Health Atlas code has existed in this
repository under app/health/ since 17 Sep 2026 across many tranches)
and corrected in the same round. Independently re-verified by the
Architect before merging: fresh checkout, clean merge with no
conflicts against main, all 8 CI-gated governance suites clean, all 17
Health-owned suites clean, no protected path touched. The next-free
number was re-read off main at the time of THIS bump rather than
assumed -- the concurrent issue #206 round took v08.42 first, a real,
correctly-resolved collision of exactly the kind this file's own
standing rule exists to prevent. Allocated by the MMSA Architect.
08.44: Hadith -- keyboard focus is restored to the newly-active tab
button on every Collections/Topics/Search/Explore/Commentary tab switch
(issue #114 Gate A/B, PR #150). render() tears down and rebuilds the
whole subtree on every tab click; unlike an in-tab Collections step or
the one-shot "View in source" jump, nothing restored focus on a plain
tab switch, so a keyboard user lost their place to <body> on every
single tab click, including returning to Search after visiting a
narration's source (the query/results persisted; focus did not). Fixed
with one new focusActiveTab() helper in app/js/hadith-browser.js,
called from the tab button's own click handler -- the standard
ARIA-tabs pattern of leaving focus on the tab list. Zero new
translatable strings. 4 new checks in hadith-source-navigation-
browser.mjs (43 -> 47), mutation-proven by the Architect: reverting the
fix to origin/main's copy of hadith-browser.js fails exactly the 4 new
checks (43/47), restored and re-confirmed clean. Independently
re-verified before merging: fresh full-history checkout, merged
current main in (clean, no conflicts), all 11 governance suites clean,
all 5 Hadith-owned data suites clean, hadith-source-navigation-
browser.mjs 47/47 in both languages. No protected path touched, no
Firestore write/Rule/index. Allocated by the MMSA Architect.
08.45: Word Card -- desktop drag/resize verified, one z-index defect
fixed (issue #113, PR #137). The movable/resizable Word Card window has
existed since v08.20; a real drag-then-resize round trip (never driven
by any suite before this one) found the Word Card mounts' z-index was
60, an accidental TIE with #dock's own z-index:60, where
#noteView/#wheelPopupView/#exploreView all deliberately use 55, one
step below #dock, with their own comment stating the policy outright.
Fixed to 55 to match. Nothing changes on screen -- DOM order already
tie-broke the same way -- but the card now states the same dock-wins
policy explicitly instead of relying on a coincidence. New
quran-word-card-popup.mjs suite, 22 checks: desktop drag/resize/
persistence round trip (both languages), mobile layout untouched,
independent per-mount geometry. Two things recorded, not built (both
need authority this round did not have): zero keyboard support
anywhere in the four-popup mechanism, and #dock deliberately winning
its overlap with a popup's own south-edge resize handles once dragged
low enough (the same "dock always wins" policy this fix makes
explicit, shared by all four popups by design). Pre-existing suites
re-run unmodified and unaffected: quran-word-card.mjs 36/0,
quran-word-card-integration.mjs 10/0,
quran-word-card-lemma-occurrences.mjs 50/0,
quran-word-card-return.mjs (PR #135's own suite) 55/0. No new
translation string, no Firestore write/Rule/index. Independently
re-verified by the Architect before merging: fresh full-history
checkout, merged current main in (clean, no conflicts), all 11
governance suites clean, all five Word Card suites re-run matching the
round's own claims exactly. Allocated by the MMSA Architect.
08.46: Health Atlas -- the References view switcher gets a real
keyboard/screen-reader fix (issue #115 Gate A/B, PR #148). Gate A
(reproduced first): tranche 9's buildViewTabs() declared
role="tab"/"tablist" + aria-selected on the Body Systems/References
switcher, but built none of the rest the WAI-ARIA Tabs pattern
requires -- no aria-controls, no role="tabpanel" anywhere, no
arrow-key handling. A new committed browser suite run against the
unmodified tranche 9 commit failed 5 of 10 checks, reproducing exactly
that. Gate B: these two buttons replace the whole screen (Body Systems
vs References), not panels of one shared view, so per issue #115's own
instruction this uses ordinary buttons (the WAI-ARIA toggle-button
pattern: aria-pressed, role="group" container) rather than building
out full tab-panel semantics for a control that isn't one -- a native
<button> needs no bespoke keyboard handling, already in Tab order,
already Enter/Space-activatable. references-tabs-accessibility-
browser.mjs: 5/10 -> 10/10. references-index-browser.mjs's own
pre-existing aria-selected assertions updated in place to
aria-pressed, still 12/12. Independently re-verified by the Architect
before merging: fresh full-history checkout, merged current main in
(clean, no conflicts), all 11 governance suites clean, all 18
Health-owned suites clean, mutation-proven by reverting the fix to
origin/main's copy of health-atlas-view.js (exactly 5 of 10 checks
fail, matching Gate A's own reproduction). No protected path touched,
no version bump beyond this allocation, no Firestore write/Rule/index.
Allocated by the MMSA Architect.
08.47: RETROACTIVE ALLOCATION -- MAP Phase 5 P5-D, the Notes screen,
round 1 (issue #195, PR #198, merged 22 Sep 2026 as commit 530af1f).
The Owner's own priority: "Notes screen (Phase 5): start it next, as
the main piece of visible work." This round shipped real, user-facing
functionality and was correctly built and tested, but the Architect
loop's own version-allocation follow-up was never done for it -- it
sat on main, live, for a full day (through v08.35-v08.46) with no
number. Found and closed by the Architect during the routine sweep
that also investigated whether D3 Journaling had become reachable
(CLAUDE.md's own 19 Sep 2026 entry recorded it as page-unreachable at
the time, "0 of 29 pages reach it" -- true then, false the moment this
round wired app/notes.html in).

A new real page, app/notes.html (+ app/js/note-sanitize.js), wired to
the existing, previously-uninvoked data layer -- study-note-service.js
(createStudyNote, reviseStudyNote, retireStudyNote, notesForStudyUnit,
recordJournalEvidence) and note-foundation.js (listNoteRevisions). No
new exported function was added to either. Lists/creates/revises/
retires Notes for the current Study Unit; entry point is a new item in
the Read screen's existing more menu ("My Notes for this unit").
Sanitization via DOMPurify (CDN-vendored, first in this codebase),
wrapped by note-sanitize.js's own allow-list, fails closed if DOMPurify
is absent. Only a Note's own author may create/revise/retire it
(isNoteOwner() in the deployed Rules, deliberately distinct from
canRecordFor() -- a Note is a person's own private writing).

D3 JOURNALING IS NOW LIVE, NOT MERELY REACHABLE: saving a Note against
an ayah/range/surah Study Unit now records real Journaling Activity
evidence, because study-evidence-readiness.js's gate has read
ready:true since v08.34. Verified directly, not assumed: notes.html's
afterCreateOrRevise() calls recordJournalEvidence() (imported from
study-note-service.js) only after a real create/revise succeeds, which
itself calls recordStudyEvidence() -- the ONE chokepoint, in
study-event-wiring.js -- exactly the shape the 19 Sep 2026 D3-
chokepoint round enforced. study-activity-evidence-boundary.mjs was
ALREADY updated in place for this transition, correctly, with the
reason recorded, at the same time this round was built: the importer
set is asserted to be exactly [study-event-wiring.js], and the
reachability invariant is inverted to require every page-reachable
path pass THROUGH the wiring module -- proven still true today (27/0).
study-note-boundary.mjs independently asserts the narrower claim:
EXACTLY app/notes.html reaches study-note-service.js (18/0). A Note
filed against a unit type ADR-008 does not cover (juz/topic/etc.)
records no Journaling evidence and notes.html says nothing -- silence,
not a false claim, per afterCreateOrRevise()'s own null check.

note-sanitize-boundary.mjs, 7 checks (mutation-proven: reverting one
render call site to raw innerHTML fails it, naming the exact line).
Full Bangla translation from the first commit. Not built this round,
per the issue's own scope: folders, Mapping My Journey filing
(Phase 6, built later as v08.37), choosing a translator. Layout not
measured in a real browser (documented Playwright/chromium_headless_
shell environment gap); a real-phone check is the recommended
substitute.

Independently re-verified by the Architect at this retroactive
allocation: fresh full-history checkout of current main (which already
carries this round), all 11 governance suites clean,
note-sanitize-boundary.mjs 7/0, study-note-boundary.mjs 18/0,
study-activity-evidence-boundary.mjs 27/0, diff of PR #198 read by
hand. No protected path touched by this allocation beyond the
version-allocation files themselves. Allocated by the MMSA Architect.
08.48: Word Card -- the flow-mode cross-surah navigation gap #135
flagged is fixed (issue #113, PR #138). Following a lemma occurrence
into a DIFFERENT surah in Whole Surah flow mode (#pageViewContainer
visible) left the reader on the arrival surah's own page at the SAME
scroll offset as the origin ayah -- not the tapped word, which could be
measurably off-screen -- because raw scrollLeft is a property of the
container, not of whichever surah's content it currently holds, and a
browser does not reset it when renderFlowView() rebuilds the innerHTML
for a different surah. Fixed with one new identity-based function,
scrollFlowToCurrentAyah(), called from navigateToAyah() -- the
word-card mechanism's only navigation function, so the fix cannot
affect Prev/Next, the Ayah/Surah selects, or the flow strip's own
swipe navigation. New quran-word-card-flow-nav.mjs suite, 19 checks.
A second, pre-existing, UNRELATED defect was found and NOT fixed:
Range unit type carries no surah of its own, so crossing surahs while
Range is selected shows an arbitrary slice of the wrong surah -- this
predates issue #113 and is not scoped to word-card navigation (the
plain surahSelect dropdown has the same gap); recorded as a
product-decision packet with four costed options, none chosen.
Mushaf-mode flow scroll targeting is also flagged, not built --
hifz-renderer.js's word spans carry no ayah-identifying attribute to
target. No new translation string, no Firestore write/Rule/index.
Independently re-verified by the Architect before merging: fresh
full-history checkout, retargeted from its stale stacked base onto
main and merged current main in (clean), all 11 governance suites
clean, the new suite 19/19 and the unmodified quran-word-card-
return.mjs regression suite 55/55. Allocated by the MMSA Architect.
08.49: Hadith -- book/chapter row headings get a real lang/dir
attribute (issue #114, PR #153). Every book/chapter row's own
native-script heading (.hadith-row-heading, real Arabic text) rendered
with no lang/dir attribute. getComputedStyle().direction still read
"rtl" (Unicode Bidi auto-detects a run of Arabic characters), which is
why no sighted or screenshot check ever caught it -- but lang has no
such fallback: a screen reader read every book/chapter heading in the
page's UI-language voice (English/Bangla) instead of Arabic. Every
other Arabic-script surface this component renders already stamped
lang/dir; only these two call sites did not. Fixed with one
rawHeadingSpan() helper stamping lang=SOURCE_LANGUAGE, dir="rtl",
covering both edition shapes (with and without a chapter level)
through one function. Zero new translatable strings. 3 new checks in
hadith-source-navigation-browser.mjs (47 -> 50), mutation-proven
(reverting to the pre-fix state fails exactly the 3 new checks,
47/50). Independently re-verified by the Architect before merging:
fresh full-history checkout, retargeted from its stale stacked base
onto main and merged current main in (clean), all 11 governance
suites clean, all 5 Hadith-owned data suites clean,
hadith-source-navigation-browser.mjs 50/50 in both languages.
Allocated by the MMSA Architect.
08.50: Health Atlas -- Foods and Conditions each gain a text search box
(issue #115, PR #151), matching the source app's own per-tab filter.
Deliberately narrower than the source's own matches() (whole
serialized item, excluded fields included): matchesFoodSearch/
matchesDiseaseSearch are scoped to exactly the fields this view
already renders, so a search term present only in an excluded field (a
real drug name in a real disease's .remedies) cannot surface a false
hit -- proven by two checks against the real rendered page. Age Groups
gets no search box, matching the source (it has none there either).
The still-missing Lifestyle tab was re-investigated under Gate A/B and
the existing deferral reasoning re-confirmed, not overridden -- no new
field-level split found. New more-search-browser.mjs suite, 12 checks.
A repository-wide report-generator defect (fenced code blocks/links
flattened by tools/md2report.py, affecting all 82 report .md/.html
pairs) was found and flagged for Master Architect authorisation, not
fixed here -- only the one report this round's own task named was
hand-corrected. No protected path touched, no Firestore write/Rule/
index. Independently re-verified by the Architect before merging:
fresh full-history checkout, retargeted from its stale stacked base
onto main and merged current main in (clean), all 11 governance
suites clean, all 19 runnable Health-owned suites clean including the
new suite 12/12. Allocated by the MMSA Architect.
08.51: Health Atlas -- organ Type pill parity (issue #115, PR #152).
The v02.04 source's own organ "Type" pill (organ.partType --
Organ/Vein/Artery/Nerve/Tissue/Gland/Duct) was in the preserved dataset
since foundation tranche 1 and read by nothing. A closed-set anatomical
classification, the same class of field as the already-ported
role/system -- never a dose, nutrient amount, activity recommendation
or remedy. Ported faithfully as a small pill next to each organ's name
in the Body Systems list. Measured with the real longest name in the
dataset ("Vena Cava (Superior & Inferior)", a Vein) at desktop/tablet/
phone before shipping -- the name+pill share one flex-wrap group rather
than a nowrap line, so the worst case wraps the pill onto its own line
instead of truncating the name or overflowing the row. Zero horizontal
page overflow at any width. 4 new committed browser checks
(body-systems-parity-browser.mjs 16 -> 20), a new closed-set
data-integrity assertion (21 -> 22), a new view-boundary positive
control (14 -> 15). A repository-wide tools/md2report.py
fenced-code/link-flattening defect (affecting all 82 report .md/.html
pairs) was independently confirmed cross-module, read-only, not fixed
-- needs Master Architect authorisation. No protected path touched, no
Firestore write/Rule/index. Independently re-verified by the Architect
before merging: fresh full-history checkout, retargeted from its stale
stacked base onto main and merged current main in (clean), all 11
governance suites clean, all 19 runnable Health-owned suites clean
matching the PR's own claimed numbers exactly. Allocated by the MMSA
Architect.
08.52: Word Card -- Mushaf audio-follow/word-card scroll fixes, a real
race-condition fix, three further cross-surah scroll-retarget sites,
and the Note-view-origin path investigated with no defect found (issue
#113, PR #139, four consolidated task-bridge rounds).
(1) A genuine PRE-EXISTING race: renderMushafPages() was re-entrant-
unsafe -- navigateToAyah()'s own surah-change branch can call
renderStudyScreen() twice in quick succession, and a stale first call's
still-in-flight renderPage() (font loads) could append into a container
a second call had already reset, doubling pages and corrupting
wordRegistry. Fixed with a monotonic generation token (renderGeneration),
checked after every await inside renderPage(), before either
wordRegistry or the container is touched -- the same shape this
codebase's own quranWordCardRequest counter already uses.
(2) setActiveAyah() (the audio/drill "follow the recitation" primitive)
used inline:"nearest", which this round's own synthetic-fixture testing
measured as never actually scrolling #pageViewContainer at all
(scroll-snap-type:x mandatory + direction:rtl) -- the same defect class
PR #138 already fixed for the word-card jump path. Fixed to
inline:"start", matching its sibling exactly.
(3) scrollFlowToCurrentAyah() now covers Mushaf mode too (previously a
no-op there) via a new scrollToAyahIfRendered() primitive and a stashed
flowRenderPromise the caller awaits before targeting the destination.
(4) Three further cross-surah trigger points (stepUnit, goToUnitNumber,
surahSelect) now call scrollFlowToCurrentAyah() at their own tail,
closing the same stale-scrollLeft defect PR #138 fixed for the
word-card jump, reproduced via three independent triggers. ayahSelect
needs no matching call -- structurally proven never interactable while
the flow strip is visible.
(5) The Note-view-origin return path was re-investigated and confirmed
structurally different from the flow-mode case: no defect found.
Five new suites: quran-flow-step-nav.mjs (32), quran-mushaf-audio-
follow-scroll.mjs (25), quran-word-card-mushaf-scroll.mjs (59),
quran-word-card-note-origin-return.mjs (51), quran-surah-select-
scroll-retarget.mjs (38) -- 205 checks. Three pre-existing regression
suites re-run clean: quran-word-card-return.mjs 55, quran-word-card-
flow-nav.mjs 19, quran-word-card-popup.mjs 22.
A real, unrelated Range/surah-crossing content-correctness gap remains
flagged, not fixed (a product-decision packet, four costed options,
none chosen). No new translation string, no Firestore write/Rule/
index. Independently re-verified by the Architect before merging:
fresh full-history checkout, retargeted from its stale stacked base
onto main and merged current main in (one real import-list conflict,
resolved by combining both additive import sets -- no logic conflict),
all 11 governance suites clean, all five new suites plus all three
regression suites re-run matching claimed counts exactly (301 checks
total). Allocated by the MMSA Architect.
08.64: Word by Word as its own Explore tab (issue #261). Allocated by the MMSA Architect.
08.65: Word Card colours each part of an Arabic word and the matching part of its meaning (issue #263). Allocated by the MMSA Architect.
08.66: the mappingmyjourney.com WordPress importer, built and gated (issue #265). Allocated by the MMSA Architect.
08.67: the Mapping My Journey Path view as branches with links (issue #267). Allocated by the MMSA Architect.
08.68: the Evernote (.enex) importer, built and gated (issue #271). Allocated by the MMSA Architect.
08.69: load speed: the app kept on the phone, Bangla loaded only for Bangla readers, a shorter startup chain (issue #272). Allocated by the MMSA Architect.
08.70: speed part 2: Quran Study startup down to 4 database round trips in sequence, and Bangla digits in the import preview (issue #276). Allocated by the MMSA Architect.
08.71: speed part 3: Quran Study startup down to 3 database round trips in sequence (issue #278). Allocated by the MMSA Architect.
08.72: speed part 4: Deen Study, Health, Asma ul Husna and Records startup down to 4 or fewer database round trips (issue #280). Allocated by the MMSA Architect.
08.73: speed part 5: Mapping My Journey at the Owner's real size draws its folder tree first and loads in parallel shards (issue #282). Allocated by the MMSA Architect.
08.74: speed part 6a: Monitor and Catalogue startup (issue #285). Allocated by the MMSA Architect.
08.75: Mushaf āyah menu (issue #286). Allocated by the MMSA Architect.
08.76: speed part 6b (issue #288). Allocated by the MMSA Architect.
08.77: speed part 7 (issue #291). Allocated by the MMSA Architect.
08.78: phone width: no sideways scroll (issue #293). Allocated by the MMSA Architect.
08.79: WordPress/Evernote import switched on. Allocated by the MMSA Architect.
08.80: Ayah Card part 1 (issue #295). Allocated by the MMSA Architect.
08.81: tap a word with Tajweed colours on (issue #294). Allocated by the MMSA Architect.
08.82: Ayah Card Related āyāt; Asma classification rename fix; lemma progress data layer (#301). Allocated by the MMSA Architect.
08.83: the Word Card's whole-Qur'an numbers and the gated lemma-wide 'Mark this word known everywhere' (issue #303). Allocated by the MMSA Architect.
08.84: HadeethEnc browsing in the Hadith module (issue #309) and Dictionary Word (lemma) progress switched on. Allocated by the MMSA Architect.
08.85: Notes, bookmark and Studied on HadeethEnc hadiths (issue #311). Allocated by the MMSA Architect.
08.86: OpenITI Arabic Hadith collections browsable in the Hadith module (issues #314/#316). Allocated by the MMSA Architect.
08.87: Ayah Card section C part 2: Connected āyāt (issue #318). Allocated by the MMSA Architect.
08.88: Basic Arabic / Arabic in Depth per-word claims, built and gated (issue #320). Allocated by the MMSA Architect.
08.89: Mushaf top bar Surah · āyāt; Achieved marks the Dictionary Word known; full-screen Word Card on phones (issue #322). Allocated by the MMSA Architect.
08.90: Mushaf view: take an Approach with four stages per āyah and per page (issue #325). Allocated by the MMSA Architect.
08.91: the readable Mushaf Surah banner. Allocated by the MMSA Architect.
08.92: My Status and the per-Approach whole-unit setting. Allocated by the MMSA Architect.
08.93: Mushaf fonts from Quran Foundation and the Tajweed colours toggle. Allocated by the MMSA Architect.
08.94: Mushaf fonts kept offline (issue #335). Allocated by the MMSA Architect.
08.95: Basic Arabic and Arabic in Depth word progress switched on. Allocated by the MMSA Architect.
08.96: The app opens with no internet (issue #339). Allocated by the MMSA Architect.
08.97: Landing page: scrolls on a phone, equal capsules, unit name in the wheel, wheel look. Allocated by the MMSA Architect.
08.98: Notes offline, capsules on one row, Surah banner edge to edge, QF credit on About. Allocated by the MMSA Architect.
08.99: My Status: Approach card, By unit, slices open Explore. Allocated by the MMSA Architect.
08.100: tablet shows all three landing capsules on one row. Allocated by the MMSA Architect.
08.101: Approach list section names bright and bold. Allocated by the MMSA Architect.
08.102: Explore Hizb view. Allocated by the MMSA Architect.
08.103: the Unit Card (issue #348). Allocated by the MMSA Architect.
08.104: Study activity recording fixed; add an Approach from Catalogue. Allocated by the MMSA Architect.
08.105: every unit on the wheel (issue #352). Allocated by the MMSA Architect.
08.106: card look Night or Light, parts 1-2 (issue #354). Allocated by the MMSA Architect.
08.107: card look parts 3-4, issue #354. Allocated by the MMSA Architect.
08.108: Ruku'/Page Mark as read on, Unit Card Mark as read fixed. Allocated by the MMSA Architect.
08.109: three old readability shortfalls fixed. Allocated by the MMSA Architect.
08.110: Approach list heading editable, sections reach every Approach list. Allocated by the MMSA Architect.
08.111: the Global Approach Card. Allocated by the MMSA Architect.
08.112: the Approach list heading everywhere. Allocated by the MMSA Architect.
08.113: the Catalogue in tabs; Approach numbers by position; ▲▼ fixed. Allocated by the MMSA Architect.
08.114: Approach short names on the wheel. Allocated by the MMSA Architect.
08.115: Word Card derived-form meanings (#396). Allocated by the MMSA Architect.
08.116: Catalogue sections: move reaches the wheel, collapsible, draggable (#399). Allocated by the MMSA Architect.
08.117: Landing Approach list sections collapsed with a count (#400). Allocated by the MMSA Architect.
09.01: the v09 line opens; Home menu links the v08 archive. Allocated by the MMSA Architect.
09.02: Landing section headings: S1 badge, count box, gold name (#407). Allocated by the MMSA Architect.
09.03: S ring badge; Know Your Status; derived forms above the counts. Allocated by the MMSA Architect.
09.04: Study options: Play opens the chosen view; new Read button (#409). Allocated by the MMSA Architect.
09.05: Study options: named presets (#410). Allocated by the MMSA Architect.
09.06: Read button: contents list into the Mushaf (#415). Allocated by the MMSA Architect.
09.07: the phone heading line (Read centred, | separator) and a wheel slice opening its Track card. Allocated by the MMSA Architect.
09.08: the Read page's Note View / Track / Approach buttons for readers from the Read list. Allocated by the MMSA Architect.
09.09: the Mushaf page number in the reader's language. Allocated by the MMSA Architect.
09.10: the Writing sheet (A4 tracing sheet, three letter styles, write/save/print). Allocated by the MMSA Architect.
09.11: the Writing sheet toolbar: hide/show, and usable when zoomed. Allocated by the MMSA Architect.
09.12: Know Your Status in every unit: six unit tiles, Page, All-units ring wheel. Allocated by the MMSA Architect.
09.13: Read list counts, a prominent full-screen button, Hide on the top line, line or dot at random. Allocated by the MMSA Architect.
09.14: Take an Approach | Record Your Progress | Know Your Status; Search in the banner; Record Your Progress title. Allocated by the MMSA Architect.
09.15: My account card, Back on the view row, Siyagah data layer, Asma Explore poster, folder checks past 100. Allocated by the MMSA Architect.
09.16: My account on every page, Study options Save/Search order, Writing sheet in two rows. Allocated by the MMSA Architect.
09.17: Mapping My Journey opens as a pop-up folder tray. Allocated by the MMSA Architect.
09.18: Siyagah round 3: folder and note Copy to/Move to, Delete to Trash, Trash with Restore (#443, PR #447). Allocated by the MMSA Architect.
09.19: Mastery Wheel titles and action buttons on separate rows (decision 46); Record Your Progress always on the Ayah Card (decision 47). Allocated by the MMSA Architect.
09.20: Siyagah round 4: a Note opens in read mode inside Mapping My Journey (#446, PR #448). Allocated by the MMSA Architect.
09.21: Siyagah round 5: edit a Note in the pane with autosave (#450, PR #451). Allocated by the MMSA Architect.
09.22: Explore's Approach list readable in the Night card look; palette-contrast suite. Allocated by the MMSA Architect.
09.23: Siyagah round 6a: Single and Multi pop-up windows for a Note in Mapping My Journey (#452, PR #453). Allocated by the MMSA Architect.
09.24: Siyagah round 6b: Single and Multi pop-up windows for a Note on the Notes page (#454, PR #456). Allocated by the MMSA Architect.
09.25: Siyagah round 7a: sections and folder colour/bold behind a readiness gate (#458, PR #460). Allocated by the MMSA Architect.
09.26: Siyagah round 7b: Tags on Notes behind the readiness gate (#461, PR #462). Allocated by the MMSA Architect.
09.27: Sections, folder colour/bold and Tags switched on (round 7 Rules published by the Owner). Allocated by the MMSA Architect.
09.28: Write-failure banner can be closed and names the failed save. Allocated by the MMSA Architect.
09.29: Landing drawers: Wheel, Legend, Unit; phone wheel numbers no longer cut. Allocated by the MMSA Architect.
09.30: Bookmarks open straight where they were made. Allocated by the MMSA Architect.
09.31: N/A and Mastered in Record Your Progress; wheel bottom numbers clear. Allocated by the MMSA Architect.
09.32: Elegant landing page on a phone. Allocated by the MMSA Architect.
09.33: Known words lightly marked on the Mushaf page and in WbW. Allocated by the MMSA Architect.
09.34: Dictionary box on the Word card. Allocated by the MMSA Architect.
09.35: Stage buttons in legend colours; no Not started suffix; Track renamed Record. Allocated by the MMSA Architect.
09.36: Surah list button in the Read view. Allocated by the MMSA Architect.
09.37: PC wheel numbers clear the capsule bar. Allocated by the MMSA Architect.
09.38: You know on the Word card; Status first on the Ayah card. Allocated by the MMSA Architect.
09.39: Long taglines scroll sideways. Allocated by the MMSA Architect.
09.40: Al-Fatihah optional count. Allocated by the MMSA Architect.
09.41: Same root same meaning counts as known. Allocated by the MMSA Architect.
09.42: Never a blank landing page; WbW same word only. Allocated by the MMSA Architect.
09.43: Fatihah count everywhere; Home from the Surah list. Allocated by the MMSA Architect.
09.44: Basic and Depth word progress (switched off). Allocated by the MMSA Architect.
09.45: Bookmarks open where their text is. Allocated by the MMSA Architect.
09.46: Bookmarks reopen with their exact settings. Allocated by the MMSA Architect.
09.47: Basic and Depth word progress switched on. Allocated by the MMSA Architect.
09.48: Word card rebuild round 1 (data). Allocated by the MMSA Architect.
09.49: Word card rebuild round 2 (WbW tab and header). Allocated by the MMSA Architect.
09.50: Word card rebuild round 3 (Basic tab). Allocated by the MMSA Architect.
09.51: Mark known or unknown words (decision 60). Allocated by the MMSA Architect.
09.52: Word card round 4: the Arabic in Depth tab. Allocated by the MMSA Architect.
09.53: Word card round 5: Verb Conjugation. Allocated by the MMSA Architect.
09.54: Word card round 6: Search. Allocated by the MMSA Architect.
09.55: The Approach list shows progress by colour. Allocated by the MMSA Architect.
09.56: Tablet landing: a bigger wheel, buttons in the corners. Allocated by the MMSA Architect.
09.57: Practising on the Word card; stage buttons in their colours. Allocated by the MMSA Architect.
09.58: Word card round 7: the two boxes on a computer. Allocated by the MMSA Architect.
09.59: Tablet wheel: buttons on the screen's edges. Allocated by the MMSA Architect.
09.60: Approach names on Know Your Status's All-units wheel, the āyah picker's Bismillah, three red suites repaired. Allocated by the MMSA Architect.
09.61: the Word card's Needs-a-source lines filled from the Corpus treebank, al-Furūq and al-Mufradāt (decision 61). Allocated by the MMSA Architect.
09.62: the Bangla dictionary meaning on the Word card (decision 62, #539). Allocated by the MMSA Architect.
09.63: the wheel's centre with the Owner's calligraphy (decision 63, #542). Allocated by the MMSA Architect.
09.64: Read and Play in Choose a Unit (decision 64, #547). Allocated by the MMSA Architect.
09.65: Mapping My Journey in three panels (S8, decision 66, #551). Allocated by the MMSA Architect.
09.66: first screen B and the light from the Qur'an (decisions 65, 67, #549). Allocated by the MMSA Architect.
09.67: Mapping My Journey menus, drag onto a folder, deep nesting (S9, decision 66, #555). Allocated by the MMSA Architect.
09.68: the folder picker with tick boxes (S10, decision 66, #557). Allocated by the MMSA Architect.
09.69: Mapping My Journey reading tools (S11, decision 66, #559). Allocated by the MMSA Architect.
09.70: Mapping My Journey editor (S12, decision 66, #562). Allocated by the MMSA Architect.
09.71: Mapping My Journey window tabs and version line (S13, decision 66, #564). Allocated by the MMSA Architect.
09.72: Mapping My Journey flags and Note links, switched off until Rules publish (S14, decision 66, #566). Allocated by the MMSA Architect.
09.73: Pin, Favourite, Archive, Finalise and Note links switched on (S14, #566); settings Play always starts. Allocated by the MMSA Architect.
09.74: Word-by-Word boxes enlargeable in Read and Note view; Explore readable on a phone. Allocated by the MMSA Architect.
09.75: Explore: no overhang on desktop and tablet either. Allocated by the MMSA Architect.
09.76: Search by sound; word press shows at once; full-screen Bookmark menu. Allocated by the MMSA Architect.
09.77: Study options: a Go button, and Track's card on top. Allocated by the MMSA Architect.
09.78: N/A at Basic and Depth; folder move and rename; Ayah window demo. Allocated by the MMSA Architect.
09.79: Siyagah plan finished; folder window and pinned panel demo. Allocated by the MMSA Architect.
09.80: Last read and Last played in the Bookmark menu. Allocated by the MMSA Architect.
09.81: Stem mark, folder window, pinned panel, Ayah window. Allocated by the MMSA Architect.
09.82: Resizable panels; Siyagah note-pane port round 1. Allocated by the MMSA Architect.
09.83: the Siyagah note-pane port round 2. Allocated by the MMSA Architect.
09.84: bookmark marks and Back, Bismillah labels, family members on every Record card. Allocated by the MMSA Architect.
09.85: the Siyagah note-pane port round 3. Allocated by the MMSA Architect.
09.86: the Siyagah note-pane port round 4. Allocated by the MMSA Architect.
09.87: family members with year of birth at sign-up. Allocated by the MMSA Architect.
09.88: 👥 on the Word Card and Hadith Studied. Allocated by the MMSA Architect.
09.89: "Take an Approach" and the Arabic Writing slice. Allocated by the MMSA Architect.
09.90: Achieved marks every place of a lemma-less word. Allocated by the MMSA Architect.
09.91: Writing sheet unit picker and two-row toolbar. Allocated by the MMSA Architect.
09.92: Writing sheet pop-out. Allocated by the MMSA Architect.
09.93: the Writing sheet following the Al-Fatiha count. Allocated by the MMSA Architect.
09.94: keeping the on-device cache across releases. Allocated by the MMSA Architect.
09.95: Asma File under by every classification. Allocated by the MMSA Architect.
09.96: Know Your Status as a window. Allocated by the MMSA Architect.
09.97: Al-Fatiha Ayat 6 and 7 as two records. Allocated by the MMSA Architect.
09.98: note annotations and heading status badges. Allocated by the MMSA Architect.
09.99: a spreadsheet inside a Note. Allocated by the MMSA Architect.
09.100: the Back bubble stepping aside for windows. Allocated by the MMSA Architect.
09.101: Note settings across devices. Allocated by the MMSA Architect.
09.102: Startup paint. Allocated by the MMSA Architect.
09.103: Link previews. Allocated by the MMSA Architect.
09.104: Pictures in Notes. Allocated by the MMSA Architect.
09.105: Explore words-known line. Allocated by the MMSA Architect.
09.106: the Mushaf page's even lines. Allocated by the MMSA Architect.
09.107: Explore: every Approach at once. Allocated by the MMSA Architect.
09.108: the writing paper goes full screen, with More paper, lines to trace over or blank, and ‹ › to the next word (decision 83). Allocated by the MMSA Architect.
09.109: the Word card's root and family bigger on a panel, Wiktionary above the other dictionaries, and the Lane / Hans Wehr link opening at the root (Owner, 7 Oct). Allocated by the MMSA Architect.
09.110: Explore's Ayah numbers round the Surah wheel upright, 12 px and never colliding (decision 84). Allocated by the MMSA Architect.
09.111: 🗑 on every bookmark and folder in the Bookmark menu, with Undo; nothing is erased (Owner, 7 Oct). Allocated by the MMSA Architect.
09.112: Asmaul Husna poster: a true copy of the template. Allocated by the MMSA Architect.
09.113: Word card and Ayah card ways back; the way-back law. Allocated by the MMSA Architect.
09.114: four more Arabic Hadith books in the library (round H-DB1). Allocated by the MMSA Architect.
09.115: standard Hadith numbers in the library (round H-DB2). Allocated by the MMSA Architect.
09.116: Take Note in the Ayah card's button row. Allocated by the MMSA Architect.
09.117: HadeethEnc's Bangla and English under the library's Arabic hadith (round H-DB3). Allocated by the MMSA Architect.
09.118: the writing paper's list boxes whole on a phone. Allocated by the MMSA Architect.
09.119: the Dua tab: the Dua chapters of eleven Hadith books (round H-DB4). Allocated by the MMSA Architect.
09.120: a Name's description: the poster's, a suggestion, or the madrasah's own. Allocated by the MMSA Architect.
09.121: one card per dua, progress counted once (round H-DB5). Allocated by the MMSA Architect.
09.122: Mapping My Journey pop-up: three panels fill the window and resize. Allocated by the MMSA Architect.
09.123: Asma ul Husna in Explore: ‹ › on a Name, the poster fills its panel. Allocated by the MMSA Architect.
09.124: the way back sits beside ✓ on the Read bar. Allocated by the MMSA Architect.
09.125: the Word card's You know box says of the Qur'an once. Allocated by the MMSA Architect.
09.126: File in folder(s): full screen, Back, keyboard stays, faster, folders fold. Allocated by the MMSA Architect.
09.127: the Āyah card's Take Note opens the Note view ready to write. Allocated by the MMSA Architect.
09.128: File in folder(s): Siyagah's header. Allocated by the MMSA Architect.
09.129: Dua cards: the dua's own words, in the Quranic font. Allocated by the MMSA Architect.
09.130: Hadith in English and Bangla. Allocated by the MMSA Architect.
09.131: Dua words, rounds 0 and 1. Allocated by the MMSA Architect.
09.132: Dua words, rounds 2–4. Allocated by the MMSA Architect.
09.133: Dua words, round 5a: vowels. Allocated by the MMSA Architect.
09.134: Dua words, round 5b: grammar suggestions. Allocated by the MMSA Architect.
09.135: Dua words, round 6: progress on every word. Allocated by the MMSA Architect.
09.136: Notes and bookmarks on a dua. Allocated by the MMSA Architect.
09.137: the Bangla file's shadowed duplicates removed. Allocated by the MMSA Architect.
09.138: a hadith's Notes have a way back. Allocated by the MMSA Architect.
09.139: Mushaf view follows the chosen unit. Allocated by the MMSA Architect.
09.140: the way back from Notes on the Qur'an page. Allocated by the MMSA Architect.
09.141: the newer screens checked in Bangla. Allocated by the MMSA Architect.
09.142: the most-used screens checked in Bangla. Allocated by the MMSA Architect.
09.143: a Name's cited āyāt written out in Explore. Allocated by the MMSA Architect.
09.144: every remaining page checked in Bangla. Allocated by the MMSA Architect.
09.145: a Name's cited hadith written out in Explore. Allocated by the MMSA Architect.
09.146: the listening bookmark, QCR from the ⋮ menu, the writing sheet 🔖 and the full-screen pop-out. Allocated by the MMSA Architect.
09.147: the About page's feature registry in Bangla (Builder #693). Allocated by the MMSA Architect.
09.148: the end of an āyah stays put; the Note view pop-up's way back on a tablet. Allocated by the MMSA Architect.
09.149: one Note on the Āyah card (decision 94). Allocated by the MMSA Architect.
09.150: the Journey tray's 1440px checks (Builder #701). Allocated by the MMSA Architect.
09.151: dua words link only to a Qur'an word that agrees with their vowels (Builder #712). Allocated by the MMSA Architect.
10.01: the Read view's 📝 Notes pane (decision 95, round 1; opens the v10 line, decision 97). Allocated by the MMSA Architect.
10.02: Check a dua, the review screen on the Dua card (decision 96, Builder #716). Allocated by the MMSA Architect.
10.03: the Notes pane's Track this āyah tab; the Āyah card's 📝 Note opens the pane (decision 95, round 2a). Allocated by the MMSA Architect.
10.04: the writing sheet's ✅ Record, for every family member (Builder #719). Allocated by the MMSA Architect.
10.05: the Notes pane round 2b: the Note view's notes doors open the pane (decision 95). Allocated by the MMSA Architect.
10.06: QCR / Asma attach as its own pop-up, without the Note view (Builder #722). Allocated by the MMSA Architect.
10.07: Legacy App - v09: v09.151 archived (decision 98). Allocated by the MMSA Architect.
10.08: the Asma ul Husna screensaver on every page. Allocated by the MMSA Architect.
10.09: the Approach card in the Notes pane's Track tab (R3a). Allocated by the MMSA Architect.
10.10: Asma: Essence | Act and Unique | Shared on the Name bar. Allocated by the MMSA Architect.
10.11: QCR, Asma and jump links open the Read view with the Notes pane (R3b). Allocated by the MMSA Architect.
10.12: the Study menu's Notes opens the Notes pane; the Note view retires (R3c). Allocated by the MMSA Architect.
10.13: Asma screensaver round 2: studying, groups, Open this Name (Builder #736). Allocated by the MMSA Architect.
10.14: Note view retirement (a): the shared helpers no longer depend on the Note view (Builder #740). Allocated by the MMSA Architect.
10.15: Notes pane: never "Loading…" forever (the Owner's screenshot). Allocated by the MMSA Architect.
10.16: Notes pane fills the screen on a tablet (decision 99). Allocated by the MMSA Architect.
10.17: Note view retirement (b): the dead Note view code deleted (Builder #742, finished by the Architect). Allocated by the MMSA Architect.
10.18: Asma ways back, Prime beside Search, the Āyah card's Full text full screen. Allocated by the MMSA Architect.
10.19: The Note ⋯ menu in six groups (Builder #747). Allocated by the MMSA Architect.
10.20: bookmark-marks-back made true (Builder #750). Allocated by the MMSA Architect.
10.21: 📖 Meaning, the Read bar's tools under ⋯, the study buttons at a phone's foot. Allocated by the MMSA Architect.
10.22: the flow strip scrolls after crossing a surah; two stale checks (Builder #752). Allocated by the MMSA Architect.
10.23: the has-a-note mark and Copy's My note follow the Notes pane (Builder #758). Allocated by the MMSA Architect.
10.24: the note's ⋯ menu fits and reaches in Mapping My Journey's three-column view (Builder #763). Allocated by the MMSA Architect.
10.25: Al-Fatihah's count in the Ayah card's Full text; مَشْهُود joins the witness meaning group. Allocated by the MMSA Architect.
10.26: the ⋮ 'has a note' mark is kept for every ayah the ⋮ sheet looked up this session. Allocated by the MMSA Architect.
10.27: 🔖 on the Mushaf bar; the Meaning switches on the Read bar; the Asma Name bar's '◂ Wheel'. Allocated by the MMSA Architect.
10.28: the Word card's Intermediate tab (decisions 101 and 103). Allocated by the MMSA Architect.
10.29: student accounts can open the app (the roster read every page makes). Allocated by the MMSA Architect.
10.30: the Read bar is one line again at 600-679px. Allocated by the MMSA Architect.
10.31: a QCR āyah opens in the Read view, with Back to QCR. Allocated by the MMSA Architect.
10.32: Keys Round 1: related hadith on the Āyah card, and the āyāt a hadith quotes. Allocated by the MMSA Architect.
10.33: bookmarks for children show who they were saved for; a unit choice in Bookmark this. Allocated by the MMSA Architect.
10.34: the Bookmarks page's + New bookmark files an Owner's folder by name for a child (Builder round #789). Allocated by the MMSA Architect.
10.35: a bookmark save keeps the Mushaf page; QCR + Add āyah follows the Al-Fātiḥah count (issue #786). Allocated by the MMSA Architect.
10.36: the Mushaf page reference shows from the first page, so a bookmark save no longer grows the Read bar (Builder round #792). Allocated by the MMSA Architect.
10.37: the Read bar stays one row with the Meaning switches on a phone (Builder round #794). Allocated by the MMSA Architect.
10.38: bookmarks for several people at once keep their folder, and tapping an existing bookmark asks before removing it (Builder round #797, PCF J22). Allocated by the MMSA Architect.
10.39: Word card: the stem box always has a meaning and the wrong dictionary meanings are gone; Approach 1's self-learning line, with links in Approach guides (PCF J23, J20). Allocated by the MMSA Architect.
10.40: a dragged landing wheel no longer hides Wheel / Legend / Unit on a phone (PCF J24). Allocated by the MMSA Architect.
10.41: the Word card's level totals as one sentence each, layout B (PCF J23). Allocated by the MMSA Architect.
10.42: the top of the Word card in layout B (PCF J23). Allocated by the MMSA Architect.
10.43: J23 mark choice B: ask before changing the other mark. Allocated by the MMSA Architect.
10.44: J26 Before Al-Fatihah band. Allocated by the MMSA Architect.
10.45: Zab Z1: saving layer and Rules candidate. Allocated by the MMSA Architect.
10.46: Zab Z2: the bar and plain pockets (gated). Allocated by the MMSA Architect.
10.47: Zab Z3: tasks and links (gated). Allocated by the MMSA Architect.
10.48: Zab Z4: ideas and shopping (gated). Allocated by the MMSA Architect.
10.49: Zab Z5: to Note (gated). Allocated by the MMSA Architect.
10.50: Zab Z6: pockets inside pockets (gated). Allocated by the MMSA Architect.
10.51: Audit: Qur'an face in Bangla and on word chips. Allocated by the MMSA Architect.
10.52: Keys K2: saving layer and Rules candidate. Allocated by the MMSA Architect.
10.53: Audit part 1, fixes 3-9 (J29). Allocated by the MMSA Architect.
10.54: Audit part 2 (J29). Allocated by the MMSA Architect.
10.55: Zab switched on (J25). Allocated by the MMSA Architect.
10.56: Arabic boxes in Meanings of this word (J23). Allocated by the MMSA Architect.
10.57: audit part 3, 40px touch targets on the admin and study pages (PCF J29). Allocated by the MMSA Architect.
10.58: audit part 4, room for the Zab button on phones, 40px menu links (PCF J29). Allocated by the MMSA Architect.
10.59: the Zab button moves into the Wheel / Legend / Unit row on a phone (PCF J25). Allocated by the MMSA Architect.
10.60: audit part 5, finger-sized controls on the remaining pages (PCF J29). Allocated by the MMSA Architect.
10.61: Know Your Status shows Before Al-Fatihah under each Approach (PCF J26). Allocated by the MMSA Architect.
10.62: audit part 6, finger-sized buttons on the Quran page (PCF J29). Allocated by the MMSA Architect.
10.63: the Back to Know Your Status pill no longer covers the Approach tab (PCF J29). Allocated by the MMSA Architect.
10.64: finger-sized controls in QCR collections and on the Trash page (J29 audit part 8, PR #859). Allocated by the MMSA Architect.
10.65: the QCR āyah-number badge shows the whole reference (J29 audit part 9, PR #861). Allocated by the MMSA Architect.
10.66: the wheel pill sits inside the centre circle again on a small phone (J29 item 16). Allocated by the MMSA Architect.
10.67: wheel labels no longer cut at the wheel's edge (J29 audit part 10, round #863). Allocated by the MMSA Architect.
10.68: the Read view's ⋯ tools panel stays on a small phone's screen (J29 audit part 11, PR #867). Allocated by the MMSA Architect.
11.00: the app is now QuranRevival: General Study, Nature-Life, Life Skill and Health hidden, not deleted (J30, QR Stage 1; opens the v11 line). Allocated by the MMSA Architect.
11.01: the Āyah card fits a phone's screen; the Word card opens below the nav row (J29 audit part 12, round #870). Allocated by the MMSA Architect.
11.02: audit part 13: the 👥 list and the Approach card's tabs stay on a phone's screen (PCF J29, round #872). Allocated by the MMSA Architect.
11.03: the Monitor's week label names its days plainly, on the right day everywhere (Architect, from audit part 13). Allocated by the MMSA Architect.
11.04: audit part 14: Explore works end to end; its window clears the bottom bar (PCF J29, round #875). Allocated by the MMSA Architect.
11.05: Legacy App - v10: the v10.68 release archived at /legacy-v10/ (PCF MMSA J32). Allocated by the MMSA Architect.
11.06: audit part 16: Hadith and Dua work end to end; a long narration opens at its top; Back to Dua stays on screen (PCF J29, round #881). Allocated by the MMSA Architect.
11.07: Explore Word by Word scrolls itself, so Study this Surah is never under the bottom bar (QR J02 S1). Allocated by the MMSA Architect.
11.08: audit part 18: getting started, Deen Study and Arabic work end to end; finger-sized controls; topic status in Bangla (PCF J29, round #886). Allocated by the MMSA Architect.
11.09: audit part 19: Notes and Mapping My Journey (first half) work end to end; a folder's menu clears the Zab bar (PCF J29, round #888). Allocated by the MMSA Architect.
11.10: OpenITI credited on the About page and under the Ayah card's related hadith (PCA, QR J02 S1c). Allocated by the MMSA Architect.
11.11: Asma: Name 112 Al-Maalik shows its own Arabic, not Al-Maleek's (PCA must-fix). Allocated by the MMSA Architect.
11.12: the Read bar's way back shares a line on a small phone; journey-s9 and journey-folder-menus green (round #891). Allocated by the MMSA Architect.
11.13: audit part 20: Favourites, Archived, Trash and the Evernote import work; no dead ⋯ on the Read bar (round #894). Allocated by the MMSA Architect.
11.14: the bookmark dialog can bookmark a range of ayat (PCA J76, for QR J03). Allocated by the MMSA Architect.
11.15: audit part 21: every Notes feature checked; pop-up windows clear the nav row and bottom bars; My Notes history; the MSA name (round #897). Allocated by the MMSA Architect.
11.16: audit part 22: loading speed measured; Hadith collections draws without waiting for sign-in code (round #900). Allocated by the MMSA Architect.
11.17: audit part 23: Bookmarks and Zab work end to end; New bookmark's Unit picker no longer throws (round #902). Allocated by the MMSA Architect.
11.18: audit part 25: the Continue strip keeps the way back; hidden modules no longer use up its five places (round #907). Allocated by the MMSA Architect.
11.19: audit part 26: Topic study works end to end; 40px sheet tabs; Breakdown note in Bangla (round #909). Allocated by the MMSA Architect.
11.20: audit part 27: the smallest phone with real-length names (Notes, Journey, Bookmarks, Zab) (round #913). Allocated by the MMSA Architect.
11.21: audit part 28: Note windows, Bookmark menu and dialog, Zab → Note on the smallest phone; J33 bigger Word card percentage (QR J04) (round #915). Allocated by the MMSA Architect.
11.22: audit part 29: small-phone pass finished (Note window menu, bookmark dialog on a short phone, menus part-way down) (round #918). Allocated by the MMSA Architect.
11.23: audit part 30: tablets with real-length content; Note window titles wrap in every window (round #920). Allocated by the MMSA Architect.
11.24: audit part 31: screen-reader names in Bangla and English; Dua cards on tablets (round #922). Allocated by the MMSA Architect.
11.25: audit part 32: Tab stays inside dialogs; focus returns on close (round #925). Allocated by the MMSA Architect.
11.26: audit part 33: Tab clears the Zab bar and corner; keyboard focus checked (round #928). Allocated by the MMSA Architect.
11.27: audit part 34: wider text spacing fits a 320px screen; Hadith Arabic marked lang=ar (PCF MSA J29). Allocated by the MMSA Architect.
11.28: the main page renamed Madrasah Study App (MSA) (PCF MSA J36). Allocated by the MMSA Architect.
11.29: a focused button at the edge of the People and Catalogue tables comes fully into view at 320px (PCF MSA J29 j29p33). Allocated by the MMSA Architect.
11.30: letter writing practice in the writing window (PCF MSA J35 = QR J12). Allocated by the MMSA Architect.
11.31: Blank lines example like Trace over, light or dark (J34). Allocated by the MMSA Architect.
11.32: every page tab reads MSA (J36). Allocated by the MMSA Architect.
11.33: audit part 36 colour contrast (J29). Allocated by the MMSA Architect.
11.34: audit part 37 contrast in opened windows (J29). Allocated by the MMSA Architect.
11.35: the 📜 Mushaf button on the Read bar (J37). Allocated by the MMSA Architect.
11.36: audit part 38 landscape, zoom, reduced motion (J29). Allocated by the MMSA Architect.
11.37: audit part 39 opened windows on short screens (J29). Allocated by the MMSA Architect.
11.39: QR built from the MSA source, the switch (PCA J110 step 5). Allocated by the MMSA Architect.
12.01: the Word card's five levels (WbW, Root, Family, Taṣrīf, Depth), PCF MSA J38+J39; opens the v12 line (v12.00 unused; v11 archived as legacy-v11). Allocated by the MMSA Architect.
12.02: Bookmark for the whole family, and a choice of unit also on Single Ayah (PCF MSA J42). Allocated by the MMSA Architect.
12.03: Learn next: the Qur'an's words in order of how often they occur (PCF MSA J40). Allocated by the MMSA Architect.
12.04: Word card polish: bigger word-by-word text, the ⓘ Legend balloon, Family buttons like the main ones (PCF MSA J43). Allocated by the MMSA Architect.
12.05: Taṣrīf for nouns, the Mastery Wheel big on a PC, Family's meanings side by side, Taṣrīf's tense toggle, Learn next steps (PCF MSA J41 J44 J45 J46 J47). Allocated by the MMSA Architect.
12.06: Before Al-Fātiḥah reads right to left (PCF MSA J49). Allocated by the MMSA Architect.
12.07: Know Your Status and Explore, bigger on a PC (PCF MSA J50 J51). Allocated by the MMSA Architect.
12.08: the Qur'an Vocabulary module, round 1 (PCF MSA J48). Allocated by the MMSA Architect.
12.09: Āyah posters, the madda sign, the word marked and the middle view, Learn next to 95%, ten questions (PCF MSA J52 J53 J54 J55 J56). Allocated by the MMSA Architect.
12.10: the Vocabulary review schedule kept in the account (PCF MSA J48 round 2). Allocated by the MMSA Architect.
12.11: Word card: Go to its āyah (PCF MSA J57). Allocated by the MMSA Architect.
12.12: Word card: the Legend is a small ⓘ in the top bar (PCF MSA J59). Allocated by the MMSA Architect.
12.13: Bangla transliteration everywhere and the one-line poster menu (PCF MSA J58). Allocated by the MMSA Architect.
12.14: Word card Family rows and plates, WbW always coloured; Taṣrīf Arabic at 90%; QCR Level (PCF MSA J60 J61 J62). Allocated by the MMSA Architect.
12.15: QR's offline lists carry the Bangla transliteration module. Allocated by the MMSA Architect.
12.16: MSA J61 part 2a, J63, J65, J66, J68 parts 1-3. Allocated by the MMSA Architect.
12.17: MSA J67, J66 part 2, J61 part 2b. Allocated by the MMSA Architect.
12.18: MSA J68 part 4. Allocated by the MMSA Architect.
12.19: MSA J69, J70. Allocated by the MMSA Architect.
12.20: J71 J72 J73 (Notes from the Āyah card; pop-ups one size, every edge, ← Back; Vocabulary buttons). Allocated by the MMSA Architect.
12.21: J74 J75 (menu pages as windows; Meaning flow one row on a phone). Allocated by the MMSA Architect.
12.22: MSA J48 round 3 (Vocabulary Wheel). Allocated by the MMSA Architect.
12.23: MSA J72 sweep part 2 (Track window, Asma posters at the home size). Allocated by the MMSA Architect.
12.24: the Word card reads its word's own surah (audit-part15's error). Allocated by the MMSA Architect.
12.25: the Āyah card's tabs, the Note buttons, a minimise button on every pop-up, Hadith's notice. Allocated by the MMSA Architect.
12.26: Every Note opens in the Mapping My Journey window; Learn next, Bookmark way back, Mushaf page buttons. Allocated by the MMSA Architect.
12.27: The Mapping My Journey window opened on a Note is the note window; tidy formatting rows. Allocated by the MMSA Architect.
12.28: audit part 41: no Zab inside embedded windows; lazily loaded files kept offline. Allocated by the MMSA Architect.
12.29: Language first in Home (MSA and QR); audit part 42; A± sliders below their tile. Allocated by the MMSA Architect.
12.30: audit part 43: the tool and admin pages. Allocated by the MMSA Architect.
12.31: audit part 44: QR as a student; Language for a signed-out reader. Allocated by the MMSA Architect.
12.32: QR Lead J84: Mushaf ‹ › one page, whole pages, one Read. Allocated by the MMSA Architect.
12.33: audit part 45: Bookmark menu fills on four shared pages; three student fixes. Allocated by the MMSA Architect.
12.34: QR language switch in place; Word card way back in its top row; audit part 46. Allocated by the MMSA Architect.
12.35: sign-in helper pages on both sites (switch off); a tap-size detector fix. Allocated by the MMSA Architect.
12.36: audit part 47 (shared parts follow QR's language switch) and the QR Lead's J87. Allocated by the MMSA Architect.
12.37: audit 47's QR findings (Āyah card, Notes pane label, Bookmark popover) and relabelReadNotePane. Allocated by the MMSA Architect.
12.38: audit part 48 part 2 (Zab bar and worker install wait for the page). Allocated by the MMSA Architect.
12.39: audit part 50 part 1 (QR modulepreload). Allocated by the MMSA Architect.
12.40: the QR Lead's surah warm + page icon (#1081). Allocated by the MMSA Architect.
12.41: audit part 51 (My Notes and Mapping My Journey load speed). Allocated by the MMSA Architect.
12.42: the QR Lead's comment strip in QR's build (#1085). Allocated by the MMSA Architect.
12.43: audit part 52 (Journey and tool pages start-up reads together). Allocated by the MMSA Architect.
12.44: audit part 53, worker refreshes wait for a quiet page. Allocated by the MMSA Architect.
12.45: QR's own address opens offline (QR Lead round 9). Allocated by the MMSA Architect.
12.46: audit part 54, study modules and teaching pages by the User Manual. Allocated by the MMSA Architect.
12.47: tablet Read bar: Study menu, whole surah name (QR Lead round 10). Allocated by the MMSA Architect.
12.48: audit part 56, getting started and Bookmarks by the User Manual. Allocated by the MMSA Architect.
12.49: audit part 57, Records, Monitor and Homework by the User Manual. Allocated by the MMSA Architect.
12.50: audit part 60: Notes pages; history rows in words. Allocated by the MMSA Architect.
12.51: audit part 62: Classes / Course Offers note for non-admins. Allocated by the MMSA Architect.
12.52: audit part 64: a way back on accept-invite and onboarding. Allocated by the MMSA Architect.
12.53: audit part 65: Catalogue / Curriculum names keyed by language; refusals in words. Allocated by the MMSA Architect.
12.54: audit part 67: menu bar and report tables under text spacing and zoom. Allocated by the MMSA Architect.
12.55: audit parts 1 and 10: Āyah card heading and wheel number labels whole again. Allocated by the MMSA Architect.
12.56: audit parts 73-77: the Zab bar no longer moves the bottom bar on a computer. Allocated by the MMSA Architect.
12.57: the sign-up page way back (audit part 84). Allocated by the MMSA Architect.
12.58: the Mushaf tap and the Word card rows at 320 (audit parts 78-80). Allocated by the MMSA Architect.
12.59: the shared pages measured with real-length names (audit parts 85-86). Allocated by the MMSA Architect.
12.60: the account card name and roles, and the topic bookmark choice (audit part 87). Allocated by the MMSA Architect.
12.61: Bangla audio plays each āyah as its own exact clip (J95). Allocated by the MMSA Architect.
12.62: Bangla audio where the timing is not checked: the Owner's tick E (J95). Allocated by the MMSA Architect.
12.63: the Qur'an landing works from a keyboard (audit part 88). Allocated by the MMSA Architect.
12.64: Hadith: 👥 opens on a HadeethEnc hadith; Esc closes the Home menu on Hadith Collections (audit parts 88-89). Allocated by the MMSA Architect.
12.65: Dawah, Notes and Mapping My Journey load DOMPurify with defer (audit part 91). Allocated by the MMSA Architect.
12.66: shorter Bangla for Confirm anyway and Copy link (audit part 92). Allocated by the MMSA Architect.
12.67: Taglines table headers at 13 px; phone-table reach suite (audit part 93). Allocated by the MMSA Architect.
12.68: phone ← Back is the arrow alone, one row with the Read tools; Range in MSA's Bookmark this; Back returns to the same place (J98, audit part 95). Allocated by the MMSA Architect.
12.69: ← Back reachable over the Notes pane after Bookmarks → Open (audit part 95). Allocated by the MMSA Architect.
12.70: one 📖 switch Āyah → Meaning → Mushaf; the three study buttons in the ⋯ on a phone (J99). Allocated by the MMSA Architect.
12.71: a refused resume write no longer stops a Deen/Arabic topic opening (audit part 96, I15). Allocated by the MMSA Architect.
12.72: the Zab button fix on Onboarding and Accept invite (audit part 97). Allocated by the MMSA Architect.
12.73: Know Your Status: the chosen Approach's own wheel; the unit rows under one top-bar button (J100). Allocated by the MMSA Architect.
12.74: Word Card top: one meaning beside the Arabic; slim transliteration bar with a Forms card (J101). Allocated by the MMSA Architect.
12.75: Import notes: a refused import says Not saved, never Done (audit part 98, J29). Allocated by the MMSA Architect.
12.76: Word Card on a tablet: only the Arabic on the top bar; the meaning on the bar below (J101 follow-up). Allocated by the MMSA Architect.
12.77: Note pane: a refused Rename says Not saved (audit part 99, J29). Allocated by the MMSA Architect.
12.78: the note pane's tag, link and version saves say Not saved (audit part 100). Allocated by the MMSA Architect.
12.79: Hadith: a refused bookmark or Studied save on a HadeethEnc card says Not saved (audit part 101). Allocated by the MMSA Architect.
12.80: topic open: a refused 'where was I' save says plain translated words (audit part 102). Allocated by the MMSA Architect.
12.81: topic names keep their width beside a long gloss (Hadith, Deen, Arabic); catalogue seed Rasulullah ﷺ. Allocated by the MMSA Architect.
12.82: Rasulullah Sallallahu A'laihi Wa Sallam in the English catalogue (the Owner's rule); bn.js dead duplicate keys removed. Allocated by the MMSA Architect.
12.83: Word Card Root tab: the root's meaning and how it grows in one larger, elegant panel (J102). Allocated by the MMSA Architect.
12.84: Bookmark menu: a refused save says plain translated words (audit part 103). Allocated by the MMSA Architect.
12.85: HadeethEnc cards show their proven book, standard number and chapter (Hadith J103 Rounds 1-4 part 1). Allocated by the MMSA Architect.
12.86: Hadith: a failed load of the book numbers says so in plain words (J103). Allocated by the MMSA Architect.
12.87: Note pane and import services: a refused save says plain translated words (audit part 104). Allocated by the MMSA Architect.
12.88: Hadith: 27 joined passages cited by their first hadith, and a red source-rights check fixed (J103 Round 4 part 2). Allocated by the MMSA Architect.
12.89: Hadith Study: its own menu bar and Hadith Books in three panes; the Dua tab's code moved into its own file (J106 round 1). Allocated by the MMSA Architect.
12.90: the Hadith reader's book opening named in words (J106 finding). Allocated by the MMSA Architect.
12.91: topic pages' breadcrumb never shows a raw subject id (audit part 106). Allocated by the MMSA Architect.
12.92: the Hadith reader's book-opening text readable in the night look. Allocated by the MMSA Architect.
12.93: Health and LDOG pages' breadcrumb never shows a raw subject id (audit part 107). Allocated by the MMSA Architect.
12.94: Records names its chunk in words; raw-id sweep of every shared page in Bangla (audit part 108). Allocated by the MMSA Architect.
12.95: Records and Monitor name a topic instead of printing its id (audit part 109). Allocated by the MMSA Architect.
12.96: typed and tenant-authored text escaped on Records, Monitor and eight more shared pages (audit part 110, security). Allocated by the MMSA Architect.
12.97: SECURITY: names escaped on every page (audit part 111). Allocated by the MMSA Architect.
12.98: SECURITY: Resource text escaped, typed links only open if web or mail (audit part 112). Allocated by the MMSA Architect.
12.99: SECURITY: names inside attributes escaped (audit part 113). Allocated by the MMSA Architect.
12.100: the Read contents search takes an ayah (J107). Allocated by the MMSA Architect.
12.101: way-back: Open the app and Journey map back leave a way back (audit part 114). Allocated by the MMSA Architect.
12.102: way-back: Bookmarks' Back keeps your place on a phone in Bangla (audit part 115). Allocated by the MMSA Architect.
12.103: table buttons fully in view with the Tab key on a small phone (audit part 116). Allocated by the MMSA Architect.
12.104: the way back shares a row: Read bar at 320 and 360, Word card header at 360 (QR Lead). Allocated by the MMSA Architect.
12.105: Bookmarks opens faster with hundreds of bookmarks (audit part 119). Allocated by the MMSA Architect.
12.106: during a recitation the Play button stays Pause between ayat, and a tap there pauses (QR Lead). Allocated by the MMSA Architect.
12.107: Monitor opens faster for a teacher with a real class (audit part 120). Allocated by the MMSA Architect.
12.108: the QR Lead's Mushaf page that stays at its end. Allocated by the MMSA Architect.
12.109: audit part 122 (Mapping My Journey starts its parts at once). Allocated by the MMSA Architect.
12.110: the QR Lead's Mushaf turn into another surah with no other page on the way. Allocated by the MMSA Architect.
12.111: the regression sweep fixes (Catalogue Add subject on a phone). Allocated by the MMSA Architect.
12.112: audit part 123 (the way back from Mapping My Journey). Allocated by the MMSA Architect.
12.113: the QR Lead's wheel tap without a blue block. Allocated by the MMSA Architect.
12.114: offline saves say Saved on this device (audit part 124). Allocated by the MMSA Architect.
12.115: a page that cannot load says so, with Try again (audit part 125). Allocated by the MMSA Architect.
12.116: long folder names readable in Bookmarks pickers (audit part 126). Allocated by the MMSA Architect.
12.117: Ayah card NaN guard, poster prev/next and Back to its card (QR Lead). Allocated by the MMSA Architect.
12.118: a failed read says could not be loaded (audit part 128). Allocated by the MMSA Architect.
12.119: Monitor CSV BOM and A4 print (audit part 129). Allocated by the MMSA Architect.
12.120: Hadith Books, Dua and the Encyclopedia open with no internet after one visit; a Dua that cannot load says so in plain words with Try again (audit part 130). Allocated by the MMSA Architect.
12.121: A Hadith book or the Encyclopedia that cannot open offline says so in plain words with Try again (audit part 130 F1/F3/F5, Hadith Lead). Allocated by the MMSA Architect.
12.122: On the Qur'an Study landing the way back has a row of its own above the tabs (audit part 127, QR Lead). Allocated by the MMSA Architect.
12.123: The Qur'an Study landing works with the phone's text made larger (audit part 131 findings 3-4, QR Lead). Allocated by the MMSA Architect.
12.124: The shared pages work with the phone's text made larger (audit part 132). Allocated by the MMSA Architect.
12.125: the Zab bar with larger text (audit part 133). Allocated by the MMSA Architect.
12.126: the Dua Study page (Dua round R1). Allocated by the MMSA Architect.
12.127: the Qur'an page follows the larger Zab bar (QR Lead). Allocated by the MMSA Architect.
12.128: Dua rounds R2-R4 (card menu and pop-ups, banners, poster and copy/share, plain save failures, Dua bookmarks open the Dua page). Allocated by the MMSA Architect.
12.129: the Taglines page with larger text (audit part 134). Allocated by the MMSA Architect.
12.130: Hadith Study fits a phone with long names (audit part 136 fixes, Hadith Lead). Allocated by the MMSA Architect.
12.131: audit part 137 (tick-box tap targets). Allocated by the MMSA Architect.
12.132: the Dua Lead's audit part 138 fixes and D05 A1. Allocated by the MMSA Architect.
12.133: audit part 139 (person picker fit). Allocated by the MMSA Architect.
12.134: the Dua Lead's Dua Study picker fix (part 138 A1). Allocated by the MMSA Architect.
12.135: the parts 67-83 regression sweep fixes. Allocated by the MMSA Architect.
12.136: the Hadith Lead's J97 chapter line and Bangla language names. Allocated by the MMSA Architect.
12.137: the QR Lead's Study options head at large text. Allocated by the MMSA Architect.
12.138: the Escape fixes from audit part 141 and the Read view at large text. Allocated by the MMSA Architect.
12.139: Quran Study: the A± text-size controls stay on screen at large text. Allocated by the MMSA Architect.
13.01: J108: one Note from every Note button (v13 begins). Allocated by the MMSA Architect.
13.02: Quran Study: Listening and the Mushaf full screen at large text (QR Lead audits 4 and 5). Allocated by the MMSA Architect.
13.03: audit part 142 fixes: the My account card and New bookmark keyboard focus. Allocated by the MMSA Architect.
13.04: Quran Study: the Word card's Taṣrīf table at large text, and three contrast fixes on the landing (QR Lead audits 6 and 7). Allocated by the MMSA Architect.
13.05: Quran Study: the A± text-size sliders open below the top bar on QR (QR Lead). Allocated by the MMSA Architect.
13.06: Quran Study: the Word card's level tabs at large text (QR Lead). Allocated by the MMSA Architect.
13.07: the v13 Note window keyboard fixes (audit part 143). Allocated by the MMSA Architect.
13.08: every show/hide as an ON/OFF switch (J109). Allocated by the MMSA Architect.
13.09: the Note page at large text (audit part 144). Allocated by the MMSA Architect.
13.10: the v13 Note's sheets at large text (audit part 145 fixes). Allocated by the MMSA Architect.
13.11: a Qur'an word never splits in Tasrif (QR Lead audit 6b). Allocated by the MMSA Architect.
13.12: Explore at large text (QR Lead audit 8). Allocated by the MMSA Architect.
13.13: the phone 🧰 corner off Mapping My Journey; QR Lead audits 9 and 10. Allocated by the MMSA Architect.
13.14: the night look on Hadith/Dua/Collections (audit 146) and the Word card's 🧰 (QR audit 11). Allocated by the MMSA Architect.
13.15: QR Lead 3c (Āyah card 🔖 every unit) and QR's title at 320px. Allocated by the MMSA Architect.
13.16: night journey-map page menu. Allocated by the MMSA Architect.
13.17: night note-window menu. Allocated by the MMSA Architect.
13.18: note window at large text. Allocated by the MMSA Architect.
13.19: Details switch in the note window. Allocated by the MMSA Architect.
13.20: Open full page leaves a way back (audit part 153). Allocated by the MMSA Architect.
13.21: The ⋯ menus work from the keyboard (audit part 154). Allocated by the MMSA Architect.
13.22: Reading View (J110), ways back, keyboard fixes. Allocated by the MMSA Architect.
13.23: a new Dual Name is not asked to be filed under Dual (the Owner's 2 Nov Asma bug); the quick-Notes check fixed; the Hadith Subjects rule in firestore.rules, not deployed. Allocated by the MMSA Architect.
13.24: Google sign-in works on Brave, Safari and Firefox (J88 part 2: the helper pages on the app's own sites). Allocated by the MMSA Architect.
13.25: Hadith Add to subject + Asma File-under at large text. Allocated by the MMSA Architect.
13.26: Quran Study ⋮ Take Note. Allocated by the MMSA Architect.
13.27: Quran Study ⋮ Note & more after a new Note. Allocated by the MMSA Architect.
13.28: J112 before R1: Siyagah sign-in and Map hook, switched off. Allocated by the MMSA Architect.
13.29: J88 fix: Sign in with Google's return address without the slash. Allocated by the MMSA Architect.
13.30: Dua D26+D25, J03 K3 Read next, J05 intention reminder, J03 K1A Hadith Word Card. Allocated by the MMSA Architect.
13.31: Read next on QR's Āyah card and Word card (J03 K3), Back to the hadith on the Word card, the one-line intention card above a Mushaf page (J05). Allocated by the MMSA Architect.
13.32: the three marks Difficult / Need practice / Done on the Āyah card, Word card, Marks wheel and the HadeethEnc card, and the teacher's view on Monitor (J03 K2 + K1 Part B + K4), after the Owner published the Keys Rules. Allocated by the MMSA Architect.
13.33: Monitor's Show on wheel opens that student's Marks wheel, read-only, with Back (J03 fix, QR Lead #1474); the intention-card check compares with the line-height (#1472, test only). Allocated by the MMSA Architect.
13.34: K3b Study Next, J112 R1, J05 question card, the student wheel's head row. Allocated by the MMSA Architect.
13.35: J112 R2a: change Siyagah folders from the Map. Allocated by the MMSA Architect.
13.36: J112 R2b: change Siyagah notes from the Map. Allocated by the MMSA Architect.
13.37: Page picker: only the chosen sūrah's pages. Allocated by the MMSA Architect.
13.38: J113: āyah number and ⋮ on the title row. Allocated by the MMSA Architect.
13.39: J114: one Show button to 900px; prev/next āyah in every view. Allocated by the MMSA Architect.
13.40: the screensaver never comes over a Note being written. Allocated by the MMSA Architect.
13.41: J114 option B: one ⋮ sheet beside the āyah. Allocated by the MMSA Architect.
13.42: J114 follow-up: the ⋮ sheet at large text and in Bangla. Allocated by the MMSA Architect.
13.43: Dua J104 D23 (Dua Study Home/Menu, Dua Card top bar). Allocated by the MMSA Architect.
13.44: QR J114 n114b (whole-unit bookmark, latest Note, New Note). Allocated by the MMSA Architect.
13.45: MSA J112 D2 (Primary, MSA-Siyagah sync) + Dua block in Notes. Allocated by the MMSA Architect.
13.46: Dua J104 D23 (Full text, movable Dua Card window). Allocated by the MMSA Architect.
13.47: the dua 📝 new-Note entry, Siyagah refusal cases and the dua grammar credit. Allocated by the MMSA Architect.
13.48: the Dua Word Card levels, the dua word pop-up and the Menu order. Allocated by the MMSA Architect.
13.49: the keyboard ring in the night look (MSA J117). Allocated by the MMSA Architect.
13.50: the four ruling questions on Approach 24 (QR J116). Allocated by the MMSA Architect.
13.51: Hadith Study card colours and the translation-terms fold. Allocated by the MMSA Architect.
13.52: ONE ⋮ menu (QR J114), the Hadith Text-pane terms fold, Dua J104 r13a. Allocated by the MMSA Architect.
13.53: Bangla words (QR J119) and the Tābiʿūn Approach tap (QR J115 r1). Allocated by the MMSA Architect.
13.54: the Eras tab and Scholars label shift (QR J115 r2) with the QR nits. Allocated by the MMSA Architect.
13.55: the Tafsīr books grouped by century (QR J115 Slice B). Allocated by the MMSA Architect.
13.56: the Eras names linked to the Scholars Database (QR J115 follow-up). Allocated by the MMSA Architect.
13.57: Qur'anic duas play and the hadith translation on the Dua poster (Dua J104 r14a). Allocated by the MMSA Architect.
13.58: the draft Hisn meanings and the r14a follow-ups (Dua J104 r14b). Allocated by the MMSA Architect.
13.59: the Dua saving writers (R6) and Wiktionary suggested meanings (Dua J104). Allocated by the MMSA Architect.
13.60: Family across duas and the Hisn/Qur'anic dua keys (Dua J104 tick 18 B, lines 23-24). Allocated by the MMSA Architect.
13.61: the Legacy App links under one button, with v12 (the Owner, 9 Nov). Allocated by the MMSA Architect.
13.62: Install MSA and Get ready for offline (J120 O1+O2). Allocated by the MMSA Architect.
14.01: the ONE Ayah View with Read on, plus the Mushaf (the Owner's Demo 1, J110), and v13 kept as legacy-v13. Allocated by the MMSA Architect.
14.02: the Owner's al-Wāqiʿah recording as a reciter (MSA · QR J121, #1566). Allocated by the MMSA Architect.
14.03: four Quran Study fixes: Word card marks row (J128), intention strip wraps (J124), level titles (J126), Last read (J123). Allocated by the MMSA Architect.
14.04: Word Card ☰ menu (J125) and the Āyah card bar: no –, ← beside ×, 📝 Note beside 📖 (J131). Allocated by the MMSA Architect.
14.05: Word Card marks Difficult · Learn · Learned, Learn next level switch, Bangla switch OFF per new word (MSA · QR J135, J133, J134). Allocated by the MMSA Architect.
14.06: a saved whole-list Bangla switch in the Bangla list panel (MSA · QR J134 follow-up); Study Next boxes redraw on a language switch (J130 d). Allocated by the MMSA Architect.
14.07: the new Note's folder chip at finger size (MSA · QR J130 a follow-up). Allocated by the MMSA Architect.
14.08: Get ready for offline keeps every Hadith and Dua book (J120 2 D). Allocated by the MMSA Architect.
14.09: Quran Study one Read bar, Study in the ⋮ (MSA · QR J132). Allocated by the MMSA Architect.
14.10: Mark the Word, five marks on the Word card (MSA · QR J136). Allocated by the MMSA Architect.
14.11: Practising words get a light violet tint (QR Lead). Allocated by the MMSA Architect.
14.12: Notes offline: kept on the device, saved when online (J120 O3). Allocated by the MMSA Architect.
14.13: Read view ⋮ sheet room and Study picker widths. Allocated by the MMSA Architect.
14.14: Notes offline part 2 (PCF MSA J120 O3b). Allocated by the MMSA Architect.
14.15: Your own records ready offline (PCF MSA J120 O4). Allocated by the MMSA Architect.
14.16: One calm Offline line (PCF MSA J120 O5). Allocated by the MMSA Architect.
14.17: Recitation and posters say they need the internet (PCF MSA J120 O5, QR part). Allocated by the MMSA Architect.
14.18: The Asma poster says it needs the internet (PCF MSA J120 O5, QR part 2). Allocated by the MMSA Architect.
14.19: Recitation saved for offline per sūrah (PCF MSA J120 O6). Allocated by the MMSA Architect.
14.20: Ayah stripe round 1 + J136 effort Rules on. Allocated by the MMSA Architect.
14.21: Word Card nav together, Verb Form line, freeze fix. Allocated by the MMSA Architect.
14.22: Read bar: one bookmark, WbW/Root/Derivatives, quick search. Allocated by the MMSA Architect.
14.23: Ayah stripe round 2, Know Your Status switch, Bangla Words v2 data. Allocated by the MMSA Architect.
14.24: Hadith Original book page (scan pop-up), five books, Dua cards. Allocated by the MMSA Architect.
14.25: Hadith printed page on Shamela: Muwatta, al-Adab al-Mufrad. Allocated by the MMSA Architect.
14.26: the Printed page view, the QR debt round and Riyad al-Salihin's printed page. Allocated by the MMSA Architect.
14.27: keeping printed Mushaf pages in the app. Allocated by the MMSA Architect.
14.28: gold title lines, four Hadith printed-page books and Bukhari My index. Allocated by the MMSA Architect.
14.29: Little Difficult, Read on word tap and bookmarks, printed pages as a PDF, Arabic twice its size. Allocated by the MMSA Architect.
14.30: the Āyah card's one row and one ⋮ menu (#1674). Allocated by the MMSA Architect.
14.31: the grammar name on one line and Read on two lines (#1678, #1682), the Dua group tree (#1680). Allocated by the MMSA Architect.
14.32: the Dua card Menu's five tabs (#1684) and the Dua groups screen pieces (#1686). Allocated by the MMSA Architect.
14.33: the Owner's 13 Nov Word Card asks and the Notes pane unit picker (#1689), Dua groups step 4 (#1688). Allocated by the MMSA Architect.
14.34: the Hadith 👥 list readable in the night look (#1693). Allocated by the MMSA Architect.
14.35: Dua groups: Admin's groups / My groups pop-up, with the published Rules (#1695, #1696, #1698). Allocated by the MMSA Architect.
14.36: Word Card words and Bangla kinds, Difficulty Level, Hadith Topics tab off, Learning Stories (#1699, #1701, #1702, #1703). Allocated by the MMSA Architect.
14.37: Dua chapters on the Dua page (#1705). Allocated by the MMSA Architect.
14.38: Hadith Study's one menu bar (J106 S1, #1709). Allocated by the MMSA Architect.
14.39: Dua groups in the Dua groups menu, titles, Add a new Dua (#1712). Allocated by the MMSA Architect.
14.40: Hadith Study's four Subjects with Continue chips at the top (J106 S2, #1713). Allocated by the MMSA Architect.
14.41: Qur'anic duas in Dua groups, drag order (#1718). Allocated by the MMSA Architect.
14.42: editable Hadith Subjects (#1720). Allocated by the MMSA Architect.
15.00: the one wheel bar (#1724) and legacy-v14/. Allocated by the MMSA Architect.
15.01: the Hadith book and chapter names writer, switched off (#1726). Allocated by the MMSA Architect.
15.02: the Hadith book and chapter names switched on (Rules published). Allocated by the MMSA Architect.
15.03: the Read bar, Word Card marking and āyah stripe (#1732). Allocated by the MMSA Architect.
15.04: Learn next: Already known, six tick groups (#1735). Allocated by the MMSA Architect.
15.05: Hadith: Know Your Status (#1738, #1740). Allocated by the MMSA Architect.
15.06: offline reads calm, Taṣrīf Arabic 80%, Tafsīr era switches (J139) and Learn next steps leave out Already known words (J138 part 2). Allocated by the MMSA Architect.
15.07: the title goes home and the new version label (J141), bookmark captions, Read opens the Surah list, Mushaf bar Home and Location. Allocated by the MMSA Architect.
15.08: J140 pop-ups parts 1 and 2 (collapse to top left, full screen, drag and resize). Allocated by the MMSA Architect.
15.09: the Monitor's own-language note (QR Lead 47L, #1757). Allocated by the MMSA Architect.
15.10: J140 pop-ups part 3 + the Dua groups note (#1761, #1764). Allocated by the MMSA Architect.
15.11: Own-language lists behind an OFF gate (J143 B) + Soft Meadow level colours. Allocated by the MMSA Architect.
15.12: J140 pop-ups part 4 + Know Your Status keyboard ring. Allocated by the MMSA Architect.
15.13: J143 Bangla word lists saved in the account (gate ON) + Nasa'i pages tier C. Allocated by the MMSA Architect.
15.14: Hadith: Know Your Status Bangla words editable by owner/prime (#1777) + printed pages for 'Amal al-Yawm and al-Adhkar (#1778). Allocated by the MMSA Architect.
15.15: J140 part 5: – ⛶ ✕ on the remaining pop-ups (#1786) + PCA J117: QuranRevival installs as its own app. Allocated by the MMSA Architect.
15.16: PCA J118 rename to MMSA. Allocated by the MMSA Architect.
15.17: PCA J117 installs for Hadith, Dua, Health + one Install card. Allocated by the MMSA Architect.
15.18: MMSA icon + Hud once (#1794). Allocated by the MMSA Architect.
15.19: Learn next words left (#1798). Allocated by the MMSA Architect.
15.20: four QR Lead rounds (#1797 bookmark captions, #1799 Already-known categories, #1801 Play card, #1802 whole-Quran offline + MP3). Allocated by the MMSA Architect.
15.21: Play card Whole Unit note (#1804). Allocated by the MMSA Architect.
15.22: the Read bar tidy (#1807). Allocated by the MMSA Architect.
15.23: the Hadith Books one bar (#1808). Allocated by the MMSA Architect.
15.24: the Vocab List tidy (#1812). Allocated by the MMSA Architect.
15.25: the Bewley translation (#1814). Allocated by the MMSA Architect.
15.26: the Bewley follow-up (#1817). Allocated by the MMSA Architect.
15.27: the Arabic Resources button (#1819). Allocated by the MMSA Architect.
15.28: built-in bookmark folders and bookmarks (#1821). Allocated by the MMSA Architect.
15.29: Aʿūdhu and Basmalah blocks at every sūrah start, display half (#1823). Allocated by the MMSA Architect.
15.30: Aʿūdhu billāh and the reciter's Basmalah before every run that starts a sūrah, audio half (#1825). Allocated by the MMSA Architect.
15.31: invites can open in QuranRevival: QR holds the accept-invite page, the People page chooses the app (#1827). Allocated by the MMSA Architect.
15.32: Waqiah's four joined pairs get their own timing (#1829). Allocated by the MMSA Architect.
15.33: Choose a Unit panel in two rows (#1831). Allocated by the MMSA Architect.
15.34: Continue strip: one chip per other module (#1834). Allocated by the MMSA Architect.
15.35: Word Card Forms: All 10 form patterns (#1833). Allocated by the MMSA Architect.
15.36: Quran Study bar order, translation tiles, Waqiah label (#1837). Allocated by the MMSA Architect.
15.37: Back is the arrow alone; clean invite title (#1838). Allocated by the MMSA Architect.
15.38: Quran Study ayah menu tiles, Home buttons, card order (#1841). Allocated by the MMSA Architect.
15.39: Quran Study pin icon, no duplicate Show, Arabic reciters first (#1843). Allocated by the MMSA Architect.
15.40: Built-in bookmarks under Bookmark Set for You (#1846). Allocated by the MMSA Architect.
15.41: Quran Study unit-card nav and Approach asks for the unit (#1845). Allocated by the MMSA Architect.
15.42: Quran Study reciter order ▲▼ and Ayah 1 title bar (#1849). Allocated by the MMSA Architect.
15.43: Quran Study refresh restores the Read place (#1850). Allocated by the MMSA Architect.
15.44: Aʿūdhu pause shortened; Arabic reciter says the Basmalah (#1853). Allocated by the MMSA Architect.
15.45: Waqiah recording save for offline and download (#1854). Allocated by the MMSA Architect.
15.46: Approach on current unit. Allocated by the MMSA Architect.
15.47: Waqiah opening and Arabic first. Allocated by the MMSA Architect.
15.48: Bangla for Quran Study labels. Allocated by the MMSA Architect.
15.49: Owner 3 Dec asks. Allocated by the MMSA Architect.
15.50: Waqiah opening one unbroken play. Allocated by the MMSA Architect.
15.51: Approach Walk. Allocated by the MMSA Architect.
15.52: Waqiah highlight and scroll follow the sound. Allocated by the MMSA Architect.
15.53: Bar menu translations in every view. Allocated by the MMSA Architect.
15.54: 44 Bangla ayat corrected. Allocated by the MMSA Architect.
15.55: Aʿūdhu and Bismillah block cards. Allocated by the MMSA Architect.
15.56: Aʿūdhu Word card, root meaning fallback. Allocated by the MMSA Architect.
15.57: Learning tint, word-progress question placement. Allocated by the MMSA Architect.
15.58: five-levels check for window buttons. Allocated by the MMSA Architect.
15.59: Mastered word stage. Allocated by the MMSA Architect.
15.60: tappable Already-known chips. Allocated by the MMSA Architect.
15.61: Aʿūdhu words no longer cost extra reads. Allocated by the MMSA Architect.
15.62: text size sheet, Forms Arabic, QCR pop-up groups. Allocated by the MMSA Architect.
15.63: Two red checks fixed. Allocated by the MMSA Architect.
15.64: Attach list editable. Allocated by the MMSA Architect.
15.65: Approach walk choices. Allocated by the MMSA Architect.
15.66: QCR Level list editable. Allocated by the MMSA Architect.
15.67: Stumble phase 1 data. Allocated by the MMSA Architect.
15.68: Stumble phase 2 hidden page. Allocated by the MMSA Architect.
15.69: Stumble review switch admin-only. Allocated by the MMSA Architect.
16.01: v16 opens, legacy-v15 archived. Allocated by the MMSA Architect.
16.02: Stumble verb forms read from the Word Card. Allocated by the MMSA Architect.
16.03: Stumble Lists tab. Allocated by the MMSA Architect.
16.04: Word Card gated Stumble link. Allocated by the MMSA Architect.
16.05: Ayah Card gated Stumble link. Allocated by the MMSA Architect.
16.06: the Grammar approach walk's gated link to Stumble to Unlock (#1920). Allocated by the MMSA Architect.
16.07: the way back from Stumble to Unlock reopens the card (#1922). Allocated by the MMSA Architect.
16.08: the Hadith card's gated link to Stumble to Unlock (#1924). Allocated by the MMSA Architect.
16.09: the Qur'anic Dua card's gated link to Stumble to Unlock (#1925). Allocated by the MMSA Architect.
16.10: the Word Card's gated grammar link (#1927) and the Stumble list entries' links out (#1928). Allocated by the MMSA Architect.
16.11: Stumble to Unlock registered, lessons and lists live, account-save proposal, gate-proof tests (#1932, #1933, #1934). Allocated by the MMSA Architect.
16.12: Stumble to Unlock gate open: the links into its lessons show on the Ayah Card, Word Card, Grammar walk and Hadith card. Allocated by the MMSA Architect.
16.13: QuranRevival fixes: Aʿūdhu card, Bangla bookmark captions, offline list (#1936, #1938). Allocated by the MMSA Architect.
16.14: Approach 5 is Grammar in the built-in list. Allocated by the MMSA Architect.
16.15: draft English chapter names for 8 Hadith books (J106 n106k stage 1). Allocated by the MMSA Architect.
16.16: Al-Fatihah's A'udhu plays offline. Allocated by the MMSA Architect.
16.17: An Approach choice for older Notes. Allocated by the MMSA Architect.
16.18: Draft English chapter names for Nasai and Ibn al-Sunni Amal al-Yawm. Allocated by the MMSA Architect.
16.19: Home button in the ONE Ayah view on phones. Allocated by the MMSA Architect.
16.20: Adab al-Mufrad draft chapter names. Allocated by the MMSA Architect.
16.21: Al-Fatihah start markers and Bismillah. Allocated by the MMSA Architect.
16.22: Darimi draft chapter names. Allocated by the MMSA Architect.
16.23: Fatiha Audhu line half size. Allocated by the MMSA Architect.
16.24: QR A2 walk card ways to its ayah. Allocated by the MMSA Architect.
16.25: J106 Ibn Majah draft chapter names. Allocated by the MMSA Architect.
16.26: QR: Surah list's idle Read label hidden, Writing sheet row 1 no longer overlaps. Allocated by the MMSA Architect.
16.27: QR: the Mushaf's Aʿūdhu and Basmalah lines in the Qur'an font. Allocated by the MMSA Architect.
16.28: Aʿūdhu and Basmalah in one gold-framed band. Allocated by the MMSA Architect.
16.29: Abu Dawud chapter names. Allocated by the MMSA Architect.
16.30: The view button is a tile: icon above its name. Allocated by the MMSA Architect.
16.31: Room for the harakāt in the Aʿūdhu/Basmalah band. Allocated by the MMSA Architect.
16.32: QR A3 Ayah card sections. Allocated by the MMSA Architect.
16.33: QR B2 Learn next blocks. Allocated by the MMSA Architect.
16.34: QR B4 Choose a Unit fit. Allocated by the MMSA Architect.
16.35: QR B5 walk card pickers. Allocated by the MMSA Architect.
16.36: Icons for every Study menu item. Allocated by the MMSA Architect.
16.37: Track tab: Approach pull-down first. Allocated by the MMSA Architect.
16.38: Draft bab names: Riyad al-Salihin. Allocated by the MMSA Architect.
16.39: LDOG off QR. Allocated by the MMSA Architect.
16.40: Only Writing works in QR. Allocated by the MMSA Architect.
16.41: Explore locked in QR. Allocated by the MMSA Architect.
16.42: Rasulullah and Rabb in every Hadith book. Allocated by the MMSA Architect.
16.43: Rasulullah and Rabb in the Asma cited hadith. Allocated by the MMSA Architect.
16.44: New words on QR's Explore card. Allocated by the MMSA Architect.
16.45: QR's Explore opens at 50% of every word level. Allocated by the MMSA Architect.
16.46: QuranRevival Knowledge in QR. Allocated by the MMSA Architect.
16.47: Hadith reader: split bab shows once. Allocated by the MMSA Architect.
16.48: Draft bab names: Malik's Muwatta. Allocated by the MMSA Architect.
16.49: Draft bab names: Ibn Hanbal's Musnad. Allocated by the MMSA Architect.
16.50: the ayah menu Copy fix. Allocated by the MMSA Architect.
16.51: Sahih Muslim bab names. Allocated by the MMSA Architect.
16.52: Tirmidhi bab names. Allocated by the MMSA Architect.
16.53: Ayah menu Copy/Share 40px. Allocated by the MMSA Architect.
16.54: Home on the Read bar on wider screens. Allocated by the MMSA Architect.
16.55: QR: the ONE Ayah view. Allocated by the MMSA Architect.
16.56: Phone menu: full width, five a row. Allocated by the MMSA Architect.
16.57: Phone menu at larger text, and its screen tests. Allocated by the MMSA Architect.
16.58: The ONE Ayah view in MSA too. Allocated by the MMSA Architect.
16.59: Ayah Card to ONE Ayah view, search back. Allocated by the MMSA Architect.
16.61: Ayah Card 📖 to ONE Ayah view on PC. Allocated by the MMSA Architect.
16.62: Scholars Database v1.8 to v1.13. Allocated by the MMSA Architect.
16.63: Hadith card text size and harakāt. Allocated by the MMSA Architect.
16.65: Read on āyah menu matches ONE Ayah menu. Allocated by the MMSA Architect.
16.66: Learn next Word groups: prepositions, kāna and its sisters. Allocated by the MMSA Architect.
16.67: Learn next Word groups: six more lists. Allocated by the MMSA Architect.
16.68: Learn next Word groups: kāna forms and a qāla list. Allocated by the MMSA Architect.
16.69: Bookmarks card: On-the-Go, My List and All tabs. Allocated by the MMSA Architect.
16.70: Scholars Database v1.15. Allocated by the MMSA Architect.
16.71: Scholars Database v1.16: contemporary groups, and v1.17: the Owner's fix list. Allocated by the MMSA Architect.
16.72: Nasa'i Sughra bab names. Allocated by the MMSA Architect.
16.73: Ibn al-Sunni bab names. Allocated by the MMSA Architect.
16.74: Learn next switches in one row. Allocated by the MMSA Architect.
16.75: Five fixes for a Bangla reader. Allocated by the MMSA Architect.
16.76: Scholars Database v1.18. Allocated by the MMSA Architect.
16.77: not used (first taken by PR #2010, which takes a new number when it merges).
16.78: Invited accounts get an account record. Allocated by the MMSA Architect.
16.79: Study time, user names, weekly leagues, knowledge boards and feedback. Allocated by the MMSA Architect.
16.80: Scholars Database v1.31 (classical sources). Allocated by the main chat (16.79 is held by PR #2010).
16.81: Learn next no longer freezes a phone when it opens again. Allocated by the MMSA Architect.
16.82: Stumble Surah and Ayah pull-downs. Allocated by the MMSA Architect.
16.83: Hadith pane lists the whole chapter. Allocated by the MMSA Architect.
16.84: Bukhari draft kitab names. Allocated by the MMSA Architect.
16.85: Tablet ONE Ayah Read bar in one row. Allocated by the MMSA Architect.
16.87: Scholars Database v1.56: freeze switch, century card boxes. Allocated by the main chat (16.86 is held by PR #2043).
16.88: Tablet full screen keeps nav buttons. Allocated by the MMSA Architect.
16.89: Stumble every ayah. Allocated by the MMSA Architect.
16.90: Mark the Word six in one row. Allocated by the MMSA Architect.
16.91: Connected ayat fast with no Note. Allocated by the MMSA Architect.
16.92: Related hadith Arabic +10%. Allocated by the MMSA Architect.
16.93: Ayah card without Status of Hifz, Related ayat as a row (#2048). Allocated by the MMSA Architect.
16.94: Names chips markable from the Word card (#2049). Allocated by the MMSA Architect.
16.95: Stumble retry and Owner review re-choose (#2051). Allocated by the MMSA Architect.
16.96: Hadith Words on the Books reader (#2030). Allocated by the MMSA Architect.
16.97: Hadith word dictionary (#2033). Allocated by the MMSA Architect.
16.98: Hadith marks on Musnad Ahmad and Saheeh Bukhari words (#2039). Allocated by the MMSA Architect.
16.99: QR Knowledge says what each part is for (#2061). Allocated by the MMSA Architect.
17.01: v17 opens, legacy-v16 archived, Mark the Word follows larger text in Bangla. Allocated by the MMSA Architect.
17.02: Bangla for Study time, leagues, boards, feedback and Privacy. Allocated by the MMSA Architect.
17.03: the Ayah card's Level of Difficulty line fits with larger text. Allocated by the MMSA Architect.
17.04: People invites: Name, Edit, Archive. Allocated by the MMSA Architect.
17.05: Mushaf labels rem, Search row min-width. Allocated by the MMSA Architect.
17.06: Explore grows with larger text. Allocated by the MMSA Architect.
17.07: Screensaver bar fits larger text. Allocated by the MMSA Architect.
17.08: Explore QCR and Asma lists grow with larger text. Allocated by the MMSA Architect.
17.09: QR gets the Install card. Allocated by the MMSA Architect.
17.10: Catalogue Approaches Guide opens wide. Allocated by the MMSA Architect.
17.11: Read on tablet bar one row. Allocated by the MMSA Architect.
17.12: Read on full-screen tablet bar keeps play and stop. Allocated by the MMSA Architect.
17.13: Connector words list. Allocated by the MMSA Architect.
17.14: Word by Word on a Page unit. Allocated by the MMSA Architect.
17.15: Asma Name page larger text. Allocated by the MMSA Architect.
17.16: QR Asma larger text. Allocated by the MMSA Architect.
17.17: Surah list no home flash. Allocated by the MMSA Architect.
17.18: Status above Take. Allocated by the MMSA Architect.
17.19: Ayah card Approach numbers. Allocated by the MMSA Architect.
17.20: ONE Ayah View direction. Allocated by the MMSA Architect.
17.21: Journey view row larger text. Allocated by the MMSA Architect.
17.22: Writing sheet rows larger text. Allocated by the MMSA Architect.
17.23: Pop-out writing paper top bar wraps. Allocated by the MMSA Architect.
17.24: Home Version History in MSA and QR. Allocated by the MMSA Architect.
17.25: Word card Forms pop-up full screen. Allocated by the MMSA Architect.
17.26: Study Options reordered. Allocated by the MMSA Architect.
17.27: Owner-only Musnad AI translation tick on. Allocated by the MMSA Architect.
17.28: Eight levels of understanding on the Ayah card. Allocated by the MMSA Architect.
17.29: ONE AYAH view note with help tips. Allocated by the MMSA Architect.
17.30: Eight levels on hadith cards. Allocated by the MMSA Architect.
17.31: Marks wheel eight bands. Allocated by the MMSA Architect.
17.32: Teacher view eight levels. Allocated by the MMSA Architect.
17.33: Poster Back keeps the reading view. Allocated by the MMSA Architect.
17.34: Larger text: Poster page and Word card WbW facts. Allocated by the MMSA Architect.
17.35: Musnad Ahmad Bangla draft chapter names. Allocated by the MMSA Architect.
17.36: Learn next at larger text. Allocated by the MMSA Architect.
17.37: Learn and Practise window at larger text. Allocated by the MMSA Architect.
17.38: Know Your Status at larger text. Allocated by the MMSA Architect.
17.39: Hadith draft English names: the honorific. Allocated by the MMSA Architect.
17.40: ONE Ayah row at the bottom. Allocated by the MMSA Architect.
17.41: draft English chapter names follow the wording rules. Allocated by the MMSA Architect.
17.42: How You Already Knew this Word on the Marks wheel. Allocated by the MMSA Architect.
17.43: Surah list Page tab and bookmark; card sections under switches. Allocated by the MMSA Architect.
17.44: Aʿūdhu and Bismillah as two closed chips (J192). Allocated by the MMSA Architect.
17.45: Stumble lists: an open entry stays on a phone screen. Allocated by the MMSA Architect.
17.46: teacher view empty line covers every level but Easy. Allocated by the MMSA Architect.
17.47: Āyah card Full text words to the Word card; the card's controls above the āyah on a PC. Allocated by the MMSA Architect.
17.48: J195 stage 1: editable titles. Allocated by the MMSA Architect.
17.49: Edit titles for Prime too. Allocated by the MMSA Architect.
17.50: the Mushaf opening line on split pages. Allocated by the MMSA Architect.
17.51: Mark as read; Knowledge page. Allocated by the MMSA Architect.
17.52: the Word card's section order. Allocated by the MMSA Architect.
17.53: Knowledge: background of thought for counting attempts. Allocated by the MMSA Architect.
17.54: J195 stage 2: 15 more renameable headings. Allocated by the MMSA Architect.
17.55: Range bookmarks open with Read on. Allocated by the MMSA Architect.
17.56: the bigger Home menu. Allocated by the MMSA Architect.
17.56 (second use): Numbered Approach squares (#2218) shipped under the same number as the bigger Home menu (#2205); the app's Version History and QR RELEASES show them as one v17.56 entry. Next number stays 17.57.
17.57: the fast new Note. Allocated by the MMSA Architect.
17.58: User Guide in Home (MSA edits, QR shows marked sections). Allocated by the MMSA Architect.
17.59: Read on off keeps the reader on the same āyah. Allocated by the MMSA Architect.
17.60: Read on menu buttons. Allocated by the MMSA Architect.
17.61: Attempts counted. Allocated by the MMSA Architect.
17.62: Home menu follows a language switch. Allocated by the MMSA Architect.
17.63: Menus and tabs take the Owner's titles. Allocated by the MMSA Architect.
17.64: More acts count as attempts. Allocated by the MMSA Architect.
17.65: Asma ul Husna counts study time. Allocated by the MMSA Architect.
17.66: the Unit card laid out like the Ayah card (#2241). Allocated by the MMSA Architect.
18.01: the PC in three blocks and the ONE Approach Card. Allocated by the MMSA Architect.
18.02: J199 stage 2b: block 2 holds the page and the cards. Allocated by the MMSA Architect.
18.03: J197: whole-unit bookmarks. Allocated by the MMSA Architect.
18.04: J199 stage 2c: actions open in block 3. Allocated by the MMSA Architect.
18.05: J199 stage 2d: The Map in the blocks. Allocated by the MMSA Architect.
18.06: J198 stage 1b: Listening, Word by Word and Hifz tools. Allocated by the MMSA Architect.
18.07: J196: listening is counted. Allocated by the MMSA Architect.
18.08: Approach Card tools 1c. Allocated by the MMSA Architect.
18.09: Revise again. Allocated by the MMSA Architect.
18.10: Approach Card tools 1d. Allocated by the MMSA Architect.
18.11: Related and Connected on the Unit cards. Allocated by the MMSA Architect.
18.12: the Notes pane unit picker in the ONE Ayah view. Allocated by the MMSA Architect.
18.13: the Mastery Wheel's two marked blocks. Allocated by the MMSA Architect.
18.14: the attempts report, this week and this month. Allocated by the MMSA Architect.
18.15: end-of-unit prompt in Read on, old red tests traced. Allocated by the MMSA Architect.
18.16: Mushaf step fix, second red list. Allocated by the MMSA Architect.
18.17: Mastery Wheel numbers on the screen. Allocated by the MMSA Architect.
18.18: the Notes tab in Mapping My Journey and Deriving Dua's checklist at the bottom. Allocated by the MMSA Architect.
18.19: Read on's end buttons and a reader's longer unit turning Read on on. Allocated by the MMSA Architect.
18.20: Wheel Read keeps the unit; notebook kept. Allocated by the MMSA Architect.
18.21: Bangla numbers in the Approach Card's list. Allocated by the MMSA Architect.
18.22: the Owner's eight marked asks. Allocated by the MMSA Architect.
18.23: our own Asmaul Husna posters. Allocated by the MMSA Architect.
18.24: the Approach Card's section line, unit label and closed question. Allocated by the MMSA Architect.
18.25: the Approach Card in the Owner's order. Allocated by the MMSA Architect.
18.26: The wheel block no longer shakes on a computer. Allocated by the MMSA Architect.
18.27: the Approach Card beside the reading on a computer. Allocated by the MMSA Architect.
18.28: a new Note opens at once. Allocated by the MMSA Architect.
18.29: the Note tidied on a computer; Attach takes a range or a surah. Allocated by the MMSA Architect.
18.30: a folded card never leaves block 2 blank on a PC. Allocated by the MMSA Architect.
18.31: windows on a PC: close, several at once, arrange, fold. Allocated by the MMSA Architect.
18.32: Writing Sheet one-line bar; Note tab words. Allocated by the MMSA Architect.
18.33: Mapping My Journey folder tree read sooner. Allocated by the MMSA Architect.
18.34: Hadith full title in more places. Allocated by the MMSA Architect.
18.35: Ayah chips, Edit bookmark, ayah number, wheel. Allocated by the MMSA Architect.
18.36: Asmaul Husna descriptions, drafts and publishing; Names 133-135. Allocated by the MMSA Architect.
18.37: Word card stage colours, ring and meaning count. Allocated by the MMSA Architect.
18.38: Approach Card: Why this approach. Allocated by the MMSA Architect.
18.39: the Qur'an's 64 du'ās on the Dua Memorising card. Allocated by the MMSA Architect.
18.40: J200 Quick Task. Allocated by the MMSA Architect.
18.41: J195 stage 4 titles; Owner link. Allocated by the MMSA Architect.
18.42: PC block title-bar buttons. Allocated by the MMSA Architect.
18.43: Hidden from search engines. Allocated by the MMSA Architect.
18.44: Invite only. Allocated by the MMSA Architect.
18.45: Approach words, ayah rosette. Allocated by the MMSA Architect.
18.46: View names, card search, Stumble saving. Allocated by the MMSA Architect.
18.47: a spelling fix in Why this approach. Allocated by the MMSA Architect.
18.48: the computer Ayah card menu in two lines of five. Allocated by the MMSA Architect.
18.49: the Approach Card Status in three sections. Allocated by the MMSA Architect.
