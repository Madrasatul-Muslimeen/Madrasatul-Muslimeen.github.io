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

## Where things stand (20 Dec 2026, 1:45 pm Sydney)

- **Live:** v16.89 on `main` (8f0e9d0, release PR #2046 from #2037): Stumble pull-downs list every sūrah and āyah.
- **Next free version:** v16.90. v16.86 and v16.77 were never used. Never release a number lower than main's.
- **MMSA Architect:** `session_01PL2xbJ5ao54uDVqk49wdUe` handed over here at 30% context. Its session chain is at
  the depth limit (8 of 8), so it could not start a successor: **the Owner starts the next Architect from the
  prompt at the end of this file.** The Owner (19-20 Dec): merge without waiting for ABR when the measured review
  is clean. Auto mode blocks the merge call: do all other work, then end the turn with the exact merge call
  (`gh api -X PUT .../pulls/N/merge -f sha=<head> -f merge_method=merge`) so the Owner is asked.
- **QR Lead 9:** `session_01PL2xbJgt4zUkZX1EeScqUA`. **Hadith Lead 17L:** `session_01PL2xbM8WjLL4CjuJpsrxnc`
  (handing over; its handover is PR #2047, docs only).

## Open pull requests and the queue, in order

1. **#2041** (J150 (1), Mark the Word six in one row): REVIEWED CLEAN on main 2e9a72f (62/0; nogrid, nocap,
   nosubcap caught; hand mutation at 320px caught; apps-build-check 63/0). Release as **v16.90**.
2. **#2042** (J151 (6), Connected āyāt fast with no Note): CLEAN (4/0; noskip caught; hand mutation caught;
   ayah-connected-browser 49/0, ayah-connected 13/0). **v16.91**.
3. **#2045** (J151 (5), hadith Arabic +10%): CLEAN (24/0; old caught; hand mutation 1.7rem caught;
   ayah-related-hadith-browser 104/0; one timing failure there did not repeat). **v16.92**.
4. **#2048** (J151 (3)(4), shared ayah-action-sheet.js): NOT yet reviewed. The Lead names failures that also fail
   on clean main: quran-ayah-action-sheet (8 Mushaf preconditions), ayah-card-panes (crashes at 📖), show-hide-switch
   (B). Compare BY NAME in a worktree of origin/main (PORT=8081, QR_BASE). Check the approval conditions.
5. **#2049** (J150 (2), Names chips markable): CLEAN (known-names-markable 48/0, known-groups-settings-sync 33/0,
   bangla-marks 138/0; 5 named mutations and a hand mutation caught). Rules: kindsOk() bounds only map size, so no
   Rules change. Owner chose "A: accept" for the legacy-v15 Codex P2 (in QR Lead 9's chat, recorded in the PR body).
6. **QR Lead 9's J154 PR** (Codex P2s from #2046: Stumble retry on a failed sūrah, Owner review toggle): opens now.
7. **Hadith #2030** (Words on Books-reader hadith): CLEAN after 17L added Muslim (passage cards): 96/0, hand
   mutation caught. MSA-only: no QR RELEASES line. Then **#2033** (dictionary) and **#2039** (book word marks;
   Owner Control Gate MET: the Owner's words verified by get_event in 17L's session, c698d1bf "Mark on Hadith Words.
   Fine." and 28ef9b4d "Marks on Book: Musnad-Ahmad, Saheeh-Bukhari."; firestore.rules accepts any [a-z0-9-]{1,40}
   collection, no Rules publish). Known gap: keys-teacher-view reads only hadeethenc.
8. **#2047** 17L's handover, docs only. **#1454** leave alone.

## New Owner asks still to ask (20 Dec, via QR Lead 9; PCF items under MSA)

- **People window:** Name column beside the email, edit and delete. Tenancy is an Owner Control Gate; D6/I4 forbid
  client-side delete. Ask with tick boxes: delete = Archive (recommended) / Revoke access / both; edit = name only
  (recommended) / name and role. (The first ask was lost to a worker restart.)
- **QuranRevival installable:** quranrevival.github.io ALREADY ships qr.webmanifest and /app/sw.js. Ask what the
  Owner meant: People window inside QR / a visible Install button / both.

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

## Prompt for the next Architect (the Owner pastes this into a fresh session)

Bismillah! You are the MMSA Master Architect (successor of session_01PL2xbJ5ao54uDVqk49wdUe, 20 Dec 2026 about
1:45 pm Sydney). Follow CLAUDE.md's LEAN SESSION START rule: read CLAUDE.md BY SECTION only and
docs/reports/2026-12-19-MMSA-SESSION-HANDOVER.md; nothing else unless the job needs it. git fetch origin main.
PCF https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ, doc p/mmsa (field monitor first and last; What's New is
the `manual` list, new item right after id wn-head, id wn-vXXYY). Work the queue in the handover's "Open pull
requests and the queue" in order with its RELEASE STEPS (docs/governance/NEW-SESSION-PROMPT-2026-12-13.md) and
review by measurement. Merge without waiting for ABR when the measured review is clean; auto mode blocks the
merge call, so end the turn with it as the LAST call. Tell QR Lead 9 and Hadith Lead 17L (or its successor) your
session id. Sandbox: mkdir -p node_modules && ln -sfn /opt/node-tools/node_modules/playwright node_modules/playwright;
(setsid nohup node serve.js >/tmp/s8080.log 2>&1 &) from the repo root; restart it after any worker restart
(suites then fail 0/N with ERR_CONNECTION_REFUSED). Hand over at about 30% context.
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
