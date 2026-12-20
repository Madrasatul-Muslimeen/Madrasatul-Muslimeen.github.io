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

## Where things stand

- **Live:** v16.84 on `main` (20 Dec 2026): Bukhari's kitabs show draft English names (from #1810).
- **Next free version:** v16.85 (`nextUnallocated` in `docs/governance/programme-integration-ledger.json`;
  v16.77 was never used).
- **Since 14 Dec** the Architect and QR Lead sessions were paused or out of their limit, so
  v16.54 to v16.81 were built by the Owner's main Claude chat and its building channels. Each
  PR was reviewed by ABR (the Owner's review channel) before merge. Read their CHANGELOG
  entries by `rg -n "^## v16\.(5[4-9]|[67][0-9]|8[01])" CHANGELOG.md`, not by reading the file.
- **MMSA Architect:** `session_01PL2xbJyctrPkHiAvVy7nsr` (from 20 Dec). The Owner (19-20 Dec): merge without
  waiting for ABR when the measured review is clean, to save usage.
- **MSA-QR Lead:** its queue (A3, B2, B3, B4, B5) is all merged (v16.32 to v16.35, v16.37).
  QR Lead 8 (`session_01PL2xbMwZxHNGi7kndUvqY9`) is building two more 19 Dec QR jobs; the Architect releases them.
- **Hadith Lead:** 17L, `session_01PL2xbM8WjLL4CjuJpsrxnc` (from 20 Dec): first job is a report to the Owner on
  word-by-word Hadith study (PCF MSA J03); no building until the Owner answers.

## Open pull requests

- **#1810** closed as superseded (20 Dec): its Bukhari names shipped in v16.84; the rest was already on main.
- **#1454** K2 marks (base `claude/j03-k0-marks`): old; leave alone.

## Next jobs, in order

1. Refresh the PCF status line `p/mmsa.monitor`: it still says "PAUSED, main is v16.53".
2. What's New lines in `p/mmsa.manual` are missing from v16.28 on (ask the Owner once before
   back-filling; do not nag).
3. The Architect's standing job when nothing else is open: audit Hadith, Dua, Seerah and the
   shared tools feature by feature.
4. Hadith books that still have no draft English chapter names: compare
   `tools/hadith-data-pull/output/openiti-release/split/` with
   `tools/hadith-data-pull/output/chapter-en-draft/` and `DRAFT_EN_BOOKS` in
   `app/js/hadith-chapter-en-draft.js`. Steps: `docs/governance/NEW-SESSION-PROMPT-2026-12-13.md` item 1.

## Waiting on the Owner (do not nag)

- A look on a real phone at v16.54 to v16.81.
- Bangla wording; archive.org uploads of 3 recitations.
- The account-save Rules step for Stumble unlocks (Owner Control Gate).
- Firestore Rules publish for v16.78 / v16.79 where needed (the Owner's GitHub approval).
- Whether older Hadith books change "the Prophet" / "Messenger of Allah" to the Rasulullah form.

## The Owner's rules to keep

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
