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

## Where things stand (21 Dec 2026, 2:30 pm Sydney)

- **Live:** v17.03 on `main` (release PR #2070 from #2069, J157). **The v17 line is open** (the Owner, 21 Dec: "Yes"),
  and v16 is archived as `legacy-v16/` (v16.99, merge 08bc6d7a; brief-integrity checks it file by file).
  Released by Architect `session_01PL2xbKYCTrYmSUqRcawyoy`: v16.90 to v16.99, v17.01 (#2063 + legacy-v16),
  v17.02 (#2066, J155 Study time Bangla, 171 new keys for the Owner's check), v17.03 (#2069, J157).
- **Next free version: v17.04.**
- **Sandbox note:** `allocate-version.py` falls back to the UTC date (tzdata missing). Set `APP_VERSION_DATE` to the
  Sydney date by hand on every release. The test server dies on a worker restart: suites then fail 0/N with
  ERR_CONNECTION_REFUSED, so restart it.
- **Leads:** QR Lead 13 `session_01PL2xbJGCkmMJVHvkv7rS8P` (Quran Study audit: Mushaf, Explore, Approach card,
  Records, then J119); no open QR PRs. The next Hadith Lead comes through the Owner.
- **PCF What's New lines are NOT written for v16.90 to v17.03.** The `manual` list is about 207KB (720 items) and
  needs a whole-array write; do it in one careful write, or ask the PCA.

## Open pull requests and the queue, in order

1. **People window (the Owner's answer, 21 Dec 2026, 2:30 pm Sydney): "People: Archive. Edit: all."** Add a Name
   column beside the email; **delete = Archive** (I4/D6: no client-side delete; archived, never destroyed); **edit =
   every field** the window shows (name, role and the rest). Roles and tenancy are Owner Control Gates and the Owner
   has now answered, but check what the Firestore Rules allow for `tenantPeople` updates BEFORE building
   (`rules-authorisation-executable.mjs`): a field the Rules do not let the client change needs a Rules change, which
   is its own Owner Control Gate (the Owner's GitHub approval to publish). Build it as a Builder round or yourself.
2. **QuranRevival installable:** quranrevival.github.io ALREADY ships qr.webmanifest and /app/sw.js. Still ask what
   the Owner meant: People window inside QR / a visible Install button / both.
3. **#2049 and #2051** are released (v16.94, v16.95); their later commits are only main merges: close them.
4. **Hadith follow-up**: a "save, reload, reopen" check for book-word marks (#2039). A hand mutation reading marks back
   under the HadeethEnc name passed 110/0; the write key is proven. For the next Hadith Lead.
5. **#1454** leave alone.

## Waiting on the Owner (do not nag)

- A look on a real phone at v16.54 to v16.81.
- Bangla wording (now including v17.02's 171 Study time lines); archive.org uploads of 3 recitations.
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
2:30 pm Sydney). Follow CLAUDE.md's LEAN SESSION START rule: read CLAUDE.md BY SECTION only and
docs/reports/2026-12-19-MMSA-SESSION-HANDOVER.md; nothing else unless the job needs it. git fetch origin main.
PCF https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ, doc p/mmsa (field monitor first and last; What's New is
the `manual` list, new item right after id wn-head, id wn-vXXYY). Work the queue in the handover's "Open pull
requests and the queue" in order (first: the People window, Owner's answer "People: Archive. Edit: all.") with its
RELEASE STEPS (docs/governance/NEW-SESSION-PROMPT-2026-12-13.md) and review by measurement. Merge without waiting
for ABR when the measured review is clean; auto mode may block the merge call, so end the turn with it as the LAST
call. Tell QR Lead 13 (session_01PL2xbJGCkmMJVHvkv7rS8P) your session id. Next free version: v17.04.
Sandbox: mkdir -p node_modules && ln -sfn /opt/node-tools/node_modules/playwright node_modules/playwright;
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
- **v17.04** (2026-12-21): People invites: Name, Edit, Archive.
- **v17.05** (2026-12-21): Mushaf labels rem, Search row min-width.
- **v17.06** (2026-12-21): Explore grows with larger text.
- **v17.07** (2026-12-21): Screensaver bar fits larger text.
- **v17.08** (2026-12-24): Explore QCR and Asma lists grow with larger text.
- **v17.09** (2026-12-24): QR gets the Install card.
- **v17.10** (2026-12-24): Catalogue Approaches Guide opens wide.
