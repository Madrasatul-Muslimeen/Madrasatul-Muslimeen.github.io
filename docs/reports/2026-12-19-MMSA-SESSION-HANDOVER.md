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

## Where things stand (26 Dec 2026, Sydney)

- **Live:** v17.33 on `main`. **Next free version: v17.34** (re-read `main`). Session `session_01PL2xbMV8EJzx7bPof5eoDg`
  released v17.29 (J184, #2128), v17.30 to v17.32 (J183 steps 2a, 3a, 3b) and v17.33 (J182, #2126). J183 and J184 are
  done in the PCF; J182 waits for the Owner's phone check. Checked in headless browsers only, not on a real phone.
- **Release helper:** version bump by `allocate-version.py` (set `APP_VERSION_DATE` to the Sydney date), then
  `release-card.py`, offline files, commit, PR, merge pinned to the PR's head after CI (only brief-integrity,
  programme-ledger and programme-ledger-mutations fail). The QR bot adds a pictures commit to the release PR.
  In merge conflicts take `--theirs` for `app/offline-files.json` and regenerate; keep main's side for the QR `.jpg`s;
  keep both `RELEASES` lines (new one first) and add the same line to `app/js/version-history-data.js`.
- **Leads:** QR Lead 21 `session_01PL2xbNYh4kW4rX31swphmf`; Hadith Lead 19L `session_01PL2xbLCekStcRBXJnmnSLH`.
  Message them with `mcp__claude-code-remote__send_message` (SendMessage is refused from the cloud).

## Open pull requests and the queue, in order

1. **#2153 (J187, Poster page at larger text)** and **#2155 (J188, Word card WbW never splits a word):** not yet
   reviewed. Review by measurement and release.
2. **#2146 (Bangla draft chapter names for Musnad Ahmad):** needs a review and a version. Hadith Lead 19L was asked
   whether it goes now or after two re-reads; no answer yet.
3. **Small follow-ups sent to QR Lead 21:** no suite covers the student's read-only Marks wheel showing eight bands;
   the teacher view's empty text still says "Difficult or Need practice".
4. **HOLD #2110, #2117, #2138** (work files served by URL; the Owner's "where do the work files live" tick). Never run
   the pipeline's publish. Leave #1454. #2111 and #2116 look like stale PRs of released work (v17.20, v17.21): check, then close.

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

- A look on a real phone at v16.54 to v16.81.
- Bangla wording (now including v17.02's 171 Study time lines); archive.org uploads of 3 recitations.
- The account-save Rules step for Stumble unlocks (Owner Control Gate).
- Firestore Rules publish for v16.78 / v16.79 where needed (the Owner's GitHub approval).
- Whether older Hadith books change "the Prophet" / "Messenger of Allah" to the Rasulullah form.

## The Owner's rules to keep

- **Merge then check live (26 Dec 2026):** merge a measured-clean change as its own release, tell the Owner what to check on the
  live app, revert if wrong. A change already reported failing still needs its fix first. (Replaces the ABR-before-merge line.)

- **ABR reviews every PR before merge.** Send the repo and PR number to ABR; merge only after
  it says CLEAR. The session that wrote a change never reviews it.
- Building work (code, commits, pushes, merging cleared PRs) needs no permission. Design
  decisions are the Owner's: ask with tick boxes, in plain words.
- Any user-facing change in QR also goes to MSA's Quran Study, and the other way round.
- Every QR-visible release adds one line to `RELEASES` in
  `apps/qr/site/app/js/knowledge-data.js` in the same PR.
- Hadith wording: "Rasulullah Sallallahu A'laihi Wa Sallam" for every Messenger form, without
  (ﷺ); "Lord" becomes "Rabb" only where it means Allah.
- Scholars Database: classical works are the primary sources, not Wikipedia.
- Rule #1: hand over at about 30% context (about 120k tokens) to a fresh session.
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
