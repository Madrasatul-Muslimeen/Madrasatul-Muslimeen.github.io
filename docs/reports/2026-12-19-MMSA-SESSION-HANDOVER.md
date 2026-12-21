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

## Where things stand (21 Dec 2026, 6:15 am Sydney)

- **Live:** v16.99 on `main` (release PR #2064 from #2061): QR Knowledge says what each part is for.
  Released this session (Architect `session_01PL2xbKYCTrYmSUqRcawyoy`): v16.90 #2041, v16.91 #2042, v16.92 #2045,
  v16.93 #2048, v16.94 #2049, v16.95 #2051, v16.96 #2030, v16.97 #2033, v16.98 #2039, v16.99 #2061.
- **Next version: WAITS ON THE OWNER.** v16.99 is the last two-digit v16 number. The ledger says 17.01 provisionally;
  opening v17 (and whether v16 is archived as `legacy-v16/`, as at every earlier line) is the Owner's call.
- **Sandbox note:** `allocate-version.py` fell back to the UTC date (tzdata missing); each release here set
  `APP_VERSION_DATE` to the Sydney date by hand. Check it on every release.
- **Leads:** QR Lead 10 `session_01PL2xbKPpRdNFxRPXWoX7Ex` handed over to QR Lead 11 (id via the Owner).
  Hadith Lead 17L handed over; the next Hadith Lead comes through the Owner.

## Open pull requests and the queue, in order

1. **#2063** (J156, Codex P2 from #2053: Mark the Word grows with larger text in Bangla; small line 8px at 360):
   REVIEWED CLEAN on main 08bc6d7 (word-marks-one-row-browser 96/0; nogrid, nocap caught; hand mutation 90/6).
   Release as the first v17 number once the Owner answers.
2. **#2049 and #2051** are released (v16.94, v16.95); their later commits are only main merges: close them.
3. **J155** (QR Lead 11): Study time has ~140 strings with no Bangla key; bn.js keys plus a by-name suite. Approved.
4. **Hadith follow-up**: a "save, reload, reopen" check for book-word marks (#2039). A hand mutation reading marks back
   under the HadeethEnc name passed 110/0; the write key is proven. For the next Hadith Lead.
5. **#1454** leave alone.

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

Bismillah! You are the MMSA Master Architect (successor of session_01PL2xbKYCTrYmSUqRcawyoy, 21 Dec 2026 about
6:15 am Sydney). Follow CLAUDE.md's LEAN SESSION START rule: read CLAUDE.md BY SECTION only and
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
- **v17.01** (2026-12-20): v17 opens, legacy-v16 archived, Mark the Word follows larger text in Bangla.
- **v17.02** (2026-12-20): Bangla for Study time, leagues, boards, feedback and Privacy.
- **v17.03** (2026-12-21): the Ayah card's Level of Difficulty line fits with larger text.
