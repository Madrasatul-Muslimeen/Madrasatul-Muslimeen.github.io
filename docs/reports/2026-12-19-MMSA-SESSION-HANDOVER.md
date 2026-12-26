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

## Where things stand (25 Dec 2026, Sydney)

- **Live:** v17.14 on `main`. Session `session_01PL2xbMB1JscWQL2SF47TKt` released v17.11 (J165, PR 2092), v17.12 (J164, PR 2093), v17.13 (J168, PR 2094), v17.14 (J167, PR 2095). Earlier: v17.10 (PR 2084, merge 7a762d6). Released by Architect `session_01PL2xbKnqHZ6wp4xJim28p7`:
  v17.04 (People invites: Name, Edit, Archive/Restore, J: the People window, DONE), v17.05, v17.06, v17.07 (QR Lead
  13/14 larger-text audit), v17.08 (J162), v17.09 (J163 QR Install card; the Architect added a wait for the first-visit
  splash in `tools/apps/qr-verify/install-browser.mjs`), v17.10 (J166 Catalogue Approaches Guide opens wide).
- **Next free version: v17.15.**
- **Release tool call shape:** `APP_VERSION_DATE=<Sydney date> python3 tools/governance/allocate-version.py 17.NN 17.MM "SHORT" "NOTE" "$(cat /tmp/ms)" "$(cat /tmp/cl)"` (version WITHOUT the `v`; a `v` gives `vv`),
  then `python3 -I tools/governance/release-card.py 17.NN`, `node tools/offline/build-offline-files.mjs`, commit, push `release-v17.NN`, open a
  NON-draft PR, wait for CI. Only `brief-integrity`, `programme-ledger`, `programme-ledger-mutations` fail pre-merge: comment that, then merge pinned to the head SHA as the LAST call.
- **Sandbox note:** `allocate-version.py` falls back to the UTC date. Set `APP_VERSION_DATE` by hand. The test server dies on a worker
  restart (suites then fail 0/N, ERR_CONNECTION_REFUSED): restart it. QR suites need `node tools/apps/build-app.mjs qr` first, then
  `node tools/apps/serve-app.mjs build/qr &`.
- **Leads:** QR Lead 16 `session_01PL2xbJYjgmbXrpJVzrvLGW` (took over from Lead 15 on 25 Dec; drives the four PRs below; Lead 15 is finished). J166 was done by the Architect. The next Hadith Lead comes through the Owner.
- **Done 25 Dec:** PCF `p/mmsa.monitor` rewritten; main's checks green after v17.13. **Decided 25 Dec (Owner, "No"):** the What's New back-fill (v16.90 to now) in the PMS manual is NOT wanted; do not write it or ask again. Release notes follow the Owner's rule in CLAUDE.md (🆕 Version History: Home > Version History, "What's NEW in v…").
- **Release gotcha:** the QR-knowledge bot pushes a "pictures" commit onto a release PR, so a merge pinned to your head gets 409: re-read the PR head and pin to that (it only adds images; CI results of your own commit stand).

## Open pull requests and the queue, in order

1. **Review and release these four READY PRs, in order: #2085 (J165 Read on tablet one row), #2087 (J164 Read on full-screen tablet keeps play/stop), #2088 (J168 Learn next Connector words list; the Bangla wording awaits the Owner, PCF J168 n168b), #2090 (J167 WbW on a Page unit: "Study this page"; shared file bn.js only, two new Quran keys).** Each is against v17.10, so merge order matters for `app/offline-files.json` only (regenerate). Method: fetch `refs/pull/N/head`, merge into a test branch from fresh `origin/main` (take `--theirs` on `app/offline-files.json` and regenerate), read the diff, run the PR's suite and neighbours by exit code, one hand mutation of your own, `node tools/apps/apps-build-check.mjs`, then release.
2. **Hadith follow-up**: a "save, reload, reopen" check for book-word marks (#2039). For the next Hadith Lead.
3. **Known baseline, left alone:** the shared ayah-copy header is about 10px too wide at 320px, English, 24px text (shared; a possible job).
4. **#1454** leave alone. #2049, #2051, #2081 are closed.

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

## Prompt for the next Architect (the Owner pastes this into a fresh session)

Bismillah! You are the MMSA Master Architect (successor of session_01PL2xbKnqHZ6wp4xJim28p7, 25 Dec 2026). Follow CLAUDE.md's LEAN SESSION START
rule: read CLAUDE.md BY SECTION only and docs/reports/2026-12-19-MMSA-SESSION-HANDOVER.md; nothing else unless the job needs it. git fetch origin main.
First check "Where things stand" (PCF https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ, doc p/mmsa: field monitor first and last;
every write pinned with ifVersion and a full UTC `at`; no What's New lines there any more, see CLAUDE.md's 🆕 Version History rule). Then work the queue
in "Open pull requests and the queue" with the RELEASE STEPS (docs/governance/NEW-SESSION-PROMPT-2026-12-13.md) and review by measurement. Merge without
waiting for ABR when the measured review is clean; auto mode may block the merge call, so end the turn with it as the LAST call. Tell QR Lead 16
(session_01PL2xbJYjgmbXrpJVzrvLGW) your session id. Next free version: v17.11. Sandbox: mkdir -p node_modules && ln -sfn /opt/node-tools/node_modules/playwright
node_modules/playwright; (setsid nohup node serve.js >/tmp/s8080.log 2>&1 &) from the repo root. Hand over at about 30% context USED (not 70%).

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
