# MMSA and MSA-QR session handover — 19 Dec 2026

This is the **current** handover. `CLAUDE.md`'s "READ THIS SECOND" block names it, and
`tools/governance/allocate-version.py` adds every new release to the list at the bottom.
It replaces `docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md` (3,500 lines; history only now).
Keep this file short: under about 150 lines. When it grows, move old lines to
`docs/governance/brief-history.md`.

## Start a session lean (the Owner's rule, 19 Dec 2026)

Read `CLAUDE.md` by section (grep its headings first), then this file. Nothing else until the
job needs it. Find code with `rg -n`, then open only those lines. Never read a whole large file
(`app/quranrevival.html` 2.2 MB, `CHANGELOG.md` 2.4 MB, `firestore.rules` 220 KB,
`docs/governance/brief-history.md` 1 MB, the ledger JSON 490 KB). One fresh session per job.
Update this file at the end of each job and before you stop.

## Where things stand (2 Jan 2027, morning Sydney; v18.32 is the newest release)

- **v18.08** merged 28 Dec 2026 (#2257, d9090bea9). **v18.09** merged (#2258, 4d98e7eb5). **v18.10** merged (#2260, bf46e8c32). **v18.11** merged (#2262, c67316689). **v18.12** merged (#2265, cd9fe2558). **v18.13** merged (#2266, bedd71342). **v18.14** merged (#2268, e4d56b07f). **v18.15** merged (#2269, 18895f339). **v18.16** merged (#2270, 51d5b61a1). **v18.17** merged (#2272, 42f2db7ec; QR Lead 40's #2271). **v18.18** merged (#2274, 15563d9). **v18.19** merged (#2276, e3ec89f32). **v18.20** merged (#2277, 40cb469d2). **v18.21** merged (#2279, e9993eb5e). **v18.22** merged (#2281, fc4bdeec5; the Owner's eight marked screenshots). **v18.23** merged (#2282, 1188d05ea; the Asmaul Husna posters, #2280). **v18.24** merged (#2284, a101f28ec; the Approach Card marks, #2283). **v18.25** merged (#2285, b0eac7973; the Approach Card in the Owner's order, #2286). **v18.26** merged (#2287, b74c494cf; the wheel block shaking on a PC: its scroll bar's room is kept; `wheel-steady-browser`, which shows real scroll bars). **v18.27** merged (#2289, 71eb89c3d): the Approach Card beside the reading on a PC (#2288). **v18.28** merged (#2290, ac05c8de2): a new Note opens at once (a page kept ready). **v18.29** merged (#2291, 73e288178; the tidier Note block, #2293, and the red suites, #2292). **Next free version: 18.30**, for W1 of the windows asks (#2294, QR Lead 45). The Owner approved the drawing ("Build the windows", 1 Jan 2027, 09:55 UTC, in Lead 45's chat). Still red on `main`: only `heavy-account-speed` 2 (its own row below).
- **v18.32** merged (#2301, 84ce9788a; Writing Sheet one-line bar #2302, Note tab words #2303). Next free version: 18.33, on branch `release-v18.33`.
- **Architect:** Master Architect 166 (brief: `docs/reports/2027-01-02-ARCHITECT-166-BRIEF.md`; the current link is in the PMS, `meta/sessions`, row `mmsa`).
- **Leads:** QR Lead 49 is `session_01PL2xbKXMMwJAZdAgY4h7gP` (Lead 48 handed over 2 Jan 2027; 49 is at the session depth limit, so the Architect opens QR Lead 50). Its brief also carries: the 📌 title, one PCF write per session, its own row `qr` in `meta/sessions`, never merge or allocate versions. 📌 Hadith Lead 26L (`session_01PL2xbMYtgbeg8pPc1Mwjc9`).
- **Successors:** a session opens its own successor with `create_session` (the Owner, 2 Jan 2027); never ask the Owner.
- **QR rebuilds itself hourly**, often hours late. Check `quranrevival.github.io/app/js/qr-version.js`.

## Job register (every open job; updated 1 Jan 2027, morning Sydney)

| Job | Held by | State | Next step |
|---|---|---|---|
| Word card marks (#2318) | Architect 164 | released v18.37 (#2320) on the Owner's yes | leaves once the Owner has seen it |
| "Why this approach?" (#2321) | Architect 164 (QR Lead 50 built) | released v18.38 | the Owner checks the doubtful references and Bangla wording |
| Asmaul Husna description drafts | Owner | released v18.36 (#2316), live on MSA and QR | leaves once seen; ABR: members can read the raw draft text (a Rules choice); Owner's draft questions are in #2313's ABR comment |
| J195 stage 4 (#2315) | Architect 164 | measured clean on v18.36 | release as v18.37 once the Owner agrees to the one extra settings read on each signed-in page |
| `behaviour.mjs` red on main (9 lines and a timeout at line 1627), seen 2 Jan | Architect | not traced | trace before calling it old |
| Context fills too fast (Owner, 2 Jan 2027) | Architect 161 | done (#2304): `CLAUDE.md` 97,500 to 40,400 characters | leaves once the Owner has seen the answer |
| QuranRevival's hourly rebuild (GitHub switched it off, repository quiet 60 days) | Architect 161 | keep-alive added 2 Jan (the Owner: "Add the keep-alive"; QR PR 2); QR serves v18.33 | check once that a scheduled run shows `keep-alive` green, then the row leaves |
| **J198 BIG 1: ONE Approach Card (AC)**, v18 | QR Lead 46 builds; Architect reviews | 1a v18.01, 1b v18.06, 1c v18.08 (#2257), "Revise again" v18.09, 1d v18.10 (#2260); the Owner's order v18.25 (#2286); the computer layout v18.27 (#2288) | the Owner looks at the cards (the check that the writing sheet and "Notes on this āyah" open over the card in block 3 is in: `approach-card-study-tools-browser --over`, v18.15) |
| **J199 BIG 2: the PC in three blocks**, v18 | Architect | 2a v18.01, 2b v18.02, 2c v18.04, 2d v18.05 (#2253: The Map = folder tree in block 2, blank note in block 3) | the Owner looks at it; 2e is asked first |
| **The tidier Note block on a PC**, Attach takes a range or whole sūrah, "ONE AYAH View" in the middle of block 2's bar | QR Lead 46 | released v18.29 (#2293) | leaves once the Owner has seen it |
| **Windows that stay on the screen, PC** (Owner, 1 Jan 2027) | Architect | W1 to W4 released v18.31 (blank block 2 fix v18.30) | leaves once the Owner has seen them |
| Writing Sheet: a one-line floating bar | Architect 161 | released v18.32 (#2302) | leaves once the Owner has seen it |
| The Note's tab words on a phone | Architect 161 | released v18.32 (#2303); PCA change notice sent | leaves once the Owner has seen it |
| The slow Note and the shaking wheel (Owner, 1 Jan 2027) | Architect | released: v18.28 (a page kept ready, `warmNewNote()`), v18.26 (`scrollbar-gutter`) | leaves once the Owner has seen them |
| Mapping My Journey's first open on a slow phone (`heavy-account-speed` 2) | Architect 161 | v18.33: folder tree read beside the roster; English passes (3,380 ms), Bangla 4,075 ms against 3,700 | what is left is weight: Bangla catalogue 158 KB gzipped, `note-window.js` and friends 86 KB (would need to load after the tree); never raise the limit |
| Mastery Wheel blocks | QR Lead 46 | released v18.13 (#2266); the Owner's own screenshots of 1 Jan 2027 show 15 to 28 and 31 to 46 marked, as asked; centred in v18.22 | leaves once the Owner has seen v18.22 |
| Read on: end buttons; a chosen longer unit turns Read on on | Owner | released v18.19 (#2276); the wheel's Read and Play follow the same rule in v18.20 | the Owner looks at it, then this row leaves |
| J196 attempt counting | QR Lead 46 | stage 3 v17.66; listening count v18.07 (#2255); Related and Connected on Unit cards v18.11 (#2262); weekly and monthly report v18.14 (#2268) | the Owner looks at it, then close |
| J195 editable titles | QR Lead 49 | stages 1 to 3 released and ticked; stage 4 GO given 2 Jan | build stage 4 (top bar, other modules); `levelNames` depth becomes `titleT("level.depth")` |
| Owner, 2 Jan 2027: five asks (chips, Edit bookmark, āyah number, notice, tablet wheel) | Architect 162 | released v18.35 (#2311); at 800px the wheel still has space around it | leaves once the Owner has seen them |
| Bangla version date shows an English month ("1.Jan.2027"); `bangla-sweep-v09146` fails on it | Architect 161 | reported by QR Lead 47 | `js/version.js` builds the label with English months on the Owner's rule (J141): check before changing it |
| Rules: user guide read + Stumble unlock save | Owner, then Architect 163 | tested file and guide sent 2 Jan (#2309) | Owner publishes; Architect syncs `firestore.rules` and wires the Stumble page |
| J106 Hadith Study page | Hadith Lead | 26L idle | open a fresh Lead only when there is work |
| Older Hadith books to the Rasulullah form | Architect 162 | released v18.34 (display-time fold) | leaves once the Owner has seen it |
| Dua module (J104) | Dua Lead | idle | nothing is built until the Owner ticks it |
| Health: watch feature | Owner | Health Lead waits for the X post text and what "watch" means | none until answered |
| Red on main, all older than v18 | Architect | both lists traced and cleared (v18.15, v18.16); eight real app faults were behind them | keep: trace a red suite before calling it old; choose a longer unit only with Read on or the Mushaf on (`goReadOn`); a suite with `legacyTools` measures buttons no reader has |
| Word card: word-progress and meaning marks | QR Lead 49 | the Owner, 2 Jan: "Progress A, Meaning C, Title B" and "Title, with ring" | build; Architect reviews |
| Dua Memorising: pull-down of the Qur'an's du'ās (Owner, 31 Dec 2026; "All 64", 2 Jan 2027) | qr-building builder | built in v18.39 (app/js/quran-duas.js, the card's "Choose a du'ā of the Qur'an") | ABR review, merge, then the Owner looks |
| v18.22, the Owner's eight marked asks (1 Jan 2027) | Architect | built and released in v18.22 | the Owner looks at them, then this row leaves |
| Stumble lessons for all sūrahs, āyah by āyah (Owner, 2 Jan) | Architect 163 | asked: automatic drafts or hand-written Juz 30 | wait for the answer |
| Old red checks QR Lead 47 reports on main too (not re-checked by 160): `writing-sheet` 2, `writing-sheet-popout` 8, `ayah-card-row` 2, Bangla sweep v09146 8 (the version-and-date label stays English) | Architect 161 | reported 1 Jan | trace each before calling it old; the date label may be a real Bangla fault |
| J200 Quick Task button / Zab | Architect 166 | released v18.40 (#2326), live on MSA | the Owner tries it; check QR serves v18.40; then the row leaves |
| J201 Stop existing users' access (Owner, 2 Jan) | Owner, then Architect 166 | Owner: keep all data, only them, their wife and children; told to Disable the other accounts in Firebase console | ask if done; a family-only sign-up lock would need a Rules change the Owner publishes |
| Home menu link (Owner only) to the feature discussions file, its PLANS section (recitation AI added as plan 2) | Architect 164 | file to be confirmed | build on the Owner's yes |
| #1454 K2 marks (draft) | nobody | leave it | Owner's word needed |

## Open pull requests and the queue, in order

1. Only #1454 (leave it) and #2275 (its own author closes it). Auto mode may block a merge command: finish other work, then make the exact merge
   command the last call, so the Owner gets a permission question. Merge pinned to the newest head.
2. **J195 rule (until stage 4 is done):** every Architect and Lead handover carries J195 and adds one plan line in its
   one PCF write. Stages 1 to 3 released and ticked; stage 4 after J198.
3. Small nit for a later QR PR: `levelNames` near quranrevival.html:22912 still has `depth: t("Depth")`.
4. Never run the pipeline's publish. Leave #1454.

5. Testing notes: `student-device` and `lang-switch` start their own server: give each side-by-side copy its own `PORT=`. QR's checks use port 8082 (never serve another copy there). A suite can finish only if its time limit allows:
   run student-tools, student-device and lang-switch with `--width=`. A new always-visible part must be redrawn in
   `applyAppLangChange()`. The PC blocks need a mouse and 1100px; the harness gives the single-window layout unless a suite passes `pcBlocks: true` (or QR_PC_BLOCKS=1).

## J199, how the blocks hold windows (28 Dec 2026)

- **Never move an iframe in the page: it reloads and loses typing.** A window stays where it lives and is laid over its block (`.pcb-act`; the
  `acts` list in `quranrevival.html`, `block: "approaches"` for the tree). The Map is two pages: the tree (`side=1`) and the Note window (`new=1`,
  `lazy=1` for the blank sheet); they keep in step on a BroadcastChannel (`pair`).
- Long suites take `--part=N/M` (the three approach-card suites) or `--only=en390` (`journey-note-pane`): run 4 to 6 copies side by side.
- Tests: `pc-blocks-browser.mjs --acts` (114) and `--map` (66), each with `--prove [--only=NAME]`, plain (147), `--look`. `QR_PC_BLOCKS=1` runs any other suite in the blocks.
- The clone in a fresh container is shallow: `programme-ledger` then reports "not an ancestor" falsely; trust GitHub's after-merge run.
- A fresh container has no `node_modules`: `mkdir -p node_modules && ln -s "$(npm root -g)/playwright" node_modules/playwright` (git-ignored).
- `study-note-boundary` needs one old commit in a shallow clone: it prints the `git fetch` line to run.

## The Owner's one-PCF-write rule (25 Dec 2026), copy word for word into every successor's brief

THE OWNER'S RULE (25 Dec 2026): ONE PCF UPDATE PER SESSION.
Every write to the PCF shows me an "Allow once" card, so write to the PCF only once per session, not after every step.
1. While you work, keep a running list of every PCF change you would make (new jobs, status changes, act lines, Done lines, replies, ticks) in a file in your scratchpad, each with its real UTC time (date -u +%Y-%m-%dT%H:%M:%SZ).
2. Send progress to your Architect or coordinator by message in the meantime, not through the PCF.
3. Write the whole list to the PCF in ONE db_write call (up to 50 ops; read each document first and pin every op with ifVersion) just before you hand over or stop, and after any job the Owner is waiting to see closed.
4. Exception: if you need the Owner's tick on a question, write that one item at once, since the Owner can only answer what is in the PCF.
5. Every other PCF rule still applies: write only to your own project's paths, use full times, put a Done line with a one-line W-T-P-E-O check on each closed job, and never hide or delete the Owner's text.
6. Copy this rule, word for word, into every successor's brief.
Also (Owner, 26 Dec): decide successors, handovers and ways of working by efficiency, quality and cost without asking; only real product decisions go to the Owner.

## Waiting on the Owner (do not nag)

- A look at v18.05 (The Map) and v18.04 (Note, Writing sheet, Poster) on a PC, at v18.02 (tap a sūrah, a word, an āyah) and at v18.03 (a saved page, sūrah or juz bookmark opens whole).
- A look on a real phone at v16.54 to v16.81.
- Bangla wording (now including v17.02's 171 Study time lines); archive.org uploads of 3 recitations.

## The Owner's rules to keep

- **Numbered Architect sessions (the Owner, 1 Jan 2027: "give your sessions numbering too so i know which one is latest"):** the title is
  "📌 MMSA · Master Architect N", N one higher than the session before (157 on 1 Jan 2027). On handing over, take off the 📌 and add
  "(handed over)"; the number stays. Copy this rule into every successor's brief.

- **Merging needs no permission (28 Dec 2026):** "No permission required for merging. RULE". Details and limits in `CLAUDE.md`.
- **Merge then check live (26 Dec 2026):** merge a measured-clean change as its own release, tell the Owner what to check on the
  live app, revert if wrong. A change already reported failing still needs its fix first. (Replaces the ABR-before-merge line.)

- **ABR reviews every PR before merge** (replaced on 26 and 28 Dec by the two rules above; kept as history). Send the repo and PR number to ABR; merge only after
  it says CLEAR. The session that wrote a change never reviews it.
- Building work (code, commits, pushes, merging cleared PRs) needs no permission. Design
  decisions are the Owner's: ask with tick boxes, in plain words.
- Any user-facing change in QR also goes to MSA's Quran Study, and the other way round.
- Every QR-visible release adds one line to `RELEASES` in
  `apps/qr/site/app/js/knowledge-data.js` in the same PR.
- Hadith wording: "Rasulullah Sallallahu A'laihi Wa Sallam" for every Messenger form, without
  (ﷺ); "Lord" becomes "Rabb" only where it means Allah.
- Scholars Database: classical works are the primary sources, not Wikipedia.
- **Rule #1: hand over at about 30% context, by yourself, without being told.** After EVERY release, and before starting any new ask, call
  `get_session` and read `context_usage`: at 30% or more the next thing you do is the handover. A new ask that arrives then goes into the brief,
  not into the old session. (Master Architect 157 ran on past 60% from release to release until the Owner had to say "Change your session. Why
  can't you be on your rule following?", 1 Jan 2027.)
- Rules, auth, tenancy and permanent keys are Owner Control Gates. Additive changes only.

## How to release (short form)

`ARCHITECT.md` sections "Version allocation" and "Merging", and "RELEASE STEPS" in
`docs/governance/NEW-SESSION-PROMPT-2026-12-13.md`: `python3 tools/governance/allocate-version.py`
then `python3 -I tools/governance/release-card.py`, regenerate offline files, then merge pinned
to the head SHA. Known failures that also fail on clean main: item 6 of that prompt.

## Releases since this handover was written

- **v16.81** (2026-12-19): Learn next no longer freezes a phone when it opens again.
- **v16.82** (2026-12-19): Stumble Surah and Ayah pull-downs.
- **v16.83** (2026-12-19): Hadith pane lists the whole chapter.
- **v16.84** (2026-12-19): Bukhari draft kitab names.
- **v16.85** (2026-12-19): Tablet ONE Ayah Read bar in one row.
- **v16.87** (2026-12-20): Scholars Database v1.56: freeze switch, century card boxes.
- **v16.88** (2026-12-20): Tablet full screen keeps nav buttons.
- **v16.89** (2026-12-20): Stumble every ayah.

## Releases since this handover was written
- **v16.90** (2026-12-20): Mark the Word six in one row.
- **v16.91** (2026-12-20): Connected ayat fast with no Note.
- **v16.92** (2026-12-20): Related hadith Arabic +10%.
- **v16.93** (2026-12-20): Ayah card without Status of Hifz, Related ayat as a row (#2048).
- **v16.94** (2026-12-20): Names chips markable from the Word card (#2049).
- **v16.95** (2026-12-20): Stumble retry and Owner review re-choose (#2051).
- **v16.96** (2026-12-20): Hadith Words on the Books reader (#2030).
- **v16.97** (2026-12-20): Hadith word dictionary (#2033).
- **v16.98** (2026-12-20): Hadith marks on Musnad Ahmad and Saheeh Bukhari words (#2039).
- **v16.99** (2026-12-20): QR Knowledge says what each part is for (#2061).
- **v17.01** (2026-12-20): v17 opens, legacy-v16 archived, Mark the Word follows larger text in Bangla.
- **v17.02** (2026-12-20): Bangla for Study time, leagues, boards, feedback and Privacy.
- **v17.03** (2026-12-21): the Ayah card's Level of Difficulty line fits with larger text.
- **v17.04** (2026-12-21): People invites: Name, Edit, Archive.
- **v17.05** (2026-12-21): Mushaf labels rem, Search row min-width.
- **v17.06** (2026-12-21): Explore grows with larger text.
- **v17.07** (2026-12-21): Screensaver bar fits larger text.
- **v17.08** (2026-12-24): Explore QCR and Asma lists grow with larger text.
- **v17.09** (2026-12-24): QR gets the Install card.
- **v17.10** (2026-12-24): Catalogue Approaches Guide opens wide.
- **v17.11** (2026-12-25): Read on tablet bar one row.
- **v17.12** (2026-12-25): Read on full-screen tablet bar keeps play and stop.
- **v17.13** (2026-12-25): Connector words list.
- **v17.14** (2026-12-25): Word by Word on a Page unit.
- **v17.15** (2026-12-25): Asma Name page larger text.
- **v17.16** (2026-12-25): QR Asma larger text.
- **v17.17** (2026-12-25): Surah list no home flash.
- **v17.18** (2026-12-25): Status above Take.
- **v17.19** (2026-12-25): Ayah card Approach numbers.
- **v17.20** (2026-12-25): ONE Ayah View direction.
- **v17.21** (2026-12-25): Journey view row larger text.
- **v17.22** (2026-12-25): Writing sheet rows larger text.
- **v17.23** (2026-12-25): Pop-out writing paper top bar wraps.
- **v17.24** (2026-12-25): Home Version History in MSA and QR.
- **v17.25** (2026-12-26): Word card Forms pop-up full screen.
- **v17.26** (2026-12-26): Study Options reordered.
- **v17.27** (2026-12-26): Owner-only Musnad AI translation tick on.
- **v17.28** (2026-12-26): Eight levels of understanding on the Ayah card.
- **v17.29** (2026-12-26): ONE AYAH view note with help tips.
- **v17.30** (2026-12-26): Eight levels on hadith cards.
- **v17.31** (2026-12-26): Marks wheel eight bands.
- **v17.32** (2026-12-26): Teacher view eight levels.
- **v17.33** (2026-12-26): Poster Back keeps the reading view.
- **v17.34** (2026-12-26): Larger text: Poster page and Word card WbW facts.
- **v17.35** (2026-12-26): Musnad Ahmad Bangla draft chapter names.
- **v17.36** (2026-12-26): Learn next at larger text.
- **v17.37** (2026-12-26): Learn and Practise window at larger text.
- **v17.38** (2026-12-26): Know Your Status at larger text.
- **v17.39** (2026-12-26): Hadith draft English names: the honorific.
- **v17.40** (2026-12-26): ONE Ayah row at the bottom.
- **v17.41** (2026-12-26): draft English chapter names follow the wording rules.
- **v17.42** (2026-12-26): How You Already Knew this Word on the Marks wheel.
- **v17.43** (2026-12-26): Surah list Page tab and bookmark; card sections under switches.
- **v17.44** (2026-12-26): Aʿūdhu and Bismillah as two closed chips (J192).
- **v17.45** (2026-12-26): Stumble lists: an open entry stays on a phone screen.
- **v17.46** (2026-12-26): teacher view empty line covers every level but Easy.
- **v17.47** (2026-12-26): Āyah card Full text words to the Word card; the card's controls above the āyah on a PC.
- **v17.48** (2026-12-27): J195 stage 1: editable titles.
- **v17.49** (2026-12-27): Edit titles for Prime too.
- **v17.50** (2026-12-27): the Mushaf opening line on split pages.
- **v17.51** (2026-12-27): Mark as read; Knowledge page.
- **v17.52** (2026-12-27): the Word card's section order.
- **v17.53** (2026-12-27): Knowledge: background of thought for counting attempts.
- **v17.54** (2026-12-27): J195 stage 2: 15 more renameable headings.
- **v17.55** (2026-12-27): Range bookmarks open with Read on.
- **v17.56** (2026-12-28): the bigger Home menu.
- **v17.56** (2026-12-27): Numbered Approach squares.
- **v17.57** (2026-12-28): the fast new Note.
- **v17.58** (2026-12-28): User Guide in Home (MSA edits, QR shows marked sections).
- **Note (v17.58, User Guide):** `appSettings/userGuide` is the one appSettings document anyone may read (firestore.rules, once the Owner publishes `docs/proposals/user-guide-read.DEPLOYMENT-candidate.rules`). It deliberately carries **no `createdBy` and no `createdAt`** (no account id in a public document, ABR on #2217): `js/user-guide-store.js` saves it with one whole-document `setDoc` of title, sections, `schemaVersion` and `updatedAt` only, not the envelope's `createDocument`. Do not add them back; `tools/i18n-verify/user-guide.mjs` fails if anyone does.
- **v17.59** (2026-12-28): Read on off keeps the reader on the same āyah.
- **v17.60** (2026-12-27): Read on menu buttons.
- **v17.61** (2026-12-27): Attempts counted.
- **v17.62** (2026-12-27): Home menu follows a language switch.
- **v17.63** (2026-12-28): Menus and tabs take the Owner's titles.
- **v17.64** (2026-12-28): More acts count as attempts.
- **v17.65** (2026-12-28): Asma ul Husna counts study time.
- **v17.66** (2026-12-28): the Unit card laid out like the Ayah card (#2241).
- **v18.01** (2026-12-28): the PC in three blocks and the ONE Approach Card.
- **v18.02** (2026-12-28): J199 stage 2b: block 2 holds the page and the cards.
- **v18.03** (2026-12-28): J197: whole-unit bookmarks.
- **v18.04** (2026-12-28): J199 stage 2c: actions open in block 3.
- **v18.05** (2026-12-28): J199 stage 2d: The Map in the blocks.
- **v18.06** (2026-12-28): J198 stage 1b: Listening, Word by Word and Hifz tools.
- **v18.07** (2026-12-28): J196: listening is counted.
- **v18.08** (2026-12-28): Approach Card tools 1c.
- **v18.09** (2026-12-28): Revise again.
- **v18.10** (2026-12-29): Approach Card tools 1d.
- **v18.11** (2026-12-29): Related and Connected on the Unit cards.
- **v18.12** (2026-12-29): the Notes pane unit picker in the ONE Ayah view.
- **v18.13** (2026-12-29): the Mastery Wheel's two marked blocks.
- **v18.14** (2026-12-29): the attempts report, this week and this month.
- **v18.15** (2026-12-29): end-of-unit prompt in Read on, old red tests traced.
- **v18.16** (2026-12-29): Mushaf step fix, second red list.
- **v18.17** (2026-12-29): Mastery Wheel numbers on the screen.
- **v18.18** (2026-12-31): the Notes tab in Mapping My Journey and Deriving Dua's checklist at the bottom.
- **v18.19** (2026-12-31): Read on's end buttons and a reader's longer unit turning Read on on.
- **v18.20** (2027-01-01): Wheel Read keeps the unit; notebook kept.
- **v18.21** (2027-01-01): Bangla numbers in the Approach Card's list.
- **v18.22** (2027-01-01): the Owner's eight marked asks.
- **v18.23** (2027-01-01): our own Asmaul Husna posters.
- **v18.24** (2027-01-01): the Approach Card's section line, unit label and closed question.
- **v18.25** (2027-01-01): the Approach Card in the Owner's order.
- **v18.26** (2027-01-01): The wheel block no longer shakes on a computer.
- **v18.27** (2027-01-01): the Approach Card beside the reading on a computer.
- **v18.28** (2027-01-01): a new Note opens at once.
- **v18.29** (2027-01-01): the Note tidied on a computer; Attach takes a range or a surah.
- **v18.30** (2027-01-01): a folded card never leaves block 2 blank on a PC.
- **v18.31** (2027-01-01): windows on a PC: close, several at once, arrange, fold.
- **v18.32** (2027-01-01): Writing Sheet one-line bar; Note tab words.
- **v18.33** (2027-01-01): Mapping My Journey folder tree read sooner.
- **v18.34** (2027-01-01): Hadith full title in more places.
- **v18.35** (2027-01-01): Ayah chips, Edit bookmark, ayah number, wheel.
- **v18.36** (2027-01-01): Asmaul Husna descriptions, drafts and publishing; Names 133-135.
- **v18.37** (2027-01-01): Word card stage colours, ring and meaning count.
- **v18.38** (2027-01-02): Approach Card: Why this approach.
- **v18.39** (2027-01-02): the Qur'an's 64 du'ās on the Dua Memorising card.
- **v18.40** (2027-01-02): J200 Quick Task.
- **v18.41** (2027-01-02): J195 stage 4 titles; Owner link.
- **v18.42** (2027-01-02): PC block title-bar buttons.
