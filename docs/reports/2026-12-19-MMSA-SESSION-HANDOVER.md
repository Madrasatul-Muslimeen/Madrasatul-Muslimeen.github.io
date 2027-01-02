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

## Where things stand (2 Jan 2027, about 7:40 pm Sydney)

- **v18.42** on `main` and live on MSA (#2330). QR still showed 18.41 at 09:37 UTC (rebuilds hourly, often late). **Next free version: 18.43.**
- **Architect:** 168 (brief: `docs/reports/2027-01-02-ARCHITECT-168-BRIEF.md`). **Lead:** QR Lead 51 (`session_01PL2xbKyxGMLtRrcA6AH97U`).

## Job register (every open job; updated 2 Jan 2027)

| Job | Held by | State | Next step |
|---|---|---|---|
| **QR stuck on v18.41** (no invitation screen) | Architect | its hourly build is not running; connecting the repo was denied | the Owner allows it or presses Run workflow |
| J201 / J202 invite only, hidden from search | Owner | released v18.43, v18.44; Rules published | the Owner confirms MMSA and QR let them in |
| J07 Google Cloud Upgrade | Owner | due about 6 Jan 2027 | the Owner clicks |
| J203 Stumble saves to the account | QR Lead 51 | released v18.46 | the Owner's look |
| Three checks red on main (card panes, window, row) | QR Lead 51 | tracing | their PR |
| J200 Quick Task | Owner | released v18.40 | the Owner tries it |
| J195 editable titles | Owner | stage 4 released v18.41 (#2328) | the Owner looks; Stumble, Notes, Map headings are not editable yet |
| Feature discussions Home link | Owner | released v18.41 (shows only for `platformAdmin`) | the Owner says whether it shows |
| PC title-bar buttons | QR Lead 50 | released v18.42 | their tests PR (branch `claude/pc-titlebar-button-tests`): review and merge, no version |
| Calligraphic āyah number (QR) | QR Lead 50 | asked the Owner to point at it | none until answered |
| J198 Approach Card, J199 PC blocks, Mastery Wheel, Read on, J196, J179 | Owner | released | the Owner's looks |
| "Why this approach?" (v18.38) | Owner | released | the Owner checks Bangla drafts and three references |
| J106 Hadith page, Dua (J104), Health watch feature, Word-card mark look, Du'a pull-down list, Deriving Dua "?" | Leads/Owner | waiting on the Owner | none until answered |
| Red on main (`zab-*`, `behaviour.mjs`, audit parts) | Architect | Zab red is mostly window handles overflowing (`minimise.js`) | trace |
| #1454 K2 marks (draft), #2275 | nobody | leave | Owner's word |

## Open pull requests and the queue

1. QR Lead 50's title-bar tests PR (when opened). #2327 (166's brief) is history. Leave #1454.
2. Testing notes: `student-device` and `lang-switch` start their own server (own `PORT=`). QR's checks use port 8082. A new always-visible part must be redrawn in
   `applyAppLangChange()`. PC blocks need a mouse and 1100px (`pcBlocks: true` or QR_PC_BLOCKS=1).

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
- **v18.43** (2027-01-02): Hidden from search engines.
- **v18.44** (2027-01-02): Invite only.
- **v18.45** (2027-01-02): Approach words, ayah rosette.
- **v18.46** (2027-01-02): View names, card search, Stumble saving.
- **v18.47** (2027-01-02): a spelling fix in Why this approach.
- **v18.48** (2027-01-02): the computer Ayah card menu in two lines of five.
- **v18.49** (2027-01-03): the Approach Card Status in three sections.
