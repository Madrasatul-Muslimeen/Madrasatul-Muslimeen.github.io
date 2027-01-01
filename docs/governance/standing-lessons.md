# Standing lessons

Moved out of `CLAUDE.md` on 2 Jan 2027, unchanged, to keep each session's context small (the Owner).
**It is still binding.** Open the group that fits the job before writing code or tests.

## Standing lessons — earned the hard way, do not relearn them

These are not invariants (those are below, and they are about the architecture).
These are the practical rules ~120 rounds of real building produced. Each one
cost a shipped defect or a wasted round at least once. They used to live only
inside `CHANGELOG.md`'s prose; they are here because they still bind.

**On measuring**

- **Measure before AND after, never trim by feel.** Every layout round since
  v07.22 works this way: measure the thing complained about, cost each
  candidate change, then measure the result. A screenshot is not a measurement.
- **Measure a content-sized control with content the length a REAL tenant
  has.** v07.134's Approach capsule was measured at seven widths in two
  languages and reported clean; the owner's own screenshot then showed it
  running off both edges of a phone. The harness's fixture has SHORT Approach
  names and their live tenant has "Reading (with Tajweed)" -- and the pill wore
  a `<select>`, whose intrinsic width is its LONGEST OPTION, which then travels
  up the flex chain because `min-width` defaults to `auto`. The measurement was
  right and the data was wrong. Seed a real-length name before believing a
  width, and set `min-width: 0` down any chain holding a `<select>`.
- **A NEW control is a layout change and gets the same measurement as one that
  moved.** v07.129 added three text buttons to a card and asserted only that
  they existed and were clickable -- both true, while they wrapped into a
  ragged stack of three different widths that the owner had to send a photo
  of. Anything added to a row costs that row width: measure the row at every
  viewport in both languages BEFORE shipping, and LOOK at the screenshot. The
  fix shape, when a row genuinely cannot hold everything: a fixed `auto`
  column for the controls so the FIELDS shrink and the control cluster never
  does, and one deliberate breakpoint where the cluster takes a tidy line of
  its own -- never leaving buttons to wrap wherever they land.
- **A 26px button is too small.** This codebase drifted to 26x26 icon buttons
  with 12px glyphs on the QCR/Asma bars and the owner eventually said so
  outright. ~40px is the target for anything a finger presses; a square,
  fixed, `flex-shrink: 0` tile is what keeps a row of them looking like one
  group instead of several sizes.
- **A PARTIAL mutation proves nothing, and neither does a denial some other
  rule produced.** Phase 5's first mutation run called three checks untested:
  two were the harness replacing only the FIRST occurrence of a helper that
  appears three times, and the third was real — the case that was supposed to
  isolate it was actually being denied by a different rule entirely. Replace
  EVERY occurrence, print how many, and when a check still will not fail, seed a
  structurally perfect write past the rules so that only the rule under test can
  refuse it.
- **Mutation-test a security rule CHECK BY CHECK, and pair every denial with an
  allow differing in ONE fact.** v08.25's `personInTenant()` could be deleted
  with all 51 emulator assertions still green: the cross-tenant case had `p1`
  writing for `pX`, which `canRecordFor` already denies, so it proved nothing
  about the tenant binding. The isolating case has `pX` writing for THEMSELVES
  under another tenant's path, where `isSelfPerson()` is true and only
  `personInTenant()` stands in the way. A denial some other rule would have
  produced anyway is not evidence about the rule you think you are testing.
- **EVERY `check()` RUNNER IN `tools/i18n-verify` NOW REFUSES A PROMISE** (17 Sep
  2026) — a thenable returned by a function-style body, or a promise passed as a
  value-style `condition`, throws by name. 14 runners were unguarded and the
  sweep found the defect it existed for: `quran-word-progress-model.mjs`'s "the
  module exposes NO event-to-state projection" had an `async` body and **had
  never once run**, while asserting one of MAP Phase 3's locked distinctions.
  **A check that has never run has earned nothing** — it was mutation-proven
  before being believed. **The two other cannot-fail shapes have to be READ, not
  grepped:** `A || B` where B is "the thing is absent", and `(x || "")` fed to a
  NEGATIVE regex test (an empty string matches no forbidden pattern, so a page
  with no tenant picker passed "the role names are translated"). `(x || "")` in
  a POSITIVE test is correct defensive style — this is a judgement, not a ban.
- **A BROKEN CHECK CAN HIDE A REAL BEHAVIOUR FOR AS LONG AS IT EXISTS.**
  `behaviour.mjs`'s "3a page did NOT reload" read
  `marker === undefined || marker === "kept"`, and the marker is set BEFORE the
  switch — so a reload is exactly what makes it `undefined` and the check passed
  precisely in the case it was written to catch. Tightened, it failed; a probe
  proved the page really does reload (one main-frame navigation, same URL), and
  `prefs.js` says that is **deliberate** — *"Blunt on purpose … the only way to
  be certain a page with a dozen independent render functions is fully
  re-rendered."* So: stale assertion, not a defect, and the check was
  **INVERTED rather than deleted** — a page that silently stopped reloading
  would show half-translated content and now fails. **A negative assertion needs
  its own positive control**: prove the marker is there before asserting what
  removed it.
- **A synchronous check runner counts an `async` body as a PASS.** v08.25's
  Approach-binding guard was `check("...", async () => {...})`; the assertion
  threw inside an uncaught promise, the case printed PASS, and a deliberate
  renumber of `approach_07` sailed straight through the check written to catch
  it. Make the runner refuse any function that returns a promise — a guard that
  cannot fail is worse than no guard, because it is believed.
- **A hardcoded id is a silent-drift hazard — bind it back to its own source of
  truth in a check.** v08.24's contract names `approach_07` as a literal. Every
  one of its 24 function checks would stay green after a catalogue renumber
  while real study was credited to the wrong Approach, and nothing on any screen
  would show it. The check reads `APPROACH_TEMPLATES` and asserts the id still
  carries the exact name it means. Same shape for a permanent unit key: build it
  with `buildUnitKey` in the check rather than retyping the string.
- **A "this changes nothing" claim is about WIRING, and no function-level test
  can see wiring.** v08.24 landed two pure modules whose whole safety case was
  that nothing imports them. That needed a check that reads every `.js` and
  `.html` under `app/` looking for an import — not a suite that calls the
  modules' functions, which would pass just as happily once they were wired into
  a live write path.
- **"Nothing imports this" is the wrong SHAPE of that check, and it breaks on
  the second uninvoked module.** P5-C's service imports the P4 evidence writer
  while being unreachable itself, so v08.24's direct-import scan went red on a
  claim that was still true. **The fix is never an exception for that filename**
  — the tenth one would be a live wiring nobody noticed. Walk the import graph
  from every `app/*.html` page and assert the target is unreachable **by any
  chain of any length**: strictly stronger, and it catches a wiring wherever in
  the chain it happens. Pin the direct-importer set too, so a new importer must
  be audited deliberately even while it is still unreachable.
- **A reachability check needs a POSITIVE CONTROL or it passes vacuously.** One
  broken regex in the page-entry scan makes every chain come back empty and
  every case green. Ask the walker first for something unmistakably wired
  (`records.js`) and assert a chain really comes back. Same family as the
  `layout.mjs` shim: set the comparison up so it CAN fail.
- **The emulator does not enforce composite indexes, so a green emulator suite
  says NOTHING about whether a query works in production.** Proven in P5-E with
  an emulator started on an index file declaring zero indexes: the query was
  served. A query combining equality filters with an `orderBy` on a different
  field, or any range filter, needs a declared composite index or dies in
  production with `failed-precondition`. Equality-only queries do not — which is
  why this app ran for its whole life with no index file and nothing broke.
  Read the queries; no test environment here will tell you.
- **A locked distinction that cannot fail a check is not locked.** ADR-010's
  alternative reading ("Reflection Archive ≠ Personal Journey Map names two
  concepts, not two containers") was rejected on exactly this ground: two
  concepts sharing one container are indistinguishable in the data, so the
  distinction could only ever be described. When an accepted document locks a
  distinction, find the field that makes it a fact, or say plainly that it
  cannot be enforced.
- **Enforce a forbidden derivation by INABILITY, not restraint.** ADR-010 forbids
  deriving a Note's Destination from its Origin. The guard is that
  `journey-map-contract.js` imports nothing at all and so cannot see a Study Unit
  key — a check asserts the absence. A rule a module is merely trusted to follow
  is a rule the next round breaks by accident.
- **Bind a closed vocabulary to the document that records it, both ways.** A
  vocabulary that drifts from its own ADR is just a second spelling with extra
  steps. P5-C's boundary suite reads the words out of ADR-009 and the accepted
  `note-foundation-contract.json` rather than retyping them — so an accepted
  term changing under a decision fails a check instead of going quiet.
- **Strip BOTH comment forms before grepping source for a forbidden name.** A
  module's own doc comment usually names the thing it must never reach, in order
  to say so. A whole-line `//` filter leaves every `/** … */` body in scope and
  the check fails against correct code.
- **The coverage number is never evidence, but it IS a to-do list worth
  reading.** v07.132's own extra "missing" was real: an `aria-label="Show"`
  hardcoded in English on a new picker. A screen reader's only name for a
  control is user-visible text and gets translated like any other -- and a
  rendered page would never have shown that gap to a sighted reader. So
  neither trust the number nor dismiss it: read what it names, then check the
  rendered page.
- **The translation coverage number is a to-do list, never evidence.** It has
  been wrong about what it counts **nine separate times** — over- and
  under-counting both. Only reading a really-rendered page proves a screen is
  translated. Check Bangla by opening the page in Bangla.
- **Never write an HTML entity into a translation VALUE.** `translateStatic()`
  swaps a text NODE, so `&mdash;` in a `bn.js` value is printed literally
  while the English side -- real markup -- decodes to an em dash. Explore's own
  hint read "কুরআন &rarr; জুয" to every Bangla reader from the translation
  phases until v07.133 found it by LOOKING at the rendered page; no report
  could have. Use the real character on both sides.
- **`layout.mjs` proves "nothing changed since last time", never "this is
  right".** When a round is a CORRECTION, compare against the last KNOWN-GOOD
  commit (`git show <sha>:app/quranrevival.html`), not just `HEAD` — otherwise
  you are comparing against the broken build.
- **The `_prev-quranrevival.html` shim is OLD markup running against NEW
  modules.** So a round that renames or retires an export that page imports
  makes the whole "before" side fail to boot and score null/0 at every
  viewport — which reads as a catastrophic regression and is nothing of the
  kind. Drop `HEAD`'s copy of the changed module beside it and point the shim
  at that (`git show HEAD:app/js/x.js > app/js/_prev-x.js`, then `sed` the
  shim's own import). v07.35 hit the file-renamed version of this; v07.127
  the renamed-export one.
- **Delete `app/_prev-quranrevival.html` before reading a coverage total.** It
  is a `.html` file in `app/`, so the old page gets counted a second time. This
  trap has produced a wrong number in this file's own history more than once.
- **A label with `white-space: nowrap` + `text-overflow: ellipsis` fails
  SILENTLY.** Nav categories, `#readRef`, picker labels. Re-measure whenever
  one is renamed; it will not look broken, it will just be cut.

**On this codebase's own traps**

- **`[hidden]` is beaten by any class or ID rule that sets `display`.** Several
  containers here carry `display:flex` from a class, which outranks the UA's
  `[hidden]{display:none}`. Toggling `.hidden` from JS then silently does
  nothing. Check COMPUTED display, and add an explicit `[hidden]` override.
  This has bitten at least six times (`#wheelSection`, `#studyScreen`,
  `#explorePanel`, `#asmaXPanel`, and — found in v07.128, after living
  undetected for months — `#qcrLevelManageActions`/`#asmaXLevelManageActions`,
  where it meant Manage-mode buttons were on screen for every reader all
  along). **`#id[hidden]` outranks `#id`**, which is the fix for an id rule.
- **A mode toggle in front of a menu is one tap too many.** Asma's Manage
  button was a session-only `let` gating controls that already sat inside a
  ⋯ palette -- so opening the palette said "show me the controls" and the app
  asked again, then forgot the answer on every load. v07.130 deleted it and
  v07.131 did the same for QCR, so **"Manage mode" no longer exists anywhere
  in this app**: being able to manage IS the condition
  (`asmaXCanManage()`/`qcrCanManage()`, both just
  `canAdminCatalogueClientSide()`). If a gate is a capability, make it a
  function of the capability, not a piece of state someone has to re-set. What
  must survive the deletion is v07.128's rule: the ⋯ button is still never
  hidden from a non-admin, and the palette still says in words why management
  is off rather than opening blank.
- **"Unreachable" and "broken" are different bugs, and the fix is different.**
  v07.129's own report ("the movement button is nowhere, even after I set my
  role to Prime") reproduced as: the button rendered correctly, for an owner
  AND for an owner previewing as Prime, at every viewport -- but only after
  ⋯ → Manage → drill into a Name, and Manage mode is a session-only variable
  that resets on every load. So reproduce the reported STATE before hunting a
  gate; a role the user changed and nothing improved is a hint the gate was
  never the problem. Where a Manage-mode action is the ONLY route to something
  and cannot damage content, gate it on being able to manage at all, not on
  the mode.
- **A control that opens and explains itself beats a control that is not
  there.** v07.127 hid a whole palette because it would otherwise open empty
  for a non-admin; v07.128 reverted it the same day, on the owner's report,
  because "empty" is a small ugliness while "missing" is a dead end with
  nothing on screen to say why. When a gate is correct, say so in words where
  the control would have been.
- **`canAdminCatalogueClientSide()` is false while a "View as" preview is on**,
  because it reads `currentPreview().effRoles` — and that preview lives in
  localStorage (v07.75), so it survives every reload and can sit forgotten on
  one device for weeks. When an owner reports admin controls "missing",
  check for a stale preview before hunting the layout.
- **Two CSS rules of equal specificity: source order wins.** An unconditional
  `display:none` placed after a media-query rule silently beats it. Put BOTH
  states behind mutually exclusive conditions instead.
- **`.reading-ticks` is a name with MEANING, not styling** — checks read it as
  a count. Anything new near it needs its own class. Same for `.fs-ticks`.
- **Re-render wipes UI state.** `renderNoteViewNow()` rebuilds its whole body,
  so anything a reader opened by hand needs a session flag threaded back in
  (or, better, read live off the DOM one line before it is replaced — that is
  self-correcting where a flag can go stale).
- **`surahName()` needs the English name handed to it** — it has no lookup
  table. Calling it with one argument renders a blank name in every language.

**On the test harness (`tools/i18n-verify`)**

- **The Firebase stub never mutates its own `DATA`.** A handler that writes and
  then re-fetches sees STALE data here even when it is correct against real
  Firestore. Patch the in-memory copy after a successful write and re-render
  from that — which is also the better production behaviour. Prove a write via
  `window.__fsLog` (which document) or `__stubWrites` (which fields).
- **The stub answers INSTANTLY.** Any timing measurement needs
  `latencyMs`; without it every page looks a few milliseconds fast and the
  number is a comforting lie.
- **Wait for a STATE, never a guessed number of milliseconds.** Browsers
  throttle `timeupdate`; a re-render may leave the previous render's options in
  the DOM, so "wait until options exist" resolves instantly against stale ones.
- **`behaviour.mjs` RUNS TO COMPLETION as of 17 Sep 2026 — 973 pass, 4 fail,
  56 sections.** It had crashed in section 42 since v07.69 (a stale
  `[data-note-master-toggle]` visibility assumption), and this file itself
  recorded that as a limit to work around — "~800 checks pass before it,
  anything past that point needs a focused un-checked-in script." **That
  wording hardened a defect into an accepted limit and hid the real cost: ten
  whole sections, 1,465 lines, 26% of the file, had stopped running for 70
  rounds.** Excavating it added **+171 executing checks** and found **zero
  application defects** — every finding was a test describing a UI the owner
  had since asked to be redesigned. The 4 remaining failures are environmental
  (see the next two lessons). Full account in
  `docs/reports/2026-09-17-behaviour-suite-excavation.md`.
- **A CRASH HIDES THE ROT IT CREATES — this is the lesson that cost the most.**
  `git log -S` pins three of the selectors the unreachable checks depended on to
  **v07.70**, whose own subject is *"fix Note view bar regressions from
  v07.69"*: the crash landed, and **the very next commit** restructured the
  screen those checks describe, with nothing running to object. Two other
  selectors (`data-bm-nav-expanded`, `.note-approach-desktop`) appear in **no
  commit that ever touched `app/`** — written in the same round as a design that
  then changed, and never once executed. **A check in a region the suite cannot
  reach has no first run to fail in, so it never earns the right to be believed:
  that region is UNVERIFIED, not passing.** When a suite stops early, the debt
  is everything downstream, not the one failing line — fix it that day.
- **The DEPLOYED rules have an "authorised but unexecutable" gap too, and it is
  the only one** (audited 18 Sep 2026, and otherwise clean): `tenantPeople`'s
  third `allow update` lets a signed-in person change **their own `timezone`**
  and nothing else, and **no client code offers it.** **The product question is
  now ANSWERED — D14, 18 Sep 2026** (auto-capture by default; a chosen location
  determines the zone until changed or returned to auto) — **and it is still not
  built, for a reason the answer itself exposed: the accepted decision cannot be
  represented by the field the Rules authorise.** "Return to automatic
  detection" is a MODE, and `hasOnly(['timezone', 'updatedAt'])` permits no
  second field, so the mode write is denied in production. Building it needs a
  Rules change — an Owner Control Gate on the same E1 deployment dependency.
  `weekStartsOn` (D7) sits in the same area. Two other things from that audit worth not rediscovering:
  `self-check.js` writing `{ platformAdmin: true }` to `userIndex` is the **I10
  NEGATIVE PROBE**, designed to be refused (a success is reported as URGENT), so
  a field-set comparison that does not read the surrounding code will call it a
  defect; and `users`'s `hasOnly(['studentIds'])` **omits `updatedAt`**, which
  `updateDocument()` always stamps (I17) — moot while nothing writes that
  collection, and a lost day for whoever first does.
- **A GLOBAL VERSION NUMBER IS A SHARED RESOURCE, AND TWO STREAMS WILL TAKE IT
  AT ONCE.** Not hypothetically: on 18 Sep 2026 `main` and `feature/hadith-study`
  both carried **08.27** simultaneously. Every safeguard this repository had was
  prose a session had to read and remember, and it failed in both directions on
  the same day — a branch version reported as being on `main`, and a held
  branch's paragraph predicting a merge number another stream had taken. **The
  ledger (`docs/governance/programme-integration-ledger.json`) is the record and
  `programme-ledger.mjs` is the check.** Before stamping a version, read what is
  allocated; before touching `CLAUDE.md`, `CHANGELOG.md`, `bn.js`,
  `behaviour.mjs` or `version.js` from a module branch, declare it. **A held
  branch's version stamp is HISTORICAL, never a reservation** — read the number
  off `main` at merge time.
- **A REGEX THAT REFUSES A NUMBER AT A FULL STOP IS BLIND TO HALF THE PROSE IT
  SCANS.** `(?![\d.])` after a version rejects `08.29.` at the end of a
  sentence, because the full stop matches the class. It is the same
  trailing-full-stop trap that produced a wrong reading in
  `brief-integrity.mjs`'s own first run, found a second time in
  `programme-ledger.mjs` — and found by a mutation going **UNPROVEN**, not by
  re-reading the expression. Use `(?!\.?\d)`: it still rejects `08.295` and
  `08.29.3`, and it sees a version that ends a sentence. **An unproven mutation
  is a finding about the guard, and it must be chased rather than deleted.**
- **A VERSION WRITTEN WITHOUT ITS `v` IS INVISIBLE TO EVERY SCANNER HERE.**
  `brief-integrity.mjs` and the milestone check both scan `\bv(\d\d\.\d\d)\b`.
  `CLAUDE.md` carried a forward allocation of `08.28` in bare form for days;
  `grep -c 'v08\.28' CLAUDE.md` returned 0 while the number sat in the
  paragraph. Bare references in prose are legitimate and common ("`main` was on
  08.25"), so the rule is not "always prefix" — it is that **a version the
  ledger declares must appear in `vNN.NN` form at least once**, which is what
  guard D enforces.
- **`brief-integrity.mjs` NOW CHECKS THIS FILE AGAINST REALITY, so the three
  "check it every session" instructions are no longer a thing to remember.** 8
  checks: every repository path this brief names exists; ones it says are held
  on a branch really are on that branch; **the `Current milestone` line matches
  `app/js/version.js`** (the drift that had happened twice); the unmerged wiring
  candidate is still at the commit named; and **every shipped version named here
  is in `CHANGELOG.md`** — the rule written after v07.124–128 were found missing.
  **On its first run it found v08.03 and v08.04 had no log entry at all** (the
  Note Foundation's transaction gateway and its data layer — the file every
  Phase 5/6 round since has extended), and a "the next feature round is v08.03"
  sentence left stale from v08.02 while the version reached 08.25. **It also
  produced 7 false positives, and reading them rather than acting on them was
  the whole difference** — a branch-held file the brief itself names as such,
  and a range heading (`v08.05–v08.13`) covering seven versions. **A guard's
  first run is where its own false-positive rate is measured.**
- **`rules-authorisation-executable.mjs` NOW CHECKS THE LESSON BELOW, so stop
  doing it by hand.** 38 checks, both directions on `allow update` and both on
  `allow create` (an emulator suite proves the RULES are right using its own
  fixtures; it never proves the DATA LAYER'S PAYLOAD matches them, and a create
  missing a `hasAll` field is denied in production with no pure suite noticing).
  Spreads like `...owner` are resolved out of the helpers' own source, and the
  check throws by name if a helper stops looking like itself. On `allow update`: every field an accepted
  `allow update` may change must be written by some data-layer update (or an
  accepted decision is unexecutable), and every field the data layer writes must
  be one the Rules may change (or **the write is denied in production and no
  pure suite notices — the stub has no rules**). The mutable set is DERIVED from
  the Rules text, so a newly authorised field fails the check the day it is
  authorised, and the assembled deployment file is cross-checked against each
  extract. Proven by 7 mutations, three of which reproduce P6-D, P5-F and P6-E
  exactly. **A parser is the thing most likely to be silently wrong: it carries a
  positive control and throws on an implausibly small parse, and both earned
  their keep on its own first run** (the brace scan latched onto the wildcard's
  `{noteKey}` and reported five collections as create-only).
- **ASK WHAT THE ACCEPTED RULES AUTHORISE, THEN WHAT THE CODE CAN PERFORM.** That
  one comparison has produced three rounds of real work with no new authority
  (P6-C, P6-D, P5-F/P6-E): ADR-010 §5's retire-and-create had no retire
  function; `noteFolders` was create-only against a Rules comment saying "a
  folder may be renamed, reordered, re-parented or retired"; a `noteSources`
  link could be created and never retired, and a `notePlacements` `order` never
  changed — **with a composite index already specified to serve it.** An
  accepted decision that no code can perform is a real gap, and closing it
  crosses no gate. **A read side written for a writer that does not exist is the
  tell** — `listNoteSourcesForUnit()` had defaulted to active-only all along.
- **A FIXTURE THAT ENUMERATES WHAT TO RESET WILL BE WRONG THE NEXT TIME
  SOMETHING IS ADDED.** `study-note-service.mjs`'s `reset()` cleared its call log
  by a hand-written list of keys and silently forgot the new one, so calls
  accumulated across cases and an assertion failed for a reason unrelated to the
  code under test. Clear every key (`for (const k of Object.keys(calls))`). This
  one failed loudly, which is the good case; the bad case is a leaked call that
  makes a later assertion PASS.
- **READ A SUITE'S FAILURE TEXT AND ITS EXIT CODE, NEVER A GREP OF THEM. Three
  near-misses in one day, each about to become a false finding in a report.**
  (1) Four boundary suites reported `0 passed, 13 failed`, identically on a clean
  `git stash`, which read like four guards rotting on `main`. The text said
  `ENOENT … scandir '…/tools/i18n-verify/app'`: **they resolve paths from
  `process.cwd()` and must be run from the REPOSITORY ROOT.** (2) A grep for
  `allow (get|list|create|update|delete)` **omitted `read`**, the keyword the
  Phase 4 candidate actually uses, and nearly produced a written-up claim that
  ADR-008 evidence is unreadable — which, since its writer's first operation is a
  read, would have meant Phase 4 could not function at all. (3) A mutation test
  grepped for `^  FAIL|failed` and saw nothing, so the guard looked blind; it had
  **thrown an uncaught assertion and exited 1**. A grep cannot see an uncaught
  throw. **Check the exit code, read the real text, and prefer the emulator or
  the source as the tie-breaker.** A suite that fails loudly when run wrong is
  behaving correctly; what is nearly wrong is the finding.
- **ALL FOUR NON-`check()` SUITES NOW HAVE MEANINGFUL EXIT CODES** (18 Sep 2026).
  Until then **not one of them did**: `layout.mjs` exited 1 on unmodified `main`
  (counting the 22 pre-existing missing ids per viewport) **and exited 0 for a
  real geometry change** — printed as `CHANGED:` and never counted, exactly
  backwards in both directions; `reading.mjs` counted problems and had **no
  `process.exit` at all**; `panel.mjs` had no counter or exit code while
  printing `REGRESSION` in capitals; `navcheck.mjs` was permanently 1 on the
  pre-existing 320px "Operation"/"Bookmark" truncation. Now: a CHANGED metric
  counts, pre-existing findings are **baselined BY NAME** (and a baseline entry
  that stops occurring is reported, so a fix is never discovered by accident),
  and **`layout.mjs` exits 2 with instructions when the
  `app/_prev-quranrevival.html` shim is missing** rather than scoring `null`
  everywhere and looking catastrophic. Still build the shim from the comparison
  commit and DELETE it before reading coverage.
- **A HIDDEN CONTROL IS NOT A TRUNCATED ONE.** `panel.mjs` flagged
  `cut: need > w - 22`, and a hidden select measures `w = 0`, so `need > -22` is
  always true — it had been printing "selects truncated: unitNumSelect \"1\" 0px
  needs 8px" for controls simply not on screen. Harmless as a printed line, a
  false failure the moment it was counted. **Require `w > 0` before calling
  anything truncated**, and report "not on screen" separately so the absence is
  not dropped either.
- **The baselines are honest but they are DEBT — except the biggest one was not
  debt at all.** ~~22 missing `getElementById` targets~~ **investigated 18 Sep
  2026: 22 DEFERRED renders, 0 stale references, 0 missing controls, and no
  application code changed.** ~~2 nav truncations~~ **paid off in v08.26, now
  merged to `main` and live.** Of the 3 select truncations, **the number pickers
  were a fifth finding nobody had counted and are fixed in v08.27**; what
  remains is `tenantSelect`, `surahSelect` and `unitTypeSelect`, and all three
  are now **Owner UI decisions** — their row is genuinely short of space
  (−63.9px at 320px in Range), so no redistribution reaches them. The most user-visible remaining one is **`tenantSelect` — a real
  tenant's name is CUT in the picker** ("Madrasatul Muslimeen (Owner, Prime)",
  224px of text in a 145px cell). Recorded, not fixed: **that one really is an
  Owner UI decision** — widen the cell, shorten the option text, or reveal the
  full value without widening are materially different choices on the most
  tightly measured screen in the app.
- **A BASELINE RECORDS WHAT A MEASUREMENT SAID, NOT WHAT IS TRUE — re-derive it
  before paying it down.** `layout.mjs`'s "22 missing `getElementById` targets"
  sat in this file as debt for the life of the suite. **None of them was
  missing.** All 22 are authored inside JS template literals in
  `quranrevival.html` and injected when their own surface opens — Asma's Names
  level, its Refs level, the edit overlay, the file-into row, and QCR's
  collection view — while `layout.mjs` only ever measures the LANDING PAGE.
  Proven twice by methods that agree: a browser walk opening each surface (all
  22 appear) and a static rule (**absent AND authored = deferred; absent AND
  never authored = dangling** → 22 deferred, 0 dangling). **The word "missing"
  was doing the damage** — it named a defect class the evidence never supported,
  and tolerating them by name made them look investigated. `layout.mjs` tells
  the two apart now and **fails on a dangling id**, which it never could before;
  the baseline is empty. See
  `docs/reports/2026-09-18-getelementbyid-baseline-investigation.md`.
- **TWO PROBE FAILURES IN ONE INVESTIGATION, BOTH MINE.** Hunting those 22: the
  file-into row is `mode === "create" && fileInto`, and only ONE of four call
  sites passes `fileInto` — opening the overlay in *edit* mode correctly renders
  no row, and reading that as "the ids do not exist" would have been a false
  finding. Then QCR reported "collections offered: 0" because the probe looked
  for row buttons where the app uses a `<select>`; the fixture holds **18**.
  **A probe that finds nothing is a claim about the probe until proven
  otherwise.**
- **MEASURE A TRUNCATION BEFORE BELIEVING IT IS A SHORTAGE OF SPACE — v08.26's
  whole lesson.** The 320px nav truncation had been carried as a named baseline
  for the life of this suite, read as "the labels do not fit at 320px". They do:
  the four need **282.3px of a 288px row**, with 5.7px to spare. `.nav-cat`'s
  `flex: 1 1 0` was splitting the row into four EQUAL cells, so Home held 65px
  to print a word needing 48 while Bookmark was cut at 65 needing 75 — **the
  space was already on the row, under the short labels.** A content-based
  `flex-basis` below 340px fixed it with the font, the padding, the caret and
  the 26px button height all untouched, and every width from 360px up
  byte-identical. **`scrollWidth`/`clientWidth` cannot show this** — it bottoms
  out at zero slack the moment a label fits, so it reports "fits" and never
  "fits with 30px to spare". Let the cells shrink-wrap (`flex: 0 0 auto`) and
  measure the row's natural width against what it has.
- **THE READ VIEW CLIPS, IT DOES NOT SCROLL, so `scrollWidth` is blind there.**
  `body.read-sideways` and `#readScroll` are `overflow-x: hidden`: a too-wide
  Mushaf is silently CUT. #393's suite asserted `scrollWidth - clientWidth <= 0`
  and stayed green through four deliberate breaks, including a container 36px
  past a 768px screen. Measure containment (area inside `#readScroll`, the page
  inside the area, every glyph inside its page), as
  `mushaf-no-sideways-overflow-browser.mjs` now does, each check proven by its
  own mutation. Before trusting any "no overflow" check, ask whether an
  ancestor clips.
- **A width list with a hole in it hides the defect living in the hole.**
  `navcheck.mjs` measured 320 then 360. **340px was truncating too** (73>70) and
  nothing had ever looked. 340 is in the list now. When a suite enumerates
  viewports, ask what sits between two of them.
- **The sandbox's TLS interception trips every "no page errors" check on a page
  that fetches over HTTPS** — `net::ERR_CERT_AUTHORITY_INVALID`, currently 6
  checks across `behaviour.mjs`, `quran-word-card-rendered` and
  `quran-word-progress-rendered`. Environmental; it will not happen for the
  owner. **Never reach for `--ignore-certificate-errors`** — it would also hide
  a real certificate problem.
- **The archive.org failures (22g × 3) are INTERMITTENT, not permanent.** Inside
  one tranche on identical code they passed in runs 1/3/5/9/10 and failed in
  2/4/6/7/8/11. So a green 22g is not evidence either way, and "the baseline
  changed" is the wrong conclusion to draw from one run.
- **This sandbox cannot reach `archive.org` or `api.quran.com`.** Recitation
  audio and Asma posters will fail here and work for the owner.
- **A check that describes what a round deliberately changed gets UPDATED in
  place, with the reason recorded — never deleted, never worked around.**
- **A name the app imports from Firebase and the stub does not export is not a
  missing feature — it is a module-level SyntaxError that stops every page
  booting, and it fails ONLY in the harness.** The real SDK exports it, so
  production is fine and nothing is visibly wrong; the suite just collapses and
  reads like a catastrophic app regression. `runTransaction` did exactly this
  on `main` (800-pass baseline → 20 pass / 180 fail), then `limit` and
  `orderBy`. `tools/i18n-verify/stub-parity.mjs` now guards the whole class and
  names the file that first imports an offender — run it before hunting a
  mysterious full-suite failure.
- **When a control moves inside a menu, every direct `page.click` on it starts
  timing out, and the element still RESOLVES.** Options, Read and Note moved
  into `#studyPillarMenu`, which starts hidden: the buttons are found, measure
  0x0, and 46 call sites across three suites hung one after another. Open the
  container first and assert on the rendered box — this is the `[hidden]` trap
  in a new costume.

**On reporting**

- **A screenshot is not a measurement, but it catches what measurements miss,
  and it must be LOOKED at.** MAP Phase 3 shipped two defects past complete,
  passing rect assertions, both found by opening the PNG: three buttons sitting
  below a card's own scroll cap at 320x640, so the control was unreachable; and
  a coverage line rendered in the Word Card's navy on Explore's dark panel at
  1.89:1. Measure REACHABILITY (is it inside its scroll container's visible
  box?) and measure rendered CONTRAST against the real background, not just
  position and size. And when a screenshot comes back blank, that is a finding
  too -- an overlay or splash is sitting on top of the thing being proved.
- **A palette belongs to a SURFACE, not to a feature.** The same component
  rendered into a light card and a dark panel needs two palettes. Reusing the
  one that worked on the light card is how v07.138 and MAP Phase 3 both
  produced invisible-but-perfect markup.

- **A measurement probe must carry the real element's computed style.**
  v07.132 cloned a `<select>` to size its longest option but left the clone
  with page-default font and padding -- it reported a truncation that did not
  exist, and a CSS "fix" that changed nothing was the tell. Copy `font`,
  `padding`, `border` and `box-sizing` from `getComputedStyle` onto any probe,
  or it is measuring a different control.
- **A failing check is a wrong assertion surprisingly often.** Investigate
  before "fixing" the app; several rounds here have proved the test wrong.
- **"Environmental" is a hypothesis until something MEASURED says so.**
  behaviour 40g×4 was carried for weeks as "a substitute-browser hit-testing
  artefact" and 27i as a layout quirk. Both were stale tests (#390, #392):
  40g tapped the corner of word 3:2:1's padded box, which the RTL neighbour
  3:2:2 paints over and rightly owns. `elementFromPoint` at the tap point
  would have said so on day one. Before baselining a failure as environmental,
  ask the page what is actually at the point, or show that the same check
  passes somewhere the environment differs.
- **A control can be perfectly correct and still unreadable.** v07.138's
  Save button was navy text on a navy background -- `#result a` (an ID rule)
  beat `.download-link` (a class), and every assertion passed because the
  element and its `download` attribute were both exactly right. Assert the
  rendered COLOUR against its own background, not the element's existence,
  and never leave two rules competing to colour the same thing.
- **A PASSING check can carry the same blind spot as the code it guards.**
  v07.127 asserted `element.hidden` — the property — and passed green while
  the buttons were really on screen, because `[hidden]` was being overruled.
  Assert the RENDERED result (computed display, a measured rect, real text),
  never the intent the code just expressed.
- **Say what was NOT done, and why.** Every round in the log that flagged a gap
  rather than silently working around it is why later rounds could pick it up.
