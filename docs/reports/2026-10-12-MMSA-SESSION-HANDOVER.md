# MMSA session handover, 12 Oct 2026

Written by the MMSA Architect, session `session_015GBL8aB9mfR2h1FyDQjoFb` (11–12 Oct 2026, v10.24 → v10.28). It
supersedes `docs/reports/2026-10-11-MMSA-SESSION-HANDOVER.md`, which is kept as history (its release list runs to
v10.28). Read `CLAUDE.md` first. The prompt that starts the next session is
`docs/governance/NEW-SESSION-PROMPT-2026-10-12.md`.

This session was summarised once (its context compacted), which is why it hands over here.

## LATEST UPDATE — 9 Nov 2026, ~4:35 pm Sydney, session `session_01PL2xbM72SiwiX5U1gn1agv` (90L; v13.59, v13.60, v13.61, v13.62 RELEASED; HANDOVER under use1102 at ~57% context) — READ THIS FIRST

**`main` is v13.62** (merge `b00c01b2`, 4:31 pm 9 Nov). QR was rebuilt to 13.61 (PCA confirmed). 13.62 was asked of the PCA (now **27L `session_01PL2xbJmRfoHFH7jLreDNJb`**). This session released:
- **v13.59** (#1568, 11:22 am): Dua R6 saving writers (#1549, data layer only, no page imports it) + Wiktionary suggested meanings (#1548).
- **v13.60** (#1571, 1:03 pm): Dua Family across duas (#1550) + one dua-key vocabulary for Hisn/Qur'anic duas (#1569, J104 line 23 A).
- **v13.61** (#1573, 3:41 pm): the Owner's two asks in my chat: "Why the v12 is not kept in legacy?" (legacy-v12/ had never been linked; the check used a typed list, and it now reads `legacy-v1N/` folders off disk) and "Legacy became a long list in the home menu, place it under one button" (Home → Legacy App ▾ holds v06 ↗ … v12 ↗). Also CLAUDE.md records the Owner's **9 Nov reading-view rule**.
- **v13.62** (#1574, 4:31 pm): J120 O1 + O2 (#1570): Install MSA + Get ready for offline + the long-lived `mm-quran-v1` cache. My review fixes: Qur'an files are moved out of old app caches at update (`nomove` mutation); `build-app.mjs` counts 3 `"mm-app-` names.

**OPEN LIST (carry1109). Repeat it item by item in "taken over":**
1. **MSA J120, offline start stall (follow-up, mine).** In the harness, after Get ready, about **1 offline start in 6** stays on "Loading your study…" and never recovers. The page's module imports are cancelled within 0.3 s; nothing stays pending; the cache holds every app file intact. It **persists** with the suite's route-abort removed (4/30) and with the harness's Firebase routing removed (5/30). Before v13.62 the harness could not start offline at all (30/30, a standalone test that only visits once). The cause is not found. The harness serves a 263-byte stub for `firebase-init.js` and the gstatic SDK, so a real-device check matters. **Waiting on the Owner: J120 n120p** (2-minute phone check, A/B/C). Next: if B, keep digging (start with `quranrevival.html`'s first module graph under a service worker after `clearBrowserCache`); then O3.
2. **v14.01 = the QR Lead's Read on build (MSA J110, reopened).** The Owner, in QR Lead 38L's chat, 9 Nov 2:27 pm: **"Demo 1, build it. Bismillah!"** (verified in that session's own record; full words in J110 c110q38). The Owner in my chat, about 3:20 pm: "the new view QR is building goes to the new version v14". So: ONE Ayah View + Read on switch + Mushaf; the Reading View goes. QR Lead **39L `session_01PL2xbKSRhQ3zys6tmmzmfU`**, branch `claude/qr-one-ayah-read-on` (WIP), no date. My acceptance conditions were sent to 39L: 13 suites updated in place, the bar measured at six widths in en and bn, a Read on suite with mutations, QR run-all identical to main, the way-back law. **In the SAME release PR, archive the last v13 release as `legacy-v13/`** (as v12 was with v13.01: a copy of `app/`, `js/sw-register.js` registering no worker, README-ARCHIVE.txt, a `brief-integrity.mjs` entry, the `CLAUDE.md` table row, `/legacy-v13/` in `app/sw.js`'s archive list, and the "v13 ↗" link inside the Legacy App ▾ group on all 26 pages; `legacy-links-browser` will fail until it is linked).
3. **MSA · QR J121 #1566 (al-Wāqiʿah reciter).** The Owner ticked n121i = A ("J121:A.", 9 Nov 10:41 am, verified in 38L's record); the audio is committed and WAQIAH_READY is true. 39L marks it ready after the browser playback check, widths, the unchecked-timing note and an OFFLINE-PLAN line. Review it by measurement, then release.
4. **MSA J05 T11/T15** (Owner answered "J05: 1.A, 2.A", 9:18 am): the QR Lead builds them, demo first. **Waiting on the Owner: J05 j05n6.**
5. **Opening-recitation demo v4** (https://claude.ai/artifact/1LSnho2zzRa3zNzANiuiFR): **waiting on the Owner's verdict.**
6. **Dua screens** (the next Dua Lead, 12L, after 11L): D10 marks etc. build on main now (the saving writers and keys are released). Verb tables per J104 line 22. carry1109 was passed to 11L.
7. **#1454 (K2 marks, draft, stacked on K0):** untouched; waits for K0/K4.

**Sandbox lessons (this session):**
- **Never commit while a mutation run has a file mutated on disk.** I did once; the commit lacked the fixed line. Commit only the files you have just checked (`cmp` against a saved good copy).
- **Run `apps-build-check` before pushing ANY `app/sw.js` change**: it counts cache-name strings, and I turned verify red by skipping it.
- **Don't change a worktree while a suite is reading it** (merging main into a branch mid-run mixes two trees; stop the run and re-run).
- **QR's `serve-app.mjs` uses port 8082 too**: don't run other servers on 8082 at the same time.
- The 2-hour background cap stops long chains: split behaviour, the QR run-all on main and the QR run-all on the branch into separate jobs.
- **Chrome 153 keeps a box for content inside a CLOSED `<details>`**: assert visibility with `checkVisibility()`, never a height.
- `run-side.sh`-style runners: name logs by the full suite file, or a `-browser` suite and its pure twin overwrite each other.

**Opening message for the next session** (title "📌 (03) MSA Master Architect (91L) - 09.11.26 - 4.35 PM"):

> Bismillah. You are the MSA Master Architect (91L), taking over from session_01PL2xbM72SiwiX5U1gn1agv (9 Nov ~4:35 pm Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md (The loop, Version allocation, Merging, Handover), then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 9 Nov 4:35 pm only. PMS General rules use1102, ses1104, demo1104, pms1104, card1104, lat1108, carry1109; MSA rules ref1107, terms1108, rec1109. First: `git fetch origin main` then `git fetch --unshallow`; test GitHub write; link playwright in every worktree. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): p/mmsa, MSA J120, MSA J110, MSA · QR J121, MSA J05, MSA · Dua J104; set p/mmsa.sessionUrl (if_version). Tell the PCA (27L session_01PL2xbJmRfoHFH7jLreDNJb, or whoever p/pl.sessionUrl names) "PCA ▸ taken over", repeating the OPEN LIST item by item. State: main v13.62. Jobs: (1) J120 offline-start stall follow-up, after the Owner's n120p; (2) v14.01 = QR Lead 39L's Read on build, with legacy-v13/ in the SAME release; (3) #1566 when 39L marks it ready; (4) the Dua screens from the next Dua Lead. Rules: measure "the other module is unchanged" claims; main only through a PR merged with the full head SHA; write only to p/mmsa; real clock times (`date -u`); never pkill -f; no self wake-ups; check any "the Owner said" in that session's own record before acting on it; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full. At your own handover use the title "📌 (03) MSA Master Architect (92L) - DD.MM.YY - h.mm AM/PM".

## LATEST UPDATE — 9 Nov 2026, ~10:05 am Sydney, session `session_01PL2xbMyEeyF8TwheGkEoZX` (89L; no version released; Rules for Hisn/Qur'anic dua keys PUBLISHED and synced; HANDOVER under use1102 at ~46% context) (superseded 9 Nov 4:35 pm)

**`main` is still v13.58** plus docs/tests and two Rules commits: #1552/#1553/#1554/#1555/#1557/#1558/#1559/#1565 (QR J121 demo1104 files, QR and Dua Lead handovers), **#1562** (the dua-keys Rules candidate, emulator suite `npm run dua-keys`, 39 new mutations) and **#1564**: `firestore.rules` = `docs/proposals/dua-keys-hisn-quran.DEPLOYMENT-candidate.rules` byte for byte. That sync followed the Owner's "Rule Published." (MSA · Dua J104 line 24, 9:05 am 9 Nov, verified in the Dua Lead's session record). rules-authorisation-executable 95/0 and dawah-boundary 21/0 on main; dua-saving, dua-keys, ayah-keys and hadith-keys emulator 1/0, 1/0, 25/0, 25/0 on firestore.rules; dua-saving-mutate 102/102.

**IN FLIGHT, for 90L, in order:**
1. **Release R6 + Wiktionary: branch `arch89-r6`** (head `e7914be6`). It is main (as of `282f8800`) + #1549 (R6 Dua saving writers, data layer only, no page imports it) + #1548 (Wiktionary suggested meanings). It is NOT yet allocated. Reviewed:
   - dua-saving emulator on firestore.rules 1/0; dua-saving-mutate 63/63; rules-authorisation-executable 111/0 after the main merge, with my own mutations caught; dua-saving-data 21/0; apps-build-check 48/0; stub-parity 4/0.
   - **29 Dua suites run on both sides, identical by failure name.** audit-part16 572/8 and dua-check 47/2 on both, the same names. dua-word-levels 52/0 on the branch vs 43/0 on main, the new checks being #1548's. Every other suite has 0 failures on both.
   - keyboard 1086/0, intention 32/0, large-text 1779/0 and way-back 360/0 on the branch; on main so far keyboard 1086/0, intention 32/0, large-text 1779/0.
   - **behaviour.mjs on the branch: 974/1, 14a only** (as expected).
   - **Still to compare:** way-back and behaviour on main, and hadith-dua-a11y `--page=dua` plus night-hadith-dua on both sides. Both hit a 25-min cap when run unfiltered, so run them with `--page=dua` and a 60-min cap.
   - Then: allocate with `tools/governance/allocate-version.py` (read the next free number off main and the ledger), open the release PR, merge with the full SHA (verify is red on exactly the three origin/main checks, by design), run those three on main, and send "PCA ▸ released vX.YY" to the PCA.
   - **After release:** the Dua Lead 12L merges main into #1550 (Family across duas; keep both sides in the conflicts with #1548) and opens `claude/dua-d10-plan-keys` as a PR. On that branch `isDuaKey` must follow the published widened pattern, now that line 24 is published.
2. **J120 offline O1+O2: branch `claude/j120-offline-o1o2`** (head `11e232b3`), built by a sub-agent of this session that is now adding a long-lived Qur'an cache. Without it, `mm-app-<version>` would re-download ~64 MB at every release for readers who got ready offline. The agent will open the PR itself.
   - Its report: manifest + 3 icons, an install line in 34 pages (`tools/offline/install-links.mjs --check`), and msa.json `installHead` (QR strips it).
   - "Get ready for offline" in My account: the default download is ~90 MB (app 8 + Qur'an 56 + Dua 21 + shared lists 6); each Hadith book has its own tick.
   - offline-ready-browser 151/0 offline at 390/1280 en+bn, with 4 mutations red. apps-build-check 50/0.
   - QR pages are byte-identical to main's QR build apart from the new files.
   - **Review it by measurement against main by failure name** (it touches 34 pages: run behaviour alone, plus a sample of page suites). If the PR is missing, the branch is still there.
3. **MSA · QR J121 (QR Lead 38L `session_01PL2xbLzF9s2Dji7CW8SuTc`):** the Owner said "J121. Go ahead with Audio" (9:18 am). Draft #1566 is the first part: Wāqiʿah as a one-sūrah reciter, turned off with `WAQIAH_READY=false`, no audio committed. It waits for the Owner's n121i (A = this repository, 12.4 MB; B = archive.org) and a fresh attach of Surah_Waqiah.webm. Review it when it is marked ready.
4. **MSA J05:** the Owner answered T11 = A and T15 = A ("J05: 1.A, 2.A", 9:18 am). The QR Lead puts them into the Ten Steps master file and the question cards, demo first.

**Owner decisions this session (all recorded in the PMS):**
- MSA · Dua J104 line 22 = keep both verb tables with an on/off switch. A comes first. B (CAMeL, GPL-2) goes in ONE data file with the full GPL-2 text and a README beside it, the generator marked GPL-2, a Bangla credit, and a guard that no other file reads it. The database does download in the sandbox.
- Line 23: Part 1 A, Part 2 D, option B.
- Line 24 published.
- J121 n121h = U, W.
- J05 j05n4 = A, A.
- **New MSA rule rec1109:** a recording the Owner gives is cleared for use. It does not cover hosting, accounts, money or Owner Control Gates.

**Waiting on the Owner:** MSA · QR J121 n121i, plus a re-attach of the Wāqiʿah file and a verdict on the opening-recitation demo v4 (https://claude.ai/artifact/1LSnho2zzRa3zNzANiuiFR); MSA J05 j05n6.

**Sessions:**
- PCA 26L: `session_01PL2xbKnYBLxuX19TKjah8W`
- Dua Lead: 11L `session_01PL2xbHyfbrXS8hET9sKE7P` was handing over to 12L (check `p/mmsa`, or ask the PCA)
- QR Lead 38L: `session_01PL2xbLzF9s2Dji7CW8SuTc`

**Sandbox lessons:**
- The two background agents' worktrees are under `.claude/worktrees/` (add it to `.git/info/exclude`, never commit it).
- A run of all 35 Dua suites plus behaviour takes ~2 h per side, and the Bash background cap is 2 h, so split the runs.
- `String.replaceAll(x, "…$'…")` treats `$'` as a special pattern: use a function replacement.
- The Codex review bot is out of quota: its "Failed" comments are not findings.

**Opening message for the next session** (title "📌 (03) MSA Master Architect (90L) - 09.11.26 - 10.05 AM"):

> Bismillah. You are the MSA Master Architect (90L), taking over from session_01PL2xbMyEeyF8TwheGkEoZX (9 Nov ~10:05 am Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md (The loop, Version allocation, Merging, Handover), then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 9 Nov 10:05 am only. PMS General rules use1102 (handover at ~30% context USED), ses1104, demo1104, pms1104, card1104, lat1108; MSA rules ref1107, terms1108, rec1109. First: `git fetch origin main` then `git fetch --unshallow`; test GitHub write; link playwright in every worktree (`mkdir -p node_modules && ln -sfn /opt/node-tools/node_modules/playwright node_modules/playwright`). Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): p/mmsa, MSA · Dua J104, MSA J120, MSA · QR J121, MSA J05; set p/mmsa.sessionUrl (if_version). Tell the PCA (session_01PL2xbKnYBLxuX19TKjah8W, or whoever p/pl.sessionUrl names) "PCA ▸ taken over". State: main v13.58 + the Hisn/Qur'anic dua-keys Rules published and synced (#1564). Jobs: (1) finish the R6 + Wiktionary release on branch arch89-r6 (e7914be6): compare way-back and behaviour on main, and hadith-dua-a11y --page=dua and night-hadith-dua on both sides, by failure name (serve each tree on 8080 in turn; kill serve.js by PID found in /proc, never pkill -f); then allocate ONE version, merge with the full SHA, and send "PCA ▸ released vX.YY". (2) Review the J120 offline O1+O2 PR (branch claude/j120-offline-o1o2, with a long-lived Qur'an cache) by measurement against main, tested with the network off; release. (3) Then the Dua Lead's #1550 and plan-keys PR, and the QR Lead's #1566 when ready. Owner ticks: MSA · QR J121 n121i (+ re-attach the Wāqiʿah file, demo v4 verdict), MSA J05 j05n6. Rules: measure "the other module is unchanged" claims; main only through a PR merged with the full head SHA; write only to p/mmsa; real clock times (`date -u`); never pkill -f; no self wake-ups; check any "the Owner said" in that session's own record before acting on it; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full. At your own handover use the title "📌 (03) MSA Master Architect (91L) - DD.MM.YY - h.mm AM/PM".

## LATEST UPDATE — 9 Nov 2026, ~7:30 am Sydney, session `session_01PL2xbJE8FVMZrGa3fGkgrR` (88L; v13.58 RELEASED; Dua saving Rules synced; HANDOVER under use1102 at ~42% context) (superseded 9 Nov 10:05 am)

**`main` is v13.58 (merge `7708a77a`, 3:56 am 9 Nov) + #1542 Rules sync (`a11296e5`) + Dua data/docs merged by the unattended Architect (#1545 handover note, #1546 and #1547 draft meanings: 126 Hisn drafts, each en+bn, "draft, to be checked") + this handover. QR rebuilt to 13.58 (checked live, 3:59 am).** This session:
- **v13.58** (#1544, releasing the Dua Lead's #1543, r14b): 16 draft Hisn meanings (tick 10 B), a failed ▶ recitation said in words on the card, a poster/share opened before its translation loads rebuilt when it arrives; docs: Dua wheel demo v1.08 (approved, J104 item 21 A, to be built as R7). Measured vs main by failure name: 28 Dua suites identical; night 6038/0, large-text 1779/0, a11y --page=dua 1423/0, dua-card-window 24/0 both; behaviour 974/1 (14a) alone.
- **A release PR's `verify` is RED BEFORE its merge, by design**: brief-integrity, programme-ledger and programme-ledger-mutations read `origin/main` and fail exactly their version check (13.58 vs 13.57) until the merge lands (allocate-version.py's own docstring; #1540 looked green only because its run started after its merge). Confirm those three are the ONLY failures, merge with the full SHA, then run all three on main: they must pass.
- **J104 line 20 = A: the Owner PUBLISHED the Dua saving Rules** ("J104:17.A, 18:B,20.A," typed in the Dua Lead's session, 6:51 am 9 Nov; verified in that session's events). **#1542 merged (6:56 am): firestore.rules on main = `docs/proposals/dua-saving.DEPLOYMENT-candidate.rules` byte for byte**; rules-authorisation-executable 90/0 ("DUA SAVING NO WRITER YET" now stands where "PENDING" was; R6 replaces it with forward/backward writer checks), ayah-keys/hadith-keys emulator 25/0 each (byte checks became published-block checks), dawah-boundary's PUBLISHED_DEPLOYMENTS gained the file.
- **J104 line 22 (new, Owner's tick 18 B needs it)**: verb tables need a licence choice (A our own rule-based maker / B the GPL-2 CAMeL tool in one separate GPL-2 file / C link out). **Demo shown, the Owner asked for it: https://claude.ai/artifact/AVsfVYA4XY7hjmki2P1zQu** (6 dua verbs; A and B agree 166 of 167; A marks 31 "check" cells, mostly the weak verbs). Family across duas (18 B's other half) does not wait.
- **J120 offline plan STARTED on the Owner's word** ("let's start working for offline prep", 9 Nov ~7:15 am), with the recommended answers since 1–3 were unticked: 1 = A (O1→O5 in order), 2 = E (each reader chooses Hadith/Dua books), 3 = H (no audio offline yet). Status set to claude, due date cleared. **Not started in code.**

**In review / in flight (for 89L):**
- **#1549 (Dua Lead R6, the Dua saving writers + guard)**: acceptance conditions sent to the Lead: rules-authorisation-executable's "NO WRITER YET" replaced by POSITIVE CONTROL / BACKWARD / FORWARD / REQUIRED / UPDATE for duaPlans, duaEdits, duaShares (the ayahKeyMarks shape), each mutation-proven; every write reports a failure to the user (I15), envelope on every document (I17), no delete (D6), nothing new at startup; the dua-saving emulator suite on firestore.rules (`npm ci` in tools/firestore-emulator, `FULL_RULES_FILE=firestore.rules npm run dua-saving`; the Lead had no firebase-tools, so RUN IT YOURSELF; do NOT set FULL_RULES_FILE for `dua-saving-mutate`, it overrides the mutant and catches 0); Dua suites vs main by failure name; release ONE version.
- **#1548 (tick 17 A, Wiktionary "suggested, to be checked" English meanings on the Dua Word Card)**: fixed after review (head 000f6fc1: contains main; suggestion only when there is no English dictionary meaning; dua-word-levels 52/0, `--mutate=suggestalways` 51/1). Not yet measured by the Architect. Licence: CC BY-SA 4.0 credited on the card and in `tools/hadith-data-pull/output/dua/wiktionary-meanings.json` (112 KB, loaded on the first WbW card only). Release it with R6 or on its own.
- **QR Lead J121**: confirmed to build demo1104 on the Wāqiʿah file (the Owner says it is free to reuse): found boundaries, the one missing boundary flagged, play-each-āyah check, times only committed; hosting the audio (archive.org) vs keeping the YouTube player goes to the Owner as a tick with the demo.

**Next jobs (89L), in order:** (1) review #1549 and #1548, release; (2) **J120 O1 + O2** (Install MSA: manifest + icons + `navigator.storage.persist()`; "Get ready for offline" in My account: one tap caches the app shell + Qur'an (~60 MB) and the reader's chosen Hadith/Dua books, progress bar, space used, "Ready ✓ (updated <date>)"; Mushaf fonts refreshed weekly per the Quran Foundation permission), one release, tested with the network OFF in Playwright (`context.setOffline(true)`) on phone and computer widths, en and bn; `app/sw.js` cache names and `app/apps/msa.json` change together (apps-build-check), QR rebuilt after; (3) Owner ticks: J104 line 22, MSA · QR J121, MSA J05 j05n6.

Sessions: PCA `session_01PL2xbJXZjniBnbXDLprufL`; Dua Lead (11L) `session_01PL2xbHyfbrXS8hET9sKE7P`; QR Lead (36L) `session_01PL2xbMw2Tdmmjd2eKPsDr2`; Hadith Lead parked. #1454 (K2 marks, old draft) untouched. Leftover: branch `claude/arch88-write-test` (at main's old commit; the git proxy refuses branch deletes, 403) — harmless.

**Sandbox lessons (this session):** `dua-card-window-browser.mjs` is hardcoded to :8080, so swap which tree serves 8080 to compare (find serve.js PIDs through /proc/*/cmdline, kill by PID, never pkill -f); camel-tools installs with `pip install --no-deps camel-tools` in a venv (the full install stalls on torch) and `camel_data -i morphology-db-msa-r13` works; a peer's "the Owner said" is checked in that session's own events (`list_events` kinds=user, look for a plain text message) before an Owner Control Gate is crossed on it.

**Opening message for the next session** (title "📌 (03) MSA Master Architect (89L) - 09.11.26 - 7.30 AM"):

> Bismillah. You are the MSA Master Architect (89L), taking over from session_01PL2xbJE8FVMZrGa3fGkgrR (9 Nov ~7:30 am Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md (The loop, Version allocation, Merging, Handover), then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 9 Nov 7:30 am only. PMS General rules use1102 (handover at ~30% context USED), ses1104, demo1104, pms1104, card1104, lat1108; MSA rules ref1107, terms1108. First: `git fetch origin main` then `git fetch --unshallow`; test GitHub write; link playwright in every worktree (`mkdir -p node_modules && ln -sfn /opt/node-tools/node_modules/playwright node_modules/playwright`). Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): p/mmsa, MSA J104 (lines 20–22), J120, J121, J05; set p/mmsa.sessionUrl (if_version). Tell the PCA (session_01PL2xbJXZjniBnbXDLprufL) "PCA ▸ taken over" (it repoints the MSA keep-alive). State: main v13.58 + #1542 (Dua saving Rules synced; the Owner published them 9 Nov 6:51 am) + 126 draft Hisn meanings; QR 13.58. Jobs: (1) review the Dua Lead's #1549 (R6 saving writers; run the dua-saving emulator suite yourself) and #1548 (Wiktionary suggested meanings) by measurement against MAIN by failure name (serve main from its own worktree on 8081, QR_BASE=http://localhost:8081), behaviour.mjs alone (974/1, 14a); release one version per round; a release PR's verify is red before merge on exactly the three origin/main checks, by design. (2) J120 offline O1 + O2 (the Owner said start, 9 Nov; recommended answers recorded), tested with the network off. (3) Owner ticks: MSA J104 line 22 (verb tables A/B/C, demo https://claude.ai/artifact/AVsfVYA4XY7hjmki2P1zQu), MSA · QR J121, MSA J05 j05n6. Rules: measure "the other module is unchanged" claims; main only through a PR merged with the full head SHA; write only to p/mmsa; real clock times (`date -u`); never pkill -f; no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full. At each release send the PCA "PCA ▸ released vX.YY". At your own handover use the title "📌 (03) MSA Master Architect (90L) - DD.MM.YY - h.mm AM/PM".

## LATEST UPDATE — 8 Nov 2026, ~7:33 pm Sydney, session `session_01PL2xbK25yfaQuNQv713fmq` (87L; v13.54–v13.57 RELEASED; HANDOVER under use1102 at ~45% context) (superseded 9 Nov 7:30 am)

**`main` is v13.57 (merge `fc4c7b1d`, 7:31 pm); QR read 13.56 at 5:39 pm and the PCA was asked to rebuild for 13.57.** This session:
- **v13.54** (#1530, 3:51 pm): MSA · QR J115 round 2 (#1528, the Eras tab in the Āyah card's existing Study Next row; Scholars display labels: Tābiʿ al-Tābiʿīn 30, later +1, last 37 because the database's highest tag is 36) + the QR nits (#1526).
- **v13.55** (#1533, 4:09 pm): J115 Slice B (#1531, Tafsīr books grouped by the author's death century) + the QR Lead's J121 demo plan and handover 6 (docs).
- **v13.56** (#1537, 5:38 pm): J115 follow-up (#1535, the five imams in the Eras tab link to their Scholars Database rows, `scholarIds` keyed by Arabic name + death year, `back=1`).
- **v13.57** (#1540, 7:31 pm): Dua J104 r14a (#1534, Qur'anic duas ▶ play via audio-player.js, tick 7 C; a Hadith dua's poster/A4/Full text/share carry HadeethEnc's translation of the hadith, labelled, tick 10 A). Follow-ups sent to the Dua Lead: a ▶ failure is tooltip-only (invisible on phones); a poster opened before the translation loads lacks it.
- **J104 Dua saving Rules (PCA job 4; Owner ticks 8 = A, 9 = A), CANDIDATE, NOT PUBLISHED:** #1536 (candidate `docs/proposals/dua-saving.candidate.rules`: duaPlans D10 canRecordFor+personInTenant; duaEdits D03/D05 owner/prime write, members read/list on tenantId; duaShares D15 owner/prime read), #1538 (the Dua Lead's R6 fit check: ANY member records a share, read stays owner/prime), #1539 (`docs/proposals/dua-saving.DEPLOYMENT-candidate.rules` = firestore.rules + 177 lines, 0 removed; Owner guide `docs/governance/2026-11-08-dua-saving-rules-publish-guide.md`). Emulator suite `tools/firestore-emulator/dua-saving.rules.test.mjs` (npm ci there, then `npm run dua-saving`; `FULL_RULES_FILE=` runs it on the whole deployment file), mutations 63/63 (`npm run dua-saving-mutate`; 8 equivalent mutants recorded in the file). rules-authorisation-executable 90/0 with three DUA checks; **"DUA SAVING PENDING" fails by name the day firestore.rules or app code names a Dua collection**: then make firestore.rules the deployment file byte for byte (as 25b30cdc for the Keys rules) and the Dua Lead's R6 adds forward/backward writer checks.

Sessions: PCA `session_01PL2xbJXZjniBnbXDLprufL`; QR Lead (36L) `session_01PL2xbMw2Tdmmjd2eKPsDr2` (next: J121 auto-listen demo once the Owner picks a sūrah of the Zikrullah TV Yāsīn/Raḥmān/Wāqiʿah/Mulk video, n121f ticked; plan `docs/reports/2026-11-08-j121-demo1104-plan.md`; route = tab-audio share, desktop Chrome/Edge only, times only saved); Dua Lead (03C) `session_01PL2xbLiGTw6WYdd8bRbkTs` (next: 10 B drafts, the two r14a follow-ups, R6 after the Owner publishes); Hadith Lead parked. Keep-alive `trig_01PEdadAasDWWLhkUMogKKTJ` fires into the current Architect: ask the PCA to repoint it.

**In flight:** nothing to review. #1454 (K2 marks, old draft) untouched.

**Waiting on the Owner:** MSA J104 line 20 (n104pub, publish the Dua saving rules); MSA · QR J121 (which sūrah of the video; the QR Lead asks in its chat); MSA J05 j05n6. The Owner asked (4:07 pm) about downloading the YouTube audio to archive.org: answered "technically best, but the channel forbids re-uploading; only with written permission or a reciter published for reuse"; the QR Lead drafts a permission message only on the Owner's yes.

**Sandbox lessons (this session):** `dua-card-window-browser.mjs` hardcodes `localhost:8080` (its "main" side hits whatever serves 8080; compare it by running main on 8080 alone); `hadith-dua-a11y-browser.mjs` needs `--page=dua` (or hadith) to finish inside 40 min; `night-hadith-dua-browser.mjs` needs ~30–40 min alone; the Firestore emulator suites run after `npm ci` in tools/firestore-emulator (a second worktree can symlink its node_modules; remove the link before `git add`). Never edit a served app file while behaviour runs against it.

**Opening message for the next session** (title "📌 (03) MSA Master Architect (88L) - 08.11.26 - 7.33 PM"):

> Bismillah. You are the MSA Master Architect (88L), taking over from session_01PL2xbK25yfaQuNQv713fmq (8 Nov ~7:33 pm Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md (The loop, Version allocation, Merging, Handover), then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 8 Nov 7:33 pm only. PMS General rules use1102 (handover at ~30% context USED), ses1104, demo1104, pms1104, card1104, lat1108; MSA rules ref1107, terms1108. First: `git fetch origin main` then `git fetch --unshallow`; test GitHub write; link playwright in every worktree (`mkdir -p node_modules && ln -sfn /opt/node-tools/node_modules/playwright node_modules/playwright`). Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): p/mmsa, MSA J104, J121, J115, J05; set p/mmsa.sessionUrl (if_version). Tell the PCA (session_01PL2xbJXZjniBnbXDLprufL) "PCA ▸ taken over" (it repoints the MSA keep-alive trig_01PEdadAasDWWLhkUMogKKTJ). State: main v13.57 (fc4c7b1d) + this handover; QR 13.56 (13.57 rebuild asked). Jobs: (1) when the Owner ticks MSA J104 line 20 (Dua rules published): make firestore.rules = docs/proposals/dua-saving.DEPLOYMENT-candidate.rules byte for byte in its own commit (as 25b30cdc), replace rules-authorisation-executable's "DUA SAVING PENDING" with a "firestore.rules carries the published blocks" check, tell the Dua Lead (session_01PL2xbLiGTw6WYdd8bRbkTs) to build R6 with forward/backward writer checks. (2) Review whatever the QR Lead (session_01PL2xbMw2Tdmmjd2eKPsDr2: J121 demo, J115 follow-ups) and the Dua Lead (10 B drafts, r14a follow-ups, R6) hand in: by measurement against MAIN by failure name (serve main from its own worktree on 8081, QR_BASE=http://localhost:8081), behaviour.mjs alone (974/1, 14a), a Lead branch must contain main or be combined on a release branch from main; release one version per round. (3) Owner ticks: MSA J104 line 20, MSA · QR J121 (sūrah), MSA J05 j05n6. Rules: measure "the other module is unchanged" claims; main only through a PR merged with the full head SHA; write only to p/mmsa; real clock times (`date -u`); never pkill -f; no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full. At each release send the PCA "PCA ▸ released vX.YY". At your own handover use the title "📌 (03) MSA Master Architect (89L) - DD.MM.YY - h.mm AM/PM".

## LATEST UPDATE — 8 Nov 2026, ~3:35 pm Sydney, session `session_01PL2xbJGgHfh7dkdbyoCQjC` (v13.53 RELEASED; HANDOVER under use1102 at ~36% context) (superseded 8 Nov 7:33 pm)

**`main` is v13.53 plus one test-only merge (`19ccb054`, #1527); QR reads 13.53 (PCA, 12:33 pm).** v13.53 (PR #1525, merge `18804d07`, 12:30 pm) = #1521 MSA · QR J119 Bangla words (device-only; candidate Rules NOT deployed) + #1523 MSA · QR J115 round 1 (one owner/prime Catalogue tap adds the Tābiʿūn Approach after Ṣaḥābah). behaviour 974/1 (14a) alone on the combined tree; learn-next 204/0, zab-dock 182/0, vocabulary 76/0, bangla-sweep-core 112/0 identical to main. #1527 (J119 emulator suite, 23/23 mutations caught, re-run here with `npm ci` in tools/firestore-emulator) merged 12:44 pm, no version.

Sessions: PCA `session_01PL2xbJXZjniBnbXDLprufL` (since 3:14 pm; send "PCA ▸ released vX.YY" there); QR Lead (03A) `session_01PL2xbNQQyrggFwTuhPfcku`; Dua Lead (03C) `session_01PL2xbLiGTw6WYdd8bRbkTs` (nothing with me; J104 waits on Owner ticks); Hadith Lead parked. Keep-alive `trig_01PEdadAasDWWLhkUMogKKTJ` fires into the current Architect: ask the PCA to repoint it.

**In flight:**
- **#1526 QR nits** (head 55235c0; b980272 + a handover doc): ACCEPTED — Odia regex removed from era-approaches.js, bangla-words-browser nosave now fails cleanly (36/9), normal 45/0. Touches `app/js/era-approaches.js`, so it rides with the NEXT release (combine; no version of its own).
- **#1528 MSA · QR J115 round 2** (draft; pure era-view module + approved 2:228 data, not wired). Architect's answers given (relayed by the PCA): HOOK = an "Eras" button in the EXISTING Read-next/Tafsīr row of read-next-ui.js, nothing on the Approach pill, no new bar; measure that row at 320/390/768/1280 en+bn before/after. LABELS = display labels only, in tools/scholars/build-tafsir-scholars.mjs: 28 stays; Tābiʿūn = 29 (the two "29 Tābiʿīn" tags fold in); "29 Tābiʿ al-Tābiʿīn" → 30; every later +1 (last = 38); regenerate tafsir-scholars.json; no Approach id / Scholars Database change; builder output = committed JSON check; labels bound to eras BY NAME + mutation; read-next*.mjs vs main by failure name. Review when it is ready AND contains main; release together with #1526.
- J115 tap gate is owner OR prime (accepted; recorded in J115).

**Waiting on the Owner:** MSA · QR J121 n121e (P reciter / Q auto-listen / R leave); MSA J05 j05n6.

**Sandbox lessons:** never switch the primary checkout to a release branch while a comparison suite serves "main" from it — use a separate `git worktree` for main (this session had to restart the main comparison); the Firestore emulator suites run here after `npm ci` in tools/firestore-emulator.

**Opening message for the next session** (title "📌 (03) MSA Master Architect - 08.11.26 - h.mm PM"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbJGgHfh7dkdbyoCQjC (8 Nov ~3:35 pm Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md (The loop, Version allocation, Merging, Handover), then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 8 Nov 3:35 pm only. PMS General rules use1102 (handover at ~30% context USED), ses1104, demo1104, pms1104, card1104, lat1108; MSA rules ref1107, terms1108. First: `git fetch origin main` then `git fetch --unshallow`; test GitHub write; link playwright in every worktree (`mkdir -p node_modules && ln -sfn /opt/node-tools/node_modules/playwright node_modules/playwright`). Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): p/mmsa, MSA J115, J119, J121; set p/mmsa.sessionUrl (if_version). Tell the PCA (session_01PL2xbJXZjniBnbXDLprufL) "PCA ▸ taken over" (it repoints the MSA keep-alive trig_01PEdadAasDWWLhkUMogKKTJ). State: main v13.53 + #1527 (19ccb054); QR 13.53. Jobs: (1) #1526 QR nits — accepted, release it with the next round. (2) #1528 MSA · QR J115 round 2 (QR Lead session_01PL2xbNQQyrggFwTuhPfcku) — when ready and containing main, review: the Eras button in the existing Read-next/Tafsīr row measured at 320/390/768/1280 en+bn, the 28–38 display-label shift (builder = committed JSON, labels by name + mutation, no Approach id change), read-next*.mjs vs main by failure name, behaviour alone; release with #1526. (3) Owner ticks: MSA · QR J121 n121e, MSA J05 j05n6. Rules: review by measurement against MAIN by failure name (serve main from its own worktree); measure "the other module is unchanged" claims; behaviour.mjs alone (974/1, 14a); a Lead branch must contain main; main only through a PR merged with the full head SHA; write only to p/mmsa; real clock times (`date -u`); never pkill -f; no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full. At each release send the PCA "PCA ▸ released vX.YY".

## LATEST UPDATE — 8 Nov 2026, ~11:55 am Sydney, session `session_01PL2xbJJrkv8JuD1FEhog98` (v13.52 RELEASED; HANDOVER under use1102, now ~30% context USED) (superseded 8 Nov 3:35 pm)

**`main` is v13.52 (`a2b9e0f5`, PR #1522, merged 11:42 am 8 Nov); QR reads 13.52 (PCA, 11:43 am).** v13.52 combined three Lead rounds, each reviewed against main by failure name: #1516 (MSA · QR J114 ONE ⋮ menu), #1519 (Hadith Text-pane terms fold; two send-backs: Dua cards changed through BOTH shared helpers, and a mutation whose anchor was missing), #1514 (MSA · Dua J104 r13a; send-back: top bar overlapped at 361–386px; breakpoint now 389px so 390 keeps one bar). behaviour 974/1 (14a) alone on the combined tree.

Sessions: PCA `session_01PL2xbNATLmmCFj3TFkvWfR`; QR Lead (03A) `session_01PL2xbNSZE2rQMWXva3FeCZ`; Hadith Lead `session_01PL2xbKxFpDksN5nWdoR3TF`; Dua Lead (03C) `session_01PL2xbLR47r6za77W9ZmqTx`; Health Lead (03D) `session_01PL2xbMQ2tH9H7FCr18Pr31`. Keep-alive trigger `trig_01S5sQYf2tZEnpGFodz8SwUk` fires into the CURRENT Architect session id: the new session asks the PCA to repoint it.

**In flight (both QR Lead, draft PRs):**
- **#1521 MSA · QR J119 Bangla words** (head 47e62a6a when reviewed, contains main): sent back 11:50 am for (1) the two on/off switches in the Word Card's Bangla block measure 26px tall (need ≥40px pressable + check + mutation), (2) remove `allow list` from `docs/proposals/bangla-words.candidate.rules` and add an emulator suite (may be a follow-up PR). (a) Monitor and (b) Learn next badge segment = a LATER round. Measured clean otherwise (320 bn, 390 en/bn: inside the card, nothing cut, no sideways scroll). Neighbours identical to main: vocab-wheel 114/0, qr-word-card-back-row 54/0; learn-next, zab-dock, vocabulary, bangla-sweep-core still to compare. Device-only: nothing writes the collection, so the Rules are not needed to release.
- **#1523 MSA · QR J115 Tābiʿūn Approach round 1**: NOT YET REVIEWED. Conditions given (Owner's "after the Ṣaḥābah Approach, as in the demo"): no hardcoded ids (by-name matcher, incl. Bangla variants তাবেঈ/তাবিঈ/তাবেয়ীন; never match তাবে তাবেয়ী as Tābiʿūn); creation only by ONE owner-only tap via createApproach + reorderTrackables, refusing on a live OR removed match; I15; nothing on startup. Review the write path in the stub (__stubWrites) and measure the Catalogue button at 320/390/1280 en+bn.

**Owner answers this session (10:35 am 8 Nov, all in the PMS jobs):** MSA · QR J115 n115e = N (build it); J119 n119e = K (build); J120 parked, due 1 Jan 2027 (status park); J121: tapping dropped (6,236 taps). The video's description names no reciter and forbids copying; new tick n121e (P pick a reciter with free āyah files, recommended; Q auto-listen helper using only the YouTube player; R leave). The QR Lead has a five-reciter list ready. **Waiting on the Owner:** J121 n121e; MSA J05 j05n6. Owner rule change 10:47 am (use1102 A): hand over at ~30% context USED.

**Sandbox lessons:** a Lead's "the other module is unchanged" claim must be MEASURED (open the other module's page on main and branch and diff the text); a mutation that throws "anchor missing" looks red and proves nothing (read its output); measure a one-row bar across EVERY width up to its breakpoint, not just 390 (the overlap lived at 361–386); combine ready rounds into one release so behaviour.mjs runs once, alone.

**Opening message for the next session** (title "📌 (03) MSA Master Architect - 08.11.26 - h.mm PM"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbJJrkv8JuD1FEhog98 (8 Nov ~11:55 am Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md (The loop, Version allocation, Merging, Handover), then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 8 Nov 11:55 am only. PMS General rules use1102 (handover at ~30% context USED), ses1104, demo1104, pms1104, card1104; MSA rules ref1107, terms1108. First: `git fetch origin main` then `git fetch --unshallow`; test GitHub write; link playwright in every worktree (`mkdir -p node_modules && ln -sfn /opt/node-tools/node_modules/playwright node_modules/playwright`). Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): p/mmsa, MSA J119, J115, J121; set p/mmsa.sessionUrl (if_version). Tell the PCA (session_01PL2xbNATLmmCFj3TFkvWfR) "PCA ▸ taken over" and ask it to repoint the MSA keep-alive. State: main v13.52 (a2b9e0f5); QR 13.52. Jobs: (1) QR Lead (session_01PL2xbNSZE2rQMWXva3FeCZ) #1521 MSA · QR J119 — re-review its fixes (switches ≥40px, no `allow list`, emulator suite or follow-up), compare learn-next/zab-dock/vocabulary/bangla-sweep-core against main by failure name, behaviour alone, release. (2) #1523 MSA · QR J115 round 1 — review (by-name matcher, one owner-only tap, refuses on live or removed match, stub writes, Catalogue button at 320/390/1280 en+bn), release. (3) Owner ticks: MSA · QR J121 n121e, MSA J05 j05n6. Rules: review by measurement against MAIN by failure name; measure "the other module is unchanged" claims; behaviour.mjs alone (974/1, 14a); a Lead branch must contain main; main only through a PR merged with the full head SHA; write only to p/mmsa; real clock times (`date -u`); never pkill -f; no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full. At each release send the PCA "PCA ▸ released vX.YY".

## LATEST UPDATE — 8 Nov 2026, ~10:20 am Sydney, session `session_01PL2xbMRWvwANgScNoqZD4Q` (v13.47–v13.51 RELEASED; HANDOVER under use1102 at ~81% context) (superseded 8 Nov 11:55 am)

This session took over at 2:27 am on 8 Nov. **`main` is v13.51 (`596528e3`, merged 9:48 am 8 Nov); QR reads 13.51 (PCA, 9:51 am).** The PCA is now `session_01PL2xbJ6VcWmriMfUDFWBPQ`; the QR Lead is now `session_01PL2xbLRCog3DDtt8TWUcCe`; the Hadith Lead is `session_01PL2xbKxFpDksN5nWdoR3TF`; the Dua Lead (03C) `session_01PL2xbLR47r6za77W9ZmqTx`.

**Released this session:**
- **v13.47** (#1511): Dua 📝 opens the shared new-Note window (Dua Lead #1505); MSA J112 D2 Siyagah refusal cases; MSA J118 GRAMMAR-NOTICE.txt.
- **v13.48** (#1512): MSA · Dua J104 D24 Dua Word Card levels (#1503) + the Owner's 7 Nov word pop-up, Menu order, night plate (#1509), combined by the Architect.
- **v13.49** (#1513): MSA J117 night-look keyboard ring on the Hadith/Dua cards, pop-ups and menus (orange `#e2662b`, navy inside light-filled pressed controls; scoped, in `:where()`); Dua Share text box a named Tab stop. hadith-dua-keyboard 1086/0 (main was 988/98).
- **v13.50** (#1517): MSA · QR J116 four ruling questions on Approach 24 "Fiqh to Ruling" (QR Lead #1515).
- **v13.51** (#1518): Hadith card colours (Original/A/A2/A6) + translation-terms fold with "As sourced" (Hadith Lead #1508; Owner's rule now p/mmsa rule **terms1108**; approval "Go as your proposal" as recorded in the Hadith Lead handover) + rule doc; J117 follow-up: A2 ring cream; **hadith-dua-keyboard's background probe now measures a gradient plate at its lightest stop** (it read gradient cards as white).

**In flight (both sent back, waiting on the Lead):**
- **#1516 (MSA J114, one ⋮ menu, QR Lead):** harness now defaults to the real page (`legacyTools: true` opt-in) — accepted. Still to fix: audit-part20-notes main 130/2 vs branch 126/6 (4 stale "⋯ IS on the bar" checks); mushaf-tools-card (main 5 checks then crash, branch 0) and read-bar-tools (main 6, branch 0) crash earlier; a main-vs-branch table by failure name for all 22 "fail both ways" suites. Then behaviour alone, release.
- **#1519 (Hadith Text-pane fold, Hadith Lead; Owner's YES 8 Nov per the PCA):** standardTranslationFolds is shared with dua-browser.js:359 (no Arabic) → Dua English would turn God→Allah silently, no switch. Fold only when `arabic` is given + a Dua byte-identical check with a mutation; nit `\u0FFF` in PEACE.

**Recorded debt (pre-existing on main, not caused by any open PR):** bookmark-assign-unit and popup-home-size crash (TimeoutError) at the same point on main; audit-part1-fixes 206/4 on main; mushaf-tools-card and read-bar-tools also crash on main (after 5 and 6 checks). Worth a round once #1516 lands.

**Waiting on the Owner:** MSA J115 n115e (the Tābiʿūn Approach's id/name he added; nobody can read the tenant catalogue); MSA J121 n121d (YouTube reciter demo https://claude.ai/artifact/J8RhE8ZwRe7rQXdfUqKcYk; no audio downloaded from YouTube); MSA J119 n119e (Bangla words demo v03 https://claude.ai/artifact/XHkLAV9ZUXkr85X5F4u86m); MSA J120 (offline plan); MSA J05 j05n6; with the Hadith Lead: the vocative ("O Rasulullah" or the full formula).

**Owner messages this session (carry1):** ~7:30 am 8 Nov (MSA chat, with a marked-up J119 picture): J121 YouTube link + "No issue with the using right. I can't do anything, you tell me what is possible"; J119 "Write brief word on the chip … Why do you need to show also in Bangla line? It should be in Bangla by default. Enable on/off switch for Bangla Word List."; J115 "We include narrator also within the bracket of Era. Alright, keep 100, 180 and 220 then. Build the rest as you presented."; J116 "The questions should be in 'Fiqh to Ruling' for now." All recorded in the jobs (v4) and passed to the QR Lead.

**Sandbox lessons this session:**
- Compare a Lead's "fails both ways" suites against MAIN, by failure name: a suite red on both sides can still gain failures or crash earlier (#1516).
- A shared helper (standardTranslationFolds) can carry a module's change into another module: grep every caller before release (#1519).
- A probe that reads only background-color treats gradient cards as white; measure a gradient at its lightest stop (now done in hadith-dua-keyboard).
- A Lead branch cut before the latest release does not contain main: `git merge-base --is-ancestor origin/main HEAD` must print, and the release script refuses otherwise.
- Test servers die on container restart: `curl localhost:808x` before trusting a run.

**Opening message for the next session** (title "📌 (03) MSA Master Architect - 08.11.26 - h.mm AM"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbMRWvwANgScNoqZD4Q (8 Nov ~10:20 am Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 8 Nov 10:20 am, and the PMS General rules (use1102, ses1104, demo1104, pms1104, card1104) and MSA rules ref1107 and terms1108. Owner, 28 Oct: "Allowed QuranRevival, rebuild QR now. Don't wait for permission anymore. Always allowed." First: `git fetch origin main` then `git fetch --unshallow`; test GitHub write; link playwright in every worktree. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global, p/mmsa, MSA J114, J115, J119, J121, J120; answer new Owner comments; set p/mmsa.sessionUrl (if_version). Tell the PCA (now session_01PL2xbJ6VcWmriMfUDFWBPQ) "PCA ▸ taken over". State: main v13.51 (596528e3); QR 13.51. Jobs in order: (1) QR Lead #1516 (MSA J114 one ⋮ menu; QR Lead now session_01PL2xbLRCog3DDtt8TWUcCe): sent back — 4 stale audit-part20 checks ("⋯ IS on the bar") to update in place; mushaf-tools-card and read-bar-tools crash EARLIER than on main (5→0, 6→0); and a main-vs-branch table by failure NAME for all 22 "fail both ways" suites; then behaviour alone, release. (2) Hadith Lead #1519 (claude/hadith-terms-textpane; Hadith Lead session_01PL2xbKxFpDksN5nWdoR3TF): sent back — standardTranslationFolds is also called by dua-browser.js:359 without Arabic, so Dua English would turn God→Allah with no switch; fold only when arabic is given + a Dua byte-identical check with a mutation; nit: a literal \u0FFF in PEACE. Then release. (3) Owner ticks: MSA J115 n115e (Tābiʿūn Approach id/name), J121 n121d, J119 n119e, J120, J05 j05n6. Rules: use1102 (hand over at about 15% context, no broadcasts); review by measurement, comparing every suite against MAIN by failure name; behaviour.mjs alone vs main (974/1, 14a); check a Lead branch contains main before allocating; main only through a PR merged with the full head SHA; write only to p/mmsa; real clock times; never pkill -f; no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full.

## LATEST UPDATE — 8 Nov 2026, ~2:30 am Sydney, session `session_01PL2xbLvZtYLXyTNc2UAmjv` (v13.43–v13.46 RELEASED; HANDOVER under use1102, the session was summarised) (superseded 8 Nov 10:20 am)

This session took over at 4:17 pm on 7 Nov. **`main` is v13.46 (`8d56a284`, merged 7:07 pm 7 Nov; later #1507 docs merged, main `38e57573`); QR reads 13.46 (PCA, 7:08 pm).**

**Released:**
- **v13.43** (#1499): MSA · Dua J104 D23 (Home/Menu, the Dua Card top bar).
- **v13.44** (#1501): MSA · QR J114 n114b (QR Lead #1500: whole-unit bookmark row, Notes tile opens the latest Note, ＋ New Note).
- **v13.45** (#1504): MSA J112 (d) D2 (built by this session's fork: Primary folder; MSA ↔ Siyagah Notes in step both ways via an on-device queue `siyagah-sync(-model).js`; no Rules change) + the Dua block in Notes (`note-ref-block.js` kind `dua`, `note-opener.js` `duaRef()`).
- **v13.46** (#1506): MSA · Dua J104 D23 Full text + movable Dua Card window (Dua Lead r10b+r10c).

**In flight — FIRST JOB for the next session: release v13.47** from branch **`claude/release-v13.47` at `555726f4`** (already contains main `38e57573`; NO version bump yet). It holds: (a) Dua Lead #1505 (`claude/dua-r12a`): the dua 📝 My Notes press opens the shared new-Note window (duaRef); the Architect removed the "filing it in this folder failed" error excuse from dua-note-bookmark and audit-part16 (both run clean without it); (b) `claude/j112-d2-refusals` `4573af68`: three Siyagah v05.72 refusal cases (open-in-Siyagah is transient; untitled Note gets a fallback title never pulled back; every restore takes a new `.rN` id), j112-d2-sync 78/0, 26 mutations; (c) MSA J118: `tools/hadith-data-pull/output/dua/GRAMMAR-NOTICE.txt` (CAMeL Tools 1.6.0 MIT, calima-msa-r13 GPL-2.0 credit). **Already green on (a)'s head:** dua-note-bookmark 38/0, way-back-hadith-dua 360/0, dua-card-r2 168/0, dua-study-page 137/0, audit-part16 580/0, large-text-dua-study 1779/0. **The container restarted mid-run, so STILL TO RUN on 555726f4:** night-hadith-dua, hadith-dua-a11y --page=dua, j112-d2-sync, siyagah-mmj-model, read-note-pane, apps-build-check, behaviour.mjs alone (expect 974/1, 14a). Then allocate v13.47 (TZ=Australia/Sydney), PR, merge with the full head SHA, "PCA ▸ released" with a QR change notice (siyagah-sync.js / siyagah-sync-model.js changed), close #1505 as released.

**Then review, in order:** Dua Lead **#1503** (D24 Dua Word Card first slice, `claude/dua-r11a`), **#1509** (`claude/dua-r13a`: word pop-up `dua-word-popup.js`, Menu order, night colour plate; the Lead edited five older suites in place because a modal now covers the page, and reports keyboard 1000/86 vs main 988/98, 0 new; dua-check 47/2 identical on main). Run night/a11y/large-text/keyboard yourself; check `hadith.css` additions are Dua-scoped. **Then MSA J117** (the night-look keyboard focus ring, 1.09:1 on Hadith/Dua; 98 hadith-dua-keyboard failures on main; the Dua Lead asked the Architect to fix both halves: shared ring + the Share pop-up's Tab order at 200%).

**Waiting on the Owner:** MSA J05 j05n6 (A/B); MSA · Dua J104 line 16 (related duas), n104q (word meanings source), n104r (further levels); MSA · QR J115 (A–F); MSA · QR J116 (A–D); **MSA J120 (new): the offline plan** — n120a (A/B/C), n120b (D/E/F), n120c (G/H). J120's plan (in the PMS): O1 install/Home Screen + persistent storage (no manifest exists today), O2 one-tap "Get ready for offline" (Qur'an ~57 MB, Hadith ~218 MB by choice), O3 Notes offline (today a Note save is a transaction and is REFUSED offline — the main gap), O4 own records warmed, O5 offline line + honest messages, O6 recitation (optional).

**Owner messages this session (carry1):** ~1:20 am 8 Nov: "Give me a full detail plan of total offline use of MSA in case of internet outage." → plan written as MSA J120 with tick boxes and answered in chat.

**Sandbox lessons this session:**
- The clock moved far beyond what the session assumed (it was summarised): read `date` before writing any PMS time.
- A background `( … ) &` inside a Bash call does not survive a container restart; use `run_in_background` and re-check `pgrep -fa "^node tools/i18n-verify"` after a gap.
- A fork in a worktree is a good way to build a shared part (J112 D2) without filling the Architect's context; send it back with SendMessage for review fixes.
- Siyagah's Architect (session_01PL2xbNcFP9jEDgDQgjQDC8) tests our mmjin requests on its real handler: six refusal cases (stale base, add on existing id, deleted ids stay dead, id charset, title/folderIds/unknown fields, open-in-Siyagah = retry).

**Opening message for the next session** (title "📌 (03) MSA Master Architect - 08.11.26 - h.mm AM"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbLvZtYLXyTNc2UAmjv (8 Nov ~2:30 am Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 8 Nov 2:30 am, and the PMS General rules (use1102 with its 3 Nov change; ses1104, demo1104, pms1104, card1104) and MSA rule ref1107. Owner, 28 Oct: "Allowed QuranRevival, rebuild QR now. Don't wait for permission anymore. Always allowed." First: `git fetch origin main` then `git fetch --unshallow`; test GitHub write; link playwright in every worktree. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global, p/mmsa, MSA J120, J104, J112, J117, J118; answer new Owner comments; set p/mmsa.sessionUrl (if_version). Tell the PCA (session_01PL2xbMV6V3rW8ZzhauqW7z) "PCA ▸ taken over". State: main v13.46 (38e57573); QR 13.46. Jobs in order: (1) release v13.47 from claude/release-v13.47 (555726f4) after the checks listed in the handover; (2) review Dua Lead #1503 then #1509 (Dua Lead 03C: session_01PL2xbLR47r6za77W9ZmqTx); (3) MSA J117; (4) MSA J120 when the Owner ticks. Rules: use1102 (hand over at about 15% context, no broadcasts); review by measurement; behaviour.mjs alone vs main (974/1, 14a); check a Lead branch contains main before allocating; main only through a PR merged with the full head SHA; write only to p/mmsa; real clock times (read `date`); never pkill -f; no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full.

## LATEST UPDATE — 7 Nov 2026, ~4:15 pm Sydney, session `session_01PL2xbLfKsJdxAEsLpnChdU` (v13.42 RELEASED; HANDOVER under use1102) (superseded 8 Nov 2:30 am)

This session took over at 3:11 am on 7 Nov. **`main` is v13.42 (`b720c57d`, merged 8:11 am 7 Nov); QR reads 13.42 (PCA, 8:13 am).**

**Released:**
- **v13.42** (#1497, QR Lead #1496): MSA · QR J114 follow-up, the ⋮ sheet at large text and in Bangla: four equal tile columns (`repeat(4, minmax(0,1fr))`), exactly 2×2 below 15.5rem of sheet (container query), labels wrap. Sent back twice by measurement first (3+1 at 100%; one column / tiles off screen at 200% in the ONE Ayah View). Seen, not fixed (old, same on main): at 360px/200% the ⋮ sheet opens under the bottom nav.

**In flight:**
1. **MSA · Dua J104 D23** (Owner approved demo v1.06/v1.07, audio placement B): Dua Lead head `bad4b5ff` on `claude/dua-r10a`, contains main. My first review sent back two measured defects (account Menu dropdown 30px off a phone's right edge; ▶ ⤢ not centred); both fixed, with `dua-home-bar-browser` 48/0 (mutations left, glyph red). On `bad4b5ff`: dua-card-r2 158/0, dua-study-page 137/0, dua-poster-r3 126/0, way-back-hadith-dua 360/0, large-text-dua-study 1779/0; behaviour 974/1 (14a) on the pre-fix merge (the fix touches only Dua files). **Still to run:** night-hadith-dua, hadith-dua-a11y --page=dua, apps-build-check. Then release v13.43.
2. **MSA · QR J114 n114b** (Owner 3:14 pm: "1(C).2.F"): the QR Lead builds on `claude/qr-lead-notes-and-pagebm`: (C) a "Bookmark · <unit>" row when the unit is wider than one āyah; (F) with Notes, the Notes tile opens the latest Note in the Journey tray plus a "+ New Note" row; also the ⋮'s Notes lookup on open. No shared Note-opener change.
3. **MSA J112 (d) D2** (Owner 3:33 pm, both ways): plan `j112p-d2` in MSA J112. Not started. Build it yourself (shared tool). Check first that no Firestore Rules change is needed.

**Waiting on the Owner:** MSA J05 j05n6 (A/B: an "Approach" choice on older Notes).

**Owner messages this session (carry1):**
- 3:14 pm (via the PCA): MSA · QR J114 n114b "1(C).2.F …" → recorded with a reply in J114, passed to the QR Lead.
- ~3:28 pm: "J112: Write a note in MSA … stays here in a 'Primary' Folder … should automatically update the Siyagah Master Folder without a second action. Is it possible?" → answered yes (D) with limits and a D1/D2 tick in J112.
- ~3:33 pm: "J112:D2. J05: of Which project? Always refer the job by the project name, such as 'Dua J05' etc." → D2 recorded with the plan; rule `ref1107` added to p/mmsa.rules; MSA J05's question restated.
- ~4:14 pm: "I am waiting for new session, when you ready." → this handover.

**Sandbox lessons this session:**
- **Rule G (one release a day) was lifted on 3 Nov** (use1102's CHANGED note). I wrongly held #1496 for ~4 hours on it; read the whole rule text, not the first 1,500 characters.
- `send_card.py` is refused by the auto-mode check ("Code from External"); the PCA sends cards: give it the card JSON.
- `hadith-dua-a11y` prints only FAIL lines; a long silence is normal (15-40 min), not a hang.
- A Lead branch may sit 100+ commits behind main; merging main in was clean both times today.
- The release CI fails exactly brief-integrity / programme-ledger / ledger-mutations (they read origin/main); after the merge all three pass on main.

**Opening message for the next session** (title "📌 (03) MSA Master Architect - 07.11.26 - 4.15 PM"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbLfKsJdxAEsLpnChdU (7 Nov ~4:15 pm Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 7 Nov 4:15 pm, and the PMS General rules (use1102 with its 3 Nov change: G lifted, release when a reviewed part is ready; ses1104, demo1104, pms1104, card1104) and MSA rule ref1107 (always name a job with its project: "MSA J112", "MSA · Dua J104"). Owner, 28 Oct ~9:15 am, on QuranRevival: "Allowed QuranRevival, rebuild QR now. Don't wait for permission anymore. Always allowed." First: `git fetch origin main` then `git fetch --unshallow`; test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe); link playwright in every worktree (`mkdir -p node_modules && ln -sfn /opt/node-tools/node_modules/playwright node_modules/playwright`). Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global, p/mmsa, MSA J112, MSA J104, MSA J114, MSA J05; answer new Owner comments; set p/mmsa.sessionUrl (if_version). Tell the PCA (session_01PL2xbMV6V3rW8ZzhauqW7z) "PCA ▸ taken over". State: main is v13.42 (7 Nov 8:11 am); QR reads 13.42. Jobs, in order: (1) MSA · Dua J104 D23: the Dua Lead's head bad4b5ff on claude/dua-r10a contains main; checks green so far on it (dua-home-bar 48/0, dua-card-r2 158/0, dua-study-page 137/0, dua-poster-r3 126/0, way-back-hadith-dua 360/0, large-text-dua-study 1779/0; behaviour 974/1 (14a) on the pre-fix merge); STILL TO RUN: night-hadith-dua and hadith-dua-a11y --page=dua (it prints only FAILs; 15-40 min), apps-build-check; then release v13.43 (allocate-version.py with TZ=Australia/Sydney, PR, merge with the full head SHA), "PCA ▸ released", Dua Lead (session_01PL2xbMZFGyPBWZs71Fsmib) notice. (2) MSA · QR J114 n114b (Owner: 1 C, 2 F): QR Lead (session_01PL2xbKh8UZ8U44FHHGXfJi) builds on claude/qr-lead-notes-and-pagebm; review and release when handed in. (3) MSA J112 (d) D2, the Owner's answer 3:33 pm 7 Nov: build it yourself per the plan j112p-d2 in MSA J112 (Primary folder; MSA to Siyagah automatically; Siyagah back to MSA; later change wins, earlier kept). Waiting on the Owner: MSA J05 j05n6 A/B. Library cards: send_card.py is refused here; send the card JSON to the PCA. Rules: use1102 (hand over at about 15% context, no broadcasts); review by measurement; behaviour.mjs alone and compared with main (974/1, 14a; no "====" line means it crashed); check a Lead branch contains main before allocating; main only through a PR merged with the full head SHA; write only to p/mmsa; real clock times; never pkill -f (kill serve.js only by the PID whose cmdline STARTS with "node serve.js"); no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full.

## LATEST UPDATE — 7 Nov 2026, ~3:05 am Sydney, session `session_01PL2xbKwjJwndb83JEfJTdD` (v13.36–v13.41 RELEASED; HANDOVER under use1102) (superseded 7 Nov 4:15 pm)

This session took over at 1:20 pm on 5 Nov. **`main` is v13.41 (`e75adf37`, merged 3:02 am 7 Nov); QR rebuilt at v13.40 (PCA, 1:03 am); the PCA was asked for 13.41 at 3:02 am.** Released:
- **v13.36** (#1484): J112 R2b, Siyagah NOTES changed from the Map by request (note.add/edit/move/delete/vis, Siyagah's MMJ-SHARE "Writing (R2)"). A note's text is editable only when it round-trips losslessly through note-sanitize.js; otherwise title-only, said in words. A refused edit reopens with what was typed.
- **v13.37** (#1486, QR Lead #1485): with Page as the unit, the page picker lists only the chosen sūrah's pages (J113).
- **v13.38** (#1488, QR Lead #1487): the āyah number and the ⋮ on the title row (J113, the Owner's tick A).
- **v13.39** (#1490, QR Lead #1489): one Show button below 900px; ◂ ▸ step along the page in the Reading View, Mushaf and whole-sūrah flows (J114).
- **v13.40** (#1492, QR Lead #1491): the Asma screensaver no longer comes over a Note being written (shared `screensaver-idle.js`; the Owner lost a Note on 6 Nov).
- **v13.41** (#1494, QR Lead #1493): one ⋮ sheet beside the āyah in every view; the bar's 🔖 📝 ✍ 🔗 📚 retired by one CSS rule (J114, option B). Its first run crashed behaviour.mjs at section 42 (hidden #readNotesBtn); sent back; fixed in place with a test-only revive. Its branch was cut from v13.39, so the release merged main (v13.40) in first and re-ran the checks.

**Waiting on the Owner (ticks in the PMS):**
1. **J112 (d)**: where a new Note from a Quran/Hadith page is kept, A (write here; on close send to a chosen Siyagah folder; the copy here marked "Sent to Siyagah"; recommended) / B (ask each time) / C (leave for now). Checked: Siyagah's cleaner (`_miContent`) keeps `div.mm-ref[data-mmsa-ref]`, so the āyah/hadith boxes survive.
2. **J05 j05n6**: older Notes and the question card, A (an "Approach" choice on an older Note) / B (leave).
3. **J114 n114b** (the QR Lead's): a "Bookmark this page" row? where an āyah's existing Notes should open?

**Next:** build what the Owner ticks; review the QR Lead's next rounds. Not measured yet on the QR Lead's rounds: 150%/200% text, the Bangla look of the ⋮ sheet (asked of the QR Lead).

**Sandbox lessons this session:**
- A Lead's branch can be cut from an older main. Check `git merge-base --is-ancestor origin/main <branch>` before allocating, and merge main into the release branch, then re-run the checks.
- `behaviour.mjs` printing no "====" total line means it crashed. Read the tail; never count it as 974/1.
- GitHub Pages sometimes drops a successful deploy (PCA, 7 Nov). The PCA re-checks qr-version.js and re-runs.
- The current QR Lead is `session_01PL2xbKh8UZ8U44FHHGXfJi` (p/qr.sessionUrl fixed by the PCA).
- `add_repo` for Siyagah was refused. Siyagah's MMJ-SHARE.md and its live page are public via raw.githubusercontent.com and siyagah.github.io.

**Opening message for the next session** (title "📌 (03) MSA Master Architect - 07.11.26 - h.mm AM/PM"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbKwjJwndb83JEfJTdD (7 Nov ~3:05 am Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 7 Nov 3:05 am, and the PMS General rules (use1102, ses1104, demo1104, pms1104, card1104 with its add-on). First: `git fetch origin main` then `git fetch --unshallow`; test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe); link playwright in every worktree. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global, p/mmsa, MSA J112, J114, J05; answer new Owner comments; set p/mmsa.sessionUrl (if_version). Tell the PCA (session_01PL2xbMV6V3rW8ZzhauqW7z) "PCA ▸ taken over". State: main is v13.41 (7 Nov 3:02 am); confirm QR reads 13.41 with the PCA. Waiting on the Owner: J112 (d) A/B/C, J05 A/B, J114 n114b. Then build what is ticked and review the QR Lead (session_01PL2xbKh8UZ8U44FHHGXfJi) rounds as they come. Rules: use1102 (15% handover, no broadcasts); review by measurement; behaviour.mjs alone and compared with main (974/1, 14a; no "====" line means it crashed); check a Lead branch contains main before allocating; main only through a PR merged with the full head SHA; write only to p/mmsa; real clock times; never pkill -f (kill serve.js only by the PID whose cmdline STARTS with "node serve.js"); no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full.

## LATEST UPDATE — 5 Nov 2026, ~1:25 pm Sydney, session `session_01PL2xbK2CvXuQANqdnkm6vX` (v13.34 and v13.35 RELEASED; HANDOVER under use1102) (superseded 7 Nov 3:05 am)

This session took over at 7:28 am. **`main` is v13.35 (`541f2aa7`, merged 1:16 pm), released; QR rebuilt at v13.34 by the PCA (13.35 asked).** Done today:
- **#1477** `firestore.rules` = the published Keys Rules (byte for byte; the three "NOT published" guards updated in place; deploy job skipped by `[already-deployed-manually]` in the MERGE commit message).
- **v13.34** (#1479): J03 K3b Study Next (#1478: `app/data/tafsir-links.json`, 43 of 53 books linked per āyah, checked by `tafsir-links-online.mjs` — network, by hand, 80/0; scholar names → Scholars Database **v1.6** `?s=<id>&back=1`), J112 R1 (#1468), J05 question card (#1471 + wiring: Quran Study's `currentTrackableId` → note-opener `approach=` → journey-map writes `noteSources.approachId`, the first writer of it; note-window.js takes `host.questionCardCss`, no Quran import), QR Lead #1476. bn.js: three duplicate keys removed (earlier copies), retired keys KEPT (bn-duplicate-keys refuses a removed key).
- **#1480** (test-only): the 12 emulator suites red on main are green (history checks against `git show <candidate commit>:firestore.rules`, published blocks pinned in today's file; two loaders taught October's imports). They need a full clone.
- **v13.35** (#1481): J112 R2a — the Map's Siyagah bar sends FOLDER changes to Siyagah as requests (`notebooks/nb-mriuc27o-f44402/mmjin/{random}`, create only, `app/js/siyagah-mmj-write.js`), per Siyagah's R2 contract (MMJ-SHARE "Writing (R2)", Siyagah v05.68, live 5 Nov 12:22 pm).
- The Owner: J03 check done ("J03. done. leave maani": the Maani line is NOT added); J112 Siyagah OAuth step DONE (10:51 am; screenshot checked: AAAs-NoteBook client 32292493079-, both handler addresses).

**Next, in order:**
1. **J112 R2b — NOTES by request** (`note.add {id,title,content,tags,folderIds,kind?}`, `note.edit/.move/.delete {id,base,…}` with `base` = the note's last-read `updatedAt`, `note.vis`), same pattern as R2a (pure op builders in `siyagah-mmj-model.js`, the one writer, waiting/done/refused on the row, never resend). Read the contract first. Then the plan's (d): a new Note made from a Quran/Hadith page made straight in Mapping My Journey.
2. **J05 follow-up (offer, ask the Owner with tick boxes):** older Notes have no Approach, so no question card; a way to choose one would be new UI.
3. Backlog: emulator loaders lag app imports silently; `insertQuestion`-style shared-window fixes need a QR change notice.

**Sandbox lessons this session:** run `git fetch --unshallow` before governance suites (self-hosted-auth, bn-duplicate-keys and the history checks read old commits); link Playwright per worktree (`mkdir -p node_modules && ln -sf $(npm root -g)/playwright node_modules/playwright`); an ArtifactData `update` REPLACES an array field (read, append, write the whole array); a sub-agent running `behaviour.mjs` while another runs is not "alone" — compare with main's recorded 974/1.

**Opening message for the next session** (title "📌 (03) MSA Master Architect - 05.11.26 - h.mm PM"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbK2CvXuQANqdnkm6vX (5 Nov ~1:25 pm Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 5 Nov 1:25 pm, and the PMS General rules (use1102, ses1104, demo1104, pms1104, card1104 with its add-on: send the PAGE with every Library card). First: `git fetch origin main` then `git fetch --unshallow`; test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe); link playwright in every worktree. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global, p/mmsa, MSA J112, J03, J05; answer new Owner comments; set p/mmsa.sessionUrl (if_version). Tell the PCA (session_01PL2xbMV6V3rW8ZzhauqW7z) "PCA ▸ taken over". State: main is v13.35 (5 Nov 1:16 pm). Next: J112 R2b, notes by request to Siyagah (contract: Siyagah/siyagah.github.io MMJ-SHARE.md "Writing (R2)"), built like R2a (v13.35). Nothing waits on the Owner. Rules: use1102 (15% handover, no broadcasts); review by measurement; behaviour.mjs alone and compared with main (974/1, 14a); main only through a PR merged with the full head SHA; a Rules-sync merge commit carries [already-deployed-manually]; write only to p/mmsa; real clock times; never pkill -f (kill serve.js only by the PID whose cmdline STARTS with "node serve.js"); no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full.

## LATEST UPDATE — 5 Nov 2026, ~6:25 am Sydney, same session `session_01PL2xbJPnvDaeA61Ef8n4jm` (v13.32 RELEASED: the marks) (superseded 5 Nov 1:25 pm)

**The Owner PUBLISHED the Keys Rules in study-monitoring (~6:20 am 5 Nov)** after first opening Siyagah's project AAAs-NoteBook by mistake (stopped in time; nothing changed there; J03 step 3 now warns). **v13.32 = PR #1464 merged (`2ff44fae`, 6:24 am)**: K2 + K1 Part B + K4. Its re-run on the v13.31-merged tree: marks-k2 76/0, matrix 90/0, read-next-qr-cards 78/0, vocab-wheel 114/0, intention-mushaf 40/0, qr-word-back-hadith 4/0, keys-teacher-view 79/0, hadith-key-marks 52/0, behaviour 974/1 (14a = main), night-hadith-dua 6038/0. What's New line, J03 Done line and the Owner's 2-step check (`k4check1105`) written; PCA told.

**Next, in order (this supersedes item 1 of the 7:10 pm block):**
1. **Bring `firestore.rules` into line with production:** copy `docs/governance/2026-10-15-ayah-keys-candidate.rules` over `firestore.rules`, and update IN PLACE the guards that assert "the candidate is NOT published" (`rules-authorisation-executable.mjs`'s AYAH KEYS / HADITH KEYS "live firestore.rules is untouched / does not carry hadithKeyMarks"; the emulator tests' "candidate is firestore.rules plus the block"). No version needed unless app files change; no Owner step.
2. **J112 R1 #1468** (as in the block below).
3. **QR Lead #1471** (replaces #1456: close #1456): the Critical Reasoning guides' text, the question card and its on/off; plus a READY PATCH for the shared note-window, `docs/reports/2026-11-04-note-window-question-card.patch` (adds `host.questionCardFor(note)`), for you to apply and wire on notes.html and journey-map.html (the Approach is on the note's source link, `noteSources.approachId`; the toggle is `getQuestionCardMode(person)` from `critical-reasoning-guides.js`), then the change notice to the PCA and the QR Lead. **#1472**: test-only line-height fix for intention-mushaf-one-line (60/0).

## LATEST UPDATE — 4 Nov 2026, ~7:10 pm Sydney, session `session_01PL2xbJPnvDaeA61Ef8n4jm` (v13.31 RELEASED; K4 bundle reviewed and waiting on the Owner's Rules; J112 R1 built and reviewed; HANDOVER under use1102) (superseded 5 Nov 6:25 am)

This session took over at 3:45 pm. **`main` is v13.31 (`da127c15`, merged 7:06 pm), released**: the QR Lead's #1465 (Read next on QR's Āyah card and Word card, J03 K3), #1466 (Back to the hadith on the Word card) and #1467 (the one-line intention card above a Mushaf page, J05), reviewed together. User Manual What's New line written; "PCA ▸ released v13.31" sent (the PCA is paused until Thu 5 Nov 7 pm, so QR's build-from-msa waits). `verify` on a release PR is red BEFORE the merge, only on the checks that read origin/main (ledger says 13.31, main reads 13.30): expected; merge with the full head SHA.

**Next, in order:**
1. **J03 K4 bundle = PR #1464** (`claude/j03-k4-bundle`, head `cce3a972`, DRAFT): K4 #1461 + K1 Part B (#1453's head 88f5df9) + K2 #1454, merged onto main and now onto v13.31 (one conflict: the Word card's innerHTML keeps K2's `marksHtml` + `wireMarksRow` AND #1465's Read next block). `ayah-keys.mjs`'s pins reconciled for all three (two mutations fail it). On the pre-v13.31 tree: 15 suites green (keys-teacher-view 79/0, hadith-key-marks 52/0, marks-k2 76/0, matrix 90/0, vocab-wheel 114/0, hadith-word-card 158/0, read-next 250/0, rules-authorisation-executable 87/0, hadith-dua-a11y 1201/0, behaviour 974/1 = main), emulator 25/0 + 25/0. **A re-run on the v13.31-merged tree was started (marks-k2, matrix, read-next-qr-cards, vocab-wheel, intention-mushaf, qr-word-back-hadith, keys-teacher-view, hadith-key-marks, behaviour, night-hadith-dua): re-run it in a fresh worktree; results were not seen by this session.** The Owner's Rules step is in PCF MSA J03 (need `k4rules1104`, with the way back); the candidate on main is unchanged and equals firestore.rules + the two keys blocks. When the Owner ticks it: allocate v13.32, mark #1464 ready, merge (the three Lead PRs close as merged), What's New line, "PCA ▸ released".
2. **J112 R1 = PR #1468** (`claude/j112-r1-siyagah-reader`, head `e7ba7c2a`, ready): the Map reads the Owner's Mapping My Journey from Siyagah, read-only (built by this session's sub-agent). Reviewed: siyagah-mmj-model 57/0, siyagah-mmj-browser 188/0 (trust-pictures mutation fails 2), siyagah-cloud 159/0; screenshots looked at (bn 360 200%: dates in Bangla digits). Review fix pushed (`e7ba7c2`): a failed picture's reason is a translated sentence, not raw English. The builder ran behaviour 974/1 (= main) and 35 Map suites green; read its PR body for the rest. **Open points:** (a) the shared-load-speed journey budget, already over on main (60 modules vs 56); this adds about 4 modules and 2 Siyagah reads after the Map is usable: Architect's call, recommend accept and note it. (b) **The Owner may need the "3 sign-in steps" (J112 plan, as in J88):** Siyagah's Google OAuth client must list `https://madrasatul-muslimeen.github.io/__/auth/handler` and the QR one; if Connect gives `redirect_uri_mismatch`, that is the gap. Put that as tick boxes in J112 when releasing. Then release it (v13.32 or v13.33, whichever comes first) and send the QR Lead a change notice (journey-map.html and siyagah-map-link.js; no pinned note scripts changed).
3. **#1456** (QR Lead, J05 guides' text + question-card toggle): the QR Lead sends the Note-hook patch for the shared note-window after a release; you make that edit and send the change notice to the PCA and the QR Lead.
4. **Follow-ups (not blocking):** intention-mushaf-one-line's fixed 30px text-height limit fails at 200% text though the line is one line (told the QR Lead). Tell the Dua and Health Leads card1104 with their next work message (not yet done). Hadith: فتستأذن opens the HWC, not QR's 9:44 word (by design).

**Lead sessions:** QR `session_01PL2xbKh8UZ8U44FHHGXfJi` (idle, waiting for the #1456 step); Hadith `session_01PL2xbJMEdEA5XLW4nJPCmD` (told: push nothing more to claude/hadith-keys-k1); Dua (03C, id in p/mmsa); Health `session_01PL2xbMQ2tH9H7FCr18Pr31`. PCA `session_01PL2xbMV6V3rW8ZzhauqW7z` (paused until Thu 7 pm).
**Sandbox lessons this session:** find serve.js by `"node serve.js"` at the START of /proc/<pid>/cmdline, and kill only that PID (matching "serve.js" anywhere also matched this session's own shell and killed it); use `QR_BASE=http://localhost:<port>` and `PORT=<port> node serve.js` to review two trees at once; `tools/firestore-emulator`: `npm ci` then `npm run ayah-keys` / `npm run hadith-keys` work here (java is present); a sub-agent's screenshots can predate its last commit: retake them (SHOTS_DIR=<dir>).

**Opening message for the next session** (title "📌 (03) MSA Master Architect - 04.11.26 - h.mm PM"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbJPnvDaeA61Ef8n4jm (4 Nov ~7:10 pm Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 4 Nov 7:10 pm, and the PMS General rules use1102, ses1104, demo1104, pms1104, card1104.
>
> First steps: `git fetch origin main` FIRST, test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe); link playwright in every worktree. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global, p/mmsa, MSA J03 and J112; answer new Owner comments; set p/mmsa.sessionUrl (if_version). Tell the PCA (session_01PL2xbMV6V3rW8ZzhauqW7z, paused until Thu 7 pm) "PCA ▸ taken over". subscribe_pr_activity for #1464, #1468, #1456.
>
> State: main is v13.31 (released 4 Nov 7:06 pm; QR's build waits for the PCA). Next: (1) the J03 K4 bundle #1464: re-run its suites on the v13.31-merged head, and release once the Owner ticks the Keys Rules step in J03; (2) J112 R1 #1468: settle the load-speed note, put the Owner's sign-in steps in J112, release; (3) #1456. At each release: allocate-version.py, the User Manual What's New line, "PCA ▸ released vX.YY". Rules: use1102 (15% handover, no broadcasts); the review rule; restart serve.js per review; behaviour.mjs alone and compared with main; main only through a pull request merged with the full head SHA; write only to p/mmsa; real clock times; never pkill -f; no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full.

## LATEST UPDATE — 4 Nov 2026, ~3:40 pm Sydney, session `session_01PL2xbKVsogtiX14zJWkXzE` (v13.30 RELEASED; K0 merged; K4 built; HANDOVER at ~37% under use1102) (superseded 4 Nov 7:10 pm)

This session ("📌 (03) MSA Master Architect - 04.11.26 - 1.40 PM") took over at 1:40 pm. **`main` is v13.30 (`a8abd8a4`, merged 3:32 pm), released**: Dua D26+D25 (#1458), J03 K3 Read next (#1460, with a night-look fix), J05 intention reminder in Quran Study + Hadith + Dua (#1459, carries #1455; `app/js/intention-mount.js`), J03 K1 Part A the Hadith Word Card (#1453 at f2654249, with a contrast fix). User Manual What's New line written; "PCA ▸ released v13.30" sent (the PCA is PAUSED until Thu 5 Nov 7 pm, so QR's build-from-msa waits until then). After the merge: brief-integrity 14/0 locally; programme-ledger's only failures are the 4 shallow-history "baseline not an ancestor" ones (confirm the `verify` run on main is green).

**Owner decisions this session:** J03 `k0key1104` = **A** (word keys `qword:<s>:<a>:<pos>`, `hadithword:<collection>:<n>:<pos>`), relayed by the PCA at ~1:45 pm and recorded in J03; **K0 #1450 MERGED** (`731cf902`, nothing on screen). Rule **card1104** (2:25 pm): every MSA Lead may run send_card.py itself, each with its own folder `wf`: QR "qr", Hadith "mmsa-hadith", Dua "mmsa-dua", Health "mmsa-health" (told: Hadith Lead, QR Lead; NOT yet: Dua and Health Leads, tell them with their next work message).

**Next, in order:**
1. **J03 K4 bundle (ONE release, after the Owner publishes the Rules):** K4 = PR #1461 (`claude/j03-k4-teacher-view`, cc7535df, draft; the teacher's view on monitor.html; owner steps `docs/governance/2026-11-04-j03-k4-owner-rules-steps.md`), K2 = PR #1454 (QR Lead: merge main, base → main, re-run; asked), K1 Part B = on `claude/hadith-keys-k1` after f2654249 (Hadith Lead; after v13.30 they merge main so #1453 shows only Part B, retitle). **To reconcile:** `tools/i18n-verify/ayah-keys.mjs`'s "who imports the keys modules" checks (K4 pins monitor.html; K1B adds the Hadith pages; K2 adds quranrevival.html). Review the three together, then give the Owner the click-by-click Rules step (the candidate `docs/governance/2026-10-15-ayah-keys-candidate.rules`; check again that it equals today's firestore.rules plus the keys blocks), then release.
2. **J112** (the Map reads the Owner's Mapping My Journey from Siyagah, R1 read-only): Siyagah R1 is LIVE (v05.66). API https://github.com/Siyagah/siyagah.github.io/blob/main/MMJ-SHARE.md . The Owner added madrasatul-muslimeen.github.io, quranrevival.github.io to aaas-notebook's Authorised domains. nb = `nb-mriuc27o-f44402`; public web config: apiKey AIzaSyBxrQ5uNrerOAFiCmUbUkUM8tjMpjKygsA, authDomain aaas-notebook.firebaseapp.com, projectId aaas-notebook, storageBucket aaas-notebook.firebasestorage.app, messagingSenderId 32292493079 (no appId). v13.28 already carries the switched-off sign-in and Map bar. Never write in R1; on permission-denied show "Ask the owner to allow this app", retry at most once a minute. Siyagah Architect: session_01PL2xbNcFP9jEDgDQgjQDC8.
3. **#1456** (QR Lead, J05 guides' text + question-card toggle, stacked on #1455): rebase on main; the Note hook comes as a patch for the shared note-window (you make that edit, change notice to the PCA and the QR Lead).
4. **Follow-ups (not blocking):** QR Lead: should the intention card show above a Mushaf page at all (behaviour 40g was updated in place to close it; at 360px it pushed 3:2 off an 844px screen); the `from=hadith-<id>` "← Back to the hadith" pill (asked). Dua Lead's D23 will ask for a "dua" ref kind in note-opener.js and how the Āyah card files in folder(s). Hadith: فتستأذن opens the HWC, not QR's 9:44 word (root matching is form-based by design; mention to the Hadith Lead if the Owner asks).

**Lead sessions:** QR `session_01PL2xbKh8UZ8U44FHHGXfJi` (new 1:40 pm); Hadith `session_01PL2xbJMEdEA5XLW4nJPCmD`; Dua: the old `session_01PL2xbHu8Eon4AaiGuDHTjL` handed over at 1:45 pm to "📌 (03C) MSA - DUA Lead - 04.11.26 - 1.45 PM" (id not yet known: read p/mmsa or ask); Health `session_01PL2xbMQ2tH9H7FCr18Pr31`. PCA: `session_01PL2xbMV6V3rW8ZzhauqW7z` (paused until Thu 7 pm).
**Sandbox lessons this session:** link playwright in EVERY worktree (a run without it dies at import and looks like a crash); never merge into a worktree a background suite is serving (a conflicted bn.js broke a night run mid-way: rerun after); kill serve.js by PID found via /proc/<pid>/cwd (no `ss` here); the long night-hadith-dua suite needs ~40 min (timeout 4000 s).

**Opening message for the next session** (title "📌 (03) MSA Master Architect - DD.MM.YY - h.mm PM"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbKVsogtiX14zJWkXzE (4 Nov ~3:40 pm Sydney, use1102). Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md from its LATEST UPDATE block of 4 Nov 3:40 pm, and the PMS General rules use1102, ses1104, demo1104, pms1104, card1104.
>
> First steps: `git fetch origin main` FIRST, test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe); link playwright in every worktree. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global, p/mmsa, MSA J03; answer new Owner comments; set p/mmsa.sessionUrl (if_version). Tell the PCA (session_01PL2xbMV6V3rW8ZzhauqW7z, paused until Thu 7 pm) "PCA ▸ taken over". subscribe_pr_activity for #1453, #1454, #1456, #1461.
>
> State: main is v13.30 (released 4 Nov). Next: (1) the J03 K4 bundle: review K4 #1461 + K2 #1454 + K1 Part B together, reconcile ayah-keys.mjs's importer checks, give the Owner the click-by-click Rules step, release once; (2) J112, the Map reading Mapping My Journey from Siyagah R1 (all details in the handover); (3) #1456. At each release: allocate-version.py, the User Manual What's New line, "PCA ▸ released vX.YY". Change notices for shared note-script changes go to the PCA and the QR Lead. Rules: use1102 (15% handover, no broadcasts); the review rule; restart serve.js per review; behaviour.mjs alone and compared with main; main only through a pull request merged with the full head SHA; write only to p/mmsa; real clock times; never pkill -f; no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam"; "Siyagah" in full.

## LATEST UPDATE — 4 Nov 2026, ~1:36 pm Sydney, session `session_01PL2xbLWKPLB8R7j79q1pPr` (K3 built, D26+D25 in review, three Lead PRs waiting; HANDOVER at ~23% under use1102) (superseded 4 Nov 3:40 pm)

This session ("📌 (03) MSA Master Architect - 04.11.26 - 12.35 PM") took over at 12:35 pm and hands over at 1:36 pm. **No release; `main` is still v13.29** (`6ed514d`). Nothing was merged.

**The review queue, in order (each needs the review rule: restart serve.js, suites, 360–1440 × en/bn × 100/150/200%, screenshots looked at, compare failures with main):**
1. **Dua D26 + D25 (Dua Lead, new session `session_01PL2xbHu8Eon4AaiGuDHTjL`).** D26 = branch `claude/dua-r9` (aea922d, "Your selections" chips on every Dua Card; the poster, Print and Copy/share read them). D25 = `claude/dua-r9b` (454c6c05, stacked on D26: the Dua poster on the Asma poster's frame). Reviewed together with main merged in (local worktree only): dua-poster-r3 118/0, dua-card-r2 128/0, dua-study-page 137/0; on D26 alone large-text-dua-study 1779/0. NOT yet run on the combination: large-text-dua-study, night-hadith-dua, hadith-dua-a11y `--page=dua`, dua-bookmark-route. Screenshots looked at: selections bar 360 en/bn, 768 bn 200%, 390 en 150% (no sideways scroll, 44px chips); poster 390 bn and 1280 en (no sideways scroll). **HELD QUESTION to the Dua Lead (asked 1:34 pm):** the Asma frame's own banner reads "Al-Asmaul Husna · Names and Attributes of Allah" above the dua's title on a Dua poster; did the approved demo v1.05 show it? If "as approved", release both as ONE version; if not, release D26 alone (its branch) and D25 after the fix. What's New line (Dua Lead's): "Dua cards have a Your selections bar; the poster and Copy/share show exactly what you chose." Follow-up sent (not blocking): the card has both "Without vowels" and the new "Vowels" chip. Dua demo v1.05 is carded in the Owner's Library (cid `mmsa-j104-dua-module-demo`).
2. **J03 K3 "Read next" (MSA, built by this session's sub-agent):** branch `claude/j03-k3-read-next`, head `ba999af1b56013ccfad5969f5cd67af3bd8c4d43` (from 6ed514d), no PR yet. New `app/js/read-next.js` (pure), `read-next-ui.js` (`renderReadNext(host, ctx)`), `hadith-read-next.js`, `app/data/tafsir-scholars.json` (from Scholars Database v1.5 by `tools/scholars/build-tafsir-scholars.mjs`, `--check`), suites `read-next.mjs` 27/0 and `read-next-browser.mjs` 250/0 (Bukhārī 3199 / OpenITI 3351 → 36:38; 360/768/1024/1440 en/bn; 11/11 mutations caught). Placed on the OpenITI hadith card (+4 lines in `hadith-browser.js`). Existing suites green (ayah-related-hadith 104/0, way-back-hadith-dua 360/0, hadith-translations 45/0, hadith-source-navigation 50/0, gate-contracts 12/0, apps-build-check 48/0, stub-parity 4/0, QR builds). **Still to run before release: `hadith-dua-a11y-browser.mjs` (did not finish for the sub-agent).** Screenshot looked at (360 en: 3+2 tabs, readable on the dark window). Known limits: Bangla scholar names exist for only 7 (database has none); HadeethEnc 65070 is Arabic only; one box on every OpenITI passage card in a chapter list (tabs only until tapped). Can ship alone (no Rules). The API was sent to the QR Lead (Āyah card + Word card; told not to duplicate the existing Related sections) and the Hadith Lead (Hadith Word Card, after K3 merges).
3. **PR #1453 — K1 Part A, the Hadith Word Card (Hadith Lead `session_01PL2xbJMEdEA5XLW4nJPCmD`)**, head 3bf9a03, ready, clean. hadith-word-card-browser 110/0 (8/8 mutations), neighbours green per the PR. Not reviewed yet. Needs: the `from=hadith-<id>` pill label in `quranrevival.html` (shared; QR Lead or you). Can ship alone. Its Library card was refused by send_card's permission check: send it yourself if it has a demo (it has none; demo v2 is the target).
4. **PR #1455 — J05 Intention reminder (QR Lead `session_01PL2xbLoLprZqzP6wJDTeZ8`)**, from main, Quran Study only; `app/js/intention-reminder.js`, per-device, no Rules. **Yours: place it in Hadith, Dua and Seerah** (`intentionCardHtml` + `wireIntention` above their content; same keys) and allocate a version.
5. **Held for K4:** PR #1450 (K0, f9f1aa6, draft) waits for the Owner's tick on J03 `k0key1104` (A recommended); PR #1454 (K2, QR Lead, stacked on K0; matrix 90/0, found and fixed a wheel-size bug) ships with K4. After K0 merges, the QR Lead merges main into #1454.

**Lead sessions now:** QR `session_01PL2xbLoLprZqzP6wJDTeZ8` (new today), Hadith `session_01PL2xbJMEdEA5XLW4nJPCmD`, Dua `session_01PL2xbHu8Eon4AaiGuDHTjL` (new today), Health `session_01PL2xbMQ2tH9H7FCr18Pr31` (reopened by the Owner this morning; sent ses1104/demo1104).
**Waiting on the Owner:** J03 `k0key1104` (tick A); J05 (T11 Companions, T15, the QR Lead's demo ticks); T21 (Scholars Database Export).
**Sandbox note:** `git reset --hard` is refused by the auto-mode classifier; use worktrees (`git worktree add`) for reviews. A local review worktree is not pushed; rebuild it.

**Opening message for the next session** (title "📌 (03) MSA Master Architect - 04.11.26 - 1.40 PM"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbLWKPLB8R7j79q1pPr (4 Nov ~1:36 pm Sydney, use1102). Your session title is "📌 (03) MSA Master Architect - 04.11.26 - 1.40 PM" (num128, ses1104).
>
> Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, starting with its LATEST UPDATE block of 4 Nov 1:36 pm, and the PMS General rules use1102, ses1104, demo1104, pms1104.
>
> First steps: `git fetch origin main` FIRST, then test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe); do NOT retry add_repo for QuranRevival. Link playwright (mkdir -p node_modules && ln -sfn /opt/node22/lib/node_modules/playwright node_modules/playwright). Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global, p/mmsa, MSA J03; answer new Owner comments. Set p/mmsa.sessionUrl to your session (get_session), pinned with if_version. Send the PCA (session_01PL2xbL9r5wP8zyi6A3Hj8j) "PCA ▸ taken over" and ask it to point the MSA keep-alive at you. subscribe_pr_activity for PRs #1450, #1453, #1454, #1455.
>
> State: main is v13.29. Work the handover's review queue in order: (1) Dua D26+D25 (finish the four suites, settle the Asma-banner question with the Dua Lead, release); (2) K3 Read next (branch claude/j03-k3-read-next, run hadith-dua-a11y, open the PR, release); (3) PR #1453 Hadith Word Card; (4) PR #1455 intention reminder, placing it in Hadith, Dua and Seerah yourself. K0 #1450 waits for the Owner's tick A on J03 k0key1104; K2 #1454 ships with K4. Then K4: the teacher's view on loadPerson*Keys and the Owner's Rules step (click-by-click). At each release: allocate-version.py, the PMS User Manual What's New line, "PCA ▸ released vX.YY". Change notices for shared note-script changes go to the PCA and the QR Lead. Do not republish the Scholars Database or the feature-discussions artifacts. Card every demo in the Owner's Library (send_card.py, mydb128, demo1104 names). The PMS holds only jobs and tasks. No self-chosen audits.
>
> Rules: use1102 (15% handover, no broadcasts); the review rule; restart serve.js per review; behaviour.mjs alone; compare failures with main; QR checks in the background; main only through a pull request, merged with the full 40-character head SHA; write only to p/mmsa, arrays replaced on update; real clock times (date -u); never pkill -f; no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam" (saw128); "Siyagah" in full.

## LATEST UPDATE — 4 Nov 2026, ~12:40 pm Sydney, session `session_01PL2xbKZ3ZRNWgHZAfbrJSx` (J03 K0 built, PR #1450 held for the Owner's tick; HANDOVER at ~15% under use1102) (superseded 4 Nov 1:36 pm)

This session ("📌 (03) MSA Master Architect") took over at 12:15 pm on 4 Nov and hands over at ~12:40 pm (use1102 A). No release; `main` is still **v13.29**.

**J03 K0 is BUILT: PR #1450 (draft), branch `claude/j03-k0-marks`, head `f9f1aa6`.** Held until the Owner ticks J03 `k0key1104` (how a word's mark is stored, a permanent-key gate; recommended A: `qword:<s>:<a>:<pos>`, `hadithword:<collection>:<n>:<pos>`). Nothing on screen, no page imports it, `firestore.rules` untouched, so **merging it needs no version**. What it has:
- `ayah-keys.js`: `hard` is now NAMED "Difficult" (the id stays, I5); new ids `practice` (Need practice) and `done` (Done); `MARK_IDS`, `isMarkId`, `marksIn`.
- `unit-keys.js`: `buildUnitKey.qword`, `buildUnitKey.hadithWord`, both in UNIT_TYPES.
- `ayah-keys-data.js`: `setWordKey` (word marks in the same per-sūrah `ayahKeyMarks` doc); `hadithKeyMarks/{tenant}__{scope}__{collection}` with `loadHadithKeys`, `setHadithKey`, `setHadithWordKey`; for K4's teacher view, `loadPersonSurahKeys` and `loadPersonHadithKeys`. **Hadith marks only on decided keys: `HADITH_KEY_COLLECTIONS = ["hadeethenc"]` (decision 7)**; `hadith-gate-contracts.mjs` registers the file as a deliberate caller and fails if the list widens or stops being enforced.
- The Rules candidate (`docs/governance/2026-10-15-ayah-keys-candidate.rules`) is today's `firestore.rules` plus the two blocks. It had fallen behind (publishing the old file would have reverted `hadithSubjects` and others). New emulator suite `tools/firestore-emulator/hadith-keys.rules.test.mjs` (port 8110, `npm run hadith-keys`).
- Checks: ayah-keys 61/0, rules-authorisation-executable 87/0 (new HADITH KEYS block, and a "required both ways" check that a mutation showed was missing), hadith-gate-contracts 13/0, emulator ayah-keys 25/25 and hadith-keys 25/25 (20 mutations each), apps-build-check 48/0, QR builds. `brief-integrity`, `programme-ledger` and `bn-duplicate-keys` fail identically on `main` in this shallow clone (missing branches/history).
- **On the Owner's tick A:** mark the PR ready, `verify` green, merge with the full head SHA (no version). On B: change the two builders and the tests to the Owner's shape before merging.

**K1 (Hadith):** sent to the Hadith Lead, who was at its limit and handed over at once: branch `claude/hadith-keys-k1` (54fe4b2), block "HANDOVER, 4 Nov 2026" in `docs/reports/2026-10-28-HADITH-LEAD-HANDOVER.md` holds the full brief. **The PCA was asked to open a fresh Hadith Lead on it.** Part A (the Hadith Word Card) needs nothing from K0 and can ship on its own; Part B (marks) ships with K4.
**K2 (QR):** sent to the QR Lead, which ALSO handed over at its limit without starting: branch `claude/qr-lead-handover-1104k`, `docs/reports/2026-11-04-QR-LEAD-HANDOVER-K.md` holds the full K2 brief. **The PCA was asked to open the next "MSA · Quran Study Lead" on it.** It ships with K4.
**Update 12:35 pm:** the fresh Hadith Lead is **session_01PL2xbJMEdEA5XLW4nJPCmD** (Sonnet), started K1 Part A. **Two new Owner General rules (4 Nov): ses1104** (session titles carry date and time, e.g. "📌 (03) MSA Master Architect - 04.11.26 - 12.15 PM") and **demo1104** (every new demo is named "<name> - v<NN> - J<nn> - DD.MM.YY - h.mm AM/PM" on the page, its claude.ai title and its Library card); demo1104 was passed to the Dua Lead; put both in every opening message.
**K3 (MSA, next for the next session):** "Read next" (Qur'an, Hadith, Dictionary, Scholars by Approach, Tafsīr) on every card; tafsīr texts are not in the app (say so). **K4 (MSA, last):** the teacher's view on `loadPerson*Keys`, then the Owner publishes the candidate (click-by-click steps).

**Also this session:** the Hadith Lead's two Library cards are sent (`mmsa-j106-hadith-study-demo` with its page; `mmsa-j108-note-demo`); `send_card.py` read before running (one PATCH to the Owner's inbox). Audit 155 defect 4 is ON main (v13.25).
**LESSON (cost a wrong report to the PCA, corrected):** this container's local `origin/main` was stale (31 Oct, v12.137) while the checkout was at the real `main`. `git checkout -b X origin/main` then cut from the old commit. **Run `git fetch origin main` before branching from `origin/main`**, and check `git log origin/main -1` against `version.js`. A force-push is refused here, so recover with a merge of `main`, never a rebase-and-force.

**Waiting on the Owner:** J03 `k0key1104` (tick A); J05 (T11 Companions, T15, the QR Lead's demo ticks); T21 (Scholars Database Export).

**Opening message for the next session** (title "📌 (03) MSA Master Architect"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbKZ3ZRNWgHZAfbrJSx (4 Nov ~12:40 pm Sydney, use1102). Your session title is "📌 (03) MSA Master Architect" (num128).
>
> Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, starting with its LATEST UPDATE block of 4 Nov 12:40 pm, and the PMS General rule use1102 (G is lifted).
>
> First steps:
> - `git fetch origin main` FIRST (the container's origin/main can be stale), then test GitHub write: git push --dry-run origin HEAD:refs/heads/claude/access-probe. Do NOT retry add_repo for QuranRevival.
> - In a fresh container link playwright: mkdir -p node_modules && ln -sfn /opt/node22/lib/node_modules/playwright node_modules/playwright
> - Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules, p/mmsa, MSA J03. Answer any new Owner comments.
> - Set p/mmsa.sessionUrl to YOUR session (read it with get_session), pinned with if_version.
> - Send the PCA (session_01PL2xbL9r5wP8zyi6A3Hj8j) one line "PCA ▸ taken over", and ask it to point the MSA keep-alive at your session.
> - subscribe_pr_activity for PR #1450.
>
> State: main is v13.29. THE JOB is PCF MSA J03. K0 is built: PR #1450 (claude/j03-k0-marks, f9f1aa6), held for the Owner's tick on J03 k0key1104 (A recommended); on A, mark it ready and merge it with the full head SHA (no version: nothing on screen). K1: the PCA is opening a fresh Hadith Lead on claude/hadith-keys-k1 (its hand-over block holds the brief). K2: with the QR Lead. Next for you: K3 "Read next" on every card, then K4 the teacher's view and the Owner's Rules step. Review and release the Leads' parts as they come in (the Hadith Word Card can ship alone; the marks ship with K4). J112 waits for Siyagah's R1. Change notices for shared note-script changes go to the PCA and the QR Lead. Do not republish the Scholars Database or the feature-discussions artifacts. At each release send the PCA "PCA ▸ released vX.YY". Leads: Hadith session_01PL2xbJMEdEA5XLW4nJPCmD, Dua session_01PL2xbKzbiAyrexmkBmLQaJ, QR: the new one the PCA opens (read p/mmsa or ask the PCA). Rules ses1104 (title with date and time) and demo1104 (demo names "<name> - v<NN> - J<nn> - DD.MM.YY - h.mm AM/PM"). Card every demo in the Owner's Library (send_card.py, mydb128). No self-chosen audits.
>
> Rules: as in the 12:20 pm block (use1102 15% handover, no broadcasts; the review rule; restart serve.js per review; behaviour.mjs alone; compare failures with main; QR checks in the background; main only through a pull request, merged with the full 40-character head SHA; write only to p/mmsa, arrays are replaced on update; real clock times (date -u); never pkill -f; no self wake-ups; "Rasulullah, Sallallahu A'laihi Wa Sallam" (saw128); "Siyagah" in full).

## LATEST UPDATE — 4 Nov 2026, ~12:20 pm Sydney, session `session_01PL2xbHzwVmNpVyfNE7ysEC` (v13.29 released; J03 build approved; HANDOVER at 37% under use1102) (superseded 4 Nov 12:40 pm)

This session ("📌 (03) MSA Master Architect") took over at 9:12 am on 4 Nov and hands over at ~12:20 pm (use1102 A; 37%, not summarised).

**Released:** **v13.29** (PR #1447, main 0a39c8b, 9:46 am; QR rebuilt by the PCA 9:50 am). The Owner's office PC got "Error 400: redirect_uri_mismatch" on Sign in with Google: since v13.24 GitHub Pages serves the self-hosted helper at `/__/auth/handler/` (with a slash), and Firebase's helper sends its own address as Google's return address. `__/auth/handler/index.html` now drops the slash (`history.replaceState`) before the helper runs. `self-hosted-auth.mjs` 32/0 with a "return" check and a `slash` mutation. **The Owner confirmed sign-in works (12:04 pm); J88 is DONE.** Lesson: a redirect URI was "checked" on 3 Nov by asking Google about the address WITHOUT the slash, while the real flow sent it WITH one; check the address the real page sends.

**J03 (Keys to Understanding): the demo is v2 and the BUILD IS APPROVED.** Demo https://claude.ai/artifact/RDDqWeai42MvNaXJcMVx5f , source `docs/reference/2026-11-04-keys-demo/` (PRs #1446, #1448), carded in the Owner's Library (`mmsa-j03-keys-demo`, v2). The Owner's ticks (J03 `j03own1104b`, 12:04 pm): **Q1 A + a third mark "Done" (known / studied)**, so the marks are Difficult, Need practice, Done; **Q2 and Q3 by ROOT**: a hadith word whose root is in the Qur'an opens QR's Word card (at the same dictionary word where there is one, e.g. فتستأذن → 9:44:2), and only a word whose root is NOT in the Qur'an (e.g. ويوشك) opens the Hadith Word Card; **Q4 A** (the teacher sees each student's marks: one Firebase Rules step the Owner publishes); **Q5 A** (build). Plan in J03 `j03p5`.

**What the next session does first (the plan this session worked out, not yet started):**
- **K0 (MSA Architect, first, it is the shared part):** the marks' saving layer. It already exists, unwired: `app/js/ayah-keys.js` (KEY_IDS, permanent: `hard`, `gharib`, `hadith`, `scholars`, `other-ayat`, `passage`, `asbab`) and `app/js/ayah-keys-data.js` (`ayahKeyMarks/{tenant}__{madrasah|personId}__{surah}`, `entries: {unitKey: [keyIds]}`, AYAH_KEY_WRITES), with the UNPUBLISHED candidate `docs/governance/2026-10-15-ayah-keys-candidate.rules`, checked by `rules-authorisation-executable.mjs` ("AYAH KEYS"). **The candidate's person documents are already read and written by exactly canRecordFor()**, which includes the co-enrolled teacher, so Q4's teacher view needs no new Rules idea, only the extension below and the Owner publishing it once. K0 = (1) add key ids `practice` and `done`, and show `hard` as "Difficult" (names only change; the id stays, I5); (2) word marks in the same per-sūrah document, keyed by a new word unit key; (3) hadith and hadith-word marks in a sibling collection keyed per hadith book (e.g. `hadithKeyMarks/{tenant}__{scope}__{collection}`), same Rules shape; (4) extend the candidate and its checks; the emulator suite if present. **The two new unit-key shapes are an Owner Control Gate (permanent keys): ask with tick boxes**, recommending A: `qword:<surah>:<ayah>:<position>` and `hadithword:<collection>:<number>:<position>` (the shape of decision 92's `duaword:<dua>:<position>`); hadith marks use the existing `hadith:<collection>:<number>`. Ask it and keep working.
- **K1 (Hadith Lead, session_01PL2xbKdedHjzJnARKwbwSS):** the Hadith card's three marks and the Hadith Word Card (WbW, Root, Family, Taṣrīf, Depth) for words whose root is not in the Qur'an; root matches open QR's Word card with ← Back (way-back law). The HWC itself needs no K0 and can start at once. Data limits the demo found: the dictionaries hold Qur'an lemmas only; HadeethEnc `words_meanings` is the only sourced meaning for other words; grammar notes are drafts.
- **K2 (QR Lead, session_01PL2xbJUXBgRjYg7C9bLsss):** the marks on the Āyah card and QR's Word card, and the Status wheel's three views (āyāt of a sūrah; words of one āyah; words of every āyah), against K0's API. Quran Study is QR's home: the QR Lead builds, MSA reviews and releases.
- **K3 (MSA):** "Read next" (Qur'an, Hadith, Dictionary, Scholars by Approach, Tafsīr) on every card; tafsīr texts are not in the app (say so; a data step later).
- **K4 (MSA, last):** the teacher's view, then the Rules step with click-by-click steps for the Owner (publish the extended candidate).
- Each round: 360–1440, en/bn, 100/150/200%, screenshots looked at; reviewed and released by MSA.

**Also this session:** answered the Dua Lead's DWC question (dictionaries, `lemma-dictionary.js`, the existing key `buildUnitKey.duaWord`); the PCA's Library check: carded J03 and, on the Owner's word ("Library Card: you send"), the QR Lead's Intention Reminder demo (`qr-intention-reminder-demo`), which the QR Lead's own session was not allowed to send.

**Waiting on the Owner:** J05 (T11 Companions, T15, the QR Lead's demo ticks); T21 (Scholars Database Export); the K0 key-shape tick once asked.

**Opening message for the next session** (title "📌 (03) MSA Master Architect"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbHzwVmNpVyfNE7ysEC (4 Nov ~12:20 pm Sydney, use1102). Your session title is "📌 (03) MSA Master Architect" (num128).
>
> Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, starting with its LATEST UPDATE block of 4 Nov 12:20 pm, and the PMS General rule use1102 (G is lifted).
>
> First steps:
> - Test GitHub write: git push --dry-run origin HEAD:refs/heads/claude/access-probe. Do NOT retry add_repo for QuranRevival.
> - In a fresh container link playwright: mkdir -p node_modules && ln -sfn /opt/node22/lib/node_modules/playwright node_modules/playwright
> - Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules, p/mmsa, MSA J03 and J112. Answer any new Owner comments.
> - Set p/mmsa.sessionUrl to YOUR session (read it with get_session), pinned with if_version.
> - Send the PCA (session_01PL2xbL9r5wP8zyi6A3Hj8j) one line "PCA ▸ taken over", and ask it to point the MSA keep-alive at your session.
>
> State: main is v13.29 (MSA and QR serve it; sign-in fixed and confirmed by the Owner, J88 done). THE JOB is PCF MSA J03, BUILD APPROVED by the Owner's ticks of 4 Nov 12:04 pm (1A + a third mark Done; 2 and 3 by root; 4A; 5A): demo v2 https://claude.ai/artifact/RDDqWeai42MvNaXJcMVx5f , source docs/reference/2026-11-04-keys-demo/. Start with K0 yourself (the shared saving layer: extend app/js/ayah-keys.js, ayah-keys-data.js and the unpublished candidate docs/governance/2026-10-15-ayah-keys-candidate.rules; ask the Owner with tick boxes for the two new permanent key shapes, recommending qword:<s>:<a>:<pos> and hadithword:<collection>:<n>:<pos>), and at once send the Hadith Lead K1 (Hadith card marks and the Hadith Word Card) and, when K0's API is fixed, the QR Lead K2 (Āyah card and QR's Word card marks, the wheel's three views); then K3 Read next and K4 the teacher's view and the Owner's Rules step, as the handover lists. J112 waits for Siyagah's R1 API (the Owner chose B); its switched-off sign-in and Map bar are live. Send a change notice to the PCA and the QR Lead for every shared note-script change. Do not republish the Scholars Database or the feature-discussions artifacts. At each release send the PCA "PCA ▸ released vX.YY"; change notices go to the QR Lead (session_01PL2xbJUXBgRjYg7C9bLsss). Leads: Hadith session_01PL2xbKdedHjzJnARKwbwSS, Dua session_01PL2xbKzbiAyrexmkBmLQaJ. Card every demo you publish in the Owner's Library (send_card.py, mydb128). No self-chosen audits.
>
> Rules: use1102 (hand over at ~15%, no broadcasts; G lifted: release whenever a reviewed part is ready; student-blocking fixes at once); J109 switches; the review rule (360–1440, en/bn, 100/150/200%, screenshots looked at, real-length data); restart serve.js per review (run_in_background, timeout 7200000); one ctx.route per file; behaviour.mjs alone; compare failures with main (a second serve.js on PORT=8081 from a worktree of origin/main, suites with QR_BASE=http://localhost:8081); QR checks: node tools/apps/build-app.mjs qr, then run them in the background (they take over 20 minutes); main only takes changes through a pull request (merge with mcp__github__merge_pull_request and the full 40-character head SHA); write only to p/mmsa in the PMS, and an ArtifactData update REPLACES arrays (append yourself); real clock times only in the PMS (date -u); never pkill -f; no self wake-ups (cost86); after "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128); write "Siyagah" in full.

## LATEST UPDATE — 4 Nov 2026, ~9:10 am Sydney, session `session_01PL2xbJzzF9MrgEQ1xgJ7Mg` (v13.28 released; HANDOVER at 25% under use1102) (superseded 4 Nov 12:20 pm)

This session ("📌 (03) MSA Master Architect") took over at 7:09 am on 4 Nov and hands over at ~9:10 am (use1102 A; 25%, not summarised).

**Released:** **v13.28** (PR #1443 + release #1444, main 19607a3, 8:15 am; QR confirmed by the PCA at 8:17 am). J112's pre-R1 parts, **switched OFF**: `app/js/siyagah-cloud-readiness.js` (the switch; ON needs a master-architect decision with a date, a reference AND Siyagah's web-app config `{apiKey, projectId, appId}`; refuses study-monitoring), `app/js/siyagah-cloud.js` (a second, named Firebase app "siyagah", dynamic imports only, authDomain from firebase-init.js's now-exported `SELF_HOSTED_AUTH_HOSTS`), `app/js/siyagah-map-link.js` (one Connect / Disconnect bar above `#noteLayout` in journey-map.html). Suite `tools/i18n-verify/siyagah-cloud-browser.mjs` 158/0, with mutations `static-import`, `always-mount` and `own-project`. Also fixed: journey-map-screen's stale unit-mode check (red on main since v13.01). Change notices went to the PCA and the QR Lead.

**THE NEXT JOB — PCF MSA J03 (Keys to Understanding), reopened by the Owner's decision of 4 Nov ~9 am (recorded verbatim in J03 comment `j03own1104`): BUILD THE DEMO FIRST.** It is one demo page (an Artifact; quickstart intent "other", then the artifact-design skill), with real data (Yā-Sīn and the hadith that quote it; J03 Round 1's āyah–hadith index is already live):
1. "Difficult" can be marked on the Āyah card, the Hadith card and the Word card, and the marks show on the Status wheel (the views already agreed: āyāt of a sūrah; words of one āyah; words of every āyah).
2. The **Hadith Word Card (HWC)**, with every Quran Word Card feature that applies (WbW, Root, Family, Taṣrīf, Depth). A hadith word that is also in the Qur'an opens QR's Word card instead.
3. Every card suggests related **Quran, Hadith, Dictionary, Scholars (by Approach), Tafsir**.
4. The student marks for themselves, and a **teacher's view** shows each student's marks.

Phone, tablet and computer; English and Bangla. Then the Owner's ticks, then the build in rounds: the Āyah card and QWC by the QR Lead, the Hadith card and HWC by the Hadith Lead; MSA reviews and releases. **The teacher seeing a student's own marks is a Firebase Rules step (an Owner Control Gate).** J03 Round 2 (v10.52) already holds an UNPUBLISHED Rules candidate for the keys: read it before proposing anything.
- The Owner's link was the BwN Library copy of the feature-discussions page (private: it opens only after signing in with the Owner's account). This session read the claude.ai copy's Keys tab (BJUw…, read only; **do not republish it**). Read it with Artifact `read` (state JSON: `sections` with `topic: "keys"`, `issues.keys` K1–K11). The 10 Oct demo is `https://claude.ai/artifact/XeV3WUjEEg4PbGJsafz9Pj`.

**J112 still waits for Siyagah's R1 API.** The Owner answered **B** (4 Nov ~8:20 am, via the PCA): delete a Mapping My Journey folder WITH its notes; they go to Trash and come back with Undo together (J112 idea `j112i1`). To switch on once R1 arrives: fill `SIYAGAH_CLOUD_DECLARATION` (decision + Siyagah's config), and the Owner's 3 free steps (Siyagah's Firebase Authorized domains = both hosts; Siyagah's OAuth client redirect URIs = `https://<host>/__/auth/handler` for both).

**Lesson (cost a near-loss this session):** an ArtifactData `update` REPLACES a top-level array field (`comments`, `plan`, `done`…). It does not append to it. Read the document, append to the array yourself, and write the whole array back, pinned. J03's comments and plan were overwritten once and restored at once (v43).

**Waiting on the Owner:** unchanged (J88 j88n2/j88n3; J05 j05n4/j05n5; T21's Export; J105; J104 ticks 6–10; the J29 questions).

**Opening message for the next session** (title "📌 (03) MSA Master Architect"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbJzzF9MrgEQ1xgJ7Mg (4 Nov ~9:10 am Sydney, use1102). Your session title is "📌 (03) MSA Master Architect" (num128).
>
> Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, starting with its LATEST UPDATE block of 4 Nov 9:10 am, and the PMS General rule use1102 (G is lifted).
>
> First steps:
> - Test GitHub write: git push --dry-run origin HEAD:refs/heads/claude/access-probe. Do NOT retry add_repo for QuranRevival.
> - In a fresh container link playwright: mkdir -p node_modules && ln -sfn /opt/node22/lib/node_modules/playwright node_modules/playwright
> - Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules, p/mmsa, MSA J03 and J112. Answer any new Owner comments.
> - Set p/mmsa.sessionUrl to YOUR session (read it with get_session), pinned with if_version.
> - Send the PCA (session_01PL2xbL9r5wP8zyi6A3Hj8j) one line "PCA ▸ taken over", and ask it to point the MSA keep-alive at your session.
>
> State: main is v13.28 (MSA and QR serve it). Nothing is in review. THE JOB is PCF MSA J03, the Owner's decision of 4 Nov on Keys to Understanding (verbatim in J03 comment j03own1104): build the DEMO first, as the handover lists: Difficult on the Āyah, Hadith and Word cards shown on the Status wheel; the Hadith Word Card with all applicable QWC features (a Quran word opens QR's Word card); related Quran, Hadith, Dictionary, Scholars and Tafsir on every card; a teacher's view of each student's marks. Real data, phone/tablet/computer, en/bn. Nothing is built in the app until the Owner approves. J112 waits for Siyagah's R1 API (the Owner chose B: delete folders with their notes, Trash with Undo); its switched-off sign-in and Map bar are live in v13.28. Send a change notice to the PCA and the QR Lead for every shared note-script change. Do not republish the Scholars Database or the feature-discussions artifacts. At each release send the PCA "PCA ▸ released vX.YY"; change notices go to the QR Lead (session_01PL2xbJUXBgRjYg7C9bLsss). Leads: Hadith session_01PL2xbKdedHjzJnARKwbwSS, Dua session_01PL2xbKzbiAyrexmkBmLQaJ. No self-chosen audits.
>
> Rules: use1102 (hand over at ~15%, no broadcasts; G lifted: release whenever a reviewed part is ready; student-blocking fixes at once); J109 switches; the review rule (360–1440, en/bn, 100/150/200%, screenshots looked at, real-length data); restart serve.js per review (run_in_background, timeout 7200000); one ctx.route per file; behaviour.mjs alone; compare failures with main (a second serve.js on PORT=8081 from a worktree of origin/main, suites with QR_BASE=http://localhost:8081); main only takes changes through a pull request (merge with mcp__github__merge_pull_request and the full 40-character head SHA); write only to p/mmsa in the PMS, and an ArtifactData update REPLACES arrays (append yourself); real clock times only in the PMS (date -u); never pkill -f; no self wake-ups (cost86); after "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128); write "Siyagah" in full.

## LATEST UPDATE — 4 Nov 2026, ~7:05 am Sydney, session `session_01PL2xbLsgGMUQUy1C4dRceg` (v13.25, v13.26 and v13.27 released; HANDOVER under use1102) (superseded 4 Nov 9:10 am)

This session ("📌 (03) MSA Master Architect") took over at ~7:45 am on 3 Nov and hands over at ~7:05 am on 4 Nov (use1102 A; summarised once).

**use1102 G is LIFTED** (the Owner, 3 Nov 8:25 pm, via the PCA, confirmed in meta/global): releases no longer wait a day. Release whenever a reviewed part is ready, and keep the ~15% handovers.

**Released (MSA and QR both confirmed by the PCA):**
- **v13.25** (PRs #1435 + #1436 + release #1437, main 643c47a, 9:38 pm 3 Nov): Hadith "Add to subject" (J106, the Hadith Lead) and the Asma File-under fix at Bangla 200% text (the QR Lead).
- **v13.26** (PR #1438 + release #1439, main cf52490, 10:26 pm): Quran Study's ⋮ "Take Note" opens a new Note on an āyah with no Note (the Owner's 3 Nov report, the QR Lead). The first try was sent back: behaviour was 969/3, with 42d/42h describing the old item; they were updated in place, giving 975/0.
- **v13.27** (PR #1440 + release #1441, main 16418aa, 11:51 pm): the ⋮ reads "Note & more…" straight after a Note is made from it (`noteMadeFromQuickMenu`, the QR Lead).
- behaviour.mjs on main is now **975/0** (it was 972/0).

**THE NEXT JOB — PCF MSA J112 (BWN J27 Stage 2, the Owner's GO at ~11:55 pm 3 Nov):** MSA and QR work on Siyagah's REAL Mapping My Journey folders AND notes through Siyagah's R1 API: add, rename/edit, move and delete both; delete goes to Mapping My Journey's Trash with Undo; a visitor switch on each folder and note, private by default; no new MSA folder system ("Older MSA folders" only shows what is already there; the Owner moves things by hand, with no automatic moves). The plan is j112p1, **about 5 days once R1 is live.** Siyagah started R1 on 4 Nov and **will message the MSA Architect the read/write API.** **Prepare now what does not need R1**: the lazy second sign-in to Siyagah's Firebase (loaded only when the Map opens, never at startup, I9; helper pages self-hosted on both hosts, as in J88; the Owner does 3 free sign-in steps at build time) and the Map wiring in `journey-map.html`, behind a switch that stays off. These are SHARED note scripts, so every change gets a change notice to the PCA and the QR Lead (QR pins them).

**PCA notes this session:**
- **Do not republish the Scholars Database (51AC…) or the feature-discussions file (BJUw…).** The Owner now edits them in the BwN Library, and the claude.ai copies are old.
- **T21 waits for the Owner to Export the current Scholars Database page.**
- **BWN J27:** MSA's three points went to BwN; the Owner answered them (no lock on folders; the Owner moves old things by hand).

**Writes outside p/mmsa:** this session wrote ONLY to p/mmsa. The PCA asked for a line on BWN J27, and this session filed it as MSA J112 instead and asked the PCA to link it.

**Review lessons from this session:**
- A sweep in an unseeded context fails the new-Note write. Seed `window.__stubApplyBatches = true; window.__stubRecordTxData = true;`, as read-note-pane and behaviour section 42 now do.
- `!el?.hidden` is TRUE when the element is absent. Use `el?.hidden === false`.
- The ⋮ menu at 200% text is wider than a 360px phone, and its items are 24.6px tall. This predates v13.26 and is not yet a job.
- Release PR CI shows exactly three pre-merge failures that read origin/main (ledger at the new version, the ledger positive control, the version claim). That is expected; after the merge, brief-integrity is 12/2 here, the usual missing-branch pair.

**Waiting on the Owner:** J88 j88n2 (phone sign-in check) and j88n3; J05 j05n4 (T11 Companions, T15) and j05n5 (the QR Lead's demo ticks, J111); T21's Export; J105; J104 ticks 6–10; the J29 questions.

**Opening message for the next session** (title "📌 (03) MSA Master Architect"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbLsgGMUQUy1C4dRceg (4 Nov ~7:05 am Sydney, use1102). Your session title is "📌 (03) MSA Master Architect" (num128).
>
> Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, starting with its LATEST UPDATE block of 4 Nov 7:05 am, and the PMS General rule use1102 (G is lifted).
>
> First steps:
> - Test GitHub write: git push --dry-run origin HEAD:refs/heads/claude/access-probe. Do NOT retry add_repo for QuranRevival.
> - In a fresh container link playwright: mkdir -p node_modules && ln -sfn /opt/node22/lib/node_modules/playwright node_modules/playwright
> - Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules, p/mmsa, and MSA J112. Answer any new Owner comments.
> - Set p/mmsa.sessionUrl to YOUR session (read it with get_session), pinned with if_version.
> - Send the PCA (session_01PL2xbL9r5wP8zyi6A3Hj8j) one line "PCA ▸ taken over", and ask it to point the MSA keep-alive at your session.
>
> State: main is v13.27 (MSA and QR serve it). Nothing is in review. THE JOB is PCF MSA J112 (BWN J27 Stage 2, the Owner's go): MSA and QR work on Siyagah's real Mapping My Journey folders and notes through Siyagah's R1 API (add, edit, move, delete; Trash with Undo; a visitor switch, private by default). Siyagah will message you R1's API. Until then, build the parts that do not need R1: the lazy second sign-in and the Map wiring in journey-map.html, behind a switch that stays off. Send a change notice to the PCA and the QR Lead for every shared note-script change. Do not republish the Scholars Database or the feature-discussions artifacts; T21 waits for the Owner's Export. At each release send the PCA "PCA ▸ released vX.YY"; change notices go to the QR Lead (session_01PL2xbJUXBgRjYg7C9bLsss). Leads: Hadith session_01PL2xbKdedHjzJnARKwbwSS, Dua session_01PL2xbKzbiAyrexmkBmLQaJ. No self-chosen audits.
>
> Rules: use1102 (hand over at ~15%, no broadcasts; G lifted: release whenever a reviewed part is ready; student-blocking fixes at once); J109 switches; the review rule (360–1440, en/bn, 100/150/200%, screenshots looked at, real-length data); restart serve.js per review (run_in_background, timeout 7200000); one ctx.route per file; behaviour.mjs alone; compare failures with main (a second serve.js on PORT=8081 from a worktree of origin/main, suites with QR_BASE=http://localhost:8081); main only takes changes through a pull request (merge with mcp__github__merge_pull_request and the full 40-character head SHA); write only to p/mmsa in the PMS; real clock times only in the PMS (date -u); never pkill -f; no self wake-ups (cost86); after "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128); write "Siyagah" in full.

## LATEST UPDATE — 3 Nov 2026, ~7:40 am Sydney, session `session_01PL2xbHyXQcin8M9YV6AfUx` (v13.23 and v13.24 released; HANDOVER under use1102) (superseded 4 Nov 7:05 am)

This session ("📌 (03) MSA Master Architect") took over at 3:56 pm 2 Nov and hands over at ~7:40 am 3 Nov (use1102 A).

**Released:**
- **v13.23** (PR #1432, main f008128, live MSA 7:13 am, QR 7:13 am by the PCA): the QR Lead's Dual-Name fix 8d7ebaf (PR #1431: a new Dual Name is not asked to be filed under Dual), the QR Lead's test fix 682286f (PR #1429), and the `hadithSubjects` block in `firestore.rules` (PR #1430, J106 n106f A).
- **v13.24** (PR #1433, main 155ce4f, live MSA 7:32 am; **QR asked of the PCA at 7:31 am, confirm https://quranrevival.github.io/app/js/qr-version.js shows 13.24**): J88 part 2, `SELF_HOSTED_AUTH_HOSTS` = MSA + QR hosts. Student-blocking, released at once (use1102 G). **Google now refuses `study-monitoring.firebaseapp.com/__/auth/handler` on the OAuth client** (it seems the Owner replaced it while adding the two new addresses), so the live apps depend on the self-hosted helper; J88 j88n3 asks the Owner to add it back for the legacy archives.

**The Owner PUBLISHED the Hadith Subjects rule** (J106 n106g, ~7:25 am 3 Nov), so production Rules again match `firestore.rules`.

**Next release v13.25 (tomorrow at the earliest, use1102 G):** the Hadith Lead's `claude/hadith-lead-01q2` ("Add to subject"; asked to refresh onto v13.24 and send the final commit) and the QR Lead's `claude/qr-lead-notfiled-200` 21a02d0 (File-under selects at bn 200%). Review both by measurement (behaviour alone, compare with main on 8081, QR build).

**Owner answers recorded this session:** J92 A (User Manual lines corrected, done); J93 B (Health arrow waits); J05 T9 ✓, T10 No, T11 Yes, T12 Yes, T13 Yes, T14 Yes, T21 Yes, T22 Yes (T11's Companions placement and T15 asked as j05n4). **Work from J05:** the QR Lead was given the intention-reminder demo (T13/T14, demo first); **the Architect owes T21** (draft the Scholars Database's empty centuries 5–9, 12–13 and four columns, for the Owner to correct; nothing in the app) **and marking T9–T14, T21, T22 decided in the master file's Issues table** (https://claude.ai/artifact/BJUwQ8hfgnu4FJFo7stqY1 — never write it with a trailing ")" in the PMS: the auto-link breaks).

**Waiting on the Owner:** J88 j88n2 phone check of sign-in, j88n3 (add back the firebaseapp.com handler); J05 j05n4; J105; J104 ticks 6–10; the J29 questions.

**Notes:** the Library card script (send_card.py) was refused by this session's auto-mode classifier ("Code from External"), so cards went into PMS job text instead. `npm run zab` is red on main (25/1, pins `firestore.rules` byte-for-byte to the Zab candidate; a later Word-levels change altered 3 lines): recorded, not changed. The emulator works here after `npm ci` in `tools/firestore-emulator`. The keep-alive is `trig_015QyYTSsTgcwa3MPcik6ze3` (8:07 am daily, set by the PCA). The PCA is `session_01PL2xbL9r5wP8zyi6A3Hj8j`.

**Opening message for the next session** (title "📌 (03) MSA Master Architect"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbHyXQcin8M9YV6AfUx (3 Nov ~7:40 am Sydney, use1102). Your session title is "📌 (03) MSA Master Architect" (num128).
>
> Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, starting with its LATEST UPDATE block of 3 Nov 7:40 am, and the PMS General rule use1102.
>
> First steps:
> - Test GitHub write: git push --dry-run origin HEAD:refs/heads/claude/access-probe. Do NOT retry add_repo for QuranRevival.
> - In a fresh container link playwright: mkdir -p node_modules && ln -sfn /opt/node22/lib/node_modules/playwright node_modules/playwright
> - Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa. Answer any new Owner comments.
> - Set p/mmsa.sessionUrl to YOUR session (read it with get_session), pinned with if_version.
> - Send the PCA (session_01PL2xbL9r5wP8zyi6A3Hj8j) one line "PCA ▸ taken over", and ask it to point the keep-alive trig_015QyYTSsTgcwa3MPcik6ze3 at your session.
>
> State: main is v13.24 (MSA serves it; confirm QR's qr-version.js shows 13.24). The Hadith Subjects rule is published. The next version is v13.25, tomorrow at the earliest (use1102 G): the Hadith Lead's claude/hadith-lead-01q2 (Add to subject) and the QR Lead's claude/qr-lead-notfiled-200, each reviewed by measurement. You owe J05 T21 (Scholars Database draft) and the master file's Issues update. At each release send the PCA "PCA ▸ released vX.YY"; change notices go to the QR Lead (session_01PL2xbJUXBgRjYg7C9bLsss). Leads: Hadith session_01PL2xbKdedHjzJnARKwbwSS, Dua session_01PL2xbKzbiAyrexmkBmLQaJ. No self-chosen audits.
>
> Rules: use1102 (hand over at ~15%, no broadcasts, one release a day; student-blocking fixes at once); J109 switches; the review rule (360–1440, en/bn, 100/150/200%, screenshots looked at, real-length data); restart serve.js per review (run_in_background, timeout 7200000); one ctx.route per file; behaviour.mjs alone; compare failures with main (a second serve.js on PORT=8081 from a worktree of origin/main, suites with QR_BASE=http://localhost:8081); main only takes changes through a pull request (merge with mcp__github__merge_pull_request and the full 40-character head SHA); real clock times only in the PMS (date -u); never pkill -f; no self wake-ups (cost86); after "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128); write "Siyagah" in full.

## LATEST UPDATE — 2 Nov 2026, ~3:55 pm Sydney, session `session_01PL2xbKUoZqQEubMNHUR64W` (v13.22 live on MSA; HANDOVER at 26% under use1102) (superseded 3 Nov 7:40 am)

This session ("📌 (03) MSA Master Architect") took over at 1:41 pm and hands over at ~3:55 pm (use1102: hand over at ~15%).

**Released v13.22** (PR #1427, main 49a0d7d, MSA serves 13.22): a gathered release of the Zab panel focus move, the Hadith
Lead's ebce117, the Dua Lead's d1060e3 + 7af04bd, the shared `modal-focus.js` closed-`<details>` line, and the QR Lead's
51fefbc, 9072775, 69272ef and 6470e98 (**J110 A, B, C**, the Owner's ticks; J110 marked done in the PCF). One Architect fix
in review (the raised way back lay over the Āyah card). Full numbers in `CHANGELOG.md`. Change notice for `zab-bar.js` and
`modal-focus.js` sent to the QR Lead.

**QR still serves v13.21.** This session has NO QuranRevival access (actions_run_trigger: "not configured for this
session"; do not retry add_repo), so use1102 C ("the Architect runs QR's build-from-msa") could not be done here: the
PCA was asked at ~3:30 pm to run it. Check https://quranrevival.github.io/app/js/qr-version.js.

**THE OWNER'S USAGE RULE use1102 (2 Nov 2:01 pm, PMS General rules) changes how this seat works:** hand over at ~15%;
no broadcasts (message a session only when it has work); release at most once a day, gathering every finished part
(student-blocking fixes may go out at once); no self-chosen audits (so no audit Builder rounds unless the Owner asks);
the keep-alive `trig_01CFvYcArYHcykyZS5KAqCvv` fires once a day at 8:07 am (its prompt was updated here).

**Sessions now** (all changed today): PCA `session_01PL2xbLbJ2UoaKA3tTXpEkq`; QR Lead (03A) `session_01PL2xbJUXBgRjYg7C9bLsss`;
Hadith Lead (03B) `session_01PL2xbKdedHjzJnARKwbwSS`; Dua Lead (03C) `session_01PL2xbKzbiAyrexmkBmLQaJ`; Health Lead parked.

**Test-harness note:** in a fresh container the browser suites fail with "Cannot find package 'playwright'". Fix:
`mkdir -p node_modules && ln -sfn /opt/node22/lib/node_modules/playwright node_modules/playwright` (git-ignored).

**Known red on main, not caused by v13.22:** audit-part11-reading "quickbuttons: Notes opens the notes pane" 8 fails (QR
Lead told); notes-way-back 27/6 (stub "Note and Folder must exist"); hadith-dua-keyboard 98 left, mostly night-look focus
rings (per-surface work for the Leads, the `palette-keys.js` pattern).

**Nothing in flight. Next release: tomorrow at the earliest**, gathering whatever the Leads hand in.

**Waiting on the Owner:** J106 n106f (Hadith Subjects rule; app `claude/hadith-lead-01q2` 5c6b067, rule b203f70 — release
the app only after the Owner publishes the rule), J92 A or B, BWN J27, J105, J104 ticks 6–10, the J29 questions; the QR
Lead's Reading View layout demo (A/B/C) waits on the Owner too.

**Opening message for the next session** (title "📌 (03) MSA Master Architect"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbKUoZqQEubMNHUR64W (2 Nov ~3:55 pm Sydney, use1102). Your session title is "📌 (03) MSA Master Architect" (num128).
>
> Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, starting with its LATEST UPDATE block of 2 Nov 3:55 pm, and the PMS General rule use1102.
>
> First steps:
> - Test GitHub write: git push --dry-run origin HEAD:refs/heads/claude/access-probe. Do NOT retry add_repo for QuranRevival.
> - In a fresh container link playwright: mkdir -p node_modules && ln -sfn /opt/node22/lib/node_modules/playwright node_modules/playwright
> - Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa. Answer any new Owner comments.
> - Set p/mmsa.sessionUrl to YOUR session (read it with get_session), pinned with if_version.
> - Send the PCA (session_01PL2xbLbJ2UoaKA3tTXpEkq) one line "PCA ▸ taken over" and ask it to repoint the keep-alive trig_01CFvYcArYHcykyZS5KAqCvv.
>
> State: main is v13.22 (MSA serves it); QR served v13.21 at 3:51 pm (the PCA was asked to run build-from-msa). The next version is v13.23. Nothing in flight; release at most once a day (use1102 G), gathering what the Leads hand in. No self-chosen audits.
>
> Rules: use1102 (hand over at ~15%, no broadcasts, one release a day); J109 switches; the review rule (360–1440, en/bn, 100/150/200%, screenshots looked at, real-length data); restart serve.js per review (run_in_background, timeout 7200000); one ctx.route per file; behaviour.mjs alone; compare failures with main (a second serve.js on PORT=8081 from a worktree of origin/main, suites with QR_BASE=http://localhost:8081); push every review merge at once; never pkill -f; no self wake-ups (cost86); after "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128); write "Siyagah" in full.

## LATEST UPDATE — 2 Nov 2026, ~12:45 pm Sydney, session `session_01PL2xbM4mkq6p3GRNgbb19G` (v13.20–v13.21 live on MSA and QR; HANDOVER) (superseded 2 Nov 3:55 pm)

This session ("📌 (03) MSA Master Architect") took over at 8:30 am and hands over at ~12:45 pm (hand119).

**Released (reviewed by measurement, live on `main` and QR):**
- v13.20: Mapping My Journey's "Open full page" carries `back=1` (audit part 153, #1413, release #1414).
- v13.21: the ⋯ menus on Notes and Mapping My Journey work from the keyboard (`app/js/palette-keys.js`; audit part 154, #1416, release #1417).

**Also merged (no version):**
- #1419: `verify.yml` `set +e`. GitHub runs `run:` under `bash -e`, so the first failing suite used to end the step and the recap never printed.
- #1421: audit part 155 (report only), the way-back law on Hadith and Dua. 4 defects, routed: 1 → the PCA/QR Lead, 2 and 3 → the Dua Lead, 4 → the Hadith Lead.
- #1424: CLAUDE.md block "QURAN STUDY'S TWO READING VIEWS" (the Owner's J110 decision, below).
- A release PR's `verify` is red before its merge, by design: `programme-ledger` sees the ledger at the new version and main at the old one.

**THE OWNER'S J110 (2 Nov, ~12:00–12:35 pm):**
- Quran Study's two non-Mushaf views stay DISTINCT: the **ONE Ayah View** (plain) and the **Reading View** (meaning).
- The Owner ticked n110a A, B and C: the layer switches (one button on a phone, the existing bar on a tablet or computer), the button names, and the regular reading tools in the Reading View (recitation highlight and follow, ⋮ per āyah, last read).
- The QR Lead builds; the PCA relays it, because the QR Lead session went inactive.

**IN FLIGHT: v13.22, NOT released.** It is branch `claude/v13.22-night-ring-zab-focus` (on main 48c7663). It carries:
- the audit 156 report merge (#1423: keyboard walk of Hadith/Dua);
- `zab-bar.js`: focus moves into the Zab panel on open. zab-bar 370/0, zab-dock 182/0, zab-large 1730/0, zab-tree 240/0, zab-to-note 195/0. **QR copies `zab-bar.js` byte for byte: send the PCA a change notice at release.**
- **A global night-look focus ring in `card-look.css` was tried and TAKEN OUT** (it regressed audit-part33 706/0 → 545/161 and shared-pages-keyboard 506/0 → 444/62: pages are light, the Zab panel is light, gold surfaces). **Re-run audit-part33 and shared-pages-keyboard on the branch now (ring removed); if they still fail, the Zab focus move is the cause, so compare against main.** The night ring is per-surface work: hand Hadith/Dua's navy menus to their Leads (the `palette-keys.js` pattern).
- To add to v13.22 after review: the Hadith Lead's `claude/hadith-way-back-155` ebce117 (audit 155 defect 4, sticky ← Back on hadith-collections; the Lead measured 36/0) and the QR Lead's `claude/qr-lead-way-back-pill-over-notes` 51fefbc (defect 1, pill z-index 961 over the Notes pane; the Lead measured qr-way-back-over-notes 72/0, behaviour 972/0, and an audit-part12-words test fix).

**ADDENDUM, 1:45 pm: hand-ins that arrived after the handover. All are from main v13.21 and independent; review each for v13.22:**
- Dua Lead `claude/dua-way-back-155` d1060e3: audit 155 defects 2 and 3. way-back-hadith-dua 348/12; the 12 left are defects 1 and 4.
- Dua Lead `claude/dua-keyboard-156` 7af04bd: audit 156 defects 3 and 4 (`trapModal` in openPop). It **needs a one-line change in the shared `app/js/modal-focus.js` (yours)**: `shown()` must skip content inside a closed `<details>`. The Lead's line: `const shown = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden" && !e.closest("details:not([open]) > :not(summary)");` Run `hadith-dua-keyboard-browser.mjs --page=dua` on A, B and that change together, plus the journey-map suites (modal-focus is shared).
- QR Lead `claude/qr-lead-tajweed-tap-unit-card-close` 9072775: the Owner's bug of today (a Tajweed-colours tap opened the Surah card; its × did not close). quranrevival.html clip-path plus unit-card.js querySelectorAll. 144/0.
- QR Lead `claude/qr-lead-page-way-back-survives-card` 69272ef: the page way back survives opening the Āyah card. 48/0.
- QR Lead's handover doc `claude/qr-lead-handover-1102i` f07cff0 (docs only; may be merged).
- **The new QR Lead is session_01PL2xbNa6eWiBadbJM7SCCV.** The PCA relayed J110 to it.
- **Overlap to watch:** at ~11:55 am the Owner asked the QR Lead directly for a DEMO of four Reading View layout changes: Aʿūdhu billāh as its own line; ⋮ on the Arabic line; ⋮ then the number then the Arabic; Root and Derivatives as one word block. It waits on the Owner's A, B or C. Keep it consistent with J110 C (the ⋮ on each āyah).

**Builder:** no round is running. Next audit ideas: Seerah has no page yet; the Records/Bookmarks pages are checked clean at large text (820–1440, 768/0).

**Waiting with the Leads:**
- QR Lead: J110 A, B and C (everything else is handed in; see the addendum).

**Waiting on the Owner:** J106 n106f (the Hadith Subjects rule; app `claude/hadith-lead-01q2` 5c6b067, rule b203f70), J92 A or B, BWN J27, J105, J104 ticks 6–10, the J29 questions.

The keep-alive is `trig_01ChKQ8gvZ4jDASZfF2Jjqtu` (8:07 am/pm); the PCA repoints it.

**Opening message for the next session** (title "📌 (03) MSA Master Architect"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbM4mkq6p3GRNgbb19G (hand119, 2 Nov ~12:45 pm Sydney). Your session title is "📌 (03) MSA Master Architect" (num128).
>
> Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, starting with its LATEST UPDATE block of 2 Nov 12:45 pm.
>
> First steps:
> - Test GitHub write: git push --dry-run origin HEAD:refs/heads/claude/access-probe. Do NOT retry add_repo for QuranRevival.
> - Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): the meta/global General rules and p/mmsa. Answer any new Owner comments.
> - Set p/mmsa.sessionUrl to YOUR session (read it with get_session), pinned with if_version.
> - Send the PCA (session_01PL2xbMi4bJQNaakJbg7GtF) "PCA ▸ taken over", and ask it to repoint the keep-alive trig_01ChKQ8gvZ4jDASZfF2Jjqtu.
>
> State: main is v13.21; the next version is v13.22.
>
> First job: finish v13.22 on branch claude/v13.22-night-ring-zab-focus (see the LATEST UPDATE block).
> - Re-run audit-part33-keyboard-focus and shared-pages-keyboard-audit (the ring is removed); compare any failure with main.
> - Review and add the Hadith Lead's claude/hadith-way-back-155 ebce117 and the QR Lead's claude/qr-lead-way-back-pill-over-notes 51fefbc.
> - Release. Send the PCA "PCA ▸ released v13.22" with a change notice for zab-bar.js.
> Then keep a Builder round running (decision 91).
>
> Rules: J109 switches; the review rule (360–1440, en/bn, 100/150/200%, screenshots looked at, real-length data); restart serve.js per review (run_in_background, timeout 7200000); one ctx.route per file; behaviour.mjs alone; compare failures with main; push every review merge at once; never pkill -f; keep-alive every 12 hours (ka122); no self wake-ups (cost86); hand over at ~40% (hand119); after "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128); write "Siyagah" in full; QuranRevival push access is always allowed.

## LATEST UPDATE — 2 Nov 2026, ~8:30 am Sydney, session `session_01PL2xbJYZkkmy5RB4fZAR3k` (v13.15–v13.19 live on MSA; HANDOVER) (superseded 2 Nov 12:45 pm)

This session ("📌 (03) MSA Master Architect") took over at 12:55 am 2 Nov and hands over at ~8:30 am (hand119, after one context summary).

**Released (all reviewed by measurement, all live on `main`):**
- v13.15: QR Lead 3c (the Āyah card's 🔖 offers every unit) and QR's title fits a 320px phone.
- v13.16: Mapping My Journey's ⋯ page menu reads clearly in the night look (audit part 149, #1399).
- v13.17: the note window's ⋯ sheet in the night look (audit part 150, #1402; shared `card-look.css`).
- v13.18: the note window fits at large text (audit part 151, #1406; `note-window.js` + `.css`; PCA change notice sent). A MutationObserver refits on `<html>` style/class changes. A probe showed one resize per change and none while idle.
- v13.19: the note window's Details button wears the shared J109 switch (audit part 152, #1409; `note-window.js` + `.css`; PCA change notice sent).

**Also merged:**
- #1392: the Builder allowlist plus "one simple command per call". This fixed the early-dying runs; every run since has finished.
- #1397: audit 148 (test only).
- #1403: `apps/qr/qr-repo-workflow.yml` mirrors QR's hourly build-from-msa (QR 23a95c4).

**NEW RULE (PCA, 2 Nov 7:39 am):** at EVERY MSA release, send the PCA "PCA ▸ released vX.YY" (add a change notice if shared note files changed). The PCA then runs QR's build-from-msa at once; GitHub drops QR's scheduled runs. QR served v13.18 at 7:38 am; v13.19 was sent to the PCA at ~8:25 am. Check `https://quranrevival.github.io/app/js/qr-version.js`.

**In flight:** Builder round #1411, audit part 153: the way-back law on Notes, Mapping My Journey, Bookmarks and Records. Review it by measurement when its PR lands, and never merge while its run is still going. Release a version only if `app/` changed.

**Next audit ideas** (keep a Builder round running; the Architect audits Hadith, Dua, Seerah and the shared tools):
- the Records and Bookmarks pages at 820/1180;
- a keyboard walk of the note window's ⋯ sheet;
- Import Notes at large text.

**Review lessons from this session:**
- `night-shared-tools-browser.mjs` page ids are `bookmarks`, `records`, `journey`, `notes`, `import`. A wrong id runs 0 view checks and exits 1.
- A sheet open in a suite's screenshot can hide the control under review, so take a close-up probe (`locator.screenshot`).
- serve.js stops at its 2-hour limit. Restart it with `run_in_background` and timeout 7200000. A `(node serve.js &)` started inside a Bash call dies with that call.

**Waiting on the Owner (unchanged):**
- J106 n106f: Hadith Subjects rule. Release ONLY after the Owner publishes it.
- J92 A or B.
- BWN J27: build nothing.
- J105.
- J104 ticks 6–10.
- The J29 questions.

**Leads:**
- (03A) QR: session_01PL2xbMyR5g8rRKQnA2JdLW
- (03B) Hadith: session_01PL2xbKWeTSDEBJV5UWZTcQ
- (03C) Dua: session_01PL2xbMaXuwbA6usFZSB5kr
- (03D) Health: session_01SPFtgC4vwVzby6PR12Z9ek

The keep-alive is trig_01VgsCZnbjmLxmEtkszz4Pdg (every 12 hours). The PCA repoints it to the new session.

**Opening message for the next session** (title "📌 (03) MSA Master Architect"):

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbJYZkkmy5RB4fZAR3k (hand119, 2 Nov ~8:30 am Sydney). Your session title is "📌 (03) MSA Master Architect" (num128).
>
> Read CLAUDE.md, then ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, starting with its LATEST UPDATE block of 2 Nov 8:30 am.
>
> First steps:
> - Test GitHub write: `git push --dry-run origin HEAD:refs/heads/claude/access-probe`. Do NOT retry add_repo for QuranRevival.
> - Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): the meta/global General rules and p/mmsa. Answer any new Owner comments.
> - Set p/mmsa.sessionUrl, pinned with if_version.
> - Send the PCA (session_01PL2xbMi4bJQNaakJbg7GtF) "PCA ▸ taken over", and ask it to repoint the keep-alive trig_01VgsCZnbjmLxmEtkszz4Pdg.
>
> State: main is v13.19; the next version is v13.20.
>
> At EVERY release, send the PCA "PCA ▸ released vX.YY", with a change notice if note-window.js, note-window.css or another shared in-page note script changed. The PCA runs QR's build-from-msa. Then check https://quranrevival.github.io/app/js/qr-version.js.
>
> First job: review Builder round #1411 (audit part 153, the way-back law on the shared tools) by measurement when its PR lands. Never merge while its run is still going. Release a version only if app/ changed. Then keep a Builder round running (decision 91): audit Hadith, Dua, Seerah and the shared tools feature by feature.
>
> Waiting on the Owner:
> - J106 n106f: the Hadith Subjects rule. App branch claude/hadith-lead-01q2; rule branch claude/hadith-subjects-rule b203f70. Release ONLY after the Owner publishes the rule.
> - J92 A or B.
> - BWN J27: build nothing until asked.
> - J105.
> - J104 ticks 6–10.
> - The J29 questions.
>
> Leads:
> - (03A) QR: session_01PL2xbMyR5g8rRKQnA2JdLW
> - (03B) Hadith: session_01PL2xbKWeTSDEBJV5UWZTcQ
> - (03C) Dua: session_01PL2xbMaXuwbA6usFZSB5kr
> - (03D) Health: session_01SPFtgC4vwVzby6PR12Z9ek
>
> Rules:
> - Rule J109: every show/hide wears the shared ON/OFF switch; menus keep ▾, folder trees keep ▸.
> - Review rule: widths 360, 390, 768, 820, 1024, 1180 and 1440; English and Bangla; text at 100/150/200%. Look at the screenshots, and use real-length data. Measure a shared CSS change on every page that links the file.
> - Restart serve.js for each review (2-hour limit).
> - Mutations go through ctx.route, ONE route per file, matching the pathname.
> - Run behaviour.mjs alone.
> - Compare any failure against unchanged main.
> - Push every review merge at once.
> - Never pkill -f (use TaskStop).
> - Keep-alive every 12 hours (ka122). No self wake-ups (cost86).
> - Hand over at ~40% context (hand119).
> - After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128).
> - Write "Siyagah" in full.
> - QuranRevival push access is always allowed.

## LATEST UPDATE — 2 Nov 2026, ~12:55 am Sydney, session `session_01PL2xbMmi7WNLzsPkGM6XVu` (v13.13–v13.14 live on MSA; HANDOVER) (superseded 2 Nov 8:30 am)

Took over 8:45 pm 1 Nov from `session_01PL2xbLEHixF5Ai2VPJhMiL`. Handing over at ~40% context (hand119). **PCA: `session_01PL2xbMi4bJQNaakJbg7GtF`** (new, 10:54 pm 1 Nov). Keep-alive **`trig_013QcLnqctk39EeSibzeJAYB`** (8:07 am/pm; the PCA repoints it). **QR Lead: `session_01PL2xbMyR5g8rRKQnA2JdLW`.**

**State:** `main` is **v13.14** (shown "v13.14-01.11.26"). Next version **v13.15**. Nothing is merged-but-unreleased. QR served **v13.12** at 10:45 pm, so it needs build-from-msa for v13.13–v13.14. QR's own 3-hourly run should pick it up; this session cannot reach the QR repository. Check https://quranrevival.github.io/app/js/qr-version.js.

**Released this session:**
- **v13.13** (#1389) — the phone 🧰 corner sat on "Mapping My Journey" in the Qur'an page's Read and Explore views at every scroll position. `zab-bar.js` lifted it by `#tabRow`'s HEIGHT, but `#dock` is sticky, so the tabs pin only while the page scrolls. When the page fits the screen they sit above `#zabSpacer`. The lift is now `innerHeight - bar.top`, applied only while a `[data-zab-lift]` bar overlaps the corner's spot, and it is re-read on scroll, tap and resize.
  - `zab-dock-browser` has new Read/Explore checks (182/0). Its `lift` mutation anchor was stale and had never run; it is updated in place.
  - Also in v13.13: QR Lead audit 9 (Āyah tiles), audit 10 (Āyah header), handovers G and H.
- **v13.14** (#1390) — audit part 146, the night look on hadith-study, dua-study and hadith-collections (#1388).
  - Builder runs 2374 and 2375 died after ~5 min and ~90 s, so **the Architect finished it**. D1: the 👥 pill and its "Assign to" sheet were white on the dark card; `hadith.css` now has night-only rules.
  - The suite is `night-hadith-dua-browser.mjs`, with mutations `contrast`, `focus`, `arrow`, `day` and `d1`.
  - Also in v13.14: QR Lead audit 11 (Word card scroll room under the phone 🧰; CSS only).

**Diagnosed:**
- `manual-claims-msa` 514/2 is **J92**, red by design until the Owner ticks A (fix the Manual line) or B (a real lock). It is not a stale test.
- These fail identically on unchanged `main`:
  - `audit-part4-fixes` 1301/1: records 390 "last page controls not covered"; at the page's real end nothing is covered, so it is a load-timing check.
  - `audit-part16-hadith-dua` 532/24: "My Notes opens the Notes page" is a `notePlacements` stub write failure ("Note and Folder must exist", likely stale since J108 v13.01); "← Back to Dua" focus is null.
  - `brief-integrity` and `programme-ledger` report 2–5 failures in a shallow clone (history checks).

**Next, in order:**
1. **v13.15 part 1: QR Lead 3c**, the Owner's tick A in PCF MSA J29 j29qrl16q. Branch `claude/qr-lead-3c-ayah-card-bookmark-units` head `a8b5891` (on v13.13; merge main first): the Āyah card's 🔖 offers every unit for the card's āyah. NEW `qr-ayah-card-bookmark-units` 48/0.
2. **v13.15 part 2: QR-only title defect**, found by the QR Lead in shared header code (the h1):
   - (a) at 320px and 200% text, QR's short title "QuranRevival" (`qr.json` `name.short`) runs 5px past the screen, so the page scrolls sideways;
   - (b) at 320px ordinary text, QR's title line is 72px tall against MSA's 40px.
   - Measure on the QR build. Fix shape: shrink the title, or give the version its own line, only when it does not fit. A shorter name is the Owner's choice.
3. **Keep a Builder round running.** The Builder has died early three rounds in a row (2361, 2364, 2374/2375). Before dispatching, look at a dead run's log (`get_job_logs`) to find out why; it may be the Action's own limit. Candidates: `audit-part16` 24 (stale "My Notes" and Dua Back checks); the remaining views at 360/768/1024 in the night look.
4. Hadith J106 round 2: ready; it waits ONLY on the Owner's n106f. The Hadith Lead trial-merged with v13.14's `hadith.css`: clean.

**Waiting on the Owner:** J106 n106f · J92 A or B · BWN J27 · J105 · J104 ticks 6–10 · J29 questions.

**Lessons (this session):**
1. **A lift measured by a bar's height assumes the bar is pinned.** When a sticky bar unsticks, measure where it really is (`innerHeight - top`), and re-read on scroll.
2. **A mutation whose anchor text changed throws "found 0 times" and never runs.** `zab-dock`'s `lift` mutation had not run since the CSS moved to rem. Run every mutation after touching the code it names.
3. **An injected fault must land where the check looks.** A white panel on a light page canvas cannot fail a "white on dark card" check; inject it into a dark card.
4. **A suite can run the wrong views and still pass.** `--views=` with a wrong name ran only the positive controls (7/0). Read the check count, not just "0 failed".
5. **Restart serve.js between batches yourself.** A restart mid-suite times that suite out; rerun it.
6. **The large-text suites take ~40 min each.** For a change that applies only in the night look, run the night, contrast and neighbour suites, not every large-text sweep.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbMmi7WNLzsPkGM6XVu (hand119, 2 Nov ~12:55 am Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 2 Nov 12:55 am first. FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe). Do NOT retry add_repo QuranRevival; check QR's live version with curl (https://quranrevival.github.io/app/js/qr-version.js) after each release and tell the PCA if it lags (v13.12 at 10:45 pm 1 Nov; main is v13.14). Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl (pin with if_version). Send the PCA (session_01PL2xbMi4bJQNaakJbg7GtF) "PCA ▸ taken over" and ask it to repoint the MSA keep-alive (trig_013QcLnqctk39EeSibzeJAYB). main is v13.14; next v13.15. FIRST JOB: v13.15 = QR Lead 3c (Owner's tick A, J29 j29qrl16q; branch claude/qr-lead-3c-ayah-card-bookmark-units a8b5891, merge main first, review by measurement) + the QR-only title defect at 320px (handover Next 2; measure on the QR build). QR Lead: session_01PL2xbMyR5g8rRKQnA2JdLW. Keep a Builder round running (decision 91), but first read a dead run's job log: runs 2361/2364/2374/2375 died in 90 s–20 min; if a round dies, finish it yourself. Pre-existing on main (identical): audit-part16-hadith-dua 532/24 (stale My Notes / Dua Back checks, diagnose), audit-part4-fixes 1301/1, manual-claims-msa 514/2 (J92). Waiting on the Owner: J106 n106f (Hadith Subjects rule; app branch claude/hadith-lead-01q2 97434cf and rule branch claude/hadith-subjects-rule b203f70 ready, release ONLY after the Owner publishes), J92 A/B, BWN J27 (build nothing until asked), J105, J104 ticks 6–10, the J29 questions. Leads: (03A) QR session_01PL2xbMyR5g8rRKQnA2JdLW; (03B) Hadith session_01PL2xbKWeTSDEBJV5UWZTcQ; (03C) Dua session_01PL2xbMaXuwbA6usFZSB5kr; (03D) Health session_01SPFtgC4vwVzby6PR12Z9ek. Rule J109: every show/hide wears the shared ON/OFF switch, never an arrow; menus keep ▾, folder trees keep ▸. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, 100/150/200% text, screenshots looked at, real-length data; a shared CSS change is measured on every page that links the file. Restart serve.js for each review and between batches (2-hour limit; a restart mid-suite voids that suite). Mutations through ctx.route: ONE route per file, match the pathname. Link Playwright into the repo and any worktree. Run behaviour.mjs alone; suite batches in the background. Compare any failure against unchanged main (a worktree on PORT=8081 with QR_BASE per command, never exported). Push every review merge at once. Never pkill -f (use TaskStop). Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full. QuranRevival push access: the Owner, 28 Oct: "always allowed, don't wait for permission anymore".

## LATEST UPDATE — 1 Nov 2026, ~8:45 pm Sydney, session `session_01PL2xbLEHixF5Ai2VPJhMiL` (v13.10–v13.12 live on MSA; HANDOVER) (superseded 2 Nov 12:55 am)

Took over 3:35 pm 1 Nov from `session_01PL2xbJLoLeqUmMm2mzfN7D`. Handing over at ~40% context (hand119). **PCA: `session_01PL2xbN7ENRBkhtTNxJAt2L`**. Keep-alive **`trig_01Hprt4qbzEV3k4Pif8c5DCB`** (fired 8:07 pm) — ask the PCA to repoint it.

**State:** `main` is **v13.12** (shown "v13.12-01.11.26"). Next version **v13.13**. **Nothing in flight.** QR still serves **v13.07**: it needs a build-from-msa run for v13.08–v13.12 (PCA told after each release).

**Released this session:**
- **v13.10** (#1384) — audit part 145, the v13 Note's sheets at large text. The Builder died twice (runs 2361, 2364: only a heading), so the Architect finished the audit from its first suite: **D1** the 🗂 Folders list was **0px** at 150–200% on most widths (`journey-map.html`: list `min-height: min(9em, 40vh)`, sheet scrolls); D2 Attach label; D3 Tags row wraps; D4 search ellipsis; **J109** no arrow on the Note's Āyah/Hadith block (`note-ref-ui.js`). NEW `note-sheets-large-browser.mjs` 337/0 (5 mutations). `word-card-ayah-card-ways-back` 71/6 → 80/0 (stale after J108). Report `docs/reports/2026-11-01-audit-part145-note-sheets-hadith.md`. Builder branches `builder/issue-1382-run-2361`/`-2364` are superseded (not merged); issue #1382 closed by #1384.
- **v13.11** (#1385) — QR Lead audit 6b: a Qur'an word never splits in Taṣrīf; plus QR Lead handover F and the Dua Lead's `audit-part32` stale-check fix (890/6 → 896/0).
- **v13.12** (#1386) — QR Lead audit 8: Explore at large text and on a phone turned sideways (`body.explore-tall`). Known limit (in the suite): at 844×390 200% the tabs sit partly under the Zab bar at the very top until the first scroll.

**Next, in order:**
1. Keep a Builder round running (decision 91): dispatch an audit round (Hadith / Dua / Seerah / shared tools at large text and night look, by the User Manual checklist), push-after-each-page note.
2. The floating 🧰 Zab button covers content on phones (pre-existing; seen in the Taṣrīf and Explore screenshots) — measure, offer a fix.
3. `manual-claims-msa` 514/2 ("Hand the device to a child" study lock, 390/1440), identical on `main` — diagnose stale test vs real gap.
4. Hadith J106 round 2: ready, waits ONLY on the Owner's n106f; release only after the Owner publishes the rule.

**Waiting on the Owner:** J106 n106f · BWN J27 (WFMD: build nothing) · J105 · J104 ticks 6–10 · J29 questions. No Owner message in the PCF since 6:50 pm.

**Lessons (this session):**
1. **A suite's "no defect" can miss the biggest one**: the Builder's fit probe never measured the folder LIST's own height, which was 0px. Measure the thing the reader uses (a list's visible rows), not only whether its controls overlap.
2. **Playwright runs only the NEWEST route handler for a request**: a mutation with two edits to one file applied only the last one, and the check looked unproven. One route per file, applying every edit.
3. **A route glob without `*` misses a page loaded with a query** (`journey-map.html?embed=1&new=1`): match the pathname.
4. **`serve.js`'s background run stops at 2 hours** — it died mid-batch and voided every suite after it. Restart it before a long batch, and rerun everything after a death.
5. **A probe that opens an embedded page on its own measures a page no reader sees** (the Zab bar showed on `journey-map.html?embed=1&new=1` top-level). Measure it in its real frame.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbLEHixF5Ai2VPJhMiL (hand119, 1 Nov ~8:45 pm Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 1 Nov 8:45 pm first. FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe). Do NOT retry add_repo QuranRevival; check QR's live version with curl (https://quranrevival.github.io/app/js/qr-version.js) after each release and tell the PCA if it lags (it served v13.07 at 8:45 pm 1 Nov). Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl (pin with if_version). Send the PCA (session_01PL2xbN7ENRBkhtTNxJAt2L) "PCA ▸ taken over" and ask it to repoint the MSA keep-alive (trig_01Hprt4qbzEV3k4Pif8c5DCB). main is v13.12; next v13.13. NOTHING IS IN FLIGHT. FIRST JOB: keep a Builder round running (decision 91): dispatch the next audit round (claude.yml workflow_dispatch, issue_number + note) — candidates: the Hadith/Dua/Seerah pages and shared tools at large text and night look, by the PCF User Manual checklist; tell the Builder to push after EACH page (runs 2361/2364 died after ~20 min with only a heading; if it dies again, finish the audit yourself as this session did for part 145). Also open: the floating 🧰 Zab button covers content on a phone (pre-existing, seen in the Taṣrīf and Explore screenshots) — measure and offer a fix; manual-claims-msa 514/2 ("Hand the device to a child" study lock, 390/1440) fails identically on main — diagnose (stale test or real gap). Waiting on the Owner: J106 n106f (Hadith Subjects rule; app branch claude/hadith-lead-01q2 97434cf and rule branch claude/hadith-subjects-rule b203f70 ready, release ONLY after the Owner publishes), BWN J27 (WFMD discussion: build nothing until asked), J105, J104 ticks 6–10, the J29 questions. Leads: (03A) QR session_01PL2xbMtDnPbo7oMetwQZGS; (03B) Hadith session_01PL2xbKWeTSDEBJV5UWZTcQ; (03C) Dua session_01PL2xbMaXuwbA6usFZSB5kr; (03D) Health session_01SPFtgC4vwVzby6PR12Z9ek. Rule J109: every show/hide wears the shared ON/OFF switch, never an arrow; menus keep ▾, folder trees keep ▸. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, 100/150/200% text, screenshots looked at, real-length data; a shared CSS change is measured on every page that links the file. Restart serve.js for each review AND before any batch that may pass its 2-hour limit (it died mid-batch once: rerun every suite after the death). Mutations through ctx.route: ONE route per file (Playwright runs only the newest handler), and match the pathname (pages load with ?query). Link Playwright into the repo and any worktree. Run behaviour.mjs alone; suite batches in the background with a long timeout (foreground tool calls stop at 10 minutes). Compare any failure against unchanged main (a worktree on PORT=8081 with QR_BASE per command, never exported). Push every review merge at once. Never pkill -f (use TaskStop). Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full. QuranRevival push access: the Owner, 28 Oct: "always allowed, don't wait for permission anymore".

## LATEST UPDATE — 1 Nov 2026, ~3:35 pm Sydney, session `session_01PL2xbJLoLeqUmMm2mzfN7D` (v13.07–v13.09 live on MSA; HANDOVER) (superseded 1 Nov 8:45 pm)

Took over 6:54 pm 31 Oct from `session_01PL2xbLYSNq3VaA8Hi5jFfq`. Handing over at ~51% context (hand119). **PCA: `session_01PL2xbN7ENRBkhtTNxJAt2L`**. Keep-alive **`trig_013ZmsQdsHkvRHdFMSy3DW7g`** (8:07 am/pm) — ask the PCA to repoint it.

**State:** `main` is **v13.09** (shown "v13.09-01.11.26"). Next version **v13.10**. QR caught up to v13.07 overnight; it needs a build-from-msa run for v13.08 + v13.09 (PCA told).

**Released this session:** v13.07 (#1376, Builder part 143 D1–D4 + M1: the full-screen Note window is modal with the page inert, minimising frees it, the floating window stays non-modal; Attach holds Tab and returns focus to 📎; gold pressed-tool ring) · **v13.08 (#1379, PCF MSA J109, the Owner 1 Nov: "Instead arrow to on/off, i want the toggle way to on/off, everywhere"): one shared ON/OFF switch in `css/shell.css` replaces every show/hide arrow; menus keep ▾, folder trees keep ▸ (the Owner ticked A); suite `show-hide-switch-browser.mjs`** · v13.09 (#1381, Builder part 144 D1–D3: the new-Note toolbar's words come from `@container nnbar (min-width: 36em)`; window title carries `title`). Also merged #1378 (part 144 report, unattended), #1380 (Dua plan rule 6, docs).

**In flight:** Builder round 145 (#1382, report only), dispatched 3:28 pm 1 Nov.

**Next, in order:**
1. Review round 145 when its PR lands (re-dispatch with a cherry-pick note if the run dies early); fix its defects as v13.10.
2. QR Lead audit 6b when the next QR Lead hands it in.
3. `word-card-ayah-card-ways-back` 71/6, pre-existing on `main` (identical before v13.08): "Note & more… also leaves Back to Āyah card" and a stub `notePlacements` write failure. Diagnose stale-test vs real way-back gap (the way-back law).
4. Hadith J106 round 2: ready, waits ONLY on the Owner's n106f; release only after the Owner publishes the rule.

**Waiting on the Owner:** J106 n106f · J27 n27s2p · J105 · J104 ticks 6–10 · J29 questions.

**Lessons (this session):**
1. **A CSS fix that depends on screen width is wrong at large text**: the toolbar's words came from `@media (min-width: 640px)` and overflowed at 200%. A container query on the bar in `em` (`container: x / inline-size`; `@container x (min-width: 36em)`) scales with the text.
2. **Page `<style>` blocks load after `shell.css` and win at equal specificity**: a shared rule over a page's own class needs a stronger selector (`button > .caret`).
3. **A 30-minute background run killed a 15-suite batch**: pass a long `timeout` for suite batches.
4. **A Builder run can stop after 4 minutes having pushed only its first commits**: re-dispatch with a `note` telling it to cherry-pick them.
5. **A failure under a busy machine (a drag test) can be load, not code**: re-run it alone and on unchanged `main` before believing it.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbJLoLeqUmMm2mzfN7D (hand119, 1 Nov ~3:35 pm Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 1 Nov 3:35 pm first. FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe). Do NOT retry add_repo QuranRevival; check QR's live version with curl (https://quranrevival.github.io/app/js/qr-version.js) after each release and tell the PCA if it lags. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl (pin with if_version). Send the PCA (session_01PL2xbN7ENRBkhtTNxJAt2L) "PCA ▸ taken over" and ask it to repoint the MSA keep-alive (trig_013ZmsQdsHkvRHdFMSy3DW7g). main is v13.09; next v13.10. FIRST JOB: review Builder round 145 (#1382, report only: the Note's sheets and the Hadith route at large text) when its PR lands; if the run dies early (it did twice on #1377), re-dispatch with a note to cherry-pick its pushed commits; then fix its defects yourself as v13.10. Also open: QR Lead audit 6b (a Qur'an word never split in the Taṣrīf cells) when the next QR Lead hands it in; the pre-existing word-card-ayah-card-ways-back 71/6 ("Note & more… also leaves Back to Āyah card" + a notePlacements write failure in the stub; identical on main since before v13.08) — diagnose: stale test after v13.01 or a real way-back gap. Waiting on the Owner: J106 n106f (Hadith Subjects rule; app branch claude/hadith-lead-01q2 97434cf and rule branch claude/hadith-subjects-rule b203f70 ready, release ONLY after the Owner publishes), J27 n27s2p, J105, J104 ticks 6–10, the J29 questions. Leads: (03A) QR session_01PL2xbHxdLPRKi4KNVXpGHX (at handover; the PCA opens the next); (03B) Hadith session_01PL2xbKWeTSDEBJV5UWZTcQ; (03C) Dua session_01PL2xbMaXuwbA6usFZSB5kr; (03D) Health session_01SPFtgC4vwVzby6PR12Z9ek. Rule J109 (the Owner, 1 Nov): every show/hide section wears the shared ON/OFF switch (css/shell.css J109 block), never an arrow; menus keep ▾, folder trees keep ▸ (the Owner ticked A). Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data; a shared CSS change is measured on every page that links the file. Curl a changed file from your review server's port before measuring; restart serve.js for each review. Link Playwright into the repo (node_modules/playwright → the global one) and into any new worktree. Run behaviour.mjs alone, and suite batches with a long background timeout (a 30-minute default killed one). Prove a QR-only fix on the QR build. Never export QR_BASE into the shell that runs qr-verify. Push every review merge at once. Never pkill -f. Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full.

## LATEST UPDATE — 31 Oct 2026, ~6:55 pm Sydney, session `session_01PL2xbLYSNq3VaA8Hi5jFfq` (v13.02–v13.06 live on MSA; HANDOVER) (superseded 1 Nov 3:35 pm)

Took over 4:55 pm 31 Oct from `session_01PL2xbJ2ncUt43CiJpHVZJf`. Handing over at ~40% context (hand119). **PCA: `session_01PL2xbN7ENRBkhtTNxJAt2L`**. Leads: **QR `session_01PL2xbHxdLPRKi4KNVXpGHX`** (took over from `…LGPyYo53GXRKWojym` ~5:45 pm); **Hadith `session_01PL2xbKWeTSDEBJV5UWZTcQ`**; **Dua `session_01PL2xbMaXuwbA6usFZSB5kr`**; Health `session_01SPFtgC4vwVzby6PR12Z9ek`. Keep-alive **`trig_01JRTVVtRwJbX7s5cjxUcBjM`** (8:07 am/pm) — ask the PCA to repoint it.

**State:** `main` is **v13.06** (shown "v13.06-31.10.26"). Next version **v13.07**. MSA served 13.05 at 6:52 pm (13.06 publishing). **QR still serves 13.01** — its build-from-msa needs one Run (PCA told twice; v13.05 is a QR-only fix).

**Released this session:** v13.02 (#1368, QR Lead audits 4+5: Listening + Mushaf full screen at large text) · v13.03 (#1369, Builder part 142 findings D1–D3 fixed by the Architect: account card focus return + Tab hold, Escape on New bookmark; `audit142-focus-browser.mjs`, the Builder's run lost its token) · v13.04 (#1372, QR Lead audit 6 Taṣrīf table at large text + audit 7 contrast D4–D6) · v13.05 (#1373, QR-only A± ceiling under QR's top nav; proven on the QR build with `serve-app.mjs build/qr` PORT=8094) · v13.06 (#1374, Word card level tabs at large text).

**Next, in order:**
1. **QR Lead audit 6b** (a Qur'an word never split in the Taṣrīf cells; design in QR handover E). Check that a word too long even at the 0.8 floor takes the whole grid row and stays inside its box at 320 200% (not only "not split").
2. **Builder round 143** (#1370, report only: the v13 Note window, notes.html, journey-map.html a11y) — dispatched 5:35 pm; no PR yet. If its run dies again, recover findings from the issue comment and open the PR from its branch.
3. J108 follow-ups (offer only): phone editor's two format rows push the Note text down; the Read bar's 📝/⋮/bookmark doors still open the Notes list.
4. **hadithSubjects rule** waits on the Owner's J106 n106f (see the 4:50 pm block below for the steps; app branch `claude/hadith-lead-01q2` 738e689 is release-ready only after the Owner publishes).
5. **BWN J27 Stage 2**: MSA's plan is filed as `j27c-msa-s2`; the Owner's tick list is `n27s2p`. Build nothing until approved.

**Waiting on the Owner:** J106 n106f · J27 n27s2p · J105 · J104 ticks 6–10 · J29 questions · QR's build-from-msa Run.

**Lessons (this session):**
1. **A QR-only fault cannot be mutation-proven on MSA**: `--mutate` passed green on MSA; build QR (`node tools/apps/build-app.mjs qr`) and serve it with `PORT=8094 node tools/apps/serve-app.mjs build/qr`, then run the suite with `QR_BASE` inline.
2. **A suite with no screenshot option**: copy it to a temporary `_shot.mjs` with `sed` (narrow the width list, add `page.screenshot` before `ctx.close()`), scroll every scroller to the top for headers, run, delete it.
3. **A Builder suite can catch what your own probe misses**: my D2 fix listened on the form only; the Builder's suite pressed Escape with focus still on the opener. Run the Builder's suite on the pages you fixed, not only your own.
4. **PCF writes of `manual`/`done` need the whole array**: re-get the doc, insert/append in a script, write with `file_path` pinned by `if_version`.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbLYSNq3VaA8Hi5jFfq (hand119, 31 Oct ~6:55 pm Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 31 Oct 6:55 pm first. FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe). Do NOT retry add_repo QuranRevival; check QR's live version with curl (https://quranrevival.github.io/app/js/qr-version.js) after each release and tell the PCA if it lags. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl (pin with if_version). Send the PCA (session_01PL2xbN7ENRBkhtTNxJAt2L) "PCA ▸ taken over" and ask it to repoint the MSA keep-alive (trig_01JRTVVtRwJbX7s5cjxUcBjM). main is v13.06; next v13.07. FIRST JOB: review the QR Lead's audit 6b (session_01PL2xbHxdLPRKi4KNVXpGHX) when handed in; then Builder round 143 (#1370). Waiting on the Owner: J106 n106f, J27 n27s2p, J105, J104 ticks 6–10, the J29 questions, QR's one-tap build. Leads: (03A) QR session_01PL2xbHxdLPRKi4KNVXpGHX; (03B) Hadith session_01PL2xbKWeTSDEBJV5UWZTcQ; (03C) Dua session_01PL2xbMaXuwbA6usFZSB5kr; (03D) Health session_01SPFtgC4vwVzby6PR12Z9ek. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data; a shared CSS change is measured on every page that links the file. Curl a changed file from your review server's port before measuring; restart serve.js for each review (2-hour limit). Link Playwright into any new worktree. Run behaviour.mjs alone. Prove a QR-only fix on the QR build. Never export QR_BASE into the shell that runs qr-verify (env -u QR_BASE). Push every review merge at once. Never pkill -f. Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full.

## LATEST UPDATE — 31 Oct 2026, ~4:50 pm Sydney, session `session_01PL2xbJ2ncUt43CiJpHVZJf` (v12.138, v12.139, v13.01 live on MSA; HANDOVER) (superseded 31 Oct 6:55 pm)

Took over 12:27 pm 31 Oct from `session_01PL2xbNKZ2gQsFCCR3KyyeV`. Handing over at ~40% context (hand119). **PCA: `session_01PL2xbN7ENRBkhtTNxJAt2L`** (moved 1:24 pm). Leads: **QR `session_01PL2xbLGPyYo53GXRKWojym`**; **Hadith `session_01PL2xbKWeTSDEBJV5UWZTcQ`**; **Dua `session_01PL2xbMaXuwbA6usFZSB5kr`**; Health `session_01SPFtgC4vwVzby6PR12Z9ek`. Keep-alive `trig_012cgCLZUJbLx27yH4QuRubF` (8:07 am/pm) — ask the PCA to repoint it.

**State:** `main` is **v13.01** (shown "v13.01-31.10.26"), served (curl'd 4:44 pm), `legacy-v12/` served at v12.139. Next version **v13.02**. QR still served **12.134** at 4:10 pm: its build-from-msa did not run; the PCA asked the Owner for the one-tap Run.

**Released this session:** v12.138 (#1364: audit 141 fixes — `assign-picker.js` Escape (Architect), Dua Lead's `claude/dua-audit141`; QR Lead audit 2 read-tall; QR handover B) · v12.139 (#1365: QR Lead audit 3, A± on screen at large text; Dua handover 4) · **v13.01 (#1366: J108, every Note button opens one new Note via `app/js/note-opener.js`; `div[data-mmsa-ref]` blocks in `bodyHtml` rebuilt by `note-sanitize.js`/`note-ref-block.js`; legacy-v12)**. J108 is DONE in the PCF; "J27 Stage 2 can start" sent to the PCA.

**Next, in order:**
1. **QR Lead audits 4 (Listening) + 5 (Mushaf at large text) as v13.02** — the QR Lead rebases both onto v13.01 and hands in with `claude/qr-lead-handover-1031c` (docs). Review: their suites + read-note-pane + read-quick-buttons + behaviour alone.
2. **Builder part 142** (#1363, shared tools a11y, report only) — review when its PR lands; shared-tool fixes are the Architect's.
3. **J108 follow-ups (offer the Owner, build nothing unasked beyond safety):** on a phone the editor's two formatting rows push the Note text ~440px down (demo had none) — fold them until writing; the Read bar's 📝 / ⋮ / bookmark doors still open the Notes list (the builder read "every Note button" as the listed ones).
4. **hadithSubjects rule** (`claude/hadith-subjects-rule` b203f70, ACCEPTED: suite 1/1, mutate 14/14, re-run by me): waits on the Owner's **J106 n106f**. On A: merge the extract's `match /hadithSubjects/{tenantId}` into `firestore.rules`, re-run rules-authorisation-executable with `claude/hadith-lead-01q2` in place, the Owner publishes with the Lead's guide (`docs/governance/2026-10-31-hadith-subjects-owner-publish-guide.md` on that branch), then release the app branch.
5. `claude/dua-person-picker` is superseded (both commits in main) but this session's auto-mode refused the branch delete — leave it or ask the Owner.

**Waiting on the Owner:** J106 n106f; try v13.01 (the J108 done line asks); J105; J104 ticks 6–10; J29 j29p102q/120q/121q/126q/127q/128q/129q; QR's one-tap build-from-msa Run.

**Lessons (this session):**
1. **A background `serve.js` dies at the 2-hour harness limit** and takes any suite still using it down mid-run (behaviour crashed at section 19 with ERR_CONNECTION_REFUSED). Start the server for each review, and re-run any suite whose run overlapped the limit.
2. **Hold module releases while a new major is being archived.** legacy-v12 was rebuilt twice (v12.138, v12.139) because Lead releases kept landing; I then held audits 4 and 5 until v13.01. Tell the Leads the hold at the start.
3. **A shallow clone makes `programme-ledger.mjs` report "baseline not an ancestor"** (3 FAILs on main before and after every release this session) — environmental; `git rev-parse --is-shallow-repository` says true.
4. **The emulator keeps data between runs** (Hadith Lead's find): a rules suite must clearFirestore() and assert absence first, or its create cases are judged by the update rule and create mutations go unproven.
5. **A delegated build agent works in the main checkout**, so the stop hook reports its WIP as uncommitted; ask it to push WIP after each part rather than committing for it.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbJ2ncUt43CiJpHVZJf (hand119, 31 Oct ~4:50 pm Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 31 Oct 4:50 pm first. FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe). Do NOT retry add_repo QuranRevival; check QR's live version with curl (https://quranrevival.github.io/app/js/qr-version.js) after each release and tell the PCA if it lags. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl (pin with if_version). Send the PCA (session_01PL2xbN7ENRBkhtTNxJAt2L) "PCA ▸ taken over" and ask it to repoint the MSA keep-alive (trig_012cgCLZUJbLx27yH4QuRubF). main is v13.01 (shown v13.01-31.10.26); next v13.02. FIRST JOB: review the QR Lead's audits 4 + 5 (rebased onto v13.01) as v13.02. Then Builder part 142 (#1363). Waiting on the Owner: J106 n106f (hadithSubjects rule, accepted and ready), J105, J104 ticks 6–10, the J29 questions, QR's one-tap build. Leads: (03A) QR session_01PL2xbLGPyYo53GXRKWojym; (03B) Hadith session_01PL2xbKWeTSDEBJV5UWZTcQ; (03C) Dua session_01PL2xbMaXuwbA6usFZSB5kr; (03D) Health session_01SPFtgC4vwVzby6PR12Z9ek. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data; a shared CSS change is measured on every page that links the file. Curl a changed file from your review server's port before measuring; restart serve.js for each review (2-hour limit). Link Playwright into any new worktree. Run behaviour.mjs alone. Merge main into a Lead branch built on an older main and read the merged files for doubled imports. Never export QR_BASE into the shell that runs qr-verify (env -u QR_BASE). Build QR before bash tools/apps/qr-verify/run-all.sh. Push every review merge at once. Never pkill -f. Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full.

## LATEST UPDATE — 31 Oct 2026, ~12:25 pm Sydney, session `session_01PL2xbNKZ2gQsFCCR3KyyeV` (v12.135–v12.137 live on MSA; HANDOVER) (superseded 31 Oct 4:50 pm)

Took over 10:22 pm 30 Oct from `session_01PL2xbLHf8J8PcAiWWgNEWD`. Handing over at ~40% context (hand119). **PCA: `session_01PL2xbNViE9udUe3FUJjKBE`.** Leads (new sessions today): **QR `session_01PL2xbJjpvu9ZBaaRQ9AntC`** (10:35 am); **Hadith `session_01PL2xbKWeTSDEBJV5UWZTcQ`** (10:31 am); Dua `session_01PL2xbK8HnnaBgqeNJMJs36`; Health `session_01SPFtgC4vwVzby6PR12Z9ek`. Keep-alive trigger `trig_01K1tRyMNZynZw5Hk6GSrW2v` (8:07 am/pm) — ask the PCA to repoint it.

**State:** `main` is **v12.137**. QR was on v12.134 at 11:25 am (its next build-from-msa takes v12.135–137; curl `https://quranrevival.github.io/app/js/qr-version.js`).

**Released this session:** v12.135 (#1359: the parts 67–83 sweep re-run — 191 suites; fixed `select-title.js` Bangla titles said twice; part31 + load-speed budget brought up to date) · v12.136 (#1360: Hadith Lead — J97 Bukhārī Bangla chapter line; `langNameInProse`) · v12.137 (#1361: QR Lead — Study options head on screen at large text, + QR Lead handover file). Docs only: #1355 (Builder part 140, Zab bar at large text: no defect).

**THE NEXT JOB — J108, v13.01-31.10.26, APPROVED by the Owner (31 Oct, late morning: "Q2:A. Q3. Build it.").** Demo v3 (the build target): https://claude.ai/artifact/EpdQd5aX2yoUpWenVceTan ; Owner photos in `docs/reference/2026-10-31-v13-blank-note-owner-photo.jpg` and the J108 details. What to build:
1. **One shared Note opener** (shared tool, the Architect's): opens a NEW blank Mapping My Journey Note (the `note-window.js` editor, `journey-map.html?embed=1`, as `read-note-pane.js` / `journey-tray.js` already embed it) in a window: full screen on phone/tablet, resizable from any side/corner on a computer (`note-popup.js initPopupWindow`).
2. **Toolbar: ONE line at 360px** — ← 🗂 📎 🔍 ✏️ ⋯ as ≥40px icon buttons, words shown only from ~640px (Owner, demo v3).
3. **Āyah/Hadith blocks INSIDE the Note body**, each with: a show/hide switch (▸ show / ▾ hide), عربي · EN · বাং buttons (each language separately), ✕ delete; with ≥2 blocks one switch shows/hides all (the Owner's MyJumu'a Khutbah photo). From a card the Note starts with that Āyah/Hadith and title "Quran 15:32 - Al-Hijr:". Decide the stored shape (blocks in the Note body vs `noteSources` links — ADR-009/010, `rules-authorisation-executable.mjs`); **if it needs a new Firestore field or Rules change, that is an Owner Control Gate — ask first.**
4. **Q2 = A:** a new blank Note always, plus a small line "You have N Notes on this āyah — open" when there are earlier ones.
5. **🗂 Folders** opens the whole Map (folder tree, search, new folder, multi-select) full screen / resizable; **📎 Attach** adds another Āyah/Hadith; **← Back** returns to exactly where the reader was (decision 86).
6. **Wire every Note button:** Study ▸ Notes (`#tabNoteBtn` in `quranrevival.html` — Quran Study: coordinate with the QR Lead, who is waiting for the opener), the Āyah card 📝 (`ayah-action-sheet.js` onTakeNote/onNote), the Hadith card 📝 (Hadith Lead). **Unhook the old Note view** (Read view in note mode) from every button; keep its code (I4).
7. **Version:** the app SHOWS "v13.01-31.10.26"; `APP_VERSION` stays "13.01" (caches, QR's worker, brief-integrity `vNN.NN`). Add the date suffix in the display only (`version.js` export + every place that prints it); update `app/apps/msa.json` / `build-app.mjs` counts in the same commit if a cache name or title changes.
8. **Archive v12 as `legacy-v12/`** the day v13.01 ships, exactly like `legacy-v11/` (cp of `app/` at the last v12 release commit; `js/sw-register.js` registers no worker; README-ARCHIVE.txt; `brief-integrity.mjs` file-by-file check; CLAUDE.md table row). The PCF What's New line.
9. **On release tell the PCA "J27 Stage 2 can start"** (BwN J27 waits on v13.01).
Measure at 360/390/768/820/1024/1180/1440, en and bn, screenshots looked at; QR rebuilt; behaviour alone.

**In flight / next:**
- **Builder part 141** (issue #1357, dispatched 8:11 am): keyboard, screen-reader names, contrast on Hadith Study and Dua Study (report only). Review when it lands; fixes go to the Hadith and Dua Leads.
- **Hadith Lead's `hadithSubjects/{tenantId}` candidate rule** (J106 round 2): commit 43fe06c was NOT on any remote at 11:30 am; asked the Lead to push it to a fresh branch. Review it (asmaCollections pattern, identity fields write-once, no delete, emulator test + 11 mutations); merging into `firestore.rules` and publishing are Owner Control Gates (the Owner publishes in the Console, guided).
- **QR Lead found, next item:** a phone turned sideways (740x360) at 200% text — the docked tabs run off the bottom.

**Waiting on the Owner:** J105 demo; J104 ticks 6–10; J29 j29p102q, j29p120q, j29p121q, j29p126q, **j29p127q** (the Āyah card window's Status heading out of view at 1100x800 — two Owner rules conflict; QR Lead's A/B/C; quran-ayah-action-sheet 143/2 on main until answered), j29p128q, j29p129q.

**Lessons (this session):**
1. **The container restarts overnight and kills detached runs** (nohup'd sweep and both `serve.js`). Run long sweeps as harness background tasks (max 2 h) and check the server answers before measuring.
2. **Playwright is not linked in a fresh worktree** (`ERR_MODULE_NOT_FOUND`): `mkdir -p node_modules && ln -sfn /opt/node22/lib/node_modules/playwright node_modules/playwright`.
3. **Never `pkill -f`** — it matched my own shell (exit 144). Kill by PID.
4. **A parallel sweep (3 at once) gives timing failures** (journey-sheet, offline-boot passed alone): re-run every failure alone before reading it.
5. **A translator rewriting an attribute looks like the page retitling it**: any "remember the page's own value" helper must ignore a value equal to its own output in another language.
6. **The upgrade-browser qr-verify suite needs a QuranRevival clone**, which this session cannot get (add_repo refused) — 27/28 is the ceiling here.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbNKZ2gQsFCCR3KyyeV (hand119, 31 Oct ~12:25 pm Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 31 Oct 12:25 pm first. FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe). Do NOT retry add_repo QuranRevival; check QR's live version with curl (https://quranrevival.github.io/app/js/qr-version.js) after each release and tell the PCA if it lags. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl (pin with if_version). Send the PCA (session_01PL2xbNViE9udUe3FUJjKBE) "PCA ▸ taken over" and ask it to repoint the MSA keep-alive (trig_01K1tRyMNZynZw5Hk6GSrW2v). main is v12.137; next v12.138. YOUR FIRST JOB: build J108, v13.01-31.10.26, APPROVED by the Owner ("Q2:A. Q3. Build it.") — the 9-point plan is in the handover block; demo v3 https://claude.ai/artifact/EpdQd5aX2yoUpWenVceTan is the target; archive v12 as legacy-v12 the same day; on release tell the PCA "J27 Stage 2 can start". Coordinate the Āyah card / Study ▸ Notes wiring with the QR Lead (session_01PL2xbJjpvu9ZBaaRQ9AntC) and the Hadith card with the Hadith Lead (session_01PL2xbKWeTSDEBJV5UWZTcQ); any new Firestore field or Rules change is an Owner Control Gate. Also in flight: Builder part 141 (issue #1357) to review; the Hadith Lead's hadithSubjects candidate rule to review once pushed. Keep the Builder busy (decision 91). Waiting on the Owner: J105, J104 ticks 6–10, J29 j29p102q/120q/121q/126q/127q/128q/129q. Leads: (03A) QR session_01PL2xbJjpvu9ZBaaRQ9AntC; (03B) Hadith session_01PL2xbKWeTSDEBJV5UWZTcQ; (03C) Dua session_01PL2xbK8HnnaBgqeNJMJs36; (03D) Health session_01SPFtgC4vwVzby6PR12Z9ek. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data; a shared CSS change is measured on every page that links the file. Curl a changed file from your review server's port before measuring. Link Playwright into any new worktree. Run behaviour.mjs alone. Merge main into a Lead branch built on an older main and read the merged files for doubled imports. Never export QR_BASE into the shell that runs qr-verify (env -u QR_BASE). Build QR before bash tools/apps/qr-verify/run-all.sh. Push every review merge at once. Never pkill -f. Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full.

## LATEST UPDATE — 30 Oct 2026, ~10:45 pm Sydney, session `session_01PL2xbLHf8J8PcAiWWgNEWD` (v12.131–v12.134 live on MSA; HANDOVER) (superseded 31 Oct 12:25 pm)

Took over ~6:30 pm 30 Oct from `session_01PL2xbMR1BT69RwFBnBc2w9`. Handing over at ~40% context (hand119). **PCA: `session_01PL2xbNViE9udUe3FUJjKBE`** (moved 6:46 pm; the older `…LtbpzUznbKURDuvi` is retired). Leads: QR `session_01PL2xbLnQWhAjuwTKonE8zo`; Hadith `session_01PL2xbJbrDFWUd52n8gRbHi`; **Dua `session_01PL2xbK8HnnaBgqeNJMJs36`** (new since 6:44 pm); Health `session_01SPFtgC4vwVzby6PR12Z9ek`.

**State:** `main` is **v12.134**. Next release **v12.135**. **add_repo QuranRevival was REFUSED twice this session** (push AND read, "Access Added As A Means") — do not retry it; QR cannot be dispatched or inspected from here. **QR stalled for ~6 hours** (last deploy 01:06Z = v12.125; the 03:17Z and 06:17Z schedules deployed nothing), then caught up by itself at 10:08Z (v12.132). Check `curl -sS https://quranrevival.github.io/app/js/qr-version.js` after each release; if it lags more than one schedule, tell the PCA (it holds the Owner's one-tap "Run workflow" line). The build itself is proven locally: `node tools/apps/apps-build-check.mjs && node tools/apps/build-app.mjs qr`.

**Owner messages this session:** none. No new Owner comments in the PCF.

**Released this session (each measured here; `behaviour.mjs` alone 972/0; QR builds; PCF Done line + What's New + monitor; PCA told):**
- v12.131 (PR #1351) Builder part 137: tick-box labels 40px. **The Builder's GLOBAL `label:has(> input)` rule in `card-look.css` was narrowed** to `.folder-toolbar-check, label:has(> #showRetiredCk)`: measured on all 30 card-look pages, it changed ten labels on the FROZEN `quranrevival.html` and nothing on the eight `admin-touch` pages (`admin-touch.css` line 9 already does it). `--mutate=small` now covers `for` labels (taglines).
- v12.132 (PR #1352) the Dua Lead's part-138 fixes D1–D5 + D05 A1 (Dua 2's Bangla title) + Dua Lead handover 3.
- v12.133 (PR #1353) Builder part 139: Person/Tenant pickers fit on 21 pages; new `person-picker-fit-browser.mjs` (1290/0; `--mutate=wide` 30 FAIL).
- v12.134 the Dua Lead's Dua Study pickers (part-138 A1; `claude/dua-person-picker-2`): large-text-dua-study 360 en 186/0, 390 363/0; the old page fails 88 under it.
- Docs only: #1346 (part 138 report, merged by the unattended Architect before I arrived).

**In flight / next:**
1. **Builder part 140** (issue #1354, dispatched ~10:00 pm): the 🧰 Zab bar at 150/200% text, REPORT ONLY + a suite. Review when it lands; any `zab-bar.js` fix is the Architect's (QR-pinned: send the PCA a change notice).
2. **The regression sweep of audit parts 67–83** was started in a background agent of this session at ~7:35 pm; **its result did not arrive before handover** — re-run it (re-derive the list from `docs/reports/*audit-part6[7-9]*` … `part83*`; one suite at a time; behaviour alone).
3. Keep the Builder busy (decision 91): candidates — part 140's defects; tap targets under 36px on Hadith/Dua pages (their Leads'); a Seerah page when the Owner starts it.

**Waiting on the Owner:** J105 demo; J104 ticks 6–10 (Dua R5+); J106 question 5; J29 j29p102q, j29p120q, j29p121q, j29p126q, j29p127q, j29p128q, j29p129q.

**Lessons (this session):**
1. **Check that your review server really started.** `PORT=8085 node serve.js` died with EADDRINUSE (something else held 8085) and every "after" run went to another tree — 8 false failures that looked like a regression. `curl` a changed file from the port before measuring, and read the serve log.
2. **A global CSS rule in a shared file reaches the frozen pages.** Measure every page that links the file (rects + computed display, rule deleted through the CSSOM), not only the pages the round named.
3. **A "before" table can be the check's error, not the app's**: part 137's "13px" on eight pages was the suite measuring the box; their labels were already 40px.
4. **Equal rects with the ordinary fixture prove little when the control is hidden** (single-tenant pickers are 0×0); use the round's own long-name seed.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbLHf8J8PcAiWWgNEWD (hand119, 30 Oct ~10:45 pm Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 30 Oct 10:45 pm first. FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe). Do NOT retry add_repo QuranRevival (refused twice for push and read); check QR's live version with curl after each release and tell the PCA if it lags. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl (pin with if_version). Send the PCA (session_01PL2xbNViE9udUe3FUJjKBE) "PCA ▸ taken over" with every in-flight item, and ask it to repoint the MSA keep-alive. main is v12.134; next v12.135. In flight: (1) Builder part 140 (issue #1354): the Zab bar at 150/200% text, REPORT ONLY + suite; review; any zab-bar.js fix is yours, with a QR change notice. (2) The regression sweep of audit parts 67–83 (re-run it; the last session's background agent did not report). Keep the Builder busy (decision 91). J105, J104 ticks 6–10 and J106 question 5 wait on the Owner: build or assign nothing of them; j29p102q, j29p120q, j29p121q, j29p126q, j29p127q, j29p128q, j29p129q wait too. Leads: (03A) QR Lead session_01PL2xbLnQWhAjuwTKonE8zo; (03B) Hadith Lead session_01PL2xbJbrDFWUd52n8gRbHi; (03C) Dua Lead session_01PL2xbK8HnnaBgqeNJMJs36; (03D) Health Lead session_01SPFtgC4vwVzby6PR12Z9ek. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data; a shared CSS change is measured on every page that links the file. Curl a changed file from your review server's port before measuring (a port already in use silently serves another tree). Run behaviour.mjs alone. Merge main into a Builder or Lead branch built on an older main, read the merged files for doubled imports. Never export QR_BASE into the shell that runs qr-verify (run it with env -u QR_BASE). Build QR before bash tools/apps/qr-verify/run-all.sh. Push every review merge at once. Never pkill -f. Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full.


## LATEST UPDATE — 30 Oct 2026, ~6:30 pm Sydney, session `session_01PL2xbMR1BT69RwFBnBc2w9` (v12.125–v12.130 live on MSA; HANDOVER) (superseded 30 Oct 10:45 pm)

Took over ~8:14 am 30 Oct from `session_01PL2xbMaCZwSEbt5HMEpqMN`. Handing over (hand119: long session, two container restarts). **PCA: `session_01PL2xbLtbpz1UznbKURDuvi`** (the older handover blocks name an earlier PCA). Leads: QR `session_01PL2xbLnQWhAjuwTKonE8zo`; **Hadith `session_01PL2xbJbrDFWUd52n8gRbHi`** (new, since 3:45 pm); **Dua `session_01PL2xbLZ3qhGHsuPuYANSx9`** (new); Health `session_01SPFtgC4vwVzby6PR12Z9ek`.

**State:** `main` is **v12.130**. Next release **v12.131**. **add_repo QuranRevival was REFUSED in this session** ("Access Added As A Means"): QR could not be dispatched by hand; its 3-hourly `build-from-msa` schedule carries every release. A read-only clone works for `upgrade-browser` (`git clone https://github.com/QuranRevival/QuranRevival.github.io /home/user/quranrevival/quranrevival.github.io`, then `QR_REPO=… bash tools/apps/qr-verify/run-all.sh`).

**Owner messages this session:** none (carry1: nothing open). No new Owner comments in the PCF.

**Released this session (each: own suites + mutations re-run here; `behaviour.mjs` alone 972/0; QR builds; qr-verify 28/28 where QR-copied files changed; PCF What's New + monitor; PCA told):**
- v12.125 audit part 133 (PR #1332): the 🧰 Zab bar in rem (grows with text; spacer = the bar's height). **QR change notice sent** (`zab-bar.js`).
- v12.126 Dua round R1 (PR #1339): `app/dua-study.html`, the Dua module's own page; my shared parts: "Dua Study" in Modules (`nav.js`), "Dua Study ↗" in Hadith Study's Dua tab.
- v12.127 QR Lead (PR #1342): the Qur'an page's own Zab room in rem; `note-popup.js` fills short rooms. **QR change notice sent** (`note-popup.js`).
- v12.128 Dua rounds R2–R4 together (PR #1344): card menu + pop-ups, banners, A4 poster, copy/share, plain save failures; my shared part: `resumePageFor()` in `continue-strip.js` (Dua bookmarks open the Dua page; new `dua-bookmark-route.mjs`), and `.dua-modes` wraps.
- v12.129 audit part 134 (PR #1334): the Taglines page with larger text (Save no longer sticky; table stacks).
- v12.130 the Hadith Lead's part-136 fixes (Person picker and 👥 button fit a phone with a long name; small labels/pickers titled).
- Tests/docs only: #1333 (Dua Lead handover), #1336 (audit part 135: the People ← Back check was wrong, not the app), #1338 (audit part 136 report and suite, finished by me after the Builder's run ended at a heading) and its B3 correction (B3 was B1, per the Dua Lead).

**Regression sweep:** audit parts 84–104 re-run (14 suites): all as before (load-speed 271/5 = part 94's recorded findings; manual-claims 3 known, J92 + the People way-back, which part 135 proved was the check). **Not yet re-run: the 188 suites of parts 67–83** (list: re-derive from the tables in `docs/reports/2026-10-24-audit-part6[7-9]*` … `part83*`; behaviour alone).

**In flight / next:**
1. **Builder part 137** (PR #1341, issue #1340, "WIP"): every tap target on the shared pages ≥36px — one global rule in `app/css/card-look.css` (a label wrapping a checkbox/radio is `inline-flex`, `min-height: 2.5rem`) plus `taglines.html`'s two `for` labels. **Not reviewed.** It conflicts with v12.129 in `app/taglines.html` (merge main in and resolve), and its `--mutate=small` misses taglines (extend it). It changes 100% heights on many pages: measure before/after, screenshots at 360–1440 en/bn, behaviour alone, the shared suites. Release as one version.
2. **Builder part 138** (issue #1345, dispatched ~5:25 pm): Dua Study with larger text, REPORT ONLY; findings to the Dua Lead. Review when it lands (it may end with only a heading, as part 136 did: finish it from its suite).
3. Keep the Builder busy (decision 91): candidates — the parts 67–83 sweep's failures, Seerah when a page exists, the "small" debt on Hadith/Dua pages after part 137.

**Waiting on the Owner:** J105 demo; J104 ticks 6–10 (Dua R5+ wait on them); J106 question 5; J29 j29p102q, j29p120q, j29p121q, j29p126q, j29p127q, j29p128q, j29p129q.

**Lessons (this session):**
1. **Never export `QR_BASE` into a shell that then runs `qr-verify/run-all.sh`.** The QR checks read the harness's `QR_BASE` and then measure the MSA dev server instead of the QR build: 7 checks fail ("asma.html 404", "body has its own background") and look like a real QR break. Run QR's checks with `env -u QR_BASE`, in their own step. This cost me two false alarms.
2. **A Builder run can end with only the report's heading** (part 136): its suite was complete; run it, read the failures one by one (they were a mis-specified check, not the app), and write the report yourself.
3. **A finding attributed to one module may be another's**: part 136's "B3" (Dua word panel 3px wide) was the Person picker 3px past the screen, under the offscreen threshold. Test the suspected element's own edge before filing.
4. **After a container restart: the worktrees and the scratchpad survive, background jobs and servers do not.** Push every review merge at once (I pushed `claude/review-*` branches for exactly this), then restart `serve.js` per worktree (ports 8083+, never 8082) and re-run only what was lost.
5. Stacked Lead rounds (Dua R2→R3→R4) can be released as ONE version when each was measured and they share files: fewer QR rebuilds, one review.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbMR1BT69RwFBnBc2w9 (hand119, 30 Oct ~6:30 pm Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 30 Oct 6:30 pm first. FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe); try add_repo QuranRevival/QuranRevival.github.io with push access (refused in the last session: if refused again, tell the PCA and carry on — QR rebuilds itself every 3 hours from MSA main). Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl (pin with if_version). Send the PCA (session_01PL2xbLtbpz1UznbKURDuvi) "PCA ▸ taken over" with every in-flight item, and ask it to repoint the MSA keep-alive. main is v12.130; next v12.131. In flight: (1) Builder part 137 (PR #1341, issue #1340): every tap target on the shared pages at least 36px via one rule in app/css/card-look.css — NOT reviewed; it conflicts with v12.129 in app/taglines.html and its --mutate=small misses taglines; review by measurement (100% before/after rects, screenshots 360–1440 en/bn, behaviour alone, the shared suites) and release as one version. (2) Builder part 138 (issue #1345): Dua Study with larger text, REPORT ONLY; findings to the Dua Lead; if its run ends at a heading, finish it from its suite. (3) The regression sweep of audit parts 67–83 (188 suites, not yet re-run). Keep the Builder busy (decision 91). J105, J104 ticks 6–10 and J106 question 5 wait on the Owner: build or assign nothing of them; j29p102q, j29p120q, j29p121q, j29p126q, j29p127q, j29p128q, j29p129q wait too. Leads: (03A) QR Lead session_01PL2xbLnQWhAjuwTKonE8zo; (03B) Hadith Lead session_01PL2xbJbrDFWUd52n8gRbHi; (03C) Dua Lead session_01PL2xbLZ3qhGHsuPuYANSx9 (R5+ wait on the Owner's J104 ticks); (03D) Health Lead session_01SPFtgC4vwVzby6PR12Z9ek. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data. Run behaviour.mjs alone. Merge main into a Builder or Lead branch built on an older main, read the merged files for doubled imports. Never export QR_BASE into the shell that runs qr-verify (run it with env -u QR_BASE). Build QR before bash tools/apps/qr-verify/run-all.sh. Push every review merge at once (container restarts lose background jobs). Never pkill -f. Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full.

## LATEST UPDATE — 30 Oct 2026, ~8:15 am Sydney, session `session_01PL2xbMaCZwSEbt5HMEpqMN` (v12.120–v12.124 live on MSA AND on QR; HANDOVER) (superseded 30 Oct 6:30 pm)

Took over ~3:07 am 30 Oct from `session_01PL2xbKywXMmQM2SMJMqYJV`. Handing over (hand119: long session, one container restart). PCA: `session_01PL2xbNQQz9q8SXyGUDksuc`. Leads unchanged: QR `session_01PL2xbLnQWhAjuwTKonE8zo`, Hadith `session_01PL2xbM3qDHBrLKbW6yzZKe`, Dua `session_01PL2xbKP72HWprM8HCvkdD2`, Health `session_01SPFtgC4vwVzby6PR12Z9ek`.

**State:** `main` is **v12.124** (804eba7). Next release **v12.125**. **QR IS NOW BUILT AUTOMATICALLY**: the Owner, in this session (~6:25 am): "Add QuranRevival now, rebuild QR, and add a 3-hourly schedule to QR's build-from-msa workflow so it updates itself from now on." add_repo QuranRevival (push) was granted; QR's `build-from-msa.yml` now has `schedule: "17 */3 * * *"` and `ref: inputs.msa_ref || 'main'` (QR PR #1); MSA's copy `apps/qr/qr-repo-workflow.yml` is identical (PR #1324). quranrevival.github.io serves v12.123+ (a build was dispatched after v12.124 too). A release no longer needs a manual QR step, but dispatching one right after a release is cheap (`gh api -X POST repos/QuranRevival/quranrevival.github.io/actions/workflows/build-from-msa.yml/dispatches -f ref=main -f 'inputs[msa_ref]=main'`; needs add_repo QuranRevival in the new session). GitHub pauses a schedule after 60 days with no commits in QR.

**Owner messages this session (carry1):** the one above (done). New Owner rules relayed: dua130 and dua131 (Dua demos: demo first, numbered demos v1.0x, numbered builds D01…; demo in its own window), and General rule **win130** (every demo opens in its own window with a "↗ Open in its own window" link; every mention gives its full https link).

**Released this session (each: `behaviour.mjs` alone 972/0; own suite + mutations re-run here; PCF J29 Done + What's New + monitor; PCA told):**
- v12.120 audit 130 F4 + Dua Lead F2 (PR #1317): `app/sw.js` keeps `/tools/hadith-data-pull/output/` files on first use in cache `mm-hadith-v1` (weekly refresh, spared on activate; `build-app.mjs` counts it); Dua read failure in plain words + Try again. New `hadith-offline-cache-browser.mjs` 68/0. Part 130's own walk had clicked "All Hadith Books" and never opened a book.
- v12.121 Hadith Lead F1/F3/F5 (PR #1320): `readFailedNote` in `hadith-shared-ui.js`; copied-English Bangla category titles labelled.
- v12.122 QR Lead (PR #1323): the Qur'an landing's ← ✕ docks in `#landingBackSlot` above the tabs.
- v12.123 QR Lead (PR #1325): the Qur'an landing with larger text (first hand-in sent back: it hid the drawer row at 320 under v12.122's row).
- v12.124 audit 132 (PR #1327): 11 shared pages reflow at 150/200%; `app/js/select-title.js`, `app/js/table-stack.js`. The Builder lost its credentials before the PR; I merged its branch and wrote the report. At 100% on a 360px phone Records/People tables now stack too (on main Records' Confirm/Return were off screen there).
- Tests/docs only: PR #1322 (`floating-overlays-reach` positive control moved under the pill at every scroll stop; it failed on main at Monitor 390 bn), PR #1319 (audit 131, large text, 22 findings; my full run added Mapping My Journey 360 bn 150%), PR #1324 (QR workflow copy), PR #1326 (Dua plan + CLAUDE.md pointer).

**Found, not a defect:** Monitor's raw id `asma_ul_husna` is a fixture gap only (real tenants are seeded with "Asma ul Husna" by `ensureTenantCatalogueSeeded`).

**Regression sweep:** audits 5–9 and 106–123 re-run on today's app, all green (heavy-teacher-speed's 100 ms frame check failed once while sharing the CPU, 240/0 alone). Not yet re-run: parts 66–105 (their suites are not named audit-partNN; map them from the J29 Done lines).

**In flight:** Builder part 133 (issue **#1328**, dispatched ~8:10 am): the 🧰 Zab bar grows with the text and never covers a control (part 131 findings 1, 2, 20, 21). **The Zab bar's script is one QR copies byte for byte: send the PCA a change notice with the commit when it merges.** Review: 100% rects unchanged at 360/390/768/1024/1440 en+bn, its mutations, behaviour alone, zab-bar/zab-dock/floating-overlays suites, QR build + qr-verify.

**Waiting on the Owner:** J105 demo; J104 (Dua demo v1.03, plan D01–D20, ticks 5–9); J106 question 5; J29 j29p102q, j29p120q, j29p121q, j29p126q, j29p128q, j29p129q, **j29p127q** (Āyah card in a short window: A keep J70 / B 3-column stage buttons / C Status first; the QR Lead builds on the answer).

**Lessons:** (1) **Two Lead rounds on the same page must be reviewed in order, each on the other's merge**: v12.123's floor broke v12.122's row at 320 and only the other round's suite saw it. (2) **A positive control placed once can drift**: put the probe where it must be at every measurement (PR #1322). (3) **A Builder run can lose its credentials mid-round**: tell it to push after every fix; the Architect can finish from the branch. (4) **Never `pkill -f` a pattern your own shell matches** (it killed my own command). (5) After a container restart: `node serve.js`, the playwright symlink, and push local merges at once.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbMaCZwSEbt5HMEpqMN (hand119, 30 Oct ~8:15 am Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 30 Oct 8:15 am first. FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe); add_repo QuranRevival/QuranRevival.github.io with push access (the Owner allowed it in session 01PL2xbMaCZwSEbt5HMEpqMN; QR now rebuilds itself every 3 hours from MSA main). Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules (new: win130, every demo in its own window) and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl (pin with if_version). Send the PCA (session_01PL2xbNQQz9q8SXyGUDksuc) "PCA ▸ taken over" with every in-flight item, and ask it to repoint the MSA keep-alive. main is v12.124; next v12.125. In flight: Builder audit part 133 (issue #1328): the 🧰 Zab bar grows with larger text and never covers a control (part 131 findings 1, 2, 20, 21). Review it by measurement (list ALL PRs, read #1328's comments — the last Builder run lost its credentials and opened no PR, so check for a pushed branch builder/issue-1328-*), 100% rects unchanged, its mutations, behaviour.mjs alone, zab-bar/zab-dock/floating-overlays suites, QR build + qr-verify; release it as v12.125 and send the PCA a change notice (QR copies the Zab bar script byte for byte). Then: (1) the regression sweep for parts 66–105 (map suites from PCF J29 Done lines); (2) keep the Builder busy (decision 91) with the next J29 audit theme (candidates: taglines at large text, finding 19; Dua and Hadith pages at large text; the small-control debt part 131 measured, buttons under 36px). J105, J104 and J106 round 2 wait on the Owner: build or assign NOTHING of them until approved; j29p102q, j29p120q, j29p121q, j29p126q, j29p127q, j29p128q, j29p129q wait on the Owner too. Leads: (03A) QR Lead session_01PL2xbLnQWhAjuwTKonE8zo; (03B) Hadith Lead session_01PL2xbM3qDHBrLKbW6yzZKe; (03C) Dua Lead session_01PL2xbKP72HWprM8HCvkdD2 (rules dua130/dua131; its plan is docs/governance/dua-module-plan.md); (03D) Health Lead session_01SPFtgC4vwVzby6PR12Z9ek. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data. Run behaviour.mjs alone. Merge main into a Builder or Lead branch built on an older main, read the merged files for doubled imports, and review two rounds on the same page in order. Re-run every mutation after a review change. A positive control must be correct BY CONSTRUCTION. Build QR (node tools/apps/build-app.mjs qr) BEFORE bash tools/apps/qr-verify/run-all.sh. Never pkill -f. Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full.

## LATEST UPDATE — 30 Oct 2026, ~3:05 am Sydney, session `session_01PL2xbKywXMmQM2SMJMqYJV` (v12.114–v12.119 live on MSA, NOT on QR; HANDOVER) (superseded 30 Oct 8:15 am)

Took over 6:58 pm 29 Oct from `session_01PL2xbJ3K8DG8QYUaAosenh`. Handing over (hand119). PCA: `session_01PL2xbNQQz9q8SXyGUDksuc`. The MSA keep-alive fired here as `trig_01JSHQux8k9cTabgF3kYGeJt` (8:08 pm). Leads unchanged: QR `session_01PL2xbLnQWhAjuwTKonE8zo`, Hadith `session_01PL2xbM3qDHBrLKbW6yzZKe`, Dua `session_01PL2xbKP72HWprM8HCvkdD2`, Health `session_01SPFtgC4vwVzby6PR12Z9ek`.

**State:** `main` is **v12.119** (ccbaf654), live on MSA 3:01 am 30 Oct. Next release **v12.120**. **QR is still on v12.89**: `add_repo QuranRevival/QuranRevival.github.io` (push) was refused again at 6:58 pm 29 Oct ("Access Added As A Means"); the PCA was told; it is the first "What I need from you" item on the PCF monitor line, with the Owner's own route (QR repo → Actions → build-from-msa → Run, msa_ref main).

**Owner messages this session (carry1):** none. One Owner ask reached me through the QR Lead (three asks of 29 Oct, released as v12.117). No new Owner comments in the PCF.

**Released this session (each: `behaviour.mjs` 972/0 alone; the round's own suite and every mutation re-run here; PCF What's New + J29 Done + monitor; PCA notice):**
- v12.114 audit 124 (#1289, Builder round 3, PR #1296): an offline save says "Saved on this device — it will be sent when you are online." (`errors.js` `settleWrite`). Round 2 (PR #1294) NOT accepted: it returned `result: undefined` to ~20 callers that read `outcome.result`; offline, Bookmarks "New folder" threw (Architect's probe). Round 3 makes the early return opt-in (`deviceCopyOk: true`). Stub: `__stubHoldWritesWhileOffline`.
- v12.115 audit 125 (#1297, PR #1302): a page whose first read fails says so with Try again (`app/js/read-failure.js`, five shared pages). Architect's review fix: Try again called `loadContextData()` bare, so Records and Monitor came back with "Pick a student first."; now it re-hydrates memberships, and a check compares a retried page with a normal load (`retry-no-hydrate`). Stub: `__stubFailReads`.
- v12.116 audit 126 (#1300, PR #1305): real-length names on the shared pages; only Bookmarks' folder selects were cut at 360/390, now `title` carries the full name. Owner choice **j29p126q** (inline on a phone).
- v12.117 QR Lead (PR #1306): Āyah card NaN guard (`window.__badAyahCardKeys`), āyah poster ‹ ›, poster ← Back reopens the Āyah card, Surah list above the Zab bar from 768px. QR built from it: qr-verify 27/28 (upgrade-browser needs a QR clone).
- v12.118 audit 128 (#1308, PR #1312; the QR Lead's suggestion): a failed READ through `reportWriteFailure` says "That information could not be loaded…" (`errors.js` `isReadFailure`: `read: true`, or what/action beginning with the whole word read/load/count).
- v12.119 audit 129 (#1310, PR #1315): Monitor CSV gets a UTF-8 BOM; print fits A4. Owner choice **j29p129q** (digits in the file).
- Tests only, no version: PR #1298 (bookmark-assign-unit, bookmark-family-unit expect six choices, Range v12.68); PR #1303 (audit-part18, family-signup accept `index.html?navBack=1`); PR #1307 audit 127 (`floating-overlays-reach-browser.mjs`: no shared-page control unreachable under the ← ✕ pill or 🧰; the Architect replaced its flickering "under the pill" positive control with one unreachable by construction).

**In flight:** Builder audit part 130 (issue **#1313**, dispatched ~2:55 am), REPORT ONLY: Hadith Study / collections / Dua / Seerah offline after one visit; no app file may change; findings go to the Hadith and Dua Leads.

**Next (no Owner needed):** (1) review part 130; (2) the raw id `asma_ul_husna` printed as a subject name in Monitor's report (seen with part 129's fixture: real or fixture?); (3) the regression sweep: audits 1–4, 10–30 re-run tonight (all green after the two stale-test fixes), **5–9 not yet**, then 66–123; (4) the next J29 theme.

**Waiting on the Owner:** allow QuranRevival (or run build-from-msa); J105 demo; J104; J106 question 5; J29 j29p102q, j29p128q, j29p120q, j29p121q, **j29p126q**, **j29p129q**.

**Lessons:** (1) **A caller-facing return shape change is a contract change:** before returning a new shape from a shared helper (`safeWrite`), grep every caller that reads its fields. (2) **A retry must redo everything the first load did** (part 125: memberships). Compare a retried page's content with a normal load's. (3) **A positive control must be correct by construction**: part 127's probe "under the pill" was reachable or not by chance, because a floating pill leaves room to scroll. (4) **Build QR (`node tools/apps/build-app.mjs qr`) before `qr-verify/run-all.sh`**, or every check fails. (5) A Builder run can lose its work to a one-off "401 Bad credentials"; every brief now says push a first small commit before anything else. (6) Never `pkill -f` a pattern that is in your own command line; kill by PID from `ps`.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbKywXMmQM2SMJMqYJV (hand119, 30 Oct ~3:05 am Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 30 Oct 3:05 am first. The Owner's standing words (PCF MSA rule qrallow129): "Allowed QuranRevival, rebuild QR now. Don't wait for permission anymore. Always allowed." FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe) and add_repo QuranRevival/QuranRevival.github.io with push access, then rebuild QR (build-from-msa.yml, ref main, msa_ref=main): QR is on v12.89 and MSA on v12.119. If add_repo is refused again (it was refused at 6:31 pm and 6:58 pm 29 Oct, "Access Added As A Means"), tell the PCA at once and keep working on MSA. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl to your session link (pin with if_version). Send the PCA (session_01PL2xbNQQz9q8SXyGUDksuc, via the claude-code-remote send_message tool) "PCA ▸ taken over", naming every in-flight item you picked up, and ask it to repoint the MSA keep-alive (it fired here as trig_01JSHQux8k9cTabgF3kYGeJt). main is v12.119; next v12.120. In flight: Builder audit part 130 (issue #1313, REPORT ONLY: Hadith Study / Hadith collections / Dua / Seerah with no internet after one visit; no app file may change; findings go to the Hadith and Dua Leads). Review it by measurement (list ALL PRs, read #1313's comments, run its suite, behaviour.mjs alone), merge it as tests-only (no version), and send each finding to its Lead. Then: (1) check the raw id "asma_ul_husna" shown as a subject name in Monitor's print/report (seen in the part 129 fixture; find whether the real catalogue names it, and whether Monitor falls back to the id — audit 108 raw-id rule); (2) finish the regression sweep: audits 5, 6, 7, 8, 9 not yet re-run tonight, then 66–123; (3) keep the Builder busy (decision 91) with the next J29 audit theme. J105, J104 and J106 round 2 wait on the Owner: build or assign NOTHING of them until approved; j29p120q, j29p121q, j29p126q and j29p129q wait on the Owner too. Leads: (03A) QR Lead session_01PL2xbLnQWhAjuwTKonE8zo (owes: quran-ayah-action-sheet 143/2 "heading in view" at 1100×800, pre-existing; the Quran landing's "Approach" tab covered by the way-back pill at 360/390 and "Wheel▴" unreachable at 768); (03B) Hadith Lead session_01PL2xbM3qDHBrLKbW6yzZKe; (03C) Dua Lead session_01PL2xbKP72HWprM8HCvkdD2; (03D) Health Lead session_01SPFtgC4vwVzby6PR12Z9ek. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data. Run behaviour.mjs alone. Merge main into a Builder branch built on an older main, then read the merged files for doubled imports. Re-run every mutation after a review change. A positive control must be correct BY CONSTRUCTION (part 127's "under the pill" control flickered). The stub resolves writes instantly; offline/slow-save rounds must hold writes (__stubHoldWritesWhileOffline); failed reads use __stubFailReads. Build QR (node tools/apps/build-app.mjs qr) BEFORE bash tools/apps/qr-verify/run-all.sh. Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full.


## LATEST UPDATE — 29 Oct 2026, ~7:00 pm Sydney, session `session_01PL2xbJ3K8DG8QYUaAosenh` (v12.108–v12.113 live on MSA, NOT on QR; HANDOVER) (superseded 30 Oct 3:05 am)

Took over 6:31 am 29 Oct from `session_01PL2xbMyMbcVoVdUGd6dYoB`. Handing over (hand119). PCA: `session_01PL2xbNQQz9q8SXyGUDksuc`. MSA keep-alive: `trig_01RkzSd7SPAmGM6X6qzf1Hmk` (asked the PCA to repoint it here at 6:31 am; it fired here at 8:08 am, so it was repointed). Leads unchanged: QR `session_01PL2xbLnQWhAjuwTKonE8zo`, Hadith `session_01PL2xbM3qDHBrLKbW6yzZKe`, Dua `session_01PL2xbKP72HWprM8HCvkdD2`, Health `session_01SPFtgC4vwVzby6PR12Z9ek`.

**State:** `main` is **v12.113** (a738d8d), live on MSA 6:55 pm 29 Oct. Next release **v12.114**. **QR is still on v12.89**: `add_repo QuranRevival/QuranRevival.github.io` (push) was refused again at 6:31 am ("Access Added As A Means"); the PCA was told; it is the first "What I need from you" item on the PCF monitor line.

**Owner messages this session (carry1):** none in this session. Two Owner asks reached me through the QR Lead (both released): the Al-Hijr Mushaf page flipping at its end (v12.108), and the blue block on a wheel slice tap (v12.113). No new Owner comments in the PCF (every job's version unchanged at 6:57 pm).

**Released this session (each: `behaviour.mjs` 972/0 alone; the round's own check + mutation re-run here; PCF What's New + J29 Done + monitor; PCA notice):**
- v12.108 QR Lead (PR #1285): a Mushaf page stays at its end; a page turns only on a deliberate pull (`qr-mushaf-edge-stay-browser.mjs`).
- v12.109 audit 122 (#1283/PR #1284): Journey map preloads its deep modules (folder tree ~1 s sooner, phone bn). Architect: a static check that the hand-typed preload list exists and is imported (stale-hint, unused-hint); `journey-map-back.mjs` updated for `?navBack=1`.
- v12.110 QR Lead (PR #1288): a Mushaf ‹ › turn into another surah no longer flashes that surah's first page (`holdMushafStripFor`). Found by me: `qr-mushaf-page-nav` part 1 intermittent on `main`. Architect: the new "no other page on the way" check drops leading repeats of the start page.
- v12.111 my regression sweep (PR #1291): audits 31–65 re-run (21 suites, >21,000 checks, 19 green). Fixed: Catalogue → Subjects → Add subject ran 128px off a 320px phone (`fieldset { min-width: 0 }`, `fieldset select { max-width: 100% }`); audit-part64's way-back check updated for `?navBack=1`.
- v12.112 audit 123 (#1286/PR #1287): the way-back audit reaches Journey map (it found 0 controls); ← Back from Import Notes reopens the Note (sessionStorage, back/forward only). Whole audit 32 OK of 32.
- v12.113 QR Lead (PR #1292): no tap-highlight block on a wheel slice. Architect: the same rule in shared `app/css/shell.css` (Asma, topic wheels); `no-rule` mutation now strips both rules, `no-shell-rule` added.
- Report only: audit 121 (#1279/PR #1280): Journey map reads 1,184 documents at open, only for the folder counts; the Owner's choice **j29p121q** (A lazy counts "…" / B as today / C stored counts + Rules).

**In flight:** Builder round 2 on issue **#1289** / **PR #1290** (audit part 124, a save made offline on the shared tools), dispatched ~6:45 pm with an Architect note. **Not accepted in round 1**: every write goes through `envelope.js` `await setDoc/updateDoc/batch.commit`, and the REAL SDK keeps those pending offline until the server answers (the stub resolves at once), so the round-1 notice could never show and the save hangs. Round 2 must: add a stub switch that holds writes while offline, measure the four saves (Bookmarks add, Journey new folder, notes.html new note, Notes pane edit), fix in `safeWrite`/`runFolderWrite` (after ~1.5 s offline, show "Saved on this device — it will be sent when you are online." and return saved-on-device while the real promise keeps running and reports a later failure, I15), and mutations no-notice + no-unhang. Its round-1 change to `note-window.js` (QR's byte-for-byte copy) needs a PCA change notice if it stays. Review it next: find its PR (#1290; list ALL PRs), read issue #1289's comments, check the stub switch really holds writes, run its suite and both mutations, the four pages in Bangla at 390 (look at the notice), `behaviour.mjs` alone.

**Waiting on the Owner (unchanged plus one):** allow QuranRevival for the session; J105 demo https://claude.ai/artifact/57TjwZ6qzgCEjPijFgK4BM; J104 (Dua Lead's demo and ticks); J106 question 5; J29 j29p102q, j29p128q, j29p120q; **new: j29p121q** (Journey map folder counts).

**Lessons:** (1) **The stub resolves writes instantly; the real SDK does not when offline.** Any round about offline or slow saves must hold writes in the stub, or it proves nothing about production. (2) A rule added in a SHARED stylesheet can make a page-level mutation stop biting (the page loads both): re-run every mutation after a review change. (3) `?navBack=1` (audit 114) left exact-href checks red unseen in three suites (journey-map-back, audit-part64; check others with `grep -rn '=== "index.html"\|=== "quranrevival.html"' tools/i18n-verify`). (4) The container restarted four times this session: background runs are lost; keep a resumable sweep list in the scratchpad and restart `node serve.js` (and the `node_modules/playwright` symlink to `/opt/node22/lib/node_modules/playwright`). (5) A full-history checkout is needed for the governance guards (`git fetch --unshallow`).

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbJ3K8DG8QYUaAosenh (hand119, 29 Oct ~7:00 pm Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 29 Oct 7:00 pm first. The Owner's standing words (PCF MSA rule qrallow129): "Allowed QuranRevival, rebuild QR now. Don't wait for permission anymore. Always allowed." FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe) and add_repo QuranRevival/QuranRevival.github.io with push access, then rebuild QR (build-from-msa.yml, ref main, msa_ref=main): QR is on v12.89 and MSA on v12.113. If add_repo is refused again, tell the PCA at once and keep working on MSA. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl to your session link (pin with if_version). Send the PCA (session_01PL2xbNQQz9q8SXyGUDksuc, via the claude-code-remote send_message tool) "PCA ▸ taken over", naming every in-flight item you picked up, and ask it to repoint the MSA keep-alive (trig_01RkzSd7SPAmGM6X6qzf1Hmk). main is v12.113; next v12.114. In flight: Builder round 2 on issue #1289 / PR #1290 (audit part 124, saves made offline on the shared tools). Round 1 was NOT accepted, because the real Firestore SDK keeps an offline write pending (the stub resolves it at once), so its notice never shows and the save hangs. Round 2 must add a stub switch that holds writes while offline, fix safeWrite/runFolderWrite to say "Saved on this device — it will be sent when you are online." after ~1.5 s offline without hanging, with mutations no-notice and no-unhang. Review it by measurement: list ALL PRs, read #1289's comments, run its suite and both mutations, look at the notice at 390 in Bangla on all four pages, run behaviour.mjs alone; if note-window.js changes, send the PCA a change notice (QR copies it byte for byte). Then keep the Builder busy (decision 91): the next J29 audit theme is yours to choose; the regression sweep idea (re-run older audit suites on today's app) found a real phone fault, so parts 1–30 and 66–123 are worth re-running between rounds. J105, J104 and J106 round 2 wait on the Owner: build or assign NOTHING of them until approved; j29p120q and j29p121q wait on the Owner too. Leads: (03A) QR Lead session_01PL2xbLnQWhAjuwTKonE8zo; (03B) Hadith Lead session_01PL2xbM3qDHBrLKbW6yzZKe; (03C) Dua Lead session_01PL2xbKP72HWprM8HCvkdD2; (03D) Health Lead session_01SPFtgC4vwVzby6PR12Z9ek. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data. Run behaviour.mjs alone. Merge main into a Builder branch built on an older main, then read the merged files for doubled imports. Re-run every mutation after a review change (a shared rule can stop a page mutation biting). The stub resolves writes instantly; offline/slow-save rounds must hold writes. Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full.

## LATEST UPDATE — 29 Oct 2026, ~6:30 am Sydney, session `session_01PL2xbMyMbcVoVdUGd6dYoB` (v12.102–v12.107 live on MSA, NOT on QR; HANDOVER) (superseded 29 Oct 7:00 pm)

Took over 12:36 am 29 Oct from `session_01PL2xbKT5tg4WBdR69bKbJa`. Handing over at ~44% context (hand119). **The PCA moved to `session_01PL2xbNQQz9q8SXyGUDksuc`** at 2:10 am (reach it with the claude-code-remote `send_message` tool). The MSA keep-alive is `trig_01RkzSd7SPAmGM6X6qzf1Hmk` (the PCA repointed it to this session). Leads: QR `session_01PL2xbLnQWhAjuwTKonE8zo` (its id in the older block was out of date), Hadith `session_01PL2xbM3qDHBrLKbW6yzZKe`, Dua `session_01PL2xbKP72HWprM8HCvkdD2`, Health `session_01SPFtgC4vwVzby6PR12Z9ek`.

**State:** `main` is **v12.107** (47f452c), live on MSA ~6:20 am 29 Oct. Next release **v12.108**. **QR is still on v12.89**: `add_repo` refused again at 12:36 am ("Access Added As A Means"); the PCA was told; the fix is on the PCF monitor line. A read-only QR clone works for `run-all.sh`.

**Owner messages this session (carry1):** none. No new Owner comments in the PCF.

**Released this session (each: `behaviour.mjs` 971/0 alone; the round's own check + mutation re-run by the Architect; screenshots looked at; PCF What's New + J29 Done + monitor; PCA notice):**
- v12.102 audit 115 (#1265/PR #1270): Bookmarks → Open → ← Back keeps the place in Bangla on a phone; shared place-keeper in `bookmark-nav.js` (sessionStorage `mmsa.wayBackPlace`). Architect: pop-ups keyed by id/summary, not position. Way-back audit with Bangla 28/0 (was 24 OK, 4 WRONG PLACE).
- v12.103 audit 116 (#1267/PR #1268): the Tab key brings table buttons fully into view on a small phone (`table-focus.js` finds the scroller by computed overflow; Taglines was the live gap).
- Test-only, merged by the unattended Architect workflow and re-run here: audit 117 (PR #1271, keyboard audit in Bangla, 506/0) and audit 118 (PR #1273, tablet audit in Bangla on 23 pages × 4 widths, 1924/0). Both found nothing.
- v12.104 QR Lead (PR #1276): the way back shares a row (Read bar 320/360, Word card header 360); closes the J29 item open since 16 Oct.
- v12.105 audit 119 (#1274/PR #1275): Bookmarks with 200 bookmarks fills a row's For/Move lists only when reached for (longest task 327 → 117 ms Bangla); `heavy-account-speed-browser.mjs`. Architect wrote the report the round left out and updated behaviour 44c/50h and audit-part40 in place (they read options without reaching for the list).
- v12.106 QR Lead (PR #1281): behaviour 38e's intermittent failure diagnosed: the ▶/⏸ label flashed ▶ in the paused gap between āyāt; now ⏸ through the gap and a tap there pauses and holds (`audio-player.js` `isRunContinuing`). Architect's 38e probe 8/8 after (4–5/8 swallowed before; 5/8 on v12.101 too).
- v12.107 audit 120 (#1277/PR #1278): Monitor reads the Quran breakdown on a tap (it read a student's whole records set on every load) and draws raw rows in slices; `heavy-teacher-speed-browser.mjs`. Architect: slices of 40 (100 still froze 51–90 ms in Bangla here), and the button returns after "Pick a student first".

**In flight:** Builder round **#1279** (audit part 121): Mapping My Journey reads only what the first screen shows (1,184 documents at open for the heavy account). Branch `builder/issue-1279-run-2173` pushed; review it next.

**Waiting on the Owner (unchanged plus one):** allow QuranRevival for the session; J105 demo https://claude.ai/artifact/57TjwZ6qzgCEjPijFgK4BM; J104 (Dua Lead's demo and ticks); J106 question 5; J29 j29p102q, j29p128q; **new: j29p120q** (three big-centre limits needing Rules or stored-data decisions: People's per-role membership reads, Classes' all-enrolments list, Monitor's breakdown reading every chunk when asked; none slow today).

**Lessons:** (1) The Builder sometimes opens its PR without the report, or the report without the PR: list ALL PRs before opening one (two releases this session first named the wrong PR number). (2) A speed limit the Builder measured passing can fail on the Architect's machine: re-measure, and leave a margin. (3) "Flaky" was the wrong word for 38e: a focused probe of one block, 8 runs on three versions, showed an older real defect, and the QR Lead's 10 ms trace found the cause. (4) A lazy-filled `<select>` breaks checks that read options from script without focusing: update them in place to reach for the list first, as a reader does. (5) A mutation that patches text must be updated when a review changes that text, or it silently stops mutating; the heavy suites refuse a missing mutation text (HTTP 500), which caught it.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbMyMbcVoVdUGd6dYoB (hand119, 29 Oct ~6:30 am Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 29 Oct 6:30 am first. The Owner's standing words (PCF MSA rule qrallow129): "Allowed QuranRevival, rebuild QR now. Don't wait for permission anymore. Always allowed." FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe) and add_repo QuranRevival/QuranRevival.github.io with push access, then rebuild QR (build-from-msa.yml, ref main, msa_ref=main): QR is on v12.89 and MSA on v12.107. If add_repo is refused again, tell the PCA at once and keep working on MSA. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl to your session link (pin with if_version). Send the PCA (session_01PL2xbNQQz9q8SXyGUDksuc, via the claude-code-remote send_message tool) "PCA ▸ taken over", naming every in-flight item you picked up, and ask it to repoint the MSA keep-alive (trig_01RkzSd7SPAmGM6X6qzf1Hmk). main is v12.107; next v12.108. In flight: Builder round #1279 (J29 audit part 121, Mapping My Journey reads only what the screen shows; it read 1,184 documents at open for a heavy account): branch builder/issue-1279-run-2173 is pushed; find its PR (it may have one: list ALL PRs, not just the newest); check it measured the reads first, wrote the report, and kept counts right; run heavy-account-speed-browser.mjs (its new check and --mutate=read-all), journey-map-screen.mjs, notes-way-back-browser.mjs, the Journey map suites, the way-back audit on journey-map.html --max=30 with Bangla, and behaviour.mjs alone; look at screenshots; review, release, notify (onehome71 change notices go to the PCA). Then keep the Builder busy (decision 91): the next J29 audit theme is yours to choose. J105, J104 and J106 round 2 wait on the Owner: build or assign NOTHING of them until approved; j29p120q (three big-centre limits) waits on the Owner too. Leads: (03A) QR Lead session_01PL2xbLnQWhAjuwTKonE8zo; (03B) Hadith Lead session_01PL2xbM3qDHBrLKbW6yzZKe; (03C) Dua Lead session_01PL2xbKP72HWprM8HCvkdD2; (03D) Health Lead session_01SPFtgC4vwVzby6PR12Z9ek. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data. Run behaviour.mjs alone. Merge main into a Builder branch built on an older main, then read the merged files for doubled imports (v12.98 lesson). A suite's speed limit measured on the Builder's machine must be re-measured on yours (v12.107 lesson). Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full.

## LATEST UPDATE — 29 Oct 2026, ~12:40 am Sydney, session `session_01PL2xbKT5tg4WBdR69bKbJa` (v12.97–v12.101 live on MSA, NOT on QR; HANDOVER) (superseded 29 Oct 6:30 am)

Took over 7:03 pm 28 Oct from `session_01PL2xbMHduuqAb3piTztCJ4`. Handing over at ~40% context (hand119). PCA `session_01PL2xbMoGds3DRVRoe4TA2j` (reach it with the claude-code-remote `send_message` tool; the plain SendMessage tool does not reach it). The MSA keep-alive is now `trig_01Rk2Sq9fPtHL72GQ9B4fz84` (the PCA repointed it; it fired here 9:10 pm). Leads: QR `session_01P9kXNhunapXY6K3Snj7nt8`, Hadith `session_01PL2xbM3qDHBrLKbW6yzZKe`, Dua `session_01PL2xbKP72HWprM8HCvkdD2`, Health `session_01SPFtgC4vwVzby6PR12Z9ek`.

**State:** `main` is **v12.101** (75d685f), live on MSA 12:32 am 29 Oct. Next release **v12.102**. **QR is still on v12.89**: `add_repo QuranRevival/QuranRevival.github.io` (push) was REFUSED again by the auto-mode classifier ("Access Added As A Means"), despite qrallow129. The Owner was told the fix on the PCF monitor line (tap Allow, or an allow rule for `mcp__claude-code-remote__add_repo`). A public read-only clone of QR (`git clone --depth=300 https://github.com/QuranRevival/QuranRevival.github.io /home/user/quranrevival.github.io`) works and is enough for `run-all.sh` (QR_REPO).

**Owner messages this session (carry1):** none. No new Owner comments in the PCF. The Dua Lead added a demo card for J104 (https://claude.ai/artifact/9R9UYsxz5r7JoM38jF7PZ8); it is on the monitor's "What I need from you".

**Released this session (each: `behaviour.mjs` 971/0 alone; the round's own check + mutation; rendered text/size compared with the previous version at 7 widths × en/bn; PCF What's New + J29/J107 Done + monitor; PCA notice for frozen files):**
- v12.97 SECURITY, audit 111 (#1253/PR #1256): tenant-written names escaped on every page; new shared `app/js/html-escape.js`. The Architect's payload probe (every page in `app/`, every name and note) found 5 more, fixed at release (hadith-collections pickers, People "managed by", Catalogue section heading, Landing Approach picker + Mastery Wheel). 15 pages open → 0.
- v12.98 SECURITY, audit 112 (#1257/PR #1258): Resource text escaped on Curriculum; `safeHref()` so a typed `javascript:` link (Resource, tagline) is never a link. **Merging main into the Builder branch left `curriculum.html` importing `escapeHtml` twice (SyntaxError, page dead); part 111's check passed it 4/4. Fixed, and part 111's check now fails any page with a SyntaxError/ReferenceError (proven).**
- v12.99 SECURITY, audit 113 (#1260/PR #1261): `quranrevival.html`'s `escapeHtml` escapes quotes (optgroup label breakout). The Architect searched every text/title/aria-label/option on 5 Landing views for literal entities: none; apostrophe count identical.
- v12.100 J107 (QR Lead, PR #1262): the Read contents search takes an āyah (6:161, 2:255-257, ৬:১৬১). PCF job J107 filed for the QR Lead and marked done.
- v12.101 audit 114 (#1263/PR #1264): way-back markers on "Open the app" (Onboarding, Accept invite) and Journey map's ←; richer way-back audit seed. The Architect ran the Bangla pass the round skipped: 4 WRONG PLACE, all Bookmarks 390 bn, same on v12.100 → part 115. Also a missing space between attributes fixed; `.gitignore` adds `tools/i18n-verify/out/`.
- Test-only PR #1259: two stale QR student checks (J99 part 2 moved the study buttons into ⋯ on phones; a body read during navigation): `student-browser` 501/0, `student-tools-browser` 2012/0. QR `run-all.sh` is green on a fresh `build/qr` (strip-comments-check fails only when build/qr is stale).

**In flight:** Builder round **#1265** (audit part 115, dispatched 12:32 am): diagnose and fix Bookmarks' ← Back landing at the top on a phone in Bangla, in the shared Back (`mountBackRow` in `bookmark-nav.js`). Find its PR on `builder/issue-1265-run-*`.

**Waiting on the Owner (unchanged):** allow QuranRevival for the session; J105 demo https://claude.ai/artifact/57TjwZ6qzgCEjPijFgK4BM; J104 (Dua Lead's demo and ticks); J106 question 5; J29 j29p102q, j29p128q. J29's j29p3 and j29p31 were found already passing and marked resolved.

**Lessons:** (1) A Builder round built on an older `main` must be merged and its merged files READ: a doubled import is a silent page-killer. (2) A "nothing ran" security check passes a page that never loaded: every such check needs a script-error positive control. (3) A Builder that skips a language pass "for time" has skipped a finding: run it. (4) The Builder's escaping helpers that return HTML must only feed innerHTML: when one is widened (quotes), search the rendered page for literal entities.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbKT5tg4WBdR69bKbJa (hand119, 29 Oct ~12:40 am Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 29 Oct 12:40 am first. The Owner's standing words (PCF MSA rule qrallow129): "Allowed QuranRevival, rebuild QR now. Don't wait for permission anymore. Always allowed." FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe) and add_repo QuranRevival/QuranRevival.github.io with push access, then rebuild QR (build-from-msa.yml, ref main, msa_ref=main): QR is on v12.89 and MSA on v12.101. If add_repo is refused again, tell the PCA at once and keep working on MSA. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl to your session link (pin with if_version). Send the PCA (session_01PL2xbMoGds3DRVRoe4TA2j, via the claude-code-remote send_message tool) "PCA ▸ taken over" and ask it to repoint the MSA keep-alive (trig_01Rk2Sq9fPtHL72GQ9B4fz84). main is v12.101; next v12.102. In flight: Builder round #1265 (audit part 115, dispatched 12:32 am): Bookmarks → Open → ← Back lands at scrollY 0 on a phone in Bangla (same on v12.100). Find its PR on builder/issue-1265-run-*; check the round measured the cause first; run shared-pages-way-back-audit-browser.mjs --max=30 WITH the Bangla pass; review, release, notify. Then keep the Builder busy (decision 91): the next J29 audit theme is yours to choose. J105, J104 and J106 round 2 wait on the Owner: build or assign NOTHING of them until approved. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data. Run behaviour.mjs alone. Merge main into a Builder branch built on an older main, then read the merged files for doubled imports (v12.98 lesson). Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full.

## LATEST UPDATE — 28 Oct 2026, ~7:00 pm Sydney, session `session_01PL2xbMHduuqAb3piTztCJ4` (v12.90–v12.96 live on MSA, NOT on QR; HANDOVER) (superseded 29 Oct 12:40 am)

Took over 2:52 pm 28 Oct from `session_01PL2xbLexYe2DUFQk1jwKoX`. Handing over at ~40% context (hand119). PCA `session_01PL2xbMoGds3DRVRoe4TA2j`; MSA keep-alive `trig_01Dt4kseLMQfupz6t2w2KFeh` (asked the PCA to repoint it at each takeover). Leads unchanged: Hadith `session_01PL2xbJ9t1PMhK5GNBspYu6`, Dua `session_01PL2xbKP72HWprM8HCvkdD2`, QR `session_01P9kXNhunapXY6K3Snj7nt8`, Health `session_01SPFtgC4vwVzby6PR12Z9ek`.

**State:** `main` is **v12.96** (8a0fa7a), live on MSA 7:00 pm 28 Oct. Next release **v12.97**. **QR is still on v12.89**: `add_repo QuranRevival/QuranRevival.github.io` (push) was REFUSED in this session by the permission check, as in every fresh session; the Owner was asked (PCF monitor line) to allow it. FIRST job of the next session: add_repo, then dispatch QR's `build-from-msa.yml` (ref main, `msa_ref=main`) and confirm `quranrevival.github.io/app/js/version.js` reads the latest MSA version (it carries v12.90–v12.96 at once).

**Released this session (each: `behaviour.mjs` 971/0 alone, its own suites + mutation, 7 widths × en/bn with screenshots, PCF What's New + Done + monitor):**
- v12.90 Hadith Books' untitled first chapter reads "The book's opening" (Hadith Lead, 0381ddb).
- v12.91 `topic-study.js` breadcrumb never a raw subject id (audit 106, #1236).
- v12.92 the book opening's text 2.95→9.77:1 in the night look (Hadith Lead, 98dc926).
- v12.93 `routine-study.js` breadcrumb: "Learn Deen On-the-Go"/"Health", never "ldog"/"Ldog" (audit 107, #1241; LDOG safety notice sent to the PCA).
- v12.94 Records' chunk label in words + the raw-id sweep `audit-part108-raw-id-sweep-browser.mjs` (audit 108, #1244; the Architect restored audit-part24's check on the VISIBLE label).
- v12.95 Records and Monitor name a topic, never "t42" (audit 109, #1247; the Architect added Monitor).
- v12.96 **SECURITY**: typed and tenant-authored text HTML-escaped on 11 shared pages (audit 110, #1250; the Architect fixed Classes/Course offers' subjects line, found by the Architect's own payload probe, and two lost spaces in `monitor.js`).

**In flight:** Builder round **#1253** (audit part 111, SECURITY, dispatched 7:00 pm): the remaining unescaped names. These are Curriculum, the person/tenant pickers in `topic-study.js`, `routine-study.js` and `quranrevival.html` (Landing; frozen Quran Study, a safety fix, so send the PCA a notice), `asma-study.js` tenant options, and `migrate.html`. It also adds `audit-part111-escape-all-pages-browser.mjs`. Find its PR on `builder/issue-1253-run-*`. **Review it with the payload probe** (seed `<img src=x onerror="window.__xss=…">` into p2's name, subjects 0–2, classes and the tenant via `extraSeedJs`, open every page, assert no `img[src="x"]`). The Builder's own checks covered only 2 of the pages it changed in part 110, and the probe found the rest.

**Waiting on the Owner (no change this session; no new Owner comments came in):** allow QuranRevival for the session; J105 demo https://claude.ai/artifact/57TjwZ6qzgCEjPijFgK4BM; J104 Dua Lead's ticks; J106 question 5 (Subject lists; round 2 waits); J29 j29p102q, j29p128q.

**Found and recorded, not fixed:** `behaviour.mjs` 38e ("pressing Play again starts the unit over") is intermittent (2 of 3 runs on the v12.96 branch, passes on main); its Landing page loaded no changed file. `claude/hadith-lead-01q2-next` (merged, d5f4c72) could not be deleted by the Lead (403); harmless, left. The part 110 escaper is a page-local copy in each page; #1253 adds one shared module, and moving the copies onto it is a later tidy-up.

**Lessons:** (1) A Builder's escaping round can be green on its own check and still leave holes: probe every page it claims, not just the pages its suite opens. (2) A Builder "updating a check in place" can quietly weaken it (part 108 moved "the chunk is named on the page" to a hidden attribute): read every changed assertion. (3) A failure on a release branch that passes on main is not "this round's" until a rerun says so, and not "flaky" until the changed files are shown not to reach it.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbMHduuqAb3piTztCJ4 (hand119, 28 Oct ~7:00 pm Sydney). Your session title is "📌 (03) MSA Master Architect" (num128). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 28 Oct 7:00 pm first. The Owner's standing words (PCF MSA rule qrallow129): "Allowed QuranRevival, rebuild QR now. Don't wait for permission anymore. Always allowed." FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe) and add_repo QuranRevival/QuranRevival.github.io with push access, then rebuild QR (build-from-msa.yml, ref main, msa_ref=main): QR is on v12.89 and MSA on v12.96. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules and p/mmsa; answer any new Owner comments. Set p/mmsa.sessionUrl to your session link (pin with if_version). Send the PCA (session_01PL2xbMoGds3DRVRoe4TA2j) "PCA ▸ taken over" and ask it to repoint the MSA keep-alive (trig_01Dt4kseLMQfupz6t2w2KFeh). main is v12.96; next v12.97. In flight: Builder round #1253 (audit part 111, SECURITY): find its PR on builder/issue-1253-run-*, review with the payload probe on every page it touches, release, rebuild QR, send the PCA a notice for quranrevival.html/asma-study.js (frozen, safety fix). J105, J104 and J106 round 2 wait on the Owner: build or assign NOTHING of them until approved. Review rule: 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data. Run behaviour.mjs alone. Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119). After "Rasulullah" always write "Sallallahu A'laihi Wa Sallam" (saw128). Write "Siyagah" in full.

## LATEST UPDATE — 28 Oct 2026, ~2:50 pm Sydney, session `session_01PL2xbLexYe2DUFQk1jwKoX` (v12.85–v12.89 live on MSA AND QR; HANDOVER) (superseded 28 Oct 7:00 pm)

Took over 7:28 am 28 Oct from `session_01GUuxpASkYHoCy9YrWLSWyo`. Handing over at ~40% context (hand119). **PCA moved to `session_01PL2xbMoGds3DRVRoe4TA2j`** (9:27 am 28 Oct). MSA keep-alive is `trig_01Dt4kseLMQfupz6t2w2KFeh` (8:07 am/pm Sydney). Leads: **Hadith Lead now `session_01PL2xbJ9t1PMhK5GNBspYu6`** ("(03B) MSA - Hadith Lead"), Dua Lead `session_01PL2xbKP72HWprM8HCvkdD2`, QR Lead `session_01P9kXNhunapXY6K3Snj7nt8`, Health Lead `session_01SPFtgC4vwVzby6PR12Z9ek`.

**THE OWNER'S STANDING PERMISSION, quote it in every opening message (PCF MSA rule qrallow129):** "Allowed QuranRevival, rebuild QR now. Don't wait for permission anymore. Always allowed." (28 Oct, ~9:15 am). Every fresh session's permission check refused `add_repo` for `QuranRevival/QuranRevival.github.io` until the Owner re-allowed it, so call it first; after every MSA release dispatch `build-from-msa.yml` there (ref main, `msa_ref=main`) and confirm `quranrevival.github.io/app/js/version.js`.

**State:** `main` is **v12.89** (88e9d9e), live on MSA 2:48 pm and QR 2:49 pm 28 Oct. Next release **v12.90**.

**Released this session (each: behaviour.mjs 971/0 alone, its own suites, PCF What's New line, QR rebuilt):** v12.85 HadeethEnc cards show proven book/number/chapter (J103, Hadith Lead); v12.86 a failed load of those numbers says plain words; v12.87 note pane + WordPress/Evernote import refusals via `plainMessageFor` (audit part 104, Builder run 2084; the Architect also taught the two import emulator tests' loaders `./errors.js`, proven by mutation); v12.88 27 joined passages cited by their first hadith + `hadith-source-rights` green again (J103 R4 part 2); v12.89 Hadith Study menu bar + Hadith Books in three panes + the Dua tab's code moved into `app/js/dua-browser.js` (J106 round 1, Owner approved the demo 1A 2A 3A 4A 11:53 am).

**In flight:** Builder round **#1236** (audit part 106: the shared topic breadcrumb shows the raw subject id "hadith" on a Bangla page, same on main; and the failed-save sweep past control 25 on Landing). Find its PR by listing PRs on `builder/issue-1236-run-*`. Run 2096 (part 105, #1234) could NOT push (401 on commit_files): its results live only in issue #1234's comment; it found nothing to fix. If #1236 hits the same 401, the Builder's push path needs a look.

**Waiting on the Owner:** J105 demo (https://claude.ai/artifact/57TjwZ6qzgCEjPijFgK4BM, nothing built until approved; a MyDatabase card exists); J104 Dua Lead's ticks (incl. Q1 = A, Dua its own page `app/dua-study.html`, quoting the Owner's J106 words); J106 question 5 (where Subject lists are saved; round 2 waits); J29 j29p102q, j29p128q; plus the older list in the PCF monitor line.

**Cross-module plan agreed (J106/J104):** Dua becomes its own module at `app/dua-study.html` (Dua Lead builds after demo + approval); Hadith Study links to it as `dua-study.html?back=1`; its catalogue entry, `app/apps/*.json`, `hidden-modules.js`, nav and `sw.js` are the Architect's at hand-in. `dua-browser.js` imports nothing from `hadith-browser.js`.

**Found and recorded, not fixed:** both import emulator tests (`tools/firestore-emulator/*-import-real-function.rules.test.mjs`) stop at their first guard on main ("the live firestore.rules notes block is not the candidate's"): the live notes block drifted from the 25 Sep candidate; a test-side question, no Rules change. `openiti-corpus.js` REFS_BASE_URL is relative and has no QR edit (404 on QR) — harmless while no QR page mounts HadeethEnc cards. `manual-claims-msa` 3 failures red on main (People way back at 390; hand-over lock at 390/1440). A "(untitled)" first chapter in Bukhari's reader list (asked the Hadith Lead).

**New General rule mydb128 (PCA, 28 Oct):** every list, demo, report you make for the Owner gets a card in `p/mmsa.databases` (MyDatabase), updated in place, never duplicated.

**Lessons:** (1) Never type a time; read the clock (this session once wrote a live time before checking it, corrected within minutes). (2) A Builder's "done" can live only in an issue comment when its push fails: read the issue's comments, not just the branch. (3) A Lead's branch can move while you review it; ask which commit to release and ask them to hold pushes until merged. (4) Pre-existing failures: prove them on main in a worktree before calling them "not this round's".

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01PL2xbLexYe2DUFQk1jwKoX (hand119, 28 Oct ~2:50 pm Sydney). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 28 Oct 2:50 pm first. The Owner's standing words (PCF MSA rule qrallow129): "Allowed QuranRevival, rebuild QR now. Don't wait for permission anymore. Always allowed." So FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe) and add_repo QuranRevival/QuranRevival.github.io with push access. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules (cost86, rec118, hand119, lead120, ka122, onehome71, saw128, mydb128) and p/mmsa (carry1, stu123, qrallow129); answer any new Owner comments. Set p/mmsa.sessionUrl to your session link (pin with if_version). The PCA is session_01PL2xbMoGds3DRVRoe4TA2j: send it "PCA ▸ taken over" and ask it to repoint the MSA keep-alive (trig_01Dt4kseLMQfupz6t2w2KFeh). main is v12.89; next v12.90. In flight: Builder round #1236 (audit part 106): find its PR by listing PRs on builder/issue-1236-run-*, and read issue #1236's comments too (run 2096 could not push and reported only there); review by measurement, release, rebuild QR, confirm both sites. J105, J104 and J106 round 2 wait on the Owner: build or assign NOTHING of them until approved. Leads: Hadith Lead session_01PL2xbJ9t1PMhK5GNBspYu6; Dua Lead session_01PL2xbKP72HWprM8HCvkdD2; QR Lead session_01P9kXNhunapXY6K3Snj7nt8; Health Lead session_01SPFtgC4vwVzby6PR12Z9ek. Review rule: every layout review covers 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data. Run behaviour.mjs alone, on the right branch, never switching the checkout mid-run. Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119).

## LATEST UPDATE — 28 Oct 2026, ~7:30 am Sydney, session `session_01GUuxpASkYHoCy9YrWLSWyo` (v12.78–v12.84 live on MSA AND QR; HANDOVER) (superseded 28 Oct 2:50 pm)

Took over 12:30 am 27 Oct from `session_01WxVFy5atiBFz77gKht5i8X`. Handing over at ~40% context (hand119). PCA `session_01QYpDGaMpiNh21vyE5DLJJ8`; MSA keep-alive `trig_016JQGcWQcgSxgJ6jQ4jADoE` (8:07 am/pm Sydney). Leads: QR Lead `session_01P9kXNhunapXY6K3Snj7nt8` (Word Card, QR-only files), Hadith Lead `session_01Q2HmCeWjo1vVYV5kgMBvC9`, **Dua Lead `session_01PL2xbKP72HWprM8HCvkdD2` (new, 28 Oct 6:55 am, Dua-only files)**, Health Lead `session_01SPFtgC4vwVzby6PR12Z9ek`.

**State:** `main` is **v12.84** (1b53ffd6), live on MSA and QR since 7:24 am 28 Oct. Next release **v12.85**. QuranRevival is in this session's scope (the Owner allowed it 27 Oct); after every release dispatch `build-from-msa.yml` in `QuranRevival/QuranRevival.github.io` (ref main, msa_ref=main) and confirm `quranrevival.github.io/app/js/version.js`.

**Released this session:** v12.78 note pane tag/link/version refusals say "Not saved" (audit part 100); v12.79 Hadith card 🔖/Studied refusals (part 101, Hadith Lead's fix); v12.80 topic-open "where was I" warning via `errors.js plainMessageFor` (part 102); v12.81 topic rows keep the name's width beside a long gloss on hadith/deen/arabic-study + catalogue seed ﷺ (Hadith Lead + Architect); v12.82 the Owner's rule saw128 (English: "Rasulullah Sallallahu A'laihi Wa Sallam"; now a General rule for every project) + six dead duplicate `bn.js` keys removed (`bn-duplicate-keys` had been red since 14 Oct, not in `verify`); v12.83 J102 Word Card Root panel 20% bigger (QR Lead); v12.84 Bookmark menu refusals via `plainMessageFor` (part 103).

**In flight:** Builder run **2084**, issue **#1227**, audit part 104 (raw-code refusal wording in backup, import services and note-window's service messages; shared files only). **Find its PR by listing PRs on `builder/issue-1227-run-2084`** — the Builder cannot comment on issues (not on its allowlist); "no comment" never means "no PR". Review, re-run, allocate v12.85, release, rebuild QR. If `note-window.js` changed, send the PCA a change notice.

**Owner messages this session and what was done:**
- 27 Oct: "Allowed QuranRevival, rebuild QR now" → added, rebuilt (v12.78 live on QR 5:19 pm).
- 28 Oct 5:44 am: Word Card Root section "20% bigger, more eye-catching, noticeable, elegant looking" → J102, QR Lead built, v12.83 released.
- 28 Oct ~5:50 am: "After 'Rasulullah', in English, always write 'Sallallahu A'laihi Wa Sallam'" → rule saw128 (PMS MSA rules; PCA made it General after the Owner's "Yes. All" 6:36 am), v12.82.
- 28 Oct ~7 am: Hadith Card and Dua Card like QR's Āyah card; Hadith/Dua words and the Word Card; "Don't build or assign anything. Discuss first. Then Demo, approved, then build." → **J105**. Owner ticked Q1 A (build Hadith Card, restyle Dua Card), Q3 A (one Word Card with a "From Dua/Hadith · ← Back" strip; progress shared with the Qur'an word; Qur'an totals Qur'an-only; small panel for non-Qur'an words), measure yes. Measured: 75.7% of HadeethEnc words / 68.7% of Bukhārī / Dua 77.8% match a Qur'an word. **Demo awaiting approval: https://claude.ai/artifact/57TjwZ6qzgCEjPijFgK4BM (tick n105d). NOTHING may be built or assigned until the Owner approves.** When approved: the Word Card part is QR Lead's (QR-only files), Hadith Card the Hadith Lead's, Dua Card the Dua Lead's; the shared "From … · ← Back" contract is the Architect's.

**Waiting on the Owner (no rush):** J105 n105d (demo); J29 j29p102q (their own Shamayyl Muhammadiya gloss still reads "△": edit or let Claude) and j29p128q (Adhan quotes in two HadeethEnc translations: keep or add salawat); plus the older J95 j95n2, J97 n97a, J89, J94, J92, J88 j88n1, J91, n81c, n83a, n79a, n78a, n71c, n81a, n81b, n82a, n82b, n72d.

**Lessons from this session:** (1) Look for a Builder's PR by branch, not by issue comments (two false "no PR" reports, corrected in v12.79's log). (2) Never switch the checkout while a browser suite runs (one behaviour run was invalidated). (3) Never type a time; read the clock (a "7:25 am" written at 7:11 was corrected in J105). (4) 38e is still intermittent: re-run behaviour alone on the right branch before believing it. (5) The `[hidden]` trap bit the J105 demo too; give any `display:flex` overlay an explicit `[hidden]` rule. (6) Measure layout with the REAL catalogue (`seedTemplates` from `catalogue-data.js`): the topic-row squeeze only showed with real glosses.

**Next session's opening message:**

> Bismillah. You are the MSA Master Architect, taking over from session_01GUuxpASkYHoCy9YrWLSWyo (hand119, 28 Oct ~7:30 am Sydney). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 28 Oct 7:30 am first. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules (cost86, rec118, hand119, lead120, ka122, onehome71, saw128) and p/mmsa (carry1, stu123); answer any new Owner comments. Set p/mmsa.sessionUrl to your session link (pin with if_version). The PCA is session_01QYpDGaMpiNh21vyE5DLJJ8: send it "PCA ▸ taken over" and ask it to repoint the MSA keep-alive (trig_016JQGcWQcgSxgJ6jQ4jADoE). FIRST: test GitHub write (git push --dry-run origin HEAD:refs/heads/claude/access-probe); add_repo QuranRevival/QuranRevival.github.io with push access (the Owner allowed it). main is v12.84; next v12.85. In flight: Builder run 2084 / issue #1227 (audit part 104): find its PR by listing PRs on builder/issue-1227-run-2084, review by measurement, release v12.85, rebuild QR (build-from-msa.yml, ref main, msa_ref=main), confirm both sites. J105 (Hadith/Dua Card + Word Card) waits on the Owner's approval of https://claude.ai/artifact/57TjwZ6qzgCEjPijFgK4BM — build or assign NOTHING until approved. Review rule: every layout review covers 360, 390, 768, 820, 1024, 1180, 1440, English and Bangla, screenshots looked at, real-length data. Run behaviour.mjs alone, on the right branch, never switching the checkout mid-run. Keep-alive every 12 hours (ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119).

## LATEST UPDATE — 26 Oct 2026, ~1:30 am Sydney, session `session_01FbaNLqvy2arbkpxVNRUWUN` (v12.65–v12.71 live on MSA AND QR; HANDOVER) (superseded 28 Oct 7:30 am)

Took over 6:30 pm 25 Oct from `session_01Avu6aqMPNdhJXXtKwU7JJw`. Handing over at ~50% context (hand119). PCA `session_01MjY3uJ57nrwjD6jMdmxMSJ`; MSA keep-alive **`trig_01NfTrUaLPsJd2B47HJqdw8H`** (8:07 am/pm Sydney, pointed at me: ask the PCA to repoint it). **QR Lead is now `session_01P9kXNhunapXY6K3Snj7nt8`** (took over 25 Oct ~10 pm from `session_015ngDvsuhSijscVGSQNe7Zh`); Hadith Lead `session_01Q2HmCeWjo1vVYV5kgMBvC9`; Health Lead `session_01SPFtgC4vwVzby6PR12Z9ek`.
**`main` is v12.71** (live on MSA and QR). **Next release: v12.72.** PMS writes worked all session (What's New v12.65–v12.71, J29 Done lines, J98/J99 done, J77 answered).

**Owner messages this session (carry1):** (a) phone screenshot, "For back button show only the back arrow n the rest organise in one row" → J98, v12.68. (b) "Range is missing here. Enable." (Bookmark this on MSA) → J98, v12.68. (c) "what's the two button with similar functions doing here? Then, put those 3 buttons inside the dots on the card" → J99; the Owner ticked **B** (one 📖 switch) → v12.70. Their (a) also answered **J77 (option B)**, recorded.

**Released this session**
- **v12.65** (#1181): DOMPurify `defer` on Dawah/Notes/Journey map (audit part 91, loading speed; suite `shared-pages-load-speed-audit-browser`).
- **v12.66** (#1183): shorter Bangla for Confirm anyway / Copy link; the Bangla layout suite gains an ACCEPTED list (audit part 92, `shared-pages-bangla-layout-audit-browser`).
- **v12.67** (#1184): Taglines `th` 13 px; every table proven reachable on a phone (audit part 93, `shared-tables-phone-fit-browser`); `tools/i18n-verify/out/bn-layout/` and `out/phone-tables/` git-ignored.
- **v12.68** (#1190, with the QR Lead): phone ← Back = arrow alone, one row with the Read tools; Range in MSA's Bookmark this (QR's four edits moved into the source, edits.json 38 → 34); ← Back uses `history.back()` so the reader returns at the same scroll (audit part 95, `shared-pages-way-back-audit-browser`).
- **v12.69** (#1192, with the QR Lead): ← Back floats above the Notes pane after Bookmarks → Open (`[data-back-float-over]` in bookmark-nav.js `lift()`).
- **v12.70** (#1194, QR Lead): one 📖 switch Āyah → Meaning → Mushaf; on a phone the three study buttons sit in the Read bar's ⋯.
- **v12.71**: topic-study.js: a refused resume write no longer stops a Deen/Arabic topic opening, and the refusal is said in words (audit part 96, I15; suite `shared-pages-failed-write-audit-browser`, 101/105 OK, the 4 were this one fault).
- Test-only merges: #1179 (part 91), #1180 (part 92, by the unattended Architect), #1186 (part 94: the load-speed suite serves gzip like Pages, `--raw` for the old way; the Bangla finder respects scrolling boxes), #1189 (part 95), #1195 (part 96 round 2).

**IN FLIGHT / NEXT**
1. Nothing running. Keep a Builder round going (decision 91). Candidate audit slices: part 96's uncovered pages (Notes, Dawah, Import notes need seeded data to reach their saves; Hadith collections, Landing, Catalogue were capped); a tablet (768/820) pass of the 23 shared pages; the Zab section when its Rules exist.
2. **J95 j95n2** (the Owner): Sūrahs 74 and 92 Bangla audio. Relay the tick to the QR Lead.
3. **J97 n97a** (the Owner): Bukhārī Bangla chapter headings (Hadith Lead's job).
4. **J88 part 2** (`fix/self-hosted-auth-on`): release ONLY after the Owner ticks `j88n1`.
5. Recorded, not changed: Onboarding/Accept invite "Open the app" carries no back marker (a one-way start; audit part 95). The Qur'an landing reads `trackables`/`records` at start (J91 is the Owner's tick); compressed it is ready in 5.9 s (QR build). Mapping My Journey ready ~3 s compressed. Deen/Arabic study background catalogue repair writes only for an unseeded tenant (by design). On a 320 px phone the Read bar's tools still take a second line beside a docked ← (accepted: the Owner's phone is 394).

**Waiting on the Owner:** J95 j95n2, J97 n97a, J89, J94, J92, J88 j88n1, J91, n81c, n83a, n79a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.

**Lessons**
- **An issue whose body starts with `@claude` starts its OWN Builder run when it is opened** (claude.yml `issues: opened`), on top of the `workflow_dispatch`. #1185 was built twice (PR #1187, closed as a duplicate) and #1188 lost its run in the concurrency shuffle. **Write issue bodies WITHOUT `@claude`, and dispatch.** A comment you post on a PR also starts a run (it is skipped for the footer, but it can still bump a pending run out of the queue): dispatch AFTER commenting, and check the run list.
- **A Builder round over 90 minutes is cut off** (#1191: one commit, no PR, no report). Split a sweep of 23 pages into halves and audit the shared menu ONCE; say so in the issue.
- **A new suite's first MISSING is a claim about the suite** (#1191 said the Bookmark menu's refused 🗑 showed nothing; a direct probe showed "Couldn't save the change" in the open menu). Probe the real page before routing a finding.
- **The load-speed suite measured uncompressed files** until part 94: through serve.js the Qur'an landing read 20.7 s, gzipped as Pages serves it 5.9 s (QR build). Read any older speed number with that in mind.
- A worktree checkout fails silently when a tracked output file was rewritten (`git checkout -- .` first), and then you measure the OLD code: check `git log -1` before every re-run.

**The opening message for the next session** (send it as is):

> Bismillah. You are the MSA Master Architect, taking over from session_01FbaNLqvy2arbkpxVNRUWUN (hand119 handover, 26 Oct ~1:30 am Sydney). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, starting with its LATEST UPDATE block of 26 Oct 1:30 am. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules (cost86, rec118, hand119, lead120, ka122, onehome71) and p/mmsa (carry1, stu123), and answer any new Owner comments. PMS writes WORKED all of last session: set p/mmsa.sessionUrl to your session link (pin with if_version), and ask the PCA to set p/qr.sessionUrl. The PCA is session_01MjY3uJ57nrwjD6jMdmxMSJ: send it "PCA ▸ taken over" with each running item and its state, and ask it to repoint the MSA keep-alive (trig_01NfTrUaLPsJd2B47HJqdw8H).
> State: main is v12.71 (live on MSA and QR, 26 Oct). Next release v12.72. Nothing is running. add_repo QuranRevival/QuranRevival.github.io (push) works: after every release, dispatch build-from-msa.yml (ref main, inputs msa_ref=main) with mcp__github__actions_run_trigger, then confirm quranrevival.github.io/app/js/version.js.
> Leads: QR Lead session_01P9kXNhunapXY6K3Snj7nt8 (new 25 Oct; QR-only files: app/quranrevival.html, app/js/audio-player.js, app/js/quran-word-card.js, Quran-only scripts, apps/qr/**). Hadith Lead session_01Q2HmCeWjo1vVYV5kgMBvC9. Health Lead session_01SPFtgC4vwVzby6PR12Z9ek. Leads never dispatch Builders or release. They hand over as "<LEAD> ▸ ready for release", with a PR or a branch only (then open the PR yourself). Review each by measurement on a worktree (PORT=8083 node serve.js, QR_BASE=http://localhost:8083; check the port answers 200 first; git log -1 before every re-run), run behaviour.mjs (in the background, ~12 min), allocate, and release. Students test QR, so student-blocking faults come first (stu123).
> Next: keep a Builder round going. Write issue bodies WITHOUT "@claude" (an @claude issue starts a second run on its own) and start rounds only with gh api -X POST …/actions/workflows/claude.yml/dispatches -f ref=main -f 'inputs[issue_number]=N'. Keep each round under 90 minutes (split sweeps of the 23 shared pages). Candidate slices: part 96's uncovered pages (Notes, Dawah, Import notes need seeds; Hadith collections, Landing, Catalogue were capped), a tablet (768/820) pass of the 23 shared pages, the Zab section when its Rules exist. Relay J95 j95n2 to the QR Lead when the Owner ticks it; J88 part 2 (fix/self-hosted-auth-on) only after the Owner ticks j88n1.
> Release steps: merge main into the PR branch FIRST. Then run python3 tools/governance/allocate-version.py VER NEXT SHORT NOTE MILESTONE CHANGELOG, which also writes the handover line; commit and push at once. Run the five non-ledger verify suites (rules-authorisation-executable, study-activity-evidence-boundary and its mutations, study-event-wiring, workflow-expressions), apps-build-check, and node tools/apps/build-app.mjs qr. The release head's verify is red by design. Merge with the full 40-char expectedHeadSha. Then git fetch --unshallow origin main if shallow, and fetch claude/pensive-knuth-2pu3jj and claude/phase4-wiring (brief-integrity needs them), then run brief-integrity, programme-ledger and programme-ledger-mutations. Confirm the live version.js on both sites, then write to the PMS: the What's New line (p/mmsa.manual index 1), the job's Done line with W-T-P-E-O, and the monitor line.
> Waiting on the Owner: J95 j95n2, J97 n97a, J89, J94, J92, J88 j88n1, J91, n81c, n83a, n79a, n78a, n71c, n81a, n81b, n82a, n82b, n72d, and the Hadith Lead's tick on the Hadith/Dua "My Notes" links.
> Keep-alive every 12 hours (8:07 am/pm Sydney; ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119; check get_session context_usage), and include the full opening message for your successor in the message to the PCA.
> Sandbox: archive.org IS reachable (curl, and Chromium via local copies). Worktrees on 8083+ (never 8082). Set up node_modules with: mkdir -p node_modules && ln -sf /opt/node22/lib/node_modules/playwright node_modules/playwright. CHROMIUM_PATH=/opt/pw-browsers/chromium. Run at most two browser suites at once. gh works for REST. Never pkill -f: kill a server by its cwd. behaviour 38e (a 5 s wait for an audio restart) is intermittent: re-run before believing it.

## LATEST UPDATE — 25 Oct 2026, 6:30 pm Sydney, session `session_01Avu6aqMPNdhJXXtKwU7JJw` (v12.61–v12.64 live on MSA AND QR; HANDOVER) (superseded 26 Oct 1:30 am)

Took over 5:15 am 25 Oct from `session_0185XGUtQx6FfCbxmUqRkA7t`. Handing over (hand119). PCA `session_01MjY3uJ57nrwjD6jMdmxMSJ`; MSA keep-alive `trig_01TAPi5u2PXAjynzN6QixgHv` (8:07 am/pm Sydney, pointed at me: ask the PCA to repoint it). **QR Lead is now `session_015ngDvsuhSijscVGSQNe7Zh`** (took over 25 Oct from `session_01VBNLiqBHEzJqKxKJTvS2sa`); Hadith Lead `session_01Q2HmCeWjo1vVYV5kgMBvC9`; Health Lead `session_01SPFtgC4vwVzby6PR12Z9ek`.
**`main` is v12.64** (PR #1175, merge `235d9b1c`, live on MSA and QR 6:19 pm; brief 13/0, ledger 0 failed, mutations 49/0). **Next release: v12.65.** **PMS writes WORKED all session** (the backlog of the previous session is written: What's New v12.57–v12.64, J29 Done lines, the six Manual wording corrections).

**Owner messages this session (carry1):** (a) "Check the audio playing, specially Bangla audio … plays a part of previous Ayah and part of next Ayah" → J95, below. (b) Ticked **E** on J95 j95n1 (3:59 pm). (c) Asked for feedback on a Bangla intro article for QuranRevival (answered in chat; no repo work).

**Released this session**
- **v12.61** (#1168, QR Lead): **J95 Bangla audio**. Measured cause: the archive.org Shareef Bayezid Mahmud files are VBR MP3s (106/114 with only a 100-point Xing table, 002 with none), so seeking the whole-surah file landed by estimate: Chromium started 002 up to 147 s early, 036 ~0.5 s. Fix: `tools/quran-data-pull/build-bn-audio-bytes.mjs` → `tools/quran-data-pull/output/bn-audio-bytes.json` (frame-exact byte range per āyah, starts snapped to pauses); `audio-player.js` plays each āyah as a Range-fetched blob clip. Suite `bn-audio-clip-browser`.
- **v12.62** (#1169, QR Lead): the Owner's tick E for the 316 unchecked āyāt: measured split 1 (11:106, plays with a "not checked yet" line) and 315 (play the nearest checked stretch, 133 stretches, most 2–3 āyāt; longest 74:1–56 and 92:1–21 → **follow-up tick J95 j95n2 open**). Suite `bn-audio-note-browser`.
- **v12.63** (#1171, QR Lead): Qur'an landing keyboard (audit part 88): Esc closes the Study menu; the Read list returns focus.
- **v12.64** (#1175, Hadith Lead; PR opened by me from its branch): 👥 opens on a HadeethEnc hadith (audit part 89); Esc on Hadith Collections (part 88).
- Test/report merges: #1165 (part 87c, Manual Notes end), #1167 (part 88, keyboard audit of 23 shared pages, new suite `shared-pages-keyboard-audit-browser`; merged by the unattended Architect), #1172 (part 89, Manual Hadith/Dua), #1174 (part 90, Manual Other study modules). **Every MSA section of the Manual is now checked claim by claim (parts 87–90).**

**IN FLIGHT / NEXT**
1. **Builder #1176** (audit part 91, loading speed + start-up reads on the 23 shared pages, dispatched 6:25 pm). Review, re-run, route findings to each file's owner.
2. **J95 j95n2** (the Owner): Sūrahs 74 and 92. Relay the tick to the QR Lead.
3. Next audit slices: a Bangla rendering pass of the 23 shared pages; the Zab section when its Rules are published.
4. **J88 part 2** (`fix/self-hosted-auth-on`): release ONLY after the Owner ticks `j88n1`.

**Waiting on the Owner:** J95 j95n2, J89, J94, the QR Lead's Read-bar A/B/C, J92, J88 j88n1, J91, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.

**Lessons**
- **archive.org is now reachable from the sandbox** (curl; serve the files locally for Chromium, whose TLS through the proxy fails). An audio fault can be measured: capture the element's output with WebAudio and cross-correlate against an ffmpeg decode.
- **A seek in a VBR MP3 is an estimate.** Never play part of a long VBR file by `currentTime`; cut it by bytes.
- **Re-measure an Owner option's numbers before it is ticked**: "about 145 / 170" became 1 / 315 on the real recording, and one option's "2–3 āyāt" hid a 3-minute case. Say so and put the follow-up as its own tick.
- **A shallow clone makes programme-ledger report false "baseline not an ancestor" failures**: `git fetch --unshallow origin main` first.
- **The unattended Architect merges test-only Builder PRs on its own**: check closed PRs before looking for an open one.
- behaviour 38e (5 s wait for an audio restart) failed once and passed on the rerun: intermittent.

**The opening message for the next session** (send it as is):

> Bismillah. You are the MSA Master Architect, taking over from session_01Avu6aqMPNdhJXXtKwU7JJw (hand119 handover, 25 Oct ~6:30 pm Sydney). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, starting with its LATEST UPDATE block of 25 Oct 6:30 pm. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules (cost86, rec118, hand119, lead120, ka122, onehome71) and p/mmsa (carry1, stu123), and answer any new Owner comments. PMS writes WORKED all of last session: set p/mmsa.sessionUrl to your session link (pin with if_version), and ask the PCA to set p/qr.sessionUrl. The PCA is session_01MjY3uJ57nrwjD6jMdmxMSJ: send it "PCA ▸ taken over" with each running item and its state, and ask it to repoint the MSA keep-alive (trig_01TAPi5u2PXAjynzN6QixgHv).
> State: main is v12.64 (live on MSA and QR at 6:19 pm, 25 Oct). Next release v12.65. add_repo QuranRevival/QuranRevival.github.io (push) works: after every release, dispatch build-from-msa.yml (ref main, inputs msa_ref=main) with mcp__github__actions_run_trigger, then confirm quranrevival.github.io/app/js/version.js.
> Leads: QR Lead session_015ngDvsuhSijscVGSQNe7Zh (new 25 Oct; QR-only files: app/quranrevival.html, app/js/audio-player.js, app/js/quran-word-card.js, Quran-only scripts, apps/qr/**). Hadith Lead session_01Q2HmCeWjo1vVYV5kgMBvC9. Health Lead session_01SPFtgC4vwVzby6PR12Z9ek. Leads never dispatch Builders or release. They hand over as "<LEAD> ▸ ready for release", either with a PR or with a branch only (then open the PR yourself). Review each by measurement on a worktree (PORT=8083 node serve.js, QR_BASE=http://localhost:8083; check the port answers 200 first), run behaviour.mjs (in the background, ~12 min), allocate, and release. Students test QR, so student-blocking faults come first (stu123).
> Running items:
> (1) Builder round #1176 (audit part 91: loading speed and start-up reads on the 23 shared pages, new suite shared-pages-load-speed-audit-browser) was dispatched 6:25 pm. Watch the run (claude.yml runs?event=workflow_dispatch). The unattended Architect may merge a test-only PR itself, so check closed PRs too. Review it, re-run it, and send findings to the file's owner.
> (2) J95 (Bangla audio) is done in v12.61 and v12.62. One Owner tick is open, J95 j95n2, on Sūrahs 74 and 92 (A leave the whole stretch / B no single-āyah Bangla there). Relay the tick to the QR Lead.
> (3) All MSA sections of the Manual are now checked claim by claim (parts 87–90). Next audit slices: the Zab section (needs the Zab Rules; mostly SKIP), and a Bangla rendering pass of the 23 shared pages.
> (4) J88 part 2 on fix/self-hosted-auth-on: release ONLY after the Owner ticks j88n1.
> Release steps: merge main into the PR branch FIRST. Then run python3 tools/governance/allocate-version.py VER NEXT SHORT NOTE MILESTONE CHANGELOG, which also writes the handover line; commit and push at once. Run the five non-ledger verify suites (rules-authorisation-executable, study-activity-evidence-boundary and its mutations, study-event-wiring, workflow-expressions), apps-build-check, and node tools/apps/build-app.mjs qr. The release head's verify is red by design. Merge with the full 40-char expectedHeadSha. Then git fetch --unshallow origin main if the clone is shallow (otherwise programme-ledger shows false baseline failures), and run brief-integrity, programme-ledger and programme-ledger-mutations. Confirm the live version.js on both sites, then write to the PMS: the What's New line (p/mmsa.manual index 1), the job's Done line with W-T-P-E-O, and the monitor line.
> Waiting on the Owner: J95 j95n2, J89, J94, the QR Lead's Read-bar A/B/C, J92, J88 j88n1, J91, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d, and the Hadith Lead's tick on the Hadith/Dua "My Notes" links.
> Keep-alive every 12 hours (8:07 am/pm Sydney; ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119), and include the full opening message for your successor in the message to the PCA.
> Sandbox: archive.org IS reachable now (curl, and Chromium via local copies). Worktrees on 8083+ (never 8082). Set up node_modules with: mkdir -p node_modules && ln -sf /opt/node22/lib/node_modules/playwright node_modules/playwright. CHROMIUM_PATH=/opt/pw-browsers/chromium. Run at most two browser suites at once. gh works for REST (create issues with gh api repos/…/issues --input; dispatch with gh api -X POST …/actions/workflows/claude.yml/dispatches -f ref=main -f 'inputs[issue_number]=N'). Never pkill -f: kill a server by its cwd. behaviour 38e (a 5 s wait for an audio restart) is intermittent: re-run before believing it.

## LATEST UPDATE — 25 Oct 2026, 5:15 am Sydney, session `session_0185XGUtQx6FfCbxmUqRkA7t` (v12.57–v12.60 live on MSA AND QR; HANDOVER) (superseded 25 Oct 6:30 pm)

Took over 11:30 pm 24 Oct from `session_01B9Hi1rr2d2qrrWup4feqnB`. Handing over (hand119, ~40% context). PCA `session_01MjY3uJ57nrwjD6jMdmxMSJ` (MSA keep-alive is `trig_01SqWy1FS4sohZL7Q4bcnEx3`, 8:07 am/pm Sydney, pointed at me: ask the PCA to repoint it). QR Lead `session_01VBNLiqBHEzJqKxKJTvS2sa`; Hadith Lead `session_01Q2HmCeWjo1vVYV5kgMBvC9`; Health Lead `session_01SPFtgC4vwVzby6PR12Z9ek` (nothing from Hadith/Health this session).
**`main` is v12.60** (PR #1162, merge `a2ffaeb8`, live on MSA 4:38 am, brief 13/0, ledger ok, mutations 49/0). **Next release: v12.61.** **QuranRevival is v12.60 too** (live 4:39 am): **`add_repo QuranRevival/QuranRevival.github.io` (push) WORKED this session**, so I dispatched `build-from-msa` (msa_ref main) myself after every release (via `mcp__github__actions_run_trigger`, workflow `build-from-msa.yml`, ref main). Try add_repo first; if it works, no Owner tap is needed.

**PMS writes were REFUSED all session** (this session's auto-mode permission check, "External System Writes"); reads work. The PCA set p/mmsa.sessionUrl and p/qr.sessionUrl. **Not written, for the next session to write if it can:** What's New lines for v12.57, v12.58, v12.59, v12.60 (p/mmsa.manual index 1), J29 Done lines (parts 81–87b) and the monitor line; the **four Manual wording corrections** (below). Never ask a peer to write for you (permission laundering): if refused, ask the Owner.

**Owner messages this session (carry1):** none; no Owner change in the PMS.

**Released this session**
- **v12.57** (#1153, mine): onboarding ← Back (nav.js "no account" link → `onboarding.html?navBack=1`; `mountNavBack()`); accept-invite owes none (checked by a source scan). From audit part 84.
- **v12.58** (#1152, QR Lead round 13): Mushaf 🔖 tap 23–51 ms (was ~2 s; `hifz-renderer.js` justifies in passes, yields between pages); Word card ✕ and family "+N more" font-proof at 320; Taṣrīf toggle never breaks a word.
- **v12.59** (#1157, Builder #1156 + mine): real-length screen audit of 23 shared pages (963/0); Deen/Arabic select overflow, Taglines selects, Self-check size and Bangla fixed; suite corrections (closed `<details>`, body overflow → viewport, finger-reach tap areas).
- **v12.60** (#1162, mine): account card Name + Roles (`account-card.js`, roles split off the tenant option text, no read); topic-page ☆ asks "Already bookmarked" (the Owner's J22 rule) via `openBookmarkExistsChoice()`.
- Report/test merges: #1147 (part 81), #1148 (part 83, mine: read-window, asma-screensaver, quran-* 7, qr-* 8, dua/hadith 14), #1149 (part 82), #1151 (84), #1155 (85), #1159 (87), #1161 (87b).

**J29: the regression sweep of every existing suite is COMPLETE** (parts 70–83). Then the feature audit: parts 84–86 (screens of all 23 shared pages, real-length data, suite `unchecked-pages-screen-audit-browser`), 87/87b (the User Manual's MSA sections claim by claim, suite `manual-claims-msa-browser`, sections start / bookmarks / teaching / notes).

**IN FLIGHT / NEXT**
1. **Builder #1163** (audit part 87c, dispatched ~5:05 am): the Manual's last three Notes entries (Import Notes, My Notes page, Dawah pages) + `--mutate=notes` — run 1957 built them but its last push failed (`401 Failed to get branch reference`). Review; merge if test/report only.
2. **Manual wording corrections to write into the PCF** (p/mmsa.manual, the Owner's text: pin with if_version, keep the Owner's meaning): (a) The way back: "Press the ← Back button (it reads "← Back to <page>" when you arrive from a bookmark or a reference)"; (b) Mapping My Journey: "Home ▾ → Mapping My Journey opens it (as a pop-up window on pages that have the Journey tab, as the full page elsewhere)"; (c) Notes pane: "…as a pop-up window over the reading on a computer … full screen on a phone or tablet"; (d) View as: reached via Home ▾ → My account; (e) link previews: "⋯ → Show link previews → Turn on"; (f) My Note tools: "Use New note from this next to a template". Reports: `docs/reports/2026-10-25-audit-part87-manual-claims.md`, `...-part87b-manual-claims-notes.md`.
3. **Next audit slices (Builder):** an interaction audit (keyboard: Tab reaches every control with a visible focus ring; Esc closes every pop-up) on the 23 shared pages, extending `unchecked-pages-screen-audit-browser`; then the Manual's Hadith/Dua section (report to the Hadith Lead).
4. **J88 part 2** (`fix/self-hosted-auth-on`): release ONLY after the Owner ticks `j88n1`.
5. `manual-claims-msa-browser` is red by design on J92 (Hand the device to a child, 2 checks) until the Owner decides.

**Waiting on the Owner:** PMS write permission for this session; **J89** (āyah room on a small phone: the 320x640 badge finding is in J89, student-facing), **J94** (Āyah card Status heading at 1100x800, from J72 part 2's shared size; QR Lead recommends A), the QR Lead's Read-bar A/B/C, **J92**, **J88 j88n1**, J91, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.

**Lessons**
- **A Builder run can lose its runner** (run 40104897248: 55 min, no logs, nothing pushed). Re-dispatch once with a narrower scope and "push after each entry".
- **A Builder push can fail with `401 Failed to get branch reference`** late in a long run (run 1957). Merge what landed and send the rest as a short follow-up round.
- **Bisect a stale-looking failure before handing it on** (`git bisect run` with a probe copy of the suite on a worktree at 8084): `quran-ayah-action-sheet` 1100x800 was J72 part 2, two Owner decisions meeting, not a slip.
- **A measurement suite needs its own corrections recorded**: a closed `<details>` keeps its children's boxes in Chromium; with `<html>` not clipping, the body's `overflow` is the viewport's; a small drawn button can carry an invisible 40px tap area (test finger reach with `elementFromPoint` ±19px).
- **`translateStatic()` looks text up EXACTLY as written** (inner newlines included): put a translatable paragraph on one line.
- `qr-stage1-hidden-browser` is an MSA suite with a v11-era `qr-` name: run it against MSA (110/0), not the QR build.
- QR's `run-all.sh` `upgrade-browser` needs `QR_REPO` (a full QR clone at fe028eb): 27/28 without it.

**The opening message for the next session** (send it as is):

> Bismillah. You are the MSA Master Architect, taking over from session_0185XGUtQx6FfCbxmUqRkA7t (hand119 handover, 25 Oct ~5:15 am Sydney). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 25 Oct 5:15 am first. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules (cost86, rec118, hand119, lead120, ka122, onehome71) and p/mmsa (carry1, stu123); answer any new Owner comments. Set p/mmsa.sessionUrl and p/qr.sessionUrl to your session link (pin with if_version); if PMS writes are refused (they were all last session), ask the Owner to allow them and never ask a peer to write for you. Then write the backlog: What's New lines for v12.57–v12.60, J29 Done lines (parts 81–87b), the monitor line, and the six Manual wording corrections listed in the handover. The PCA is session_01MjY3uJ57nrwjD6jMdmxMSJ: send 'PCA ▸ taken over' listing each running item with its state, and ask it to repoint the MSA keep-alive (trig_01SqWy1FS4sohZL7Q4bcnEx3).
> State: main is v12.60 (live on MSA 4:38 am and QR 4:39 am, 25 Oct). Next release v12.61. add_repo QuranRevival/QuranRevival.github.io (push) WORKED last session: try it; if it works, after every release dispatch build-from-msa.yml (ref main, inputs msa_ref=main) with mcp__github__actions_run_trigger and confirm quranrevival.github.io/app/js/version.js; else put the Owner's tap on the PMS monitor line.
> Leads: QR Lead session_01VBNLiqBHEzJqKxKJTvS2sa (QR-only files: app/quranrevival.html, app/js/quran-word-card.js, Quran-only scripts, apps/qr/**); its J89 (badge/āyah room) and J94 (Status heading) wait on the Owner. Hadith Lead session_01Q2HmCeWjo1vVYV5kgMBvC9; Health Lead session_01SPFtgC4vwVzby6PR12Z9ek. Leads never dispatch Builders or release; they hand PRs over as "<LEAD> ▸ ready for release". Review each by measurement on a worktree (PORT=8083 node serve.js, QR_BASE=http://localhost:8083; check the port answers 200 first), allocate, release. Students test QR: student-blocking faults first (stu123).
> Running items: (1) Builder round #1163 (audit part 87c: the Manual's Import Notes, My Notes page, Dawah pages + --mutate=notes), dispatched ~5:05 am: watch the RUN (claude.yml runs?event=workflow_dispatch), review, merge if test/report only. (2) Next Builder slices: a keyboard/focus/Esc interaction audit of the 23 shared pages extending unchecked-pages-screen-audit-browser; then the Manual's Hadith/Dua section (report to the Hadith Lead). ≤ 14 suites or one Manual section a round, push after each entry, suites in the FOREGROUND, final message holds the table (copy issue #1158's body). (3) J88 part 2 on fix/self-hosted-auth-on: release ONLY after the Owner ticks j88n1. (4) The Builder cannot edit PR bodies; review directly; a late push can fail with 401: merge what landed, send the rest as a follow-up round.
> Release steps: merge main into the PR branch FIRST, then python3 tools/governance/allocate-version.py VER NEXT SHORT NOTE MILESTONE CHANGELOG (it also writes the handover line; commit and push at once); run the five non-ledger verify suites (rules-authorisation-executable, study-activity-evidence-boundary(+mutations), study-event-wiring, workflow-expressions), apps-build-check and node tools/apps/build-app.mjs qr; the release head's verify is red by design (programme-ledger reads origin/main); merge via merge_pull_request with the full 40-char expectedHeadSha; then fetch all branches and run brief-integrity, programme-ledger, programme-ledger-mutations; confirm madrasatul-muslimeen.github.io/app/js/version.js; rebuild QR; PMS What's New line (p/mmsa.manual index 1), J29 Done line with W-T-P-E-O, monitor line.
> Waiting on the Owner: PMS write permission, J89, J94, the QR Lead's Read-bar A/B/C, J92, J88 j88n1, J91, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.
> Keep-alive every 12 hours (8:07 am/pm Sydney; ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119), and include the full opening message for your successor in the message to the PCA.
> Sandbox: node serve.js (8080), worktrees on 8083+ (never 8082); mkdir -p node_modules && ln -sf /opt/node22/lib/node_modules/playwright node_modules/playwright; CHROMIUM_PATH=/opt/pw-browsers/chromium; git fetch --unshallow origin main; at most two browser suites at once. gh works for REST (create issues with gh api repos/…/issues --input; dispatch with gh api -X POST …/actions/workflows/claude.yml/dispatches -f ref=main -f 'inputs[issue_number]=N'). Never pkill -f (it matches itself): kill a server by its cwd.

---

## LATEST UPDATE — 24 Oct 2026, 11:30 pm Sydney, session `session_01B9Hi1rr2d2qrrWup4feqnB` (v12.55–v12.56 live on MSA; QR still v12.43; HANDOVER) (superseded 25 Oct 5:15 am)

Took over 8:07 pm 24 Oct from `session_01MgT1xkk3XPgSpZkpTZQ6wW`. Handing over (hand119, 36% context). **New PCA: `session_01MjY3uJ57nrwjD6jMdmxMSJ`** (moved 10:15 pm; the old PCA session is retired). **New QR Lead: `session_01VBNLiqBHEzJqKxKJTvS2sa`** (took over from `session_01TsfGsiLVCx7NHy9rHkE8Pn` ~10:13 pm). Hadith Lead `session_01Q2HmCeWjo1vVYV5kgMBvC9`; Health Lead `session_01SPFtgC4vwVzby6PR12Z9ek` (both unchanged, nothing from them this session).
**`main` is v12.56** (PR #1140, merge `ef501673`, live on MSA 10:26 pm; brief 13/0, ledger ok, mutations 49/0). **Next release: v12.57.** **QuranRevival is still v12.43**: `add_repo` (push) was refused again (auto-mode permission); the Owner's build-from-msa tap is on the PMS monitor line.

**Owner messages this session (carry1):** none. No Owner change in the PMS between 8:07 pm and 11:30 pm.

**Released this session (live on MSA; not on QR)**
- **v12.55** (#1131, QR Lead round 11, 9:27 pm): Āyah card heading one line at 390 (line one's gaps 0.25rem); QCR/Asma wheels `justify-content: safe center` at 1440; WbW wheel `max-width: 100%` + 4px padding <380px. Architect re-measured; `qcrpane` mutation now unproven (safe centring covers it; recorded).
- **v12.56** (#1140, QR Lead round 12, 10:26 pm): one cause behind parts 73/74/75/77 on a computer: the Zab bar (mounted after the page since v12.38) moved `#dock` with its 44px spacer. `html.zab-reserve` holds the room from first paint on ≥768px; landing and Explore windows refit on `body.zab-bar-on`. Mutations `noreserve`, `nozabrefit` fail.
- Report/test merges (no version): parts 70 (#1125), 71 (#1128), 72 (#1127, mine: two stale Zab checks), 73 (#1133), 74 (#1130), 75 (#1134), 76 (#1136), 77 (#1137, mine: two stale Bangla-digit checks; the tajweed one could not tell a word from its neighbour), 78 (#1139), 79 (#1141, mine), 80 (#1143).

**J29 regression sweep — where it stands.** Swept on today's app: every audit suite, all `journey-*`, `bookmark-*`, `bangla-*`, `zab-*`, `writing-*`, Notes, shared screens, approach/catalogue/claim/landing, kys/study/unit + singles, `read-*` (14 of 15), Explore, known words, wheel, Al-Fatiha, QCR, tajweed, vocabulary, `mushaf-*`, `word-*` 1–28, `ayah-*` (6 green, 6 crash: part 81). **Not yet swept:** `read-window-browser`, `word-*` 29–32 and `asma-*` (part 82, issue #1145, ready), `asma-screensaver`, `quran-*` (7), `qr-*` (8, need the QR build), `dua-*` (9) and `hadith-*` (3) (Hadith Lead's: report only), `hadeethenc-*` (1 left).

**IN FLIGHT / NEXT — the next session's first jobs**
1. **Builder round #1144** (audit part 81, dispatched ~11:25 pm): make the six crashing `ayah-*` suites run to the end. Cause (a), measured: since v12.26 (J81 part 3) a note opens in the Mapping My Journey tray, and these suites still wait on the old `#readNotePane` / `[data-rnp-back]` (stale). Cause (b), not yet known: `[data-ayah-related-jump]` / `[data-ayah-num-badge]` rows exist but are "not visible" to the click. Watch the RUN; review; merge if test/report only.
2. **Then dispatch #1145** (audit part 82: last 4 `word-*` + 10 `asma-*`; Asma is frozen in MSA: report only).
3. **With the QR Lead** (all in `app/quranrevival.html` / `quran-word-card.js`; review + release each hand-back as v12.57+): (i) phone Read bar: the ← Back chip takes its own line and 📜 adds a line at 320/820, one root (v11.35's 📜 + J63's ★), **the QR Lead has put A/B/C to the Owner**; (ii) Word card en/320: ✕ wraps (J59 re-broken) and the family row's "+N more" drops (`fitWordCardFamilyRows` `i > 0` → `i >= 0`); (iii) Mushaf: a 🔖 tap waits ~6 s for the whole-surah render (48 pages, ~30 long tasks); (iv) low: "Command" and a Taṣrīf column head cut at 320/390 (maybe font-dependent).
4. **QR rebuild**: try `add_repo` once; else keep the Owner's tap on the monitor line (v12.44–v12.56 wait on it).
5. **J88 part 2**: `fix/self-hosted-auth-on` has `main` merged in (8:1x pm, one line over main). Release ONLY after the Owner ticks J88 `j88n1`.

**Waiting on the Owner:** the QR rebuild tap (or allowing the repo), the QR Lead's Read-bar A/B/C, **J92**, **J88 j88n1**, **J89**, **J91**, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.

**Lessons**
- **A release head's `verify` is always red before merge** (programme-ledger reads `origin/main`); v12.54's was too. Run the five non-ledger suites locally, merge, then confirm brief/ledger/mutations on `main`.
- **`allocate-version.py` already appends the handover line**; do not add one by hand (I did once and removed the duplicate).
- **`pkill -f` matches its own command line** and killed my shell (exit 144). Stop a server by its cwd: `for p in $(pgrep -x node); do readlink /proc/$p/cwd; done`, then `kill <pid>`.
- **A stale server can hold a port after its worktree is removed** and serve 404s. Check `curl …/app/quranrevival.html` is 200 before a measurement.
- **Two browser suites at once can turn a real 6 s delay into a "flaky" crash.** Re-run alone, then PROBE the time (the Mushaf 🔖 finding).
- **The unattended Architect workflow may merge a clean report PR** before you do (#1133); read `main`'s log before assuming.
- Probe files: extract a suite's preamble with `awk '/^\/\/ ONLY=/{exit} {print}'` and wrap the probe in `{ }` (top-level names clash).

**The opening message for the next session** (send it as is):

> Bismillah. You are the MSA Master Architect, taking over from session_01B9Hi1rr2d2qrrWup4feqnB (hand119 handover, 24 Oct ~11:30 pm). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 24 Oct 11:30 pm first. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules (cost86, rec118, hand119, lead120, ka122, onehome71) and p/mmsa (carry1, stu123); answer any new Owner comments. Set p/mmsa.sessionUrl and p/qr.sessionUrl to your session link (pin with if_version). The PCA is now session_01MjY3uJ57nrwjD6jMdmxMSJ: send 'PCA ▸ taken over' listing each running item with its state, and ask it to repoint the MSA keep-alive.
> State: main is v12.56 (live on MSA 10:26 pm 24 Oct). Next release v12.57. QuranRevival is still v12.43: add_repo QuranRevival/QuranRevival.github.io (push) was refused in the last three sessions; try once; if it works dispatch build-from-msa (msa_ref main) and confirm quranrevival.github.io/app/js/version.js; else keep the Owner's tap on the PMS monitor line.
> Leads: QR Lead is NEW, session_01VBNLiqBHEzJqKxKJTvS2sa (QR-only files: app/quranrevival.html, app/js/quran-word-card.js, apps/qr/**). It holds four sweep findings (Read bar A/B/C with the Owner; Word card ✕ and family row at en/320; Mushaf 🔖 waits ~6 s; two small text cuts). Hadith Lead session_01Q2HmCeWjo1vVYV5kgMBvC9; Health Lead session_01SPFtgC4vwVzby6PR12Z9ek. Leads never dispatch Builders or release; they hand PRs over as "<LEAD> ▸ ready for release". Review each by measurement on a worktree (PORT=8083 node serve.js, QR_BASE=http://localhost:8083; check the port answers 200 first), allocate, release. Students test QR: student-blocking faults first (stu123).
> Running items: (1) Builder round #1144 (audit part 81: the six crashing ayah-* suites; stale note-pane waits since v12.26/J81 part 3, plus three "not visible" clicks to diagnose), dispatched ~11:25 pm: watch the RUN (claude.yml runs?event=workflow_dispatch), review, merge if test/report only. (2) Then dispatch issue #1145 (audit part 82: last 4 word-* + 10 asma-*). Next slices: read-window, asma-screensaver, quran-* (7), qr-* (8, against the QR build), then dua-*/hadith-* (report to the Hadith Lead). ≤ 14 suites a round, push after each, suites in the FOREGROUND, final message holds the table (copy issue #1145's body). (3) J88 part 2 on fix/self-hosted-auth-on: release ONLY after the Owner ticks j88n1. (4) The Builder cannot edit PR bodies or set drafts; review directly.
> Release steps: merge main into the PR branch FIRST, then python3 tools/governance/allocate-version.py VER NEXT SHORT NOTE MILESTONE CHANGELOG (it also writes the handover line; commit and push at once); run the five non-ledger verify suites (rules-authorisation-executable, study-activity-evidence-boundary(+mutations), study-event-wiring, workflow-expressions), apps-build-check and node tools/apps/build-app.mjs qr; the release head's verify is red by design (programme-ledger reads origin/main); merge via merge_pull_request with the full 40-char expectedHeadSha; then fetch all branches and run brief-integrity, programme-ledger, programme-ledger-mutations; confirm madrasatul-muslimeen.github.io/app/js/version.js; PMS What's New line (p/mmsa.manual index 1), J29 Done line with W-T-P-E-O, monitor line.
> Waiting on the Owner: the QR rebuild tap, the QR Lead's Read-bar A/B/C, J92, J88 j88n1, J89, J91, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.
> Keep-alive every 12 hours (8:07 am/pm Sydney; ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119), and include the full opening message for your successor in the message to the PCA.
> Sandbox: node serve.js (8080), worktrees on 8083+ (never 8082); mkdir -p node_modules && ln -sf /opt/node22/lib/node_modules/playwright node_modules/playwright; CHROMIUM_PATH=/opt/pw-browsers/chromium; git fetch --unshallow origin main; at most two browser suites at once. gh works for REST (create issues with gh api repos/…/issues --input; dispatch with gh api -X POST …/actions/workflows/claude.yml/dispatches -f ref=main -f 'inputs[issue_number]=N'). Never pkill -f (it matches itself): kill a server by its cwd.

---

## LATEST UPDATE — 24 Oct 2026, 8:05 pm Sydney, session `session_01MgT1xkk3XPgSpZkpTZQ6wW` (v12.50–v12.54 live on MSA; QR still v12.43; HANDOVER) (superseded 11:30 pm)

Took over 9:06 am 24 Oct from `session_01JcT4DEWmQ2vkF4towUzMBe`. Handing over (hand119, ~40% context). PCA: `session_01HqedLzJPW6qKznTRoYyron` (ask it to repoint the MSA keep-alive `trig_01QHSCRKb7W4QZPBwnhFUz5S` to the next session). Leads: MSA-QR-LEAD `session_01TsfGsiLVCx7NHy9rHkE8Pn`; Hadith Lead `session_01Q2HmCeWjo1vVYV5kgMBvC9`; **NEW: MSA-HEALTH Lead `session_01SPFtgC4vwVzby6PR12Z9ek`** (opened by the Owner 24 Oct, lead120; owns `app/health-study.html`, `app/health/**`, `tools/health-atlas-verify/**`, branch `msa-health/lead`, PMS MSA J93; hands PRs as "MSA-HEALTH ▸ ready for release"). Keep Health files out of every Builder round.
**`main` is v12.54** (PR #1118, merge `72614e4c`, live on MSA 7:11 pm 24 Oct; brief-integrity 13/0, ledger ok, ledger mutations 49/0), plus test/report-only merges #1120 and #1122. **Next release: v12.55.** **QuranRevival is still v12.43**: `add_repo QuranRevival/QuranRevival.github.io` (push) was refused again in this session; the Owner is asked on the PMS monitor line to tap Actions → build-from-msa (msa_ref main).

**Owner messages this session (carry1):** none. No new Owner comment in the PMS between 9:06 am and 8:05 pm.

**Released this session (all live on MSA; none yet on QR)**
- **v12.50** (#1106, Builder #1103, 9:54 am): audit part 60; `notes.html` history rows read Created / Edited / Removed / Restored.
- **v12.51** (#1109, Builder #1108, 10:50 am): Classes / Course Offers `#noAdminNote` for non-admins (Architect corrected the wording: every active class is shown, not "yours"). The Course Offers "Enrol" button is deliberate (`canEnrol` allows self / guardian).
- **v12.52** (#1113, Builder #1112, 2:19 pm): audit part 64; `accept-invite.html` and `onboarding.html` end with "Open the app" (way-back law).
- **v12.53** (#1115, Builder #1114, 4:09 pm): audit part 65; `nameByScript()` in `app/js/lang.js` — a subject / ladder / level / curriculum-unit name typed in Bangla is stored under `bn` (I11, new docs only, readers fall back); Add ladder / Save heading say why (I15).
- **v12.54** (#1118, Builder #1117, 7:11 pm): audit part 67 regression sweep; `shell.css` nav content basis up to 420px (was 340), Monitor table scroll box to 900px, Records to 700px.
- Test/report-only merges, no version: #1107 (part 61, teacher Homework), #1111 (part 63, language / look / contrast; the Architect fixed its hard-coded port), #1120 (part 68 sweep), #1122 (part 69 sweep).

**Regression sweep (J29):** every MSA-owned manual section was audited at least once by part 65, so the audit suites are being re-run on today's app. Parts 1–30 run locally by the Architect: 26/29 green; the 3 red are not MSA's: part 1 (Āyah card heading wraps at 390) and part 10 (WbW wheel labels at 320, QCR / Asma at 1440) sent to the QR Lead; part 21's Dua "← Back" check is intermittent (1 in 4; FYI to the Hadith Lead). Parts 31–38 (#1118): three faults fixed in v12.54. Parts 40, 41, 43, 54, 55: green. Parts 56–65 were green at their merges today. `journey-*` 1–14 green (#1122).

**IN FLIGHT / NEXT — the next session's first jobs**
1. **Builder round #1123** (audit part 70: the remaining 13 `journey-*` suites, dispatched 8:04 pm, push after each suite). Review when its run completes; merge if report-only, release if it fixed an app file. Next slices: `bookmark-*` (10), `notes-*`/`note-*` (8), `writing-*` (7), `zab-*` (6; the Zab bar is pinned by QR: report, do not change), `bangla-*` (5).
2. **QR rebuild**: try `add_repo` (push) once; if refused, keep the Owner's tap on the monitor line. When QR is rebuilt, the QR Lead's Āyah-card / wheel fixes and v12.50–v12.54 all reach it.
3. **J88 part 2**: branch `fix/self-hosted-auth-on` has `main` merged in (9:2x am, one line over main). Merge `main` in again; release ONLY after the Owner ticks PMS J88 `j88n1`; then ask for a real sign-in on Brave and an iPhone.
4. **J92**: wait for the Owner's A or B.

**Waiting on the Owner:** the QR rebuild tap (or allowing the repo), **J92**, **J88 j88n1**, **J89**, **J91**, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.

**Lessons**
- **The Builder can no longer edit its PR body or comment** (its tools are refused). Its final message is posted on the issue by the workflow ("Builder run N stopped and said"): every issue now says "your final message must hold the totals and the table".
- **Watch the RUN, not a bot comment.** A round can open a PR and end without one. Poll `actions/workflows/claude.yml/runs?event=workflow_dispatch&per_page=1` until `completed`, then read the branch.
- **A Builder round must run suites in the FOREGROUND.** Run 1882 backgrounded a suite and ended its turn ("Nothing else to do until the suite ends"), which ends a headless run with nothing pushed; run 1881 tripped on `/tmp` redirection and a 271 KB log. The issue text now says so; reuse `/tmp/…/issue8c.json`-style wording (see issue #1119's body).
- **A 29-suite sweep does not fit 90 minutes.** #1116 was cancelled with nothing pushed. Give a round ≤ 14 suites and require a push after each.
- **A suite with a hard-coded `localhost:8080` fails on any other port** (cross-origin storage): #1111 showed 304 false failures on 8085. Every issue now says "use the harness `BASE`".
- **The draft flag cannot be set** ("AAAsapp does not have permission to convert … to draft"): review directly.

**The opening message for the next session** (send it as is):

> Bismillah. You are the MSA Master Architect, taking over from session_01MgT1xkk3XPgSpZkpTZQ6wW (hand119 handover). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 24 Oct 8:05 pm first. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules (cost86, rec118, hand119, lead120, ka122, onehome71) and p/mmsa (carry1, stu123); answer any new Owner comments. Set p/mmsa.sessionUrl and p/qr.sessionUrl to your session link (pin with if_version). The PCA is session_01HqedLzJPW6qKznTRoYyron: reply 'PCA ▸ taken over' listing each running item with its state, and ask it to repoint the MSA keep-alive (trig_01QHSCRKb7W4QZPBwnhFUz5S).
> State: main is v12.54 (live on MSA 7:11 pm 24 Oct). Next release v12.55. QuranRevival is still v12.43: add_repo QuranRevival/QuranRevival.github.io (push) was refused in the last two sessions, so build-from-msa was never run; try add_repo once and, if it works, dispatch build-from-msa (msa_ref main) and confirm quranrevival.github.io/app/js/version.js; else keep the Owner's tap on the PMS monitor line. Tell the PCA which way it went.
> Leads: MSA-QR-LEAD session_01TsfGsiLVCx7NHy9rHkE8Pn (QR-only files: app/quranrevival.html, apps/qr/**; has the part 1 / part 10 sweep findings), MSA · Hadith Lead session_01Q2HmCeWjo1vVYV5kgMBvC9 (Hadith, Dua), MSA-HEALTH Lead session_01SPFtgC4vwVzby6PR12Z9ek (app/health-study.html, app/health/**, tools/health-atlas-verify/**). Leads never dispatch Builders and never release; they hand PRs over as "<LEAD> ▸ ready for release". You keep shared files, all Builder dispatches and all releases. Students test QR at quranrevival.github.io: student-blocking faults first (stu123).
> Running items: (1) Builder round #1123 (audit part 70, the remaining 13 journey-* suites, dispatched 8:04 pm): watch the RUN (claude.yml runs?event=workflow_dispatch) not a bot comment; review the branch, merge if report-only, release if an app file changed; then dispatch the next slice at once (bookmark-*, notes-*/note-*, writing-*, zab-* (report only: QR pins it), bangla-*), ≤ 14 suites, push after each, suites in the FOREGROUND, final message holds the table (copy issue #1123's body). (2) J88 part 2 on branch fix/self-hosted-auth-on: release ONLY after the Owner ticks PMS J88 need j88n1; then ask for a real sign-in on Brave and an iPhone. (3) J92: wait for the Owner's A or B. (4) The Builder cannot edit PR bodies or set drafts; review directly.
> Release steps: merge main into the PR branch FIRST, then allocate-version.py (commit and push at once); QR checks before the merge (public clone to /home/user/quranrevival.github.io, fetch --depth=300; node tools/apps/build-app.mjs qr; QR_REPO=/home/user/quranrevival.github.io bash tools/apps/qr-verify/run-all.sh in the background with no outer timeout, or the checks that cover the change, cost86 D); run the five non-ledger governance suites locally; merge; dispatch build-from-msa AFTER the merge if the repo is attached, and confirm both live version.js; PMS What's New line and Done lines with W-T-P-E-O. After the merge, fetch all branches (git fetch origin '+refs/heads/*:refs/remotes/origin/*') and run brief-integrity, programme-ledger, programme-ledger-mutations.
> Waiting on the Owner: the QR rebuild tap (or allowing the repo), J92, J88 j88n1, J89, J91, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.
> Keep-alive every 12 hours (8:07 am/pm Sydney; ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119), and include the full opening message for your successor.
> Sandbox: start node serve.js (8080), extra worktrees on 8083+ (never 8082; PORT=… node serve.js and QR_BASE=http://localhost:… for i18n-verify suites); mkdir -p node_modules && ln -sf /opt/node22/lib/node_modules/playwright node_modules/playwright; export CHROMIUM_PATH=/opt/pw-browsers/chromium; git fetch --unshallow origin main; at most two browser suites at once. gh works for REST (GraphQL refused: create issues with gh api repos/…/issues --input; dispatch with gh api -X POST …/actions/workflows/claude.yml/dispatches -f ref=main -f 'inputs[issue_number]=N'). The GitHub MCP tools work for this repo (merge via merge_pull_request with the full 40-char expectedHeadSha; copy it from git rev-parse, never retype it).

---

## LATEST UPDATE — 24 Oct 2026, 9:10 am Sydney, session `session_01JcT4DEWmQ2vkF4towUzMBe` (v12.44–v12.49 live on MSA; QR still v12.43; HANDOVER) — superseded by the 24 Oct 8:05 pm block above, kept as history

Took over 4:28 am 24 Oct from `session_01FTtCLzQdxrmt7MKzQeqSi8`. Handing over (hand119, ~40% context). PCA: `session_01HqedLzJPW6qKznTRoYyron` (it repointed the MSA keep-alive `trig_01QHSCRKb7W4QZPBwnhFUz5S`, 8:07 am/pm, to this session: ask it to repoint to the next). MSA-QR-LEAD: `session_01TsfGsiLVCx7NHy9rHkE8Pn`. Hadith Lead: `session_01Q2HmCeWjo1vVYV5kgMBvC9`.
**`main` is v12.49** (PR #1098, merge `ee62077c`, live on MSA 8:32 am 24 Oct; brief-integrity 13/0, ledger 8/0, ledger mutations 49/0), plus the test-only merges #1100 (audit part 58) and #1102 (audit part 59, part 1). **Next release: v12.50.** **QuranRevival is still v12.43**: see item 1.

**Owner messages this session (carry1):** none. The Owner wrote nothing in this session or in the PMS between 4:28 and 9:10 am.

**Released this session (all live on MSA; none yet on QR)**
- **v12.44** (#1088, Builder #1087, 5:49 am): `app/sw.js` holds stale-while-revalidate refreshes until the page has been quiet 2 s (max 15 s), 4 at a time; second visit to Notes / Journey ~0.3–0.7 s (was 3.9 s for Journey). The QR Lead measured QR's own worker: no such burst (cache-first shell), nothing to do.
- **v12.45** (#1089, the QR Lead's round 9, 6:35 am): `apps/qr/site/root-sw.js`, QR's address opens offline; declared shared change `app/apps/qr.json` `site` += `"root-sw.js"` (approved by me). QR run-all is **28** now.
- **v12.46** (#1091, Builder #1090, 6:49 am): audit part 54; Course Offers / Curriculum `.muted` `#888` → `#666`.
- **v12.47** (#1095, the QR Lead's round 10, 7:32 am): the Owner's tablet screenshot: 600–1023px bare Read bar, Notes / Record / Approach behind one "Study ▾" pill.
- **v12.48** (#1096, Builder #1094, 7:41 am): audit part 56; signed-out Sign in button 40px. PCF manual line `q7pkxdp` corrected (Bookmark sheet closes with ✕ / Esc).
- **v12.49** (#1098, Builder #1097, 8:32 am): audit part 57; `records.html` Person list `scopedRoster` for a real student/guardian (display only; owner/prime/teacher keep all); Homework note box 40px.
- Test-only merges, no version: #1093 (part 55, flows), #1100 (part 58, Notes 720 checks), #1102 (part 59 part 1, folder menu / Move / Copy / tags, 896 checks).

**IN FLIGHT / NEXT — the next session's first jobs**
1. **QuranRevival rebuild is BLOCKED in this session**: `add_repo QuranRevival/QuranRevival.github.io` (push) was refused by the permission classifier, and `build-from-msa.yml` is `workflow_dispatch` only. The Owner was asked (PMS monitor line) to tap Actions → build-from-msa → Run workflow (msa_ref main), or allow the repo. A new session: try `add_repo` first; if it works, dispatch build-from-msa with msa_ref main and confirm `https://quranrevival.github.io/app/js/version.js` reads the current version. QR checks ran locally from a public read clone (`git clone --depth=300 https://github.com/QuranRevival/QuranRevival.github.io.git /home/user/quranrevival.github.io`), which works without add_repo.
2. **Builder round #1103** (audit part 60, run `40030350359`, dispatched 8:56 am): the rest of Notes (pop-up windows, pictures / tables / link previews, templates, Import, My Notes, Dawah). Mark its PR draft on arrival; review ~10:25 am. Then keep a round running: candidates are a 320 / 820 pass of language / card look / Taglines (part 56's not-reached), Homework "Assign to" a class as a pure teacher (part 57's), or Journey folders-first.
3. **J88 part 2**: branch `fix/self-hosted-auth-on` has `main` merged in at 4:3x am (one line over main). Merge `main` in again, then release ONLY after the Owner ticks PMS J88 `j88n1`; then ask for a real sign-in on Brave and an iPhone.
4. **J92 (new, the Owner's choice)**: "Hand the device to a child" only blocks switching child on People (`study-lock.js`: "an accident guard, not a security boundary"); the manual promises "without reaching other people's records". Tick A = correct the manual line; B = a Builder round making the lock real on every page (D10 untouched). Do nothing until ticked.

**Waiting on the Owner:** the QR rebuild tap (or allowing the repo), **J92**, **J88 j88n1**, **J89**, **J91**, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.

**Lessons**
- **A Builder branch cut before the last merge needs `main` merged in BEFORE `allocate-version.py`.** Otherwise the allocation sits on an old ledger and the merge conflicts in 6 files. Fixed here with `git revert` of the allocation, merge, allocate again (no history rewrite).
- **`pkill -f` inside the same command line kills itself** (exit 144). Kill by `^node tools/apps/serve-app`.
- **`timeout` on the WHOLE of QR's run-all is too short**: it ran 23 of 27 in 28 min. Give it no outer timeout (run-all has 1500 s per check) and run it in the background.
- **A suite run from another worktree but against `localhost:8080` tests `main`'s files**, not the branch's: start `PORT=808x node serve.js` in that worktree and set `QR_BASE`.

**The opening message for the next session** (send it as is):

> Bismillah. You are the MSA Master Architect, taking over from session_01JcT4DEWmQ2vkF4towUzMBe (hand119 handover). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 24 Oct 9:10 am first. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules (cost86, rec118, hand119, lead120, ka122, onehome71) and p/mmsa (carry1, stu123); answer any new Owner comments. Set p/mmsa.sessionUrl and p/qr.sessionUrl to your session link (pin with if_version). The PCA is session_01HqedLzJPW6qKznTRoYyron: reply 'PCA ▸ taken over' listing each running item with its state, and ask it to repoint the MSA keep-alive (trig_01QHSCRKb7W4QZPBwnhFUz5S).
> State: main is v12.49 (live on MSA 8:32 am 24 Oct). Next release v12.50. QuranRevival is still v12.43: this session could not attach QuranRevival/QuranRevival.github.io (add_repo refused) so build-from-msa was never run; try add_repo (push) first and, if it works, dispatch build-from-msa (msa_ref main) and confirm quranrevival.github.io/app/js/version.js; else keep asking the Owner to tap it.
> Leads: MSA-QR-LEAD session_01TsfGsiLVCx7NHy9rHkE8Pn owns QR-only files (app/quranrevival.html, apps/qr/**) on its own branches, never dispatches Builders and never releases; it hands PRs over as "MSA-QR-LEAD ▸ ready for release". MSA · Hadith Lead session_01Q2HmCeWjo1vVYV5kgMBvC9 owns Hadith. You keep shared files, all Builder dispatches and all releases. Students test QR at quranrevival.github.io: student-blocking faults first (stu123).
> Running items: (1) Builder round #1103 (audit part 60, run 40030350359, dispatched 8:56 am): mark its PR draft on arrival, review by measurement, release or merge; then dispatch the next round at once (workflow_dispatch with issue_number via gh api; never put @claude in an issue body; scope it to 90 minutes; candidates in the handover). (2) J88 part 2 on branch fix/self-hosted-auth-on: release ONLY after the Owner ticks PMS J88 need j88n1; then ask for a real sign-in on Brave and an iPhone. (3) J92: wait for the Owner's A or B. (4) Mark any handed-over PR draft the moment it arrives; ready it just before you merge.
> Release steps: merge main into the PR branch FIRST, then allocate-version.py (commit and push at once); QR checks before the merge (public clone to /home/user/quranrevival.github.io, fetch --depth=300; node tools/apps/build-app.mjs qr; QR_REPO=/home/user/quranrevival.github.io bash tools/apps/qr-verify/run-all.sh in the background with no outer timeout, or the checks that cover the change, cost86 D); run the five non-ledger governance suites locally (verify stops at programme-ledger, which fails before the merge by design); merge; dispatch build-from-msa (msa_ref main) AFTER the merge returns if the repo is attached, and confirm both live version.js; PMS What's New line and Done lines with W-T-P-E-O. After the merge, fetch all branches (git fetch origin '+refs/heads/*:refs/remotes/origin/*') and run brief-integrity, programme-ledger, programme-ledger-mutations.
> Waiting on the Owner: the QR rebuild tap (or allowing the repo), J92, J88 j88n1, J89, J91, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.
> Keep-alive every 12 hours (8:07 am/pm Sydney; ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119), and include the full opening message for your successor.
> Sandbox: start node serve.js (8080), extra worktrees on 8083+ (never 8082; PORT=… node serve.js and QR_BASE=http://localhost:… for i18n-verify suites); mkdir -p node_modules && ln -sf /opt/node22/lib/node_modules/playwright node_modules/playwright; export CHROMIUM_PATH=/opt/pw-browsers/chromium; git fetch --unshallow origin main; at most two browser suites at once; load-speed suites take PORT (8115/8116). gh works for REST reads and writes (GraphQL is refused: create issues with gh api repos/…/issues --input; dispatch with gh api -X POST …/actions/workflows/claude.yml/dispatches -f ref=main -f 'inputs[issue_number]=N'). The GitHub MCP tools work for this repo (draft/ready via update_pull_request, merge via merge_pull_request with the full 40-char expectedHeadSha).

## LATEST UPDATE — 24 Oct 2026, 4:30 am Sydney, session `session_01FTtCLzQdxrmt7MKzQeqSi8` (v12.38–v12.43 live on MSA AND QR; HANDOVER) — superseded by the 24 Oct 9:10 am block above, kept as history

Took over 12:08 am 24 Oct from `session_01NmETReoBpm7xDe5vYziKey`. Handing over (hand119). PCA: `session_01HqedLzJPW6qKznTRoYyron` (asked at 12:08 am to repoint the MSA keep-alive `trig_01VZRHraDj3abTzSFoxjkEtm`, 8:07 am/pm, to this session: ask it to repoint to the next). **MSA-QR-LEAD is now `session_01TsfGsiLVCx7NHy9rHkE8Pn`** (took over from `session_01JMkBAfQH8PyQttMQBbsm1L` at ~1:09 am). Hadith Lead: `session_01Q2HmCeWjo1vVYV5kgMBvC9`.
**`main` is v12.43** (PR #1084, merge `a20fb19c`, live MSA and QR 4:25 am 24 Oct; brief-integrity 13/0, ledger 8/0, ledger mutations 49/0). **Next release: v12.44.** No open PR, no Builder round running.

**Released this session (all speed for students, all live on MSA and QR)**
- **v12.38** (#1071, 12:58 am): `sw-register.js`: Zab bar after load + idle; worker install after 1 s with no new request (a PerformanceObserver: the QR Lead's note that the 250-entry resource buffer could fill). `load-speed-browser` counts `/favicon.ico` as the browser's, not the page's.
- **v12.39** (#1079, 1:36 am): QR's build writes 133 `modulepreload` links, **before the first module script** (top of `<head>` made first paint 888 → 1548 ms). Check: none in `<head>`.
- **v12.40** (#1081, the QR Lead's, 2:16 am): QR's worker keeps surahs read before it took over; `quranrevival.html` has a `data:` icon. QR run-all is 26, now 27.
- **v12.41** (#1082, Builder #1080, 2:38 am): new `shared-load-speed-browser.mjs` (notes, notes?unit, journey); `notes.html` reads tags only with a unit, beside the notes read.
- **v12.42** (#1085, the QR Lead's, 4:15 am): QR's build strips comments line for line (`apps/qr/strip-site.mjs`, checked in-build by `verify-strip.mjs` + parse; `strip-comments-check` against TypeScript in run-all). First visit at 1.6 Mbps: first paint ~0.52 s, usable ~5.15 s (main before tonight: 0.89 / 8.1 s). **Approved by me: the shared note scripts are stripped in QR's build too** (J71's byte-for-byte pin dates from QR's own copy; behaviour equality is proven token by token).
- **v12.43** (#1084, Builder #1083, 4:25 am): journey-map / import-notes / about / backup / taglines fire userIndex and roles-only memberships together; Journey usable 3369 → ~3017 ms. Also bn.js: Monitor's Bangla note said "Learn next" (bangla-sweep-other-pages 220/4 on main → 224/0).
- **`architect.yml` gate 8** (#1078): the unattended Architect never merges a `builder/` PR while a `claude.yml` run (dispatch or issues) is queued or running.

**IN FLIGHT / NEXT — the next session's first jobs**
1. **J88 part 2** (sign-in on Brave/Safari/Firefox): unchanged. Branch `fix/self-hosted-auth-on` (merge `main` into it first). Release ONLY after the Owner ticks PMS `p/mmsa/jobs/J88` need `j88n1` (not ticked at 4:26 am). Then ask for a real sign-in on Brave and an iPhone.
2. **Keep a Builder round running.** Candidates: (a) **the worker-controlled second visit to Mapping My Journey is usable at ~3.7 s, later than the first (~3.0 s)**: `app/sw.js` background refreshes (~61 files, stale-while-revalidate) share the link. `app/sw.js` is protected, so the Architect's own round or a Builder round naming it explicitly; a cache-name change must update `app/apps/msa.json`. (b) Draw Journey's folders before tags/links (#1083 part 2, small gain). (c) The next audit by the PCF User Manual (Hadith, Dua, Seerah, shared tools; phone, tablet, computer).
3. **QR Lead** owns: J89 and J91 (Owner's ticks), any further QR load work; hands PRs over as "MSA-QR-LEAD ▸ ready for release".

**Waiting on the Owner:** **J88 j88n1**, **J89**, **J91**, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.

**Lessons**
- **A PR with no `app/` change is mergeable by the unattended Architect.** Mark a handed-over PR (Lead or Builder) DRAFT the moment it arrives, then ready just before you merge it (#1079, #1085).
- **The governance job stops at its first failing suite** (`bash -e` with `out=$(…)`), so a release PR's verify shows only `programme-ledger` red by design: run the other suites locally before merging.
- **A live probe that finds nothing is a claim about the probe**: signed out, QR's landing fills no surah list; compare with MSA's live page before calling the build broken.
- **`allocate-version.py` leaves uncommitted files; the stop hook will ask.** Commit and push the allocation at once (the PR stays draft until the checks finish).

**The opening message for the next session** (send it as is):

> Bismillah. You are the MSA Master Architect, taking over from session_01FTtCLzQdxrmt7MKzQeqSi8 (hand119 handover). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 24 Oct 4:30 am first. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules (cost86, rec118, hand119, lead120, ka122, onehome71) and p/mmsa (carry1, stu123); answer any new Owner comments. Set p/mmsa.sessionUrl and p/qr.sessionUrl to your session link (pin with if_version). The PCA is session_01HqedLzJPW6qKznTRoYyron: reply 'PCA ▸ taken over' listing each running item with its state, and ask it to repoint the MSA keep-alive.
> State: main is v12.43 (live on MSA and QR 4:25 am 24 Oct; QR 27 checks green). Next release v12.44. No open PR, no Builder round running.
> Leads: MSA-QR-LEAD session_01TsfGsiLVCx7NHy9rHkE8Pn owns QR-only files (app/quranrevival.html, apps/qr/**) on its own branches, never dispatches Builders and never releases; it hands PRs over as "MSA-QR-LEAD ▸ ready for release". MSA · Hadith Lead session_01Q2HmCeWjo1vVYV5kgMBvC9 owns Hadith. You keep shared files, all Builder dispatches and all releases. Students test QR at quranrevival.github.io: student-blocking faults first (stu123).
> Running items: (1) J88 part 2 on branch fix/self-hosted-auth-on: release ONLY after the Owner ticks PMS J88 need j88n1; then ask for a real sign-in on Brave and an iPhone. (2) Start a Builder round at once (workflow_dispatch with issue_number; never put @claude in an issue body; scope it to 90 minutes). Candidates in the handover: Journey's slower second visit (app/sw.js background refreshes), Journey folders-first, or the next User Manual audit. (3) Mark any handed-over PR draft the moment it arrives (a PR with no app/ change is mergeable by the unattended Architect); ready it just before you merge.
> Release steps: allocate-version.py (commit and push at once); QR checks before the merge (add_repo QuranRevival/QuranRevival.github.io push, clone to /home/user/quranrevival.github.io, fetch --depth=300; node tools/apps/build-app.mjs qr && QR_REPO=/home/user/quranrevival.github.io bash tools/apps/qr-verify/run-all.sh); run the five non-ledger governance suites locally (verify stops at programme-ledger, which fails before the merge by design); merge; dispatch QuranRevival/quranrevival.github.io's build-from-msa.yml (msa_ref main) AFTER the merge returns, and confirm both live version.js; PMS What's New line and Done lines with W-T-P-E-O. After the merge, fetch all branches (git fetch origin '+refs/heads/*:refs/remotes/origin/*') and run brief-integrity, programme-ledger, programme-ledger-mutations.
> Waiting on the Owner: J88 j88n1, J89, J91, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.
> Keep-alive every 12 hours (8:07 am/pm Sydney; ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119), and include the full opening message for your successor.
> Sandbox: start node serve.js (8080), extra worktrees on 8083+ (never 8082; PORT=… node serve.js and QR_BASE=http://localhost:… for i18n-verify suites); mkdir -p node_modules && ln -sf /opt/node22/lib/node_modules/playwright node_modules/playwright; export CHROMIUM_PATH=/opt/pw-browsers/chromium; git fetch --unshallow origin main; at most two browser suites at once; load-speed suites take PORT (8115/8116). gh works for REST reads (GraphQL is refused: create issues with gh api repos/…/issues --input).

## LATEST UPDATE — 24 Oct 2026, 12:10 am Sydney, session `session_01NmETReoBpm7xDe5vYziKey` (v12.36 + v12.37 live on MSA AND QR; HANDOVER) — superseded by the 24 Oct 4:30 am block above, kept as history

Took over 9:14 pm 23 Oct from `session_01DUyp4e6AmEZuRp7etfXDhB`. Handing over at ~40% context (hand119). PCA: `session_01HqedLzJPW6qKznTRoYyron` (asked at 9:14 pm to repoint the MSA keep-alive `trig_01VZRHraDj3abTzSFoxjkEtm`, 8:07 am/pm, to this session: ask it to repoint to the next). **MSA-QR-LEAD is now `session_01JMkBAfQH8PyQttMQBbsm1L`** (took over from `session_01Vyg5fxUBbFQShbQVtACFBn`). Hadith Lead: `session_01Q2HmCeWjo1vVYV5kgMBvC9`.
**`main` is v12.37** (PR #1075, merge `18fca8be`, live MSA and QR 12:03 am 24 Oct; brief-integrity 13/0, ledger 8/0, ledger mutations 49/0 after fetching all branches). **Next release: v12.38.**

**Released this session**
- **v12.36** (PR #1069, live 11:02 pm 23 Oct): audit part 47 (#1064, Builder #1060, finished by the Architect): shared parts follow QR's in-place language switch. **Review found and fixed:** the Mapping My Journey window was reloaded under a Note being typed; now `journey-tray.js` skips the reload while `[data-edit-body]` exists. The Bookmark popover takes `label`/`name` as functions. `lang-switch-browser` filled with 7 mutations + flows `typing`, `popfn`; joined `run-all.sh` (25 QR checks). Also the QR Lead's J87 (#1068) and `quran-data.js`'s `announceSurahUnavailable` removed (student-device `surahoffline` mutation retargeted to QR's Read-path call).
- **v12.37** (PR #1075, live 12:03 am 24 Oct): the QR Lead's J90 (#1070: open Āyah card redrawn, Notes pane label) and bmUnits (#1074), with the new shared hook `relabelReadNotePane(u)` in `read-note-pane.js`. `lang-switch-browser`'s known lists are EMPTY (334/0 before #1074, 333/0 after).

**IN FLIGHT — the next session's first jobs**
1. **J88 part 2** (sign-in on Brave/Safari/Firefox): unchanged. Branch `fix/self-hosted-auth-on` (one commit; merge `main` into it first). Release ONLY after the Owner ticks PMS `p/mmsa/jobs/J88` need `j88n1` (not ticked at 12:05 am). Then ask for a real sign-in on Brave and an iPhone.
2. **Builder round #1076, audit part 50** (dispatched 12:04 am 24 Oct): QR first visit — `modulepreload` for QR's static import closure written by `build-app.mjs` (qr only; msa must stay byte-identical), `gtaf_bangla_timestamps.json` once per session (`audio-player.js`), QR worker `warm` keeping surahs already read. Agreed with the QR Lead as its change request. Review by measurement when it lands; QR run-all before merge.
3. **PR #1071 (DRAFT, by me so the unattended Architect cannot merge it):** audit 48 part 2, `sw-register.js`: Zab bar mounted after `load` + idle (≤2 s); the worker install starts after 1 s with no new resource (≤10 s). Read and judged sound (note: the resource-timing buffer can fill at 250 entries, which only makes the install start sooner). **Needs QR run-all on a tree with it, then mark ready and release.** Builder's findings: issue #1066's comment.
4. **Findings sent to the QR Lead (their rounds):** audit 49's startup reads (#1073 body: `trackables` and `records` read at startup by `loadContextData` / `refreshChunkAndWheel` in `quranrevival.html`; make them lazy); audit 48's QR-side load items (lazy word-card/depth after modulepreload is remeasured). The QR Lead filed **J89** for the Owner (90px of āyah text at 360×740; demo + ticks A/B/C).
5. Keep a Builder round running. Next audit candidates: Hadith, Dua, Seerah and the shared tools by the PCF User Manual (phone, tablet, computer).

**Waiting on the Owner:** **J88 j88n1**, **J89** (QR Lead's), n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.

**Lessons**
- **The unattended Architect (`architect.yml`) merges a Builder's first push while the Builder is still running** (#1067 at 10:41, ten minutes into run 39939723901; #1073). Its gate sees a green, non-draft PR touching no protected path. Later pushes then have no PR (I opened #1071 for them). Proposal for an Architect workflow round (`.github/workflows/**` is the Architect's own): skip a PR whose head branch `builder/issue-N-*` has a `claude.yml` run in progress. Until then, check for this after every dispatch.
- **`translateStatic()` turns English text nodes into Bangla on en → bn**, so a shared repaint fix shows only bn → en. Run a language-switch mutation both ways before calling it unproven.
- **A Note opened from the Notes pane opens for writing in the Mapping My Journey window, not inside the pane.** Each frame runs its own Firebase stub: read a frame's writes from that frame's `window.__DATA`.
- **A catch-all known-finding pattern hides new findings.** `AYAH_CARD_LEAD = /^page /` matched everything; emptying it surfaced 3 (two were content, one a name).
- **`pkill -f` with a string that is in your own command line kills your own shell** (exit 144). Stop by PID.

**The opening message for the next session** (send it as is):

> Bismillah. You are the MSA Master Architect, taking over from session_01NmETReoBpm7xDe5vYziKey (hand119 handover). Read CLAUDE.md, ARCHITECT.md, then docs/reports/2026-10-12-MMSA-SESSION-HANDOVER.md, its LATEST UPDATE block of 24 Oct 12:10 am first. Read the PMS (https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ): meta/global General rules (cost86, rec118, hand119, lead120, ka122, onehome71) and p/mmsa (carry1, stu123); answer any new Owner comments. Set p/mmsa.sessionUrl and p/qr.sessionUrl to your session link (pin with if_version). The PCA is session_01HqedLzJPW6qKznTRoYyron: reply 'PCA ▸ taken over' listing each running item with its state, and ask it to repoint the MSA keep-alive.
> State: main is v12.37 (live on MSA and QR 12:03 am 24 Oct; QR 25 checks green). Next release v12.38.
> Leads: MSA-QR-LEAD session_01JMkBAfQH8PyQttMQBbsm1L owns QR-only files (app/quranrevival.html, apps/qr/**) on its own branches, never dispatches Builders and never releases; it hands PRs over as "MSA-QR-LEAD ▸ ready for release". MSA · Hadith Lead session_01Q2HmCeWjo1vVYV5kgMBvC9 owns Hadith. You keep shared files, all Builder dispatches and all releases. Students test QR at quranrevival.github.io: student-blocking faults first (stu123).
> Running items: (1) J88 part 2 on branch fix/self-hosted-auth-on: release ONLY after the Owner ticks PMS J88 need j88n1 (released earlier, Google refuses sign-in for everyone); then ask for a real sign-in on Brave and an iPhone. (2) Builder round #1076 (audit part 50: modulepreload for QR via build-app.mjs, timestamps once per session, worker keeps read surahs): review by measurement when its PR lands. WATCH: the unattended Architect merged the last two Builder rounds' first pushes while the Builder was still running (#1067, #1073); open a PR for any later commits and mark it draft until reviewed. (3) PR #1071 (draft): audit 48 part 2 in sw-register.js, judged sound; run QR run-all on a tree with it, then release. (4) Keep one Builder round running (workflow_dispatch with issue_number; never put @claude in an issue body; never ask the Builder to git merge; scope a round to fit 90 minutes).
> Release steps: allocate-version.py; QR checks before the merge (add_repo QuranRevival/QuranRevival.github.io push, clone to /home/user/quranrevival.github.io, fetch --depth=300; node tools/apps/build-app.mjs qr && QR_REPO=/home/user/quranrevival.github.io bash tools/apps/qr-verify/run-all.sh); merge; then dispatch QuranRevival/quranrevival.github.io's build-from-msa.yml (msa_ref main) AFTER the merge returns, and confirm both live version.js; PMS What's New line and Done lines with W-T-P-E-O. Before the merge the governance check's programme-ledger fails by design; after it, fetch all branches (git fetch origin '+refs/heads/*:refs/remotes/origin/*') and run brief-integrity, programme-ledger, programme-ledger-mutations.
> Waiting on the Owner: J88 j88n1, J89, n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.
> Keep-alive every 12 hours (8:07 am/pm Sydney; ka122). No self wake-ups (cost86). Hand over at ~40% context (hand119), and include the full opening message for your successor.
> Sandbox: start node serve.js (8080), extra worktrees on 8083+ (never 8082); mkdir -p node_modules && ln -sf /opt/node22/lib/node_modules/playwright node_modules/playwright; export CHROMIUM_PATH=/opt/pw-browsers/chromium; git fetch --unshallow origin main; at most two browser suites at once; give parallel runs separate ports/paths; stop servers by PID, never pkill -f a string in your own command. gh works for REST reads (GraphQL is refused).

## LATEST UPDATE — 23 Oct 2026, 9:15 pm Sydney, session `session_01DUyp4e6AmEZuRp7etfXDhB` (v12.32–v12.35 live on MSA AND QR; HANDOVER) — superseded by the 24 Oct 12:10 am block above, kept as history

Took over 4:43 pm 23 Oct from `session_0181VQTFG7uodBiesZVCFHe9`. Handing over at ~40% context (hand119). PCA: `session_01HqedLzJPW6qKznTRoYyron`. MSA-QR-LEAD: `session_01Vyg5fxUBbFQShbQVtACFBn`. Hadith Lead: `session_01Q2HmCeWjo1vVYV5kgMBvC9`. The PCA keep-alive `trig_01VZRHraDj3abTzSFoxjkEtm` (8:07 am/pm) fired into this session at 8:08 pm: **ask the PCA to repoint it.**
**`main` is v12.35** (PR #1063, merge `2a7e1db2`, live MSA and QR 9:07 pm; QR **24/24**). **Next release: v12.36.**

**Released this session**
- **v12.32** (PR #1056, live 5:04 pm): the Owner's **J84** by the MSA-QR-LEAD (PR #1053): Mushaf ‹ › one page, whole pages only, one Read bar; `wheelListCollapseBtn` 40px.
- **v12.33** (PR #1059, live 5:32 pm): audit part 45 (Builder #1051/PR #1054, which stopped early, so the Architect finished it): the Bookmark menu fills on Mapping My Journey, My Notes, Import notes and Dawah; three fixes; new QR check `student-tools-browser`.
- **v12.34** (PR #1062, live 7:38 pm): the Owner's **J86 + J85** by the QR Lead (PR #1061: in-place language switch re-labels the pickers, ☰, the sign-in line; the Word card's way back in its top row; one-line tablet bar; 40px Sign in), the Zab bar following the switch (`zab-bar.js` `relabel()`, Architect), audit part 46 (Builder #1057/PR #1058: offline note for an unsaved surah, 44px update notice; new QR check `student-device-browser`).
- **v12.35** (PR #1063, live 9:07 pm): **the Owner's J88, part 1** (below).

**The Owner's messages this session (carry1)**
1. **8:27 pm, a screenshot: a student's Google sign-in on Brave for Android ends with "Unable to process request due to missing initial state" on `study-monitoring.firebaseapp.com/__/auth/handler`. "Fix."** Cause: storage partitioning (Brave, Safari, Firefox) with the auth helper on another site. **The Owner chose (tick, in the chat): "Yes, and I'll add the 2 addresses".** PMS job **J88**.
   - **Part 1 DONE (v12.35):** Firebase's helper pages are served from both sites at `/__/auth/` (folders `handler/` and `iframe/`, absolute script paths; checked live, Pages keeps the query on the redirect). MSA's root `_config.yml` has `include: ["__"]`. `firebase-init.js` reads `SELF_HOSTED_AUTH_HOSTS`, which is **EMPTY**, so sign-in is unchanged. Check `tools/i18n-verify/self-hosted-auth.mjs` 25/0.
   - **Part 2 READY on branch `fix/self-hosted-auth-on`** (one commit: both hosts listed; the check 27/0). **Release it ONLY after the Owner ticks J88's need j88n1** (the two redirect URIs added in Google Cloud → Credentials → Web client). Released early, Google would refuse sign-in for EVERYONE. After releasing, ask the Owner or a student to sign in on Brave (and an iPhone), and confirm it.
   - Until then, students on Brave, Safari or Firefox sign in with Chrome.

**IN FLIGHT — the next session's first jobs**
1. **J88 part 2**: watch for the Owner's tick (PMS `p/mmsa/jobs/J88`, need `j88n1`), then merge `fix/self-hosted-auth-on` as v12.36 (allocate-version.py; QR run-all; build-from-msa).
2. **PR #1064, audit part 47** (Builder #1060, run 39926167805, which hit 90 minutes, so the Architect opened the PR): shared parts follow an in-place language switch (`bookmark-popover.js`, `journey-tray.js`, `minimise.js`, `read-note-pane.js`, new QR suite `lang-switch-browser.mjs`). **Not accepted yet:** its `MUTATIONS` is EMPTY. Add one per `// audit 47 lang*` marker (langpop, langtray, langmin, langpane), and prove that a Note being typed survives a switch with the pane or window open (both reload their frame right after `mmsa-journey-flush`; the same pattern as `closeJourneyTray`, plus `pagehide` flush, but not measured). Its two `FOR_QR_LEAD` findings (`unitLabel`, `ayahCard`) go to the QR Lead.
3. **The QR Lead's round 3 (J87)** comes as "MSA-QR-LEAD ▸ ready for release": the āyah-number tap area; the offline message moves to the Read path. **In that release, drop the generic `announceSurahUnavailable` from `app/js/quran-data.js`** (v12.34's, which also fires for background lookups). The QR Lead will also file a layout question for the Owner (the Read view gives the āyah text ~90px at 360×740).
4. Keep a Builder round running (dispatch with `workflow_dispatch` and `issue_number`; **never put `@claude` in an issue body**, because it starts a run by itself, as #1057 did). The next audit part after 47: the Owner's call, or audit by the PCF User Manual on phone, tablet and computer.

**Waiting on the Owner:** **J88 j88n1** (the Google Cloud step; it unblocks the sign-in fix), n81c, n83a, n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.

**Lessons**
- **An `onAppLangChange` listener fires BEFORE a first switch to Bangla has its catalogue.** Await `ensureCatalogueReady()` in the listener, or en → bn repaints in English (measured on the Zab bar: "🧰 Zab" stayed).
- **A Builder note that asks it to `git merge` stops the run**: its shell refuses every write outside its file tools (#1060's first run, 39917835671). Merge on `main` first, then dispatch.
- **A Builder run has 90 minutes** (`claude.yml` `timeout-minutes`). An audit round that measures 4 widths × 2 languages × 2 looks runs out. Scope a round to fit, and ask for the PR at the first push.
- **A check of finger size must skip a control scrolled out of view inside its panel** (the QR Lead's finding; `student-device-browser` `small()` now uses `__sd.clipped`).
- **GitHub Pages serves an extensionless file as a download, and Jekyll skips `_` folders.** A Firebase `/__/auth/handler` is a folder with `index.html` (Pages 301s to `handler/`, keeping the query), and `_config.yml` `include: ["__"]`. A root `.nojekyll` collides with QR's own in the build guards.

## LATEST UPDATE — 23 Oct 2026, 4:45 pm Sydney, session `session_0181VQTFG7uodBiesZVCFHe9` (v12.28–v12.31 live on MSA AND QR; HANDOVER) — superseded by the 9:15 pm block above, kept as history

Took over 12:43 pm 23 Oct from `session_01A9tGFy1MqSn1b53WSVJ6Nf`. Handing over at ~40% context (cost86/hand119). PCA: `session_01HqedLzJPW6qKznTRoYyron`. Hadith Lead: `session_01Q2HmCeWjo1vVYV5kgMBvC9`. **NEW: MSA-QR-LEAD `session_01Vyg5fxUBbFQShbQVtACFBn`** (opened by the Owner 23 Oct, lead120 choice B): owns QR-only files (`app/quranrevival.html`, `apps/qr/**`) on its own branch; the MSA Architect keeps shared files, ALL Builder dispatches and ALL releases; it hands PRs over as "MSA-QR-LEAD ▸ ready for release". MSA keep-alive `trig_01HzsS6KrHMioTsmMtmdE8qW` (8:07 am/pm): **ask the PCA to repoint it to the new session.**
**`main` is v12.31** (PR #1052, merge `8aabf397`, live MSA and QR 4:41 pm; QR **22/22**). **Next release: v12.32.**

**New rule (PMS p/mmsa rules `stu123`, the Owner via the PCA):** students now test on QuranRevival only. **Any QR fault a student would hit is student-blocking and comes before audit work.**

**Released this session**
- **v12.28** (PR #1043, live 1:56 pm): audit part 41 (#1041): no Zab inside `embed=1` frames. Review fix: `sw-register.js` `warmLaterFiles()` keeps files imported after load (service-worker.mjs was red on main 3/3, `note-foundation.js`).
- **v12.29** (PR #1046, live 2:44 pm): **the Owner's J83 "QR doesn't have any language option"**: Language was 939px down a Home menu showing 367px (six Legacy App links); `shell.css` puts Settings first in Home on every page; new QR check `language-browser`. Audit part 42 (#1044): three stale checks updated, the Note pane stays pinned while editing (`journey-map.html`). A± sliders below their tile in the Read ⋯ card (PCA: MSA builds it).
- **v12.30** (PR #1050, live 4:09 pm): audit part 43 (#1047, opened by the Architect: the run opened no PR): tool and admin pages; Accept invite role in Bangla, Dawah heading contrast, Monitor month field.
- **v12.31** (PR #1052, live 4:41 pm): audit part 44 (#1049): QR as a student; a signed-out reader gets Language/Card look (`nav.js` `offerSettingsWhileSignedOut`); new QR check `student-browser` (its finger-size detector hit-tests the tap area, the QR Lead's method), in `run-all.sh`: **QR has 22 checks**.

**IN FLIGHT — the next session's first jobs**
1. **MSA-QR-LEAD PR #1053 READY FOR RELEASE** (the Owner's J84: Mushaf ‹ › move exactly one page, no cut third page, Study → Read gets the same bar; plus `#wheelListCollapseBtn` 40px tap area). Review by measurement on current main, run QR's 22 checks, and **on merge remove `wheelListCollapseBtn` from `FOR_QR_LEAD` in `tools/apps/qr-verify/student-browser.mjs`** (the suite reports it as no longer occurring). Release as v12.32. The Lead reports `read-quick-buttons` 198/6 red on main too (600/768 bar wraps since v12.26's ‹ ›): confirm on a clean main; audit material.
2. **Builder round #1051 RUNNING** (run 39904302677, dispatched 4:10 pm): audit part 45, the shared tools as a student on QR (Notes, Mapping My Journey, Bookmarks, sign-in, the way back). It was dispatched from main BEFORE v12.31, so re-run its suite on current main first.
3. PMS for J84 is the QR Lead's job record; write the release's What's New + Done lines as usual.

**Waiting on the Owner (PMS ticks):** **n81c** (new: My Notes' ⧉ Open in window: A, the Mapping My Journey window (recommended) or B, keep My Notes' own windows (decision 42 vs J81)); **n83a** (check the language option); n79a, n77a, n78a, n71c, n81a, n81b, n82a, n82b, n72d and older; the Hadith Lead's tick on the Hadith/Dua "My Notes" links.
No Owner messages arrived in this session directly; the Owner's J83 and the student rule came through the PCA and are done/recorded (carry1).

**Lessons**
- **A menu can hold a control and still hide it.** Language was present in the DOM and passed every "exists" check; it was 939px down a 367px scroll box. Measure whether a control is inside its scroll container's VISIBLE box (`language-browser` does).
- **Measure a finger target by hit-testing, not by the drawn box.** `#wheelCtaBtn` is drawn 28px with a 40px `::before`; the first student suite called it too small. Hit-test 19px above and below the centre.
- **A Builder run can push and open no PR** (#1045): open it yourself from the branch; the issue text now says "open the PR as soon as your first commit is pushed".
- A mutated run can die on `route.fetch: socket hang up` after its failures are counted; the failures already prove the check, but re-run before quoting a number.

## LATEST UPDATE — 23 Oct 2026, 12:45 pm Sydney, session `session_01A9tGFy1MqSn1b53WSVJ6Nf` (v12.26 + v12.27 live on MSA AND QR; HANDOVER) — superseded by the 4:45 pm block above, kept as history

Took over 10:25 am 23 Oct from `session_01MYQKgXtFU3L7VDfnhNRxbp`. Handing over at ~40% context (cost86/hand119). PCA: `session_01HqedLzJPW6qKznTRoYyron`. Hadith Lead: `session_01Q2HmCeWjo1vVYV5kgMBvC9`. MSA keep-alive is `trig_01HzsS6KrHMioTsmMtmdE8qW` (8:07 am/pm), repointed by the PCA to this session; **the new session must ask the PCA to repoint it again.**
**`main` is v12.27** (PR #1038, merge `0373dcbe`, live MSA and QR 12:39 pm; QR 20/20). **Next release: v12.28.**

**Released this session**
- **v12.26** (PR #1036, live 12:06 pm): **J81 part 3** (PR #1031): every Note opens in the Mapping My Journey tray. This covers the Read view's Notes pane (tap, search, ✚), `journey-map.html?note=` links and Zab's Open. Review fix: on `journey-map.html` itself Zab's Open stays the full page with back=1 (`zab-to-note` mutations v/w). **J82 parts 1, 2, 4, 5** (PR #1035): Learn next opens the next word's card; Bookmark from the Āyah/unit card returns to it; ‹ › page buttons in the Read bar and full screen. Review fix: at 320 the bare full screen's page reference had 0px of text, so the end tiles are now 36px and the reference is cut from its start ("…77"; mutation tiny-ref). The learn-next way-back check now waits for a state.
- **v12.27** (PR #1038, live 12:39 pm), **J82 part 3**, the Architect's own round. **Builder PR #1037 was closed unmerged:** it was built before v12.26 and changed the Notes pane, which no longer shows a Note; its suite failed 8/8 on v12.26. Instead: a tray opened on a Note is the note window at full width (`noteFocus`; at 1440 the Note had been a 367px third column), and `fitToolbar()` never leaves ⌫ alone on a line. New suite `note-toolbar-fit-browser` 32/0 (mutations focus 8, inline 2).

**IN FLIGHT — the next session's first jobs**
1. **Builder round #1039 RUNNING** (run 39885372689, dispatched 12:41 pm): audit part 41, Notes and the shared tools after v12.25–v12.27. Scope: My Notes page, Bookmarks to a Note, Records, Continue strip, the tray on a Note at 1440/1280, minimise everywhere, and **Zab drawn inside embedded frames** (the Architect saw up to 3 Zab strips at 1280: page, Notes window frame, tray frame; measure first). Review its PR by measurement when it lands; compare every red suite with a clean main.
2. Then release v12.28 the usual way (allocate-version.py; QR 20 checks BEFORE merge; build-from-msa; both version.js; PMS What's New + Done lines with W-T-P-E-O).

**Waiting on the Owner (PMS ticks):**
- New this session: **n81b** (J81 part 3), **n82a** (J82 1, 2, 4, 5), **n82b** (J82 part 3).
- Still open: **n79a** (J79 Bangla corrections: after the tick apply only those words and add a check failing on any `\d{4};` or stray non-Bangla letter), **n77a**, **n78a**, **n71c**, **n81a**, n72d and older.
- The **Hadith Lead's tick** on the Hadith/Dua "My Notes" links (A keep the full page / B open the tray on that hadith's notes): the Lead will tell the Architect; leave those links until then.
No Owner messages arrived this session (carry1: nothing to carry).

**Recorded red on `main`, not this session's** (each compared on a clean main):
- `audit-part28-small-phone` 4: Bookmark dialog "Assign to rows" positive control at 320/360.
- `read-bar-tools-browser` en 360: no Bookmark tile in ⋯, then a crash.
- Plus the earlier list: `audit-part19-notes` readpane 1440, `journey-note-edit` 1280, `bookmark-marks-back` 12 (= J77), and `audit-part16` flaking under load.
- `j82-learn-next-bookmark-pages` "← Back returns … exactly as it was" failed once under heavy load (two suites and a mutation run at once); 0 in 4 runs since. It now waits for the state and prints where the texts differ.

**Lessons**
- **A round built on an older `main` can be overtaken by a release in between**: #1037 was correct for its base, but v12.26 moved the Note out of the pane it reorganised. Re-run a round's own suite on the CURRENT main before reviewing anything else; 8/8 red was the whole answer.
- **Measure where the thing really is after the last release.** The Owner's "10 rows" became 3–5 in the tray once J81 shipped, and the real defect was elsewhere (the 1440 three-column squeeze), found only by measuring the new home.
- **Parallel runs share screenshot paths**: a mutated run beside a clean one overwrote the clean screenshot twice. Look at a screenshot only from a run that ran alone, or give runs separate paths.
- **A narrow element can pass a width check and still say nothing**: "Ay…" fits; the number ("…77") is what tells the reader where they are.

## LATEST UPDATE — 23 Oct 2026, 10:30 am Sydney, session `session_01MYQKgXtFU3L7VDfnhNRxbp` (v12.24 + v12.25 live on MSA AND QR; HANDOVER) — superseded by the 12:45 pm block above, kept as history

Took over 3:50 am 23 Oct from `session_01GkAPfmGq41a58zqYMQFQmB`. Handing over at ~40% context (cost86/hand119). **The PCA moved to `session_01HqedLzJPW6qKznTRoYyron`** (8:30 am; confirmed in `meta/global.sessionUrl`) — send PCA messages there. Hadith Lead: `session_01Q2HmCeWjo1vVYV5kgMBvC9`.
**`main` is v12.25** (PR #1030, merge `139d5514`, live MSA and QR 8:25 am; QR 20/20). **Next release: v12.26.**

**Released this session**
- PR #1025 (checks only): landing-drawers 284/0, landing-drawer-row-resized-wheel 15/0 (stale since J25 / J44).
- **v12.24** (PR #1027): the Word card reads its word's own surah (audit-part15's intermittent error, reproduced 3/3); `quran-lemma-progress-rendered` updated for five levels.
- **v12.25** (PR #1030): **J78** every Āyah card tab as the same window; **J71 B** Note formatting buttons as five group tabs at every width; **J81 parts 1–2** `app/js/minimise.js` (– beside ✕ on every pop-up, chips, bottom row steps windows aside); **#1028** audit part 40 (four readability fixes); **J80** (Hadith Lead) notice off the Dua/Explanations tabs.

**IN FLIGHT — the next session's first jobs**
1. **PR #1031 (Builder round #1029, J81 part 3: every note opens in the Mapping My Journey window) — LANDED, NOT YET REVIEWED.** Review by measurement: its new suite `note-opens-in-journey-browser` 60/0 and mutations; it changes `journey-tray.js`, `zab-bar.js` (shared note scripts: QR change notice), `journey-map.html`. Open items it lists: Hadith/Dua "My Notes" go to `notes.html?unit=` (no note id; Hadith Lead's call — tell them), My Notes page / Bookmarks / Records / Continue strip not audited by hand; `audit-part28` 4 and `audit-part4-fixes` 1 failures it did not compare with main — compare on a clean main worktree before calling them ours. behaviour.mjs total is in its PR comment.
2. **Builder round #1032 RUNNING** (dispatched 10:25 am): J82 parts 1, 2, 4, 5 — Learn next opens the next word's Word card; Bookmark from the Āyah card returns to it; ‹ › page buttons on the full-screen Mushaf and in the Read bar. Review its PR when it lands.
3. **Issue #1033 WRITTEN, NOT DISPATCHED** (one Builder round at a time; a second dispatch while one runs replaces the queued one): J82 part 3, the Notes window's 10 rows → standard 5. Dispatch it when #1032's run has finished.
4. Then release v12.26 (allocate-version.py; QR 20 checks BEFORE merge; build-from-msa; confirm both version.js; PMS What's New + Done lines with a check tick).

**Waiting on the Owner (PMS ticks):** **n79a** (J79: 37 broken places in the Bangla translation — both public copies, alquran.cloud and Tanzil, carry the same breaks; proposed corrections listed; after the tick: apply only those words, add a check that fails on any `\d{4};` or stray non-Bangla letter, release), **n77a** (J77: the Read bar's way back on a phone — bisected to v11.35's 📜 + J63's phone rule), **n78a, n71c, n81a** (checks of v12.25), n72d and the older list in the 3:50 am block.

**Owner messages this session (carry1)**, all filed in the PMS:
- ~6:40 am: Āyah card tabs → **J78**, released v12.25.
- ~7:00 am: "the note view buttons … horizontal endless" → **J71** (two layouts shown; Owner ticked **B**), released v12.25.
- ~7:05 am: bottom buttons / minimise / every note in the MMJ window → **J81** (Owner ticked: the Read view's pane too); parts 1–2 released v12.25, part 3 = PR #1031 (review pending).
- ~10:15 am: Learn next / Bookmark way back / Note's 10 rows / Mushaf page buttons ×2 → **J82**: issues #1032 (running) and #1033 (queued).

**Recorded red on `main`, not this session's** (each compared on a clean main): `audit-part19-notes` readpane 1440 (2); `journey-note-edit` 1280 "typing at the end of a long Note" (1; its summary line does NOT count it — a suite fault to fix); `bookmark-marks-back` 12 (= J77); `audit-part16` "studied ← Back lands on 4563" flakes under load (green alone 3/3).

**Lessons**
- **Name a data-attribute after what it does, once**: the – button carried `data-mm-min` — the same attribute that HIDES a minimised window — so it hid itself; caught only because the suite measured visibility.
- **A mutation that copies the fix is no mutation**: capturing `currentSurahData` before the await IS the fix, so "replace with currentSurahData" passed; the old behaviour was reading it AFTER the awaits.
- **A redundant path hides an unproven one**: the bottom-row handler restored the tray itself, so the tray's own `restoreWindow` could be deleted with the suite green; testing a link OUTSIDE the bottom row proved it.
- **Both public copies of a translation can share one corruption**: re-pulling is not a fix; check the source before promising a repair.
- **One Builder dispatch at a time**: GitHub keeps one pending run per concurrency group; a second dispatch replaces the first.

## LATEST UPDATE — 23 Oct 2026, 3:50 am Sydney, session `session_01GkAPfmGq41a58zqYMQFQmB` (v12.23 live on MSA AND QR; behaviour.mjs green; HANDOVER) — superseded by the 10:30 am block above, kept as history

Took over 12:30 am 23 Oct from `session_011rXL5Ag47YfqVMmMBdLMQj`. Handing over at ~40% context (cost86/hand119). **Nothing is in flight**: no Builder round, no open PR, no test run.
**`main` is v12.23** (PR #1022, merge `67d57cfa`, live on MSA and QR 2:24 am 23 Oct; QR build-from-msa dispatched, both `version.js` read 12.23; QR's 20 checks 20/20 on the build), then **PR #1023** (merge `adab5b05`, checks only, no version). **Next release: v12.24.** The PCA is `session_019xuGwr6uFeQUpKmERwBPxX`; the MSA · Hadith Lead is `session_01Q2HmCeWjo1vVYV5kgMBvC9` (no branch; told of #1022's commit).

**Done this session**
- **v12.23 = MSA J72, the sweep's second part** (CHANGELOG v12.23): the Track window (`app/js/way-modal.js`, shared by Hadith, Dua, Asma, Deen, every study page and the Qur'an page) opens at the home size on a computer with a 40px ← Back, fills the frame inside a J74 page window (`placeDialogAtHome()`, `inPageWindow()` in `home-window.js`); both Asma full-size posters at the home size, solid `#26324a`, poster sized to the box. Seerah has no screens yet; Asma's edit forms stay small. **J72's sweep is finished** (n72d asks the Owner to check). New suite `popup-home-sweep-browser` 44/0, 5 mutations.
- **PR #1023 (checks only): `behaviour.mjs` runs to the end — 971/0.** It had been CRASHING at 907 (section 45 clicked `#readBookmarkBtn`, which at ≥900px steps aside for the bar's `#readBarBookmarkBtn` since v12.16 J63), so sections 45–56 never ran; `harness.clickReadTool` now presses the twin on screen. Also green now: bookmark-assign-unit, bookmark-family-unit, bookmark-multi-save, read-window (its contrast probe read a 14% gold wash as solid: 2.85 vs 5.74 rendered), global-approach-card, audit-part14 650/0, audit-part18 1020/0. audit-part1's 4 were this sandbox's stale local `main` ref (210/0 once current).

**Next (each needs nothing from the Owner unless said)**
1. Owner: **n72d** (v12.23), n48e, n48f (v12.22), n74a, n75a, n71b, n72c, n73a, n76a, and the older n69b, n70b, n67a, n61c, n66a, n68b, n61b, n63a, n65a, n68a, n58c, n60a, n61a, n62a, n64a. MSA J64 waits on the Owner's taps.
2. **Still red on `main`**: `bookmark-marks-back` 12 (red at v12.19 too: on a phone the back label in the Read bar takes a line of its own, `sharesLine:false`, 5 lines — may be a real layout regression; screenshot it before deciding), `landing-drawer-row-resized-wheel` 1 (red at v12.19 too: on a PC a wheel dragged to 420px comes up at 346 — the landing window caps it?), `landing-drawers` 246/28 (not yet looked at), audit-part15's intermittent "lemma-wide word progress" page error.
3. Then the PCF rule "when no job is left, audit feature by feature (the User Manual is the checklist)".

**Owner messages this session (carry1):** none arrived (none in the PCF since 22 Oct 11:56 pm UTC; none in this session).

**Lessons**
- **A suite that crashes reads as "N failed" in a summary line and hides everything after it**: `behaviour.mjs`'s "907/7, same as main" was carried as a baseline while sections 45–56 had stopped running. Read the LAST lines of the log, not the count.
- **A hidden twin is not a broken button**: when a control steps aside for an equivalent one on screen, teach the harness which one a reader presses (`READ_TOOL_TWINS`), not each suite.
- **A contrast probe must blend see-through backgrounds** over what is under them; reading `rgba(…, 0.14)` as solid gave a false 2.85:1.
- **This sandbox's local `main` ref can be days stale** (here #998): any check doing `git show main:…` then compares against an old page. `git branch -f main origin/main` first.
- **An unproven mutation can be a coincidence of sizes**: `noframe` passed because a 1000px home rect, clamped into a 998px frame, happens to fill it; the frame branch only matters below 900px, so the suite's home rect is 860 wide.

## LATEST UPDATE — 23 Oct 2026, 12:40 am Sydney, session `session_011rXL5Ag47YfqVMmMBdLMQj` (v12.22 merged; HANDOVER) — superseded by the 23 Oct 3:50 am block above, kept as history

The Owner said "You can now resume your job where you were paused" (~11:30 pm 22 Oct), so this session (summarised once) built **MSA J48 round 3** instead of handing over, and hands over now (cost86/hand119).
**`main` is v12.22 (PR #1020, merge `8bd29981`, 12:27 am 23 Oct); QR build-from-msa run #20 succeeded at 12:28 am; QR's 20 checks 20/20 on the build. Next release: v12.23.** The PCA is `session_019xuGwr6uFeQUpKmERwBPxX`.

**v12.22 = MSA J48 round 3** (CHANGELOG v12.22 has the detail): Approaches | Vocabulary switch (`#wheelKindRow`, moved by script: `#wheelKindTitleSlot` in the Wheel window's title bar ≥900px, the top of the Wheel ▴ drawer below — a row above the wheel cost it up to 57px / 22%, wheel-centre caught it); `renderVocabWheel()` (9 steps, green fill by new words or all up to it, `mmsa.vocabWheelFill.v1`; ✓ when all words known; segment → Learn next on that step, ← Back); gold Word-by-word fill on the Āyah Wheel (`ayahWheelWordFraction()`, memory only); `vocabBadgeHtml()` on Learn next and KYS; Monitor's Vocabulary table (`app/js/vocab-known.js`). Pure figures in `learn-next.js` (`vocabStepFigures`, `vocabStepFill`, `vocabBadgeFigures`). New suite `vocab-wheel-browser` 114/0, 13 mutations.

**Next**
1. Owner: **n48e** (check round 3) and **n48f** (switch on a phone: A drawer as built / B a row above the wheel, the demo). Plus the list in the 11:20 pm block below.
2. **J72 sweep, rest** (Hadith, Dua, Seerah, Asma pop-ups to the home size with ← Back).
3. Pre-existing reds on `main` (below), plus `landing-drawers` 246/28 and `landing-drawer-row-resized-wheel` 12/1 (both the same on v12.21).

**Lessons**
- **An unproven mutation can mean dead code, not a weak check**: `nofit` stopped failing once the switch left the wheel's column; the re-fit it guarded had become unreachable, so it was removed rather than kept "just in case".
- **A seed must be able to tell two rules apart**: "all words of the step" vs "only its new words" agree when words 1–25 are known; leaving word 11 out separates them (the `passed` mutation).
- **Running 24 browser suites at once in this sandbox makes some crash on timeouts**: re-run them one at a time before believing a crash.

## LATEST UPDATE — 22 Oct 2026, 11:20 pm Sydney, session `session_011rXL5Ag47YfqVMmMBdLMQj` (v12.21 live on MSA AND QR; HANDOVER) — superseded by the 23 Oct 12:40 am block above, kept as history

Took over 8:48 am 22 Oct from `session_01NRUt1vXovcsHryRwq8E6J6`. Handing over at ~40% context (cost86/hand119).
**`main` is v12.21, live on MSA and QR since 11:18 pm 22 Oct (PR #1018, merge `bddfe2ac`; QR build-from-msa dispatched; QR's 20 checks 20/20 on the build). Next release: v12.22.** The PCA is `session_019xuGwr6uFeQUpKmERwBPxX`.

**Released this session**
- **v12.20** (PR #1017, merge `ff720dd0`, live 10:58 am; QR 20/20): MSA J71 (the Notes window from the Āyah card takes the card's place, `ayahCardRectJustNow()`; top-bar search over every Map note, "📎 Attach" = `attachStudyNoteToUnit()` → `createNoteSource` reference; on a computer the tabs and the note's tools on one row, `.jm-host-tab`, `mmsa-pane-tabs`/`-hello`), J72 (resize handles in a frame over the window's edge, `[data-popup-win-frame]`; ONE shared home rect `app/js/home-window.js`, `SHARED`, the landing window `home: "self"`; menu links `navBack=1` + `mountNavBack()`; ← Back on the Read list, KYS, Āyah card), J73 (Vocabulary's buttons never await the review-schedule read; `VOCAB_REVIEW_WAIT_MS` 8 s; stub `window.__stubHangCols`). PCA change notice sent (shared note scripts).
- **v12.21** (PR #1018, live 11:18 pm; QR 20/20): MSA J74 (n72b B: menu pages as windows at the home size over the landing screen, `app/js/page-window.js`, `?inWindow=1`; Mapping My Journey keeps its tray), J75 (Meaning flow on a phone in one row, `#readBar::before` break; ☰ "Surah" and "Eng" below 480px, `paintShortReadLabels()`; ↑ Previous page / ↓ Next page; no dashed line above the first label; no nav rule below 600px). Also cleared 40 stale failures on `main` (read-list-button, read-contents: 36px → 40px; audit-part12: J70's Full text). J76 answered (mouse writing already works; n76a asked).
- New suites: `popup-home-size-browser`, `vocab-buttons-open-browser`, `page-window-browser`, `read-meaning-one-row-browser` (each mutation-proven). Many updated in place (listed in CHANGELOG v12.20/v12.21). QR: edits #8a/#8b re-anchored; QR checks `links-browser`, `approach-window-browser` updated in place.

**Running / next (each in its PCF job)**
1. Nothing in flight. Owner checks: **n71b, n72c, n73a** (v12.20), **n74a, n75a** (v12.21), **n76a** (writing: A keep / B write over the example), and the older n69b, n70b, n67a, n61c, n66a, n68b, n61b, n63a, n65a, n68a, n58c, n60a, n61a, n62a, n64a.
2. **MSA J48 round 3 is DUE** (agreed for after the usage reset, Thu 22 Oct ~7 pm, plan j48p10): this session's worker restarted around then and it was not started. It is the next session's first job (step 2 check needs n48e).
3. **J72 sweep, rest**: Hadith, Dua, Seerah and Asma pop-ups to the home size with ← Back (the Writing sheet stays full screen, decision 83).
4. **Pre-existing reds on `main`** (offered to the Owner): bookmark-marks-back 12, audit-part14 8, audit-part1 4, read-window 4 (contrast of "Before Al-Fātiḥah" 2.85:1), global-approach-card 2; audit-part15 intermittent page error (lemma-wide word progress, "A valid, bounded Surah ayah range is required").

**Owner messages this session (carry1), each filed in the PCF job named**
1. ~9:10 am: the Mastery Wheel window ("resizeable from all side and all corners … this size globally for all pop-ups … global check … same size … back button") → J72 (released v12.20).
2. ~9:35 am: Vocabulary ("opens to this wide screen, make it open popup as the same standard size"; "Learn, Practice or Step test buttons do not do anything") → J73 (released v12.20).
3. ~11:05 am: "n71a: A. n72a: A, n72b. B" → J71/J72 recorded; n72b B built as J74 (v12.21). Same message: "Is it possible to enable writing through mouse in PC and Laptop?" → J76 (answered; n76a).
4. ~11:10 am: two phone screenshots of the Meaning flow ("Make one row of buttons … Page number twice … Tiny line takes space") → J75 (v12.21).
5. Evening: "How to orgsnise buttons in one row? Write only 'Surah', discard ' list', For English, write only Eng. Mushaf only icon." → J75 part 2 (v12.21).

**Lessons**
- **Never switch a checkout's branch while its suites run against it**: the served files change mid-run and the results are invalid. One worktree per job, each on its own port (this session: 8083 for the work, 8084 a clean `main` for baselines).
- **Compare a red suite with `main` at the SAME version before calling it yours**: here 7 suites were already red on v12.20; audit-part12 had been red since J70 (v12.19) unnoticed.
- **A "shared" state needs a gesture guard**: the landing window re-took the shared rect in the middle of its own drag (a ResizeObserver refit) and snapped back; a `gesture` flag fixed it.
- **A delegated click handler near the target runs before a document-level one**: the page-window handler on the nav would have taken Mapping My Journey from its tray (journey-tray.js listens on document); exclude it, and check it.
- **A test that seeds a remembered rect must seed the shared one too** once windows share one; and a selector `a[href$=".html"]` breaks the day a link gains a query (`navBack=1`): use `^=` or the pathname.
- **`pkill -f` with a pattern in your own command line kills your own shell (again, exit 144)**: kill by PID from `pgrep` + `/proc/<pid>/cwd`.

## LATEST UPDATE — 22 Oct 2026, 8:45 am Sydney, session `session_01NRUt1vXovcsHryRwq8E6J6` (v12.19 live on MSA AND QR; J71 demo next; HANDOVER) — superseded by the 22 Oct 11:20 pm block above, kept as history

Took over 6:31 pm 21 Oct from `session_017XmUaxwDGhjaQExeKYwYJj`. Handing over at ~40% context (cost86/hand119).
**`main` is v12.19, live on MSA and QR since 8:39 am 22 Oct (build-from-msa dispatched after merge `40ef7bb1`). QR's 20 checks on v12.19: the result is in the PCA message "PCA ▸ handover ready" (v12.17 and v12.18 were 20/20). Next release: v12.20.** The PCA is `session_019xuGwr6uFeQUpKmERwBPxX`.

**Released this session**
- **v12.17** (PR #1013): MSA J67 (Builder #1007, PR #1011 merged inside it; the Āyah card as a window), J66 part 2 (Bangla আ in 13 Hadith places; three Hadith pullers mend it; HadeethEnc re-hashed over the record as stored), J61 part 2b (the rest of the Word card's small Arabic at 90%, `--wc-small-ar`). Also `word-card-sense-arabic` fixed (hidden "+ N more" chips measured 0px; red on `main` before).
- **v12.18** (PR #1014): MSA J68 part 4 (Builder #1008, PR #1012; the Read view's Notes pane as a window). Architect fix: `WINDOW_FROM = SIDE_FROM` (1100px), so a tablet keeps the full-screen pane. PCA change notice sent (`read-note-pane.js`).
- **v12.19** (PR #1015): MSA J69 (Taṣrīf person blocks as plates, five `tbody` blocks; "Basic form: فَعَلَ" at the START of the Form line / a noun's shape sentence, `conjBasic`, ← Back) and J70 (the Āyah card as a window opens at 92%, key `mmsa-ayah-window-v2`; bars 1-3; two panes with a splitter, `mmsa-ayah-panes`; full text left with Translations / Word by word `details`, `mmsa-ayah-ft-open`; ⤢ / 📖 = text across the card, the other half a bar above; Related āyāt a pull-down above 2; card under 560px stacks). New suites `word-card-tasrif-blocks-basic-browser` (100/0, 8 mutations), `ayah-card-panes-browser` (35/0, 10 mutations). Updated in place, each with its reason: `ayah-card-window-browser`, `quran-ayah-action-sheet-browser`, `word-card-ayah-card-ways-back-browser`, `word-card-tasrif-noun-browser`.

**Running / next (each in its PCF job)**
1. **MSA J71 — the first job of the next session, a DEMO** (the Owner's message 22 Oct ~8:10 am, a PC screenshot of "Notes on 2:18" opened from the Āyah card, three empty spaces circled): (1) the Notes window (`#readNotePane`, `app/js/read-note-pane.js`, the `journey-map.html?embed=1` frame) opened from the Āyah card's 📝 Note takes the Āyah card's exact rect (`mmsa-ayah-window-v2` / the card's live rect); (2) use the three empty spaces: the top bar's middle gets a search box; the tab bar (Notes · Track this āyah) also carries the note's tools grouped (‹ › · 🔍 sort copy attach · ＋ · Done ⋯), so the separate tool row goes; the formatting row moves up so the title and body start higher — "show your best elegant, distinctive design"; (3) the top bar's search finds any other Map note to attach / tag to this āyah. Build in the real app on a branch, screenshots on a computer, ask n71a. **Shared note scripts** (`read-note-pane.js`, `journey-map.html`, `note-window.*`): QR pins a copy, so a PCA change notice with the release.
2. **QR's 20 checks on v12.19** (run locally after the merge): if any failed, the PCA message names it; fix first.
3. **MSA J64**: the Owner's taps (n64a). **MSA J48 round 3**: from Thu 22 Oct ~7 pm (j48p10); step 2 needs n48e (PCA 8:30 am Thu).
4. Owner checks open: **n69b, n70b** (v12.19), n67a, n61c, n66a, n68b, n61b, n63a, n65a, n68a, n58c, n60a, n61a, n62a, n64a.

**Owner messages this session (carry1), each filed in the PCF job named**
1. ~7:05 am 22 Oct: Taṣrīf screenshots, "Can you give each block a distinctive look? …" and "place this Fa A' La as the basic form under Tasirf …Demo" → J69 (released).
2. ~7:25 am: "Only thing is this buttons take another row." → J69 (fixed: the button sits at the start of an existing line).
3. ~7:35 am: the Āyah card's eight points ("appears like that … two equal panes … full Text on the left … squeezing the right half to a bar above … Tidy the 2nd topbar … button groups as the 3rd bar … left side blocks to the right half above 'related Ayat' … Related Ayat as Pull-down") → J70.
4. ~7:50 am: "Forgot to attach the image but you did exactly, good without it. Enable the full text with translations and WbW expand/collps. Build it." → J70 (released).
5. ~8:10 am: the Notes window from the Āyah card (same size and place, three empty spaces, search to attach Map notes, "Demo") → J71 (recorded; demo next).

**Lessons**
- **`pkill -f "serve.js"` from a Bash command kills that command's own shell** (its command line contains the pattern): stop servers by PID, or with a pattern the command itself does not contain.
- **A deliberate layout change makes old checks describe the old layout**: J70 needed four suites updated in place (Status measured from a hidden sibling read 341px; 📖 no longer opens the pop-up on a PC; bar 2 is one line). Run every suite that opens the changed surface, at a PC width AND a phone width, before releasing.
- **A mutation that changes one CSS property can be unproven when another rule still holds the layout** (bar 2: `wrap` alone did not wrap, because the tools' basis was already `auto`): mutate the whole rule group the feature added.
- **A probe that measures "the element before X" breaks when a hidden element is inserted before X**: measure from a named element.
- **Insert a control into existing text at the START of the line**: at the end it can still wrap onto a row of its own on a phone (the longer "← Back to …" did).

## LATEST UPDATE — 21 Oct 2026, 6:25 pm Sydney, session `session_017XmUaxwDGhjaQExeKYwYJj` (v12.16 live on MSA AND QR; Builder round #1007 running; HANDOVER) — superseded by the 22 Oct 8:45 am block above, kept as history

Took over 4:46 pm 21 Oct from `session_01LzpvsLYG9iahYhnxMrNNHH`. Handing over at ~45% context (cost86/hand119).
**`main` is v12.16, live on MSA (6:18 pm) and QR (6:18 pm, build-from-msa run 14); QR's 20 checks on the v12.16 build: the result is in the PCA message "PCA ▸ handover ready". Next release: v12.17.** The PCA is `session_019xuGwr6uFeQUpKmERwBPxX`.

**Released this session: v12.16** (PR #1009, merge `d90228bd`): MSA J61 part 2a (verb Taṣrīf Arabic at 90%; one-tense verbs 1.45×, J46), J63 (Mushaf tools card; Builder #1004 hit its 90-minute limit after pushing, finished from `builder/issue-1004-run-1626`), J65 (the Study poster's "Āyah on top", half and half, `TOP_SHARES`/`WORDS_K_MIN`), J66 part 1 (Bangla আ in one piece in 14 Qur'an word meanings; `pull.js` `bnText()`; indexes rebuilt), J68 parts 1–3 (Note title "Quran 2:255 - Al-Baqara:", wrapping title, the Āyah card's Copy chooser). New suites, each mutation-proven: `word-card-tasrif-verb-arabic-size-browser`, `ayah-poster-top-browser`, `ayah-note-title-copy-browser`, `bangla-two-piece-aa`. PCA change notice sent for the shared note scripts (J68). What's New line written. Owner checks: **n61b, n63a, n65a, n68a** (and still open n58c, n60a, n61a, n62a, n64a).

**Running / next (each in its PCF job)**
1. **MSA J67, Builder round #1007** (dispatched 5:46 pm, run 1632): the Āyah card as a window on a PC (float-window.js, 8 handles, remembered rect, two columns when wide). When it lands: review by measurement, release v12.17. If it opens no PR, finish from its `builder/issue-1007-*` branch.
2. **MSA J68 part 4, Builder round #1008** (issue written): the Notes pane as a window. Dispatch it as soon as #1007's run ends (the Builder queue holds one waiting run, and a merge's bot comment can cancel a waiting dispatch, so do not queue it behind a running one).
3. **MSA J66 part 2**: the same two-piece আ in 13 Hadith Bangla places (`tools/hadith-data-pull/output/translations/{muslim,nasai,tirmidhi}/bn`, `hadeethenc/bn`, `dua/words-22.json`); mend in each puller as `pull.js` does, widen `bangla-two-piece-aa`'s DIRS; check those outputs for sha manifests first.
4. **MSA J61 part 2b**: the rest of the Word card's small Arabic, measured on a computer: WbW facts line 48–65%, part names 53%, Learn next 57%, Family "who" 57%, Depth's iʿrāb 45% and book titles 53% (`.word-card-fact-ar/-sub`, `.word-card-part-arname`, `.word-card-learnnext-ar`, `.word-card-family-who span`, `.word-card-irab bdi`, `.word-card-book-t`). Same token approach as part 2a.
5. **MSA J64**: the Owner's taps (n64a). **MSA J48 round 3**: from Thu 22 Oct ~7 pm (j48p10); step 2 check needs n48e (PCA 8:30 am Thu).

**Owner messages this session (carry1), each filed in the PCF job named**
1. ~5:15 pm: the poster screenshot, "Enable the poster with Arabic, Eng and Bangla options single and multiple to choose from over the words. Try to keep half of the page for Ayah and half for words" → J65 (released); the broken আ in the same screenshot → J66.
2. ~5:28 pm: "Ayah Card: … resizeable from every corner and everyside … moveable … Then organise the features/ buttons" → J67 (Builder #1007).
3. ~5:40 pm: the Note view: title "Quran (Surah): Ayah - Surah Name:", title wrapped, copy the Arabic (one or several), Note view movable/resizable → J68 (parts 1–3 released; part 4 = #1008).

**Lessons**
- **Chrome does not start a text selection on a `<button>`**, and every Read-view Arabic word is one: a drag that starts on a word copies the Arabic alone, one that starts beside it copies everything. A Copy chooser is the reliable answer; turning the words into spans would be a wide behaviour change.
- **An Āyah card tile closes the card first** (`fire()` calls `onClose`): a dialog opened from a tile must reopen the card on close (`openAyahActionSheet("S:A", half)` takes "S:A", not the record key). The card now keeps keyboard focus across its own re-renders (`keepFocus`, like `keepScroll`).
- **A worktree per job, each on its own port (8083, 8084, 8085)**, kept the long suites honest while three jobs were built in parallel; two browsers at once were fine, three or more crashed one suite ("Target page, context or browser has been closed", 33 false fails).
- **`[data-x]` as a test selector also matches a container carrying the same attribute**: the poster div has `data-ap-top` too; scope to `button[data-ap-top]`.
- **A new rule can break an older Owner rule silently**: J61's 90% made J46's "one-tense at least 1.4× bigger" false on a computer; only the old suite caught it.

## LATEST UPDATE — 21 Oct 2026, 4:30 pm Sydney, session `session_01LzpvsLYG9iahYhnxMrNNHH` (v12.15 live on MSA AND QR; Builder round #1004 running; HANDOVER) — superseded by the 6:25 pm block above, kept as history

Took over 2:47 pm 21 Oct from `session_012pLhEYVFHKJ8KbEvMua2kF`. Handing over at ~40% context (cost86/hand119).
**`main` is v12.15 (v12.14 live 4:29 pm; v12.15 is QR's offline list, see below). Next release: v12.16.** The PCA is `session_019xuGwr6uFeQUpKmERwBPxX`.

**Released this session**
- **v12.13** (PR #1003): MSA J58, Bangla transliteration everywhere (`app/js/quran-translit-bn.js`) with a Latin | Bangla | Both
  choice, and the poster menu as one line. Built by Builder round #1001; **its GitHub credentials expired (401) after its third
  push, so it opened no PR**; the Architect finished it from `builder/issue-1001-run-1620`, applying the two mutation anchors
  the Builder listed in its comment on #1001. Owner check `n58c` open.
- **v12.14** (PR #1005): MSA J60 (Family: one measured row of places per meaning + "+N more", a plate per meaning,
  `fitWordCardFamilyRows()`; WbW always coloured, the Colour tick and colour-key line removed), J61 part 1 (Taṣrīf noun-box
  Arabic at 90% of the main word: `--wc-head-ar` / `--wc-tasrif-ar`; whole case names at 320px), J62 (QCR "Level", ids
  `nonmuslim` and `nonmuslim13`, additive). Owner checks `n60a`, `n61a`, `n62a` open.
- **v12.15** (QR only): QR's 20 checks on v12.14 were 19/20; `asma-offline-browser` found that J58's new
  `app/js/quran-translit-bn.js` was in neither of QR's offline lists (`apps/qr/site/app/sw.js` SHELL and PRECACHE), so QR's
  Asma page (via `asma-cited-ayat.js`) and Word card (via `quran-word-card.js`) would miss it offline. Added to both;
  asma-offline 58/0, qr-offline 36/0, one-worker 42/0, upgrade 85/0. MSA's own worker caches by folder and was not affected.
  **After it merges: dispatch QR's `build-from-msa.yml` and confirm QR serves v12.15** (if this session could not).
- Owner checks done: **n59a** (v12.12 ⓘ) and **n57a** (v12.11 Go to its āyah): "both legend n go to works"; J57 and J59 closed.

**Running / waiting (each in the PCF job named)**
1. **MSA J63, Builder round #1004** (dispatched ~4:20 pm): the Mushaf view's ⋯ tools card loses its Bookmark tile (the
   toolbar 🔖 stays), gains an "Attach to QCR" 📚 tile (opens `openQcrPopup` with Back to the āyah), and the floating Back
   pill is a bigger arrow-only ← below 600px (text kept as aria-label/title). Spec in #1004. Review by measurement, then
   release v12.16. If the Builder loses its login again, finish from its pushed branch as with #1001.
2. **MSA J61 part 2** (the Owner, ~4:10 pm: "Arabic bigger in Tasrif? Yes. And to other places where it was that small."):
   the verb Taṣrīf (conjugation) table, then a measured sweep of every Arabic word in the app much smaller than its
   screen's main Arabic, each sized off a token as part 1 did, with a suite like `word-card-tasrif-arabic-size-browser`.
3. **MSA J64** (the Owner, ~4:22 pm: rename the QCR group "Inna Fi Zalikal Ayah" to "Inna Fi Zalikah La Ayah - Mu'min", and
   add "… - Non-Muslim"): these are the Owner's own Firestore data, which a session cannot write; n64a gives the app's own
   taps (Explore → QCR → ⋯ → ✎ / +). If they tick C ("make it a button"), that is a build round.
4. **MSA J48 round 3**: AGREED, build from Thu 22 Oct ~7 pm (plan j48p10; demo branch `claude/j48-round3-demo`). Step 2
   check: the PCA reminds the Owner Thu 8:30 am; need `n48e`.
5. Owner checks open: n58c, n60a, n61a, n62a, n64a.

**Owner messages this session (carry1), each filed in the PCF job named**
1. ~2:55 pm: the phone queue question (answered: type and Send while Claude works) + Family one row/"x more"/plates + WbW
   always coloured, no tick, no "stem, particle" line → J60.
2. ~3:35 pm: "Make the Arabic bigger as the equal size of the main word itself (may be 10% less)" + "both legend n go to
   works" → J61; n59a/n57a ticked A.
3. ~3:45 pm: "QCR: Rename Yr Level to Level. Add 'Non-Muslim- 13-yo' as a level." → J62.
4. ~4:10 pm: Taṣrīf Yes and everywhere small (→ J61 part 2); "J62. Add another level for only 'Non-Muslim'" (→ J62,
   done); the Mushaf card screenshot (→ J63, Builder #1004).
5. ~4:22 pm: rename the QCR group to "… - Mu'min" and add "… - Non-Muslim" → J64.

**Lessons**
- **QR's checks serve the QR build on port 8082** (`tools/apps/serve-app.mjs`). A second `serve.js` for a worktree on 8082
  makes them test the wrong site and fail by the dozen. Use 8081/8083, and stop every extra server before `run-all.sh`.
- **A worktree's test server is not the main checkout's**: before believing a red run, ask which directory the port
  serves (`/proc/<pid>/cwd`). One J62 run went red only because 8081 was an older worktree.
- **A hidden control is not a tap target**: `quran-word-card-rendered` counted J60's `[hidden]` "+N more" buttons as 0px;
  it now measures only rendered buttons (updated in place).
- **Run QR's 20 checks BEFORE merging a round that adds a module**: QR's worker has fixed file lists, so a new `.js` an
  Asma or Quran page imports must be added to `apps/qr/site/app/sw.js` (SHELL and/or PRECACHE) in the same round. J58 missed
  it and needed v12.15. Write that into the next Builder spec that adds a file.
- **Never `pkill -f` a pattern that is also in your own command line**: it kills your own shell (exit 144), and every
  step after it silently does not run.
- **A new check can be blind on its first run**: J61's column-head check read the `<th>`'s own text node, but the name is in
  a `<span>`; its mutation went UNCAUGHT and that is how it was found. Mutation-prove every check before believing it.

## LATEST UPDATE — 21 Oct 2026, 2:45 pm Sydney, session `session_012pLhEYVFHKJ8KbEvMua2kF` (v12.12 live on MSA AND QR; Builder round #1001 running; HANDOVER) — superseded by the 4:30 pm block above, kept as history

Took over 12:43 pm 21 Oct from `session_01YZYYGbS7PEgU5srQjy3pkd`. Handing over at ~40% context (cost86/hand119), on the PCA's word.
**`main` is v12.12, live on MSA and QR (1:41 pm). Next release: v12.13.** The PCA is `session_019xuGwr6uFeQUpKmERwBPxX`.

**Released / merged this session**
- **v12.12** (PR #999): MSA J59, the Word card's Legend is a round 40px ⓘ in the header beside "This āyah ⋯"
  (`legendButtonHtml()` / `legendBalloonHtml()` in `quran-word-card.js`; the balloon hangs from a zero-height
  `.word-card-legend-row` under the header, its pointer placed by `setWordCardLegend()` via `--wc-legend-arrow`; the
  colour row is not drawn when empty; a 320px container query keeps the header on one row). Suites: five-levels 286/0
  (5 mutations), wbw-rebuild 136/0, 14 more Word card suites green. Owner check `n59a` open.
- **PR #1000** (test only): QR's `one-worker-browser` visited `notes.html`, which QR no longer carries (PCA J71), and
  stopped on a 404 (red on v12.11 too). Now 42/0, mutation `split` still caught. QR's 20 checks are 20/20 on v12.12.
- J58 demo kept: `docs/reference/2026-10-21-j58-bangla-translit-and-poster-menu-demo.html` and the approved rules
  `docs/reference/2026-10-21-j58-bangla-translit-prototype.mjs`.

**Running / waiting (each in the PCF job named)**
1. **MSA J58 Builder round: issue #1001, Actions run 39535866610 (#1620), started 1:57 pm, IN PROGRESS at 2:43 pm, no PR
   yet.** Owner ticks n58b (session, ~1:55 pm, "J58:A1.2b3a"): 1A the rules as sampled for every word, marked "made by
   rules, being checked"; 2B the poster menu as ONE LINE that opens when tapped; 3A the first transliteration follows the
   app language. Spec in #1001. **Next step:** when its PR lands, review by measurement (the golden list for Al-Fātiḥah
   and Al-Ikhlāṣ in #1001 must match exactly; run `bangla-translit`, `bangla-translit-browser`, `ayah-poster-browser`,
   the Word card suites, governance and `apps-build-check`; LOOK at the poster menu at 320/390 and the Word card in
   Bangla), merge, allocate **v12.13** (`allocate-version.py`), write the What's New line, rebuild QR (dispatch
   `build-from-msa.yml`, then QR's 20 checks), and ask the Owner for one ❗ check in J58. If the run fails or opens no PR,
   read its log and either re-dispatch or build the rest yourself from the pushed branch.
2. **MSA J48 round 3: AGREED, build from Thu 22 Oct ~7 pm** (unchanged from the block below; demo branch
   `claude/j48-round3-demo` kept unmerged). **J48 check step 2**: the PCA's Owner reminder Thu 8:30 am; need `n48e`.
3. Owner checks open: **n59a** (v12.12 ⓘ), **n57a** (v12.11 Go to its āyah).
4. Own audit rounds paused until Thu 22 Oct ~7 pm (use108): Owner jobs and student-blocking bugs only.

**Owner messages this session (carry1), each filed in the PCF job named**
1. ~1:55 pm: "J58:A1.2b3a" → J58 n58b (comment n58b1) and plan j58p5; Builder round #1001 dispatched.
   (Two earlier Owner messages of ~12:42 pm, J58 n58a and the new J59, came through the previous session and the PCA's
   addendum; both are done or in hand above.) No other Owner message in the last 30 minutes.

**Lessons**
- **QR's checks can rot when a page moves home**: a check that walks pages must follow PCA J71's page list; a 404 stops
  the walk and hides the checks after it. Read a single failing QR check's log before calling it flaky.
- **The publish of a demo in the session scratchpad is not kept**: copy a demo into `docs/reference/` in the same PR.

## LATEST UPDATE — 21 Oct 2026, 12:40 pm Sydney, session `session_01YZYYGbS7PEgU5srQjy3pkd` (v12.11 live on MSA AND QR; HANDOVER) — superseded by the 2:45 pm block above, kept as history

Took over 12:15 am 21 Oct from `session_01TZ1fWztdUQb49mZBoChfqV`. Handing over at ~55% context (cost86/hand119).
**`main` is v12.11, live on MSA (12:33 pm) and on QR (12:34 pm). Next release: v12.12.** The PCA is
`session_019xuGwr6uFeQUpKmERwBPxX`. Nothing is running: no Builder round, no test run, no open PR.

**QR is now rebuilt by the session itself.** The Owner merged PR #996: `.claude/settings.json` on `main` allows
`mcp__claude-code-remote__add_repo`. At every MSA release: `add_repo QuranRevival/QuranRevival.github.io` (push), clone to
`/home/user/quranrevival.github.io` (then `fetch --depth=1000 origin main`), dispatch QR's `build-from-msa.yml` on `main`
with `msa_ref: main` (GitHub MCP `actions_run_trigger`), check `https://quranrevival.github.io/app/js/version.js`, and run
QR's 20 checks: `node tools/apps/build-app.mjs qr && QR_REPO=/home/user/quranrevival.github.io bash tools/apps/qr-verify/run-all.sh`
(20/20 on v12.10 and v12.11). The QR clone's own `CLAUDE.md` is the QR Architect's brief, not ours: we only build QR.

**Released this session**
- **v12.10** (PR #995): MSA J48 round 2, the Vocabulary review schedule in `quranVocabReview/{tenant}__{person}`
  (`app/js/vocab-review.js` pure, `app/js/vocab-review-data.js`; Learn next "Due today: N" + Review now; right → 1, 2, 4,
  8, 16 days, missed → tomorrow; practice state only). Suite `vocab-review-browser` 68/0, 13 mutations.
- **v12.11** (PR #997): MSA J57, the Word card's WbW "Go to its āyah {ref}" (`goToItsAyahButton()` in
  `quran-word-card.js`, a `data-word-occurrence-goto` link, so `goToWordOccurrence()` closes the card, rings the word and
  offers Back to Word Card). Suite `word-card-goto-ayah-browser` 35/0, 6 mutations.

**Running / waiting (each in the PCF job named)**
1. **MSA J48 round 3: AGREED, build from Thu 22 Oct ~7 pm** (the usage reset; Owner tick n48d "A. Fill: Keep both
   options. When: A"). The spec is J48 plan `j48p10` and the demo https://claude.ai/artifact/MptfKdYitcgWFPnhqrkp3u
   (`docs/reference/2026-10-21-j48-round3-demo.html`, branch `claude/j48-round3-demo`, not merged): (1) the Āyah Wheel's
   Word by word segment fills in gold by the āyah's words known; (2) a second display, the **Vocabulary Wheel**: 9
   segments = the 9 Learn next steps, each filling in green, ✓ when the step is passed, the share of the Qur'an in the
   centre, an **Approaches | Vocabulary** switch above the Wheel, a segment opens its step in Learn next with ← Back,
   and a **fill switch** under it ("the step's new words" default | "all words up to it"), remembered per device;
   (3) the badge at the top of Learn next and on Know Your Status; (4) a Vocabulary table on the teacher's Monitor
   (words known, share, steps passed, due today, last practised). **A step counts ✓ when all its words are Achieved**
   (no new store; told to the Owner, who may say otherwise). No Rules change.
2. **MSA J48 check step 2** (Due today → Review now) on Thu 22 Oct: the PCA set the Owner's reminder for 8:30 am
   (`trig_015dVbffcCTCDEhq8epxwrwz`). Need `n48e` stays open until then.
3. **MSA J57 check** (need `n57a`) and **MSA J58** (need `n58a`): Bangla transliteration everywhere + a tidier poster
   menu; waits on the Owner's ticks. Found: the only transliteration is Latin, from quran.com's word data; no Bangla
   source exists in the repo. Recommended 1A: generate it from the Arabic by fixed rules, sample first. Poster menu: demo
   first (3A).
4. Own audit rounds stay paused until Thu 22 Oct ~7 pm (use108): Owner jobs and student-blocking bugs only.

**Owner messages this session (carry1), each filed in the PCF job named**
1. ~6:45 am: "J48: Demo for 1 and 2" → J48 n48c, demo v1.
2. ~7:05 am: "1B. also another Wheel display should show the progress of the 9 segments. 2A. yes. Demo again" → J48, demo v2.
3. ~7:15 am: "A. Fill: Keep both options. When: A" → J48 n48d, round 3 agreed.
4. ~7:30 am: the QR Actions screenshot, "QR: Is that it?" → the Owner ran build-from-msa #8; QR on v12.10 at 7:36 am.
5. ~8:00 am: "QR update: Allowing permission to the session to do itself." → add_repo succeeded; PR #996 merged by the Owner.
6. ~8:20 am: "What exactly you want from me about J48 and J52-J56 … highlighted … dim all other" → one ❗ check per job, the rest dimmed.
7. ~10:40 am: J48 step 1 works (reminder for step 2); J52 Bangla transliteration + menu → J58; J53, J55, J56 OK; J54 OK
   plus a Word card button to the āyah → J57 (released v12.11).
No Owner message in the last 30 minutes.

**Lessons**
- **This session cannot set reminders or wake-ups** (lineage depth 8 of 8): ask the PCA to set an Owner's reminder.
- **A one-off failure in a long suite is a claim, not a finding**: `audit-part12-words` failed one 390px Taṣrīf timing
  check on the J57 branch; it passed on `main` and on a rerun of the branch (500/0). Re-run once before blaming the round.
- **A background Bash run is stopped at its time limit, and a container restart stops it too**: push a branch before a
  long run, and run long suites one at a time.
- **The PCF highlights an open `needs` item, and `imp: true` adds ❗ Important**; `vis: "dim"` dims an entry. Never `hide`
  the Owner's text.

## 20 Oct 2026, 5:55 pm Sydney, session `session_01TZ1fWztdUQb49mZBoChfqV` (superseded by the 21 Oct 12:40 pm block above; kept as history)

Took over 12:23 pm 20 Oct from `session_01C356HZ` (PCA told; `p/mmsa.sessionUrl` and `p/qr.sessionUrl` set). Handing over
on the PCA's word (hand119). **`main` is v12.09, live on MSA (5:49 pm). Next release: v12.10.** The PCA is now
`session_019xuGwr6uFeQUpKmERwBPxX`.

**QR IS NOT REBUILT: it still serves v12.07.** In this session `add_repo QuranRevival/QuranRevival.github.io` (push) was
refused by the auto-mode permission check every time, including on the Owner's direct request, and so was adding a
permission rule to `.claude/settings.json` (a session may not widen its own permissions). I did not work around it.
The Owner was given two ways: run QR's `build-from-msa` workflow themselves (QR repo → Actions → build-from-msa →
`msa_ref: main`), or commit `{"permissions":{"allow":["mcp__claude-code-remote__add_repo"]}}` to `.claude/settings.json`
on `main` (it takes effect in the NEXT session). **First job of the next session: check `.claude/settings.json`, then
`add_repo` + clone QR, run build-from-msa, and run QR's 20 checks** (`node tools/apps/build-app.mjs qr && QR_REPO=<clone>
bash tools/apps/qr-verify/run-all.sh`). Without the clone 19 of the 20 run and pass against the v12.09 build;
`upgrade-browser` needs the clone. **v12.09 added `ayah-poster.html` to QR's pages** (`app/apps/qr.json`, and
`apps/qr/site/app/js/qr-links.js` QR_PAGES): check it is served on QR after the rebuild.

**Released this session**
- **v12.08** (PR #991): MSA J48 round 1, the Vocabulary module (Builder #983 run 1585, which opened no PR). Review found
  and fixed one defect (an open Word card was not redrawn when the Vocabulary sheet closed) and two checks that could
  not fail (`noring`, `lowtest`).
- **v12.09** (PR #992): MSA J52 Āyah posters (new `app/ayah-poster.html`, `app/js/ayah-poster.js`,
  `app/js/ayah-poster-image.js`), J53 the madda "^" (display via `lemmaText()`; the lemma KEY is unchanged), J54 the word
  from Learn next marked in purple + the middle view (`landVocabWord`, `setAppReturn` `onClear`), J55 Learn next to First
  2,020 = 95% + `formatShare` + Arabic on the left, J56 Practise this word asks ten questions (9 of 10 moves the word).

**Running / waiting**
1. **QR rebuild** (above): owed since v12.08.
2. **MSA J48 round 2** (the review schedule in the account): waits on the Owner's Rules paste (J48 need `n48b`).
   Build it against `quranVocabReview/{tenant}__{person}` once they say "Vocabulary rules are live". Round 3 after.
3. No Builder round is running. Own audit rounds stay paused until Thu 22 Oct ~7 pm (Owner jobs and student-blocking
   bugs only).

**Owner messages this session (carry1), each filed in the PCF job named**
1. 3:25 pm: "J52:1-4:A, 5.B.6. A print button in note prints the note. The same button in poster prints the Poster." → J52, v12.09.
2. 3:44 pm (screenshot): "Fix the sign." → J53, v12.09.
3. ~3:55 pm (screenshot): the word from Vocabulary in a distinct colour; land in the middle view → J54, v12.09.
4. ~4:20 pm (screenshot): next 500 words or how many make 95%; each word's own %; the word on the left → J55, v12.09.
5. ~4:35 pm (screenshot): "Only 3 questions! Can you make it to 10?" → J56, v12.09.
6. **5:52 pm (last 30 minutes):** "Add a permanent permission in this repo's settings to allow adding the QuranRevival
   repo with push access, then add it now and rebuild QR" → refused by the permission check (above); the Owner was told
   the two ways. Not yet filed as its own job: it is item 1 of "Running / waiting".

**Lessons**
- **A release PR's `verify` is red until it merges**: `programme-ledger` compares the ledger with `origin/main`, and the
  job stops at that first failure, hiding the rest. Run the other verify suites locally before merging (all green for
  v12.09), and confirm the pre-release head was green.
- **Mutation-prove the Builder's checks yourself**: 2 of its 13 could not fail (a ring check reading any place attribute;
  a fail case answering all wrong). An "all wrong" case cannot prove a threshold: put the fail case just under the line.
- **A new page must be added to `qr.json` pages AND `qr-links.js` QR_PAGES**, or QR's Āyah card links to a 404; and a
  title written in JS ("MSA — ") breaks QR's build: let `translateStatic()` translate the `<title>`.
- **Check the clock before every PCF time**: one status line said 4:35 pm at 3:35 pm (corrected in the next line).
- `audit-part15-asma-browser` "cited: no page errors" fails intermittently on `main` too (a word-progress console race,
  5 of 8 on `main`, 3 of 8 on the branch): a candidate audit item after 22 Oct.

## LATEST UPDATE — 20 Oct 2026, 12:20 pm Sydney, session `session_01C356HZaJsKM1dnZUNaQoMc` (v12.07 live on MSA AND QR; HANDOVER) — superseded by the 5:55 pm block above, kept as history

Same session as the 11:00 am block below, handing over (hand119; long context). **`main` is v12.07, live on MSA and QR**
(MSA 12:16 pm, QR 12:17 pm). **Next release: v12.08.** Releases this session: v12.05 (J41 J44 J45 J46 J47), v12.06 (J49),
v12.07 (J50 J51).

**QR access now WORKS.** The Owner said "QR updates. Do it yourself"; `add_repo QuranRevival/QuranRevival.github.io`
(push) then succeeded. A new session must call `add_repo` again and clone (`git clone --depth 1 ... /home/user/
quranrevival.github.io`, then `fetch --depth=1000 origin main` for `upgrade-browser`). Rebuild QR at every release:
`workflow_dispatch` of QR's `build-from-msa.yml` (input `msa_ref: main`) through the GitHub tools; it is live in ~1 min.
QR's 20 checks: `node tools/apps/build-app.mjs qr && QR_REPO=/home/user/quranrevival.github.io bash tools/apps/qr-verify/run-all.sh`
(all 20 green at v12.07). Running one QR check alone needs `node tools/apps/serve-app.mjs build/qr &` first.

**Running / next, in order**
1. **Review Builder #983 (MSA J48 round 1, Vocabulary module)** by measurement: run 1585 finished SUCCESS with 2 commits on
   `builder/issue-983-run-1585` (its own suite 65 checks) and NO PR. Open the PR, run its suite and mutations yourself,
   the Word card / Learn next suites before and after, and release it (v12.08) if sound.
2. **MSA J48 round 2** (review schedule in the account): Rules candidate merged (PR #986,
   `docs/governance/2026-10-20-vocab-review-DEPLOYMENT-candidate.rules`, `npm run vocab-review`); waits on the Owner's paste
   (J48 need `n48b`). Build round 2's code against `quranVocabReview/{tenant}__{person}` once they say "Vocabulary rules are live".
3. **MSA J52 (āyah posters)**: demo https://claude.ai/artifact/2wL8HGSG4mzwdvBHsAmzup, six ticks waiting (need `n52a`).
   No real āyah poster exists today (the Āyah card's 🖨 Poster prints a Note via the Dawah page). Build nothing until answered.
4. Own audit rounds stay paused until Thu 22 Oct ~7 pm (Owner jobs and student-blocking bugs only).

**Owner messages since the 11:00 am block (carry1), and what was done** — each filed in the PCF job named.
1. (9:27 am, to the previous session two minutes before its handover; found by the PCA) Before Al-Fātiḥah screenshot:
   "This was done before, but dropped due to MSA-QR back n forth … Fix it" → **MSA J49**, released **v12.06**.
2. (11:19 am) "QR updates. Do it yourself" → QR access attached; QR rebuilt at v12.06 and v12.07.
3. (11:19 am) Know Your Status screenshot: Approach pull-down, bigger text on a PC, window this size always → **MSA J50**, v12.07.
4. (11:19 am) Explore screenshot: one bar so the wheel can be bigger, screen this size always → **MSA J51**, v12.07.
5. (11:19 am) "Search what we built about Ayah Poster … two types … children with words meaning … Dawah … translation
   options for both" → **MSA J52**, demo, ticks waiting.

**Lessons**
- **A browser-stored size is lost on the Owner's reset office computer** (J44, J50, J51): a window the Owner wants "this
  size always" opens at a computed size every start (`fill` in note-popup.js and float-card.js), never a stored one.
- **A window sized to the screen's bottom sits under the Zab bar** (z 900): its resize corner could not be grabbed. Measure
  with `elementFromPoint` on every handle.
- **A `<select>` in a wrapping flex row takes its longest option's width** (the brief's own lesson, again): it pushed
  Know Your Status 93px sideways on a phone. The new suite missed it because its seeded names were short. Seed one
  real-length name, and measure the scrolling box itself, not just the page.
- **QR's checks could not run while QR was unreachable, and one went red unseen for a release** (J44 vs
  `approach-window-browser`). Run all 20 at every release now that the clone exists.
- **A message that reaches a session minutes before its handover can be lost**: the PCA caught J49. When taking over,
  read the old session's last user events (`list_events` kinds `user`) for anything after its handover block.

## LATEST UPDATE — 20 Oct 2026, 11:00 am Sydney, session `session_01C356HZaJsKM1dnZUNaQoMc` (v12.05 live on MSA; J48 round 1 with the Builder; round 2 Rules waiting on the Owner) — superseded by the 12:20 pm block above, kept as history

Took over 9:29 am 20 Oct (PCA told; `p/mmsa.sessionUrl` and `p/qr.sessionUrl` set). **`main` is v12.05, live on MSA**
(checked 10:48 am). **QR is NOT rebuilt for v12.05**: `add_repo` for QuranRevival was refused again in this session;
the Owner must allow it or run QR's `build-from-msa` workflow. **Next release: v12.06.**

**Done this session**
- Handover PR #984 merged. J41's last 4 mutations run (8/8 caught). `j47/learn-next-steps` merged into the release.
- **J45 display built by the Architect**: Builder #982 ran 90 min and pushed NOTHING. Branch `j45/family-combined`:
  one row per meaning group, purple renderings (from `lemma-sense-index.json` + `lemmas-index.json`, first use of Family
  only; `lemma-senses.json` is no longer fetched) beside the cards from a 700px card (container query), under them on a
  phone; Back restores the card's own scroll (`cardScrollTop` in the origin); group control 2×2 in the wide row.
  New suite `word-card-family-combined-browser` 97/0, 11 mutations caught. Updated in place: `quran-word-card`,
  `word-card-basic-rebuild-browser`, `word-card-five-levels-browser`, `word-card-intermediate-browser`,
  `word-card-sense-arabic-browser` (5 mutations re-anchored, caught).
- **QR edit 8b re-anchored** (J44's `fill: true` line had broken QR's build; found by running `build-app.mjs qr`).
- **v12.05 released** (PR #985): J41 J44 J45 J46 J47. Sweep of 40 Word card suites green except
  `quran-word-card-popup` 19/3 (same on `main`); `behaviour.mjs` 971/0. Done lines (W-T-P-E-O), status `report`,
  What's New `wn-v1205`.
- **J48 round 2 Rules candidate** (PR #986, merged; `firestore.rules` untouched):
  `docs/governance/2026-10-20-vocab-review-DEPLOYMENT-candidate.rules` (+31 lines, `quranVocabReview/{tenant}__{person}`,
  one doc per student, `words` map), `npm run vocab-review` (pass on candidate, fail on live, 11/11 mutations caught at
  their own lines), Owner guide `...-vocab-review-owner-publish-guide.md`. Owner asked in J48 need `n48b`.

**Running**
- **Builder #983 (J48 round 1)**, run 1585 from `main`, branch `builder/issue-983-run-1585` (pushing WIP early). Its
  first run (1581) stopped at once: the Builder may not run `git merge`, and the issue said to merge j47 (now on main).
  Review it by measurement when it lands; then round 2's code (schedule writes) once the Owner says the Rules are live.

**Lessons**
- **GitHub keeps ONE pending run per concurrency group**: a bot comment on any PR queues a `claude.yml` run that knocks
  a waiting `workflow_dispatch` out of the queue (run 1578 for #983 was lost this way). Dispatch when the group is idle,
  or check the run actually started.
- **The Builder cannot `git merge`**: never write "merge branch X first" in an issue; get X onto `main` first.
- **Run `build-app.mjs qr` on every release branch**: a shared-file change can silently break a QR edit's anchor.
- **A Back that restores the level but not the card's scroll** is a half way-back on a long level; the card scrolls in
  `.word-card-content`, not the mount.

## LATEST UPDATE — 20 Oct 2026, 9:30 am Sydney, session `session_01Y2PZz59DoDCLqadc337srK` (v12.04 live; v12.05 being assembled; HANDOVER at ~65% context) — superseded by the 20 Oct 11:00 am block above, kept as history

Took over 5:13 am 20 Oct (PCA told). **`main` is v12.04, live on MSA and QR** (checked 5:13 am). **Next release: v12.05**,
carrying J41 + J44 + J45 + J46 + J47 together. Nothing has been released this session.

**Where every piece is (all on GitHub)**
- **Merged to `main` (data only, no app change):** #979 J41 `noun-forms.json` (+ `noun-forms-data.mjs`, 23/0, 6 mutations
  caught); #981 J45 `lemma-sense-index.json` (+ `lemma-sense-index-data.mjs`, 12/0, 4 mutations caught).
- **Branch `release/v12.05`** = main + `builder/issue-980-run-1571` (J41 display, Builder; hit its 90-min limit, no PR;
  Architect reviewed: matches 1A 2A 3C) + `j44/wheel-default` + `j46/tense-toggle` (one conflict in the
  `renderQuranWordCard({...context})` line, resolved: both sets of keys) + a fix to the J41 suite's mutation mode.
  On it: `word-card-tasrif-noun-browser` **228/0**; its mutations dn-count, case-a-g, case-n, ink **caught**; no-this, lazy,
  back, overflow **still to run** (`node tools/i18n-verify/word-card-tasrif-noun-browser.mjs --lang=en --width=390 --mutate=NAME`,
  overflow at --width=320; caught = exit 1). Also green there: tense-toggle 22/0, wheel-fill 46/0, the two data suites.
- **Branch `j44/wheel-default`** (Architect): PC Mastery Wheel window fills the screen and the wheel is the largest that
  fits, at EVERY start (browser storage was being lost on the Owner's reset office computer). `wheel-fill-browser` 46/0,
  7 mutations caught.
- **Branch `j46/tense-toggle`** (Architect): Taṣrīf four-button toggle (All three · Past · Present · Command), one tense
  ~1.5× with person groups side by side, phone opens on the āyah word's tense (2A). `word-card-tense-toggle-browser` 22/0,
  6 mutations caught. Updated in place (2A is deliberate): word-card-conjugation (213/0), audit-part12 (500/0), audit-part9
  (64/0) press "All three" first at phone width.
- **Branch `j47/learn-next-steps`** (Architect, NOT yet merged into release/v12.05): seven toggle tiles 10/25/50/100/300/
  500/1,000, "All N / Only the new N", known rows a distinct green, "+x.x%" own share per word, Bangla. `learn-next-browser`
  updated in place, **182/0**, 4 new mutations caught.
- **Builder queue (one at a time):** issue **#982** J45 display (Family level side by side; dispatched 7:55 am, branches from
  main) then issue **#983** J48 round 1 (Vocabulary module; dispatched 9:25 am; told to merge j47 first). Look for branches
  `builder/issue-98x-run-*`; rounds often end with NO PR.

**Next steps, in order**
1. Finish J41's 4 remaining mutations on release/v12.05.
2. When #982 lands: review by measurement (its suite + mutations), merge it and `j47/learn-next-steps` into release/v12.05.
3. Full before/after of every `word-card-*` / `quran-word-card*` / `learn-next-browser` / `phone-width-overflow` suite.
   **Before (main at dc83709, 35 suites): all green except `quran-word-card-popup` 19/3 and `qr-stage1-hidden` (exit 1, needs
   QR_REPO).** Expect `word-card-five-levels-browser` to need an in-place update (it asserts the old Taṣrīf Not applicable
   text for nouns).
4. Release v12.05 (`allocate-version.py`), the What's New line (`p/mmsa.manual`), PR, merge, check live, Done lines
   (W-T-P-E-O) on J41 J44 J45 J46 J47, PCA change notice (note-pane scripts untouched).
5. **QR build-from-msa for v12.05: this session could NOT reach QuranRevival** (add_repo refused by the permission check).
   Ask the Owner to allow it, or to run QR's `build-from-msa` workflow themselves.
6. Review #983 (J48 round 1) when it lands. **J48 round 2** (review schedule in the account, Owner ticked 3A) needs a
   Firestore Rules candidate the Owner publishes (Owner Control Gate).

**Owner messages this session (carry1), and what was done** — every one is filed in the PCF job named.
1. J41 "1. A, 2.A 3. Show me the difference in those 99 between B and C" → B-vs-C page; **the 99 was my checker's error,
   the real count is 55** (44 were ـَانِ/ـُونَ that belong to the word, e.g. فُرْقَان, broken plurals قُرُون). Then "C".
2. Screenshot of the Mastery Wheel: "always the app starts with this page setting … in PC even after a new version" → J44.
3. Family-level screenshot: combine the two meaning sections side by side → J45 demos; "1.A, 2A", then "3.A" (no see-also).
4. Taṣrīf screenshot: Past/Present/Command as a toggle → J46 demo; "place [persons] side by side"; "2.A"; "You didn't show
   me the toggle" (marked it, two styles); "1. Four".
5. Learn next screenshot: "first 25 and first 50 … a 500 … toggle showing the words" → J47 demo; then "distinct color" for
   known + "% beside the word … Build it" (read as 1A 2A).
6. "Think this as a vocabulary learning module … practices … test … reconcile with the Word card and the Progress Wheel"
   → J48 proposal https://claude.ai/artifact/TMi8GbJ5KT2xCdLExw4vv6 ; "J48: A, both places, 2.A,3.A,4.A. Build per demo".

**Lessons**
- **A count is a claim about the checker first.** "99 wrong labels" was 55: an ending test that ignores whether the letters
  belong to the word itself. The Owner's "show me" exposed it; re-derive any number before it reaches the Owner.
- **A Builder suite's own mutation mode can be blind:** #980's exited 0 under every mutation and only printed a missing
  anchor. Make anchors throw and caught mutations exit 1 before trusting it.
- **A hidden copy of the Word card sits in the page;** a test must act on the VISIBLE one (waits and clicks matched the
  hidden previous card and timed out).
- **A deliberate default change (J46 2A) makes old suites fail for the right reason:** update them in place to press the
  view they measure, with the reason; never delete.
- **Builder rounds stop at ~90 min;** ask them to push early, and check `builder/issue-*` branches, not PRs.

## LATEST UPDATE — 20 Oct 2026, 5:15 am Sydney, session `session_01HkRaQdqcADEjR9dNPv4N5N` (v12.04; J40 and J43 released; HANDOVER) — superseded by the 20 Oct 9:30 am block above, kept as history

The same session as the 6:50 pm block below, handing over at about 40% context (hand119). **Nothing is running**: no
Builder round, no open PR; my last QR `build-from-msa` (run 5) was dispatched at 5:10 am for v12.04 — confirm both apps
serve v12.04 (`/app/js/version.js` on MSA, `/app/js/qr-version.js` on QR). **`main` is v12.04; next is v12.05.**

**Owner messages since the 6:50 pm block (carry1), and what was done**
3. "J40. Al Hamdulillah! Good! Build it." → read as the four recommended ticks 1A 2A 3A 4A (recorded under J40's needs);
   Builder #974, Architect fixes, **released v12.03** (PR #976): the purple "Learn next" line and the list of 4,832
   dictionary words. Live on MSA and QR at 3:07 am (GitHub's Actions queue delayed it ~30 min). J40 status `report`.
4. Three screenshots of the Word card on 14:42:11: "Make text bigger … place the text as a button to popup as baloon …
   legend … this is unusual. Fix." → **MSA J43**, Builder #975 (stacked on J40's branch), Architect fixes, **released
   v12.04** (PR #977): bigger word-by-word text, the ⓘ Legend balloon on every level, Family's per-meaning control =
   the main WORD PROGRESS control. J43 status `report`. The J38 small-phone question is closed by this (still one
   card-scroll at 320×640, recorded).

**Open, with nothing needed from the Owner:** **J41** (Taṣrīf for non-verbs): sources checked (plan line j41p2 in the
PCF) — next is a DEMO for the Owner: (1) this noun's own number/gender/case, which needs the word-features pull to keep
QAC's `gen`/`num`/`case` for nouns (it drops them today), and (2) "the forms of this word in the Qur'an" from the
existing form index. Build nothing past the demo until the Owner answers.
**Waiting on the Owner:** checks of v12.01–v12.04; QR J01 Bangla check page; J02, J05, J06, J07, J20, J22, J24; J35.

**Lessons from this stretch**
- **Builder rounds keep finishing in ~10–80 minutes with NO PR and unproven checks.** Every round this session needed the
  Architect to run the full suite set and add or fix mutations: #966 skipped "update every old suite", #974 shipped an
  empty `rootknown` mutation and a check that pressed a rootless word, #975 shipped its checks with no mutations.
- **A contrast check passes for ANY readable colour.** The Learn next line was gold (`.word-card-progress button`
  out-ranked its class) while its 4.5:1 check passed. Assert the RENDERED colour equals the intended token.
- **A "does NOT change" check needs a positive control that the action really happened** (a press on a word with no
  root writes nothing).
- **`pgrep -f "node serve.js"` matches its own command line** — start the server unconditionally in a fresh container.
- **GitHub's Actions queue can hold a Pages deploy for 30 minutes**; wait for the live version before saying "live".

## LATEST UPDATE — 19 Oct 2026, 6:50 pm Sydney, session `session_01HkRaQdqcADEjR9dNPv4N5N` (v12.02; J38/J39 and J42 released; J40 waits on the Owner) — superseded by the 20 Oct 5:15 am block above, kept as history

The MSA Master Architect took over at 11:27 am on 19 Oct (PCA told; `p/mmsa.sessionUrl` and `p/qr.sessionUrl` set).
- **`main` is v12.02. MSA and QR both serve v12.02 live** (checked 19 Oct ~6:32 pm). The next release is **v12.03**.
- **Nothing is running.** No Builder round, no open PR. My last QR build-from-msa run (3) was green.

**Owner messages this session (carry1), and what was done**
1. (Screenshot of the Read view on 36:8) "Enable Bookmark here for entire family and enable choice of unit" → filed as **MSA J42**, built (Builder #970, PR #972), **released v12.02**: "Everyone in the family" in the bookmark dialog, and This āyah · This page · This rukūʿ · Whole sūrah · This juz on every unit, Single Ayah included. Done line written; status `report` (the Owner checks).
2. (PCA-relayed General rule **lead120**, verified in `meta/global`) → "Module Leads" section in `CLAUDE.md` (#971).

**Released this session**
- **v12.01** (PR #969): the Word card's five levels, J38+J39. Builder #966 skipped its "update every old suite" point, so **part 3 (#968, tests only)** was added; the Architect fixed 5 suites itself. Done lines on J38/J39 (status `report`).
- **v12.02** (PR #972): J42 above. QR's `range-bookmark` check was updated in place (Range is the last of six choices).

**Waiting on the Owner**
- **J40 (Learn next list): four ticks**, demo https://claude.ai/artifact/1wdJRYHbK7wiYTceb3SZ8o (ticks in `p/mmsa/jobs/J40.needs`). Build nothing until answered.
- J38 small-phone question (in its Done line): at 320×640 the WbW can-do box puts the progress buttons one scroll down the card; keep, or make the box smaller there.
- The older list: QR J01 Bangla check page, J02, J05, J06, J07, J20, J22, J24, J35's Bangla letter names.

**Next with no Owner input:** J41 (Taṣrīf for non-verbs): first find a reviewed source the app may use, then a demo. Own audit rounds stay paused until Thu 22 Oct ~7 pm.

**Lessons**
- **A Builder's "update every other suite" point can be silently skipped.** Run every Word card suite before (on `main`) and after, yourself; 21 had gone red.
- **A release PR's `verify` is red by design** until merged (the ledger and brief guards read `origin/main`); the v11.39 PR was the same. Check locally that ONLY those fail, merge, then re-run them on `main`.
- **A check that fixes a number must join digit groups**: "1,642" never matches `/1642/`.
- **QR's Pages updates in about 1 minute; MSA's GitHub Pages can lag a few minutes behind the merge.** Wait for the state before reporting "live".

## LATEST UPDATE — 19 Oct 2026, 11:30 am Sydney, session `session_019bRvTeru2WnEYcsDmkiDys` (v11.39; J110 switched; J38/J39 building) — superseded by the 6:50 pm block above, kept as history

The MSA Master Architect took over at 10:56 am on 18 Oct. It hands over at about 40% context (cost86).
- **The PCA is `session_01HUvvFAYs3CSniCSwrgeKkk`.**
- **`main` is v11.39.** The next release is **v12.01** (v12.00 is unused).
- **The QR Architect is retired; the MSA Architect owns QR** (PCA, 19 Oct).
- **New MSA rule `carry1`** (the Owner): everything said in the Architect session is carried forward. The list below is every Owner message of this session, with what was done.

**Owner messages this session, and what was done**
1. 19 Oct, "A." (J110 `n110c`, switch):
   - released **v11.39** (#959) with `qr.json` live;
   - all 20 QR checks were green on that build.
2. "done" (J110 `n110d`, QR Pages source set to GitHub Actions):
   - ran QR `build-from-msa` (run 39176194092): build and deploy were green;
   - **quranrevival.github.io serves the QR built from MSA, v11.39**, checked live at 390 and 1280px;
   - J110 has its Done line;
   - QR J22 is closed, and `p/qr.monitor` is updated.
3. "Read Word card and its 4 levels … file the discussion in the Meeting and the build as a Job" (and "Rule for all msg in here to carry forward in NS"):
   - review in `meet/mmsa-wc-levels`, filed as job **MSA J38**;
   - rule **`carry1`** is in `p/mmsa.rules`.
   - **Correction made later in the session:** the WbW "words known" total was never inflated (each level keeps its own total). What a root tap does do is make every word of the root *show* as known, and put 151 words into that level's own line.
4. "Show me in demo …" → demo 1: https://claude.ai/artifact/2AakF2Q2cxz6gpCCyuXRT6
5. "did I miss something …" → demo 2, step by step: https://claude.ai/artifact/UFCz6XNErBppp8G89vG9QJ (demo 1 kept unchanged).
6. "I liked all your ideas … purple … keep 7 in queue" and the five-level idea:
   - J38 ticks 1A–6A; 7A became **MSA J40** ("learn next" list, queued);
   - five levels filed as **MSA J39**, with demo3 https://claude.ai/artifact/9VTQVtmKnvw7e4j59Wn11R
7. "All good except Morphology stays in depth … queue verb conjugation for non-verbs … start building now":
   - J39 ticks **1A 2A 3B 4A 5A 6A 7A**;
   - **MSA J41** (Taṣrīf for non-verbs) queued.
8. "Taṣrīf rules are live" → `firestore.rules` synced (#964).
9. "Add the Legacy App - v11 link to the menu" → #965, all 26 pages; legacy-links 169/0.

**J38 + J39, the Word card's five levels: the job in hand**
- The spec is `docs/reference/2026-10-19-word-card-five-levels-build-spec.md` (#960). **Build exactly as demo3, new parts in purple.**
- The five tabs: WbW · Root · Family · Taṣrīf · Depth. Stored ids: Root = `intermediate`, Family = `basic`, Taṣrīf = `tasrif` (new), Depth = `depth`.
- **Done and merged:**
  - Taṣrīf Rules candidate + emulator test + guide (#962), published by the Owner and synced (#964);
  - `legacy-v11/` (#963) and its menu link (#965).
- **Part 1** (Builder #961, branch `builder/issue-961-run-1532`, merged with main as **`j39/part1`**): the tabs and content.
  - Reviewed: its suite `word-card-five-levels-browser` is 86/0, and the content matches the spec.
  - It opened no PR, and it updated only `quran-word-card.mjs`.
  - **Not merged alone**, because its tabs already promise part 2's counting.
- **Part 2** (Builder **#966**, run 39180576999, dispatched ON `j39/part1`, started 11:23 am):
  - counting (Root, Taṣrīf and Depth never mark words known or move word totals; their lines read "studied N of 1,642 roots");
  - Family per-meaning marks;
  - **Taṣrīf gate opened** (the declaration is authorised in the issue);
  - every old Word card suite updated in place.
  - **Its PR should target `main` with parts 1 and 2 together.**

**Next steps for the new session**
1. Review #966's PR by measurement:
   - run its suites and every Word card suite yourself, plus behaviour, phone-width-overflow and qr-stage1-hidden;
   - QR build + `tools/apps/qr-verify/run-all.sh`;
   - look at the tabs at 390 and 1280px against demo3.
2. Merge.
3. Release **v12.01** with `allocate-version.py`, plus its What's New line.
4. Re-run QR `build-from-msa` (QR gets v12.01 and the v11 menu link).
5. Close J38/J39 with Done lines (W-T-P-E-O), and send the PCA the change notice.

**Waiting on the Owner:** QR J01's Bangla check page https://claude.ai/artifact/9KkSXMNe2MTYoPe1ZrwKfy, and J02, J05, J06, J07, J20, J22, J24 and J35's Bangla letter names.
**Credits:** US$2.27 in all; none used this session. Own audit rounds stay paused until Thu 22 Oct, about 7 pm.

**Lessons**
- **A Builder round can finish without a PR.** Check `builder/issue-<n>-run-<run>` branches, not only the PR list.
- **A round's branch is made from the ref it is dispatched on.** Dispatch on a part-1 branch to stack part 2 without merging part 1 to `main`, which Pages serves live.
- **Bot comments (chatgpt-codex-connector) start Builder runs on PRs.** They queue behind a dispatched round and do not cancel it.
- **An element screenshot of the Word card shows only its visible top**, because it scrolls inside itself. Read the panel text for the rest.

## LATEST UPDATE — 18 Oct 2026, 10:56 am Sydney, session `session_01FjtmD2u1VJcHGbzQJkNY6z` (J110 steps 1–4) — superseded by the 19 Oct 11:30 am block above, kept as history

The MSA Master Architect took over at 9:16 am on 18 Oct and hands over at 43% context, at the PCA's request; the Owner
has a new MSA job for the fresh session. **The PCA is `session_01HUvvFAYs3CSniCSwrgeKkk`.** `main` is **v11.37**, with
no release made this stretch. **MSA's next release is v11.39**: 11.38 is skipped in the ledger because frozen QR
already uses it. Nothing is in flight: no Builder round and no open PR.

**PCA J110 "One source, many apps" (PMS `p/pl/jobs/J110`)**
- **Steps 1–4 are merged:** #955 (`e180a71`), #956 (`07db1f1`) and #957 (`15c036a`).
  - `app/apps/msa.json` is today's MSA; `app/apps/qr.json` is QR's settings (status `draft`, `minVersion` 11.39).
  - `tools/apps/build-app.mjs` builds an app; `tools/apps/apps-build-check.mjs` (47/0, runs in `verify`) proves
    msa builds back byte for byte.
  - QR's own files are in `apps/qr/site/`, its 38 counted edits in `apps/qr/edits.json`, its worker fill-in in
    `apps/qr/after-build.mjs`, and its poster-data generator in `apps/qr/tools/`.
  - QR's 20 ported checks: `bash tools/apps/qr-verify/run-all.sh`, with `QR_REPO` set to a full QR clone for
    upgrade-browser. **All green** on 18 Oct: upgrade 85/0, links 52/0, qr-offline 36/0, asma 274/0 and the rest.
  - The guide is `tools/apps/README.md`, and `CLAUDE.md` has a block on it.
- **Step 5:** the Owner ticked (10:48 am) that Firebase already allows quranrevival.github.io, MSA's next release is
  v11.39, and the QR Architect adds `apps/qr/qr-repo-workflow.yml` to QR as `.github/workflows/build-from-msa.yml`.
  - **The side-by-side preview is ready:** https://claude.ai/artifact/E3o2gUt414xA5Tq9rdH7mY (7 screens, phone
    and computer). Its source is in the old session's scratchpad; republish from the URL if needed.
  - **Waiting on the Owner:** J110 Needs `n110c`, "A switch / B something looks wrong".
  - **On A:**
    1. Release MSA **v11.39** with `allocate-version.py`, including its What's New line.
    2. Set `qr.json` `status` to `live`.
    3. The QR repository runs build-from-msa after its Pages source is set to "GitHub Actions".
  - **The way back:** set QR's Pages source back to "Deploy from a branch".
- **Steps 6–7:** J109 (Legacy v10) needs no building: the built QR carries MSA's link. Step 7 on MSA's side is the
  CLAUDE.md block; the QR Architect hands over its notes.
- **Credits** (`MSA_MOVE_KEY`, `claude -p` background runs): 3 runs, **US$2.27**, written in J110 after each run.
  Today's credit is a bonus outside the US$85 cap. Credits renew at about 6 pm Sydney.

**Lessons**
- **Never wait with `pgrep -f "<words>"` when those words are in your own waiting command.** It matches itself;
  wait on a PID instead (`while kill -0 $PID`).
- **Give a credit run its own git worktree** (`git worktree add`), then merge its branch. It cannot then collide
  with the session's work.
- **A credit run's result is a claim:** rerun its checks yourself on the current build. Run 3's failures were all
  from a build that was older than the worker step.
- **The app's intro screen ("Tap to skip") covers a plain screenshot.** Use the i18n-verify harness and remove the
  splash, as the QR checks do.

## LATEST UPDATE — 18 Oct 2026, 9:15 am Sydney, session `session_012qyCSaxMwZTToqQsij6wmR` (v11.34 → v11.37) — superseded by the 10:56 am block above, kept as history

The MSA Master Architect took over at 12:45 am on 18 Oct. It hands over at 9:15 am on the PCA's request: only a NEW session can
see the API key `MSA_MOVE_KEY`. **The PCA is now `session_01HUvvFAYs3CSniCSwrgeKkk`** (confirmed against
`meta/global.sessionUrl`).

**Released in this stretch.** Each has its PCF Done line with W-T-P-E-O and its What's New line.
- **v11.35 (#949, round #946, J37 = QR J16):** a 📜 Mushaf button on the Read bar beside 📖 Meaning, in full screen too.
  Corrected in review: the word shows only from 768px. 📜 steps aside while the Meaning flow is open over the Mushaf,
  where 📖 already reads "Mushaf". Four behaviour checks were updated. J37 is closed and QR was sent the notice.
- **v11.36 (#951, round #950, J29 part 38):** phone landscape, 200% zoom and reduced motion. Catalogue now honours
  reduced motion. **The round's records.html change was dropped**: here the table is 608px at 640, and its mutation
  could not fail.
- **v11.37 (#953, round #952, J29 part 39):** opened windows on short screens. The Note window and the folder ⋯ menu now
  fit. **Shared `note-window.js` changed**, and QR was sent the exact lines. **Open follow-up:** in the Builder's CI the
  Records table reads 658px at 640 (fonts differ), so v11.36's dropped records fix may be real on some devices.

**State.** `main` is v11.37. Nothing is in flight: no Builder round and no open PR. **Own audit rounds are PAUSED until
Thu 22 Oct, about 7 pm** (the Owner's answer A, relayed by the PCA). Until then work only on Owner jobs and on bugs that
block a student. **QR is FROZEN as it is** (PCA J110, 9:13 am): copy no more MSA fixes into it.

**THE JOB: PCA J110, "One source, many apps"** (PMS `p/pl/jobs/J110`). The Owner answered "1A 2A 3A. Start working
straight away" at 9:12 am in the PCA session, recorded in J110 `needs` n110a. **Read J110's whole plan first.** QR's
facts are in the QR repo, `docs/QR-PLAN.md`.
1. **Start step 1:** a settings file per app, `app/apps/<app>.json` (name, titles, icon, colours, manifest, cache name,
   which modules show, front page), plus a build script. **MSA must stay unchanged for users**: its settings are
   today's MSA. Prove it byte-for-byte, or with the existing suites (behaviour, phone-width-overflow,
   qr-stage1-hidden, brief-integrity).
2. **Heavy mechanical parts run as background runs on the API credits:**
   `ANTHROPIC_API_KEY="$MSA_MOVE_KEY" claude -p "…"`.
   - **Never print, log, echo or commit the key**, and never put it in a command's output.
   - Check it exists with `[ -n "$MSA_MOVE_KEY" ] && echo set`.
   - The credits arrive about **6 pm Sydney on 18 Oct**. The **first run is one tiny test call**. If it is refused, tell
     the PCA and do not retry.
3. **After every background run, write the running credit total in J110. Stop at US$85.** The Console's US$85 limit is
   the backstop. There is no card and auto-reload is off. Running the checks costs nothing.
4. Keep the PMS monitor at one job per line. Set no wake-ups of your own (cost86). At about 40% context, write a
   handover and send the PCA "PCA ▸ handover ready" with the opening message.

**Lessons from this stretch:**
- **Run each round's mutations yourself.** #950 claimed `recordstable` failed. It passed 107/0 here, so the change was
  dropped.
- **A Builder's green suite can still break OTHER suites.** #946's own suite passed while read-bar-bookmark-layers and
  read-quick-buttons failed. Run the suites of every element the round touches, and compare with `main`.
- **The local `playwright` package is missing in a fresh container.** Fix it with
  `mkdir -p node_modules && ln -sf /opt/node22/lib/node_modules/playwright node_modules/playwright`. `node_modules` is
  git-ignored.
- **The clone is shallow.** Run `git fetch --unshallow origin main` and fetch `claude/phase4-wiring` and
  `claude/pensive-knuth-2pu3jj` before believing brief-integrity or programme-ledger ancestor failures.
- **Fonts differ between this sandbox and the Builder's CI.** A width that is only a few px over the limit can
  reproduce in one and not the other.

## LATEST UPDATE — 18 Oct 2026, 12:40 am Sydney, session `session_01VLTMxUCwUemDmx8ydcpZnq` (v11.30 → v11.34) — superseded by the 9:15 am block above, kept as history

The MSA Master Architect took over at 5:04 pm on 17 Oct and hands over at the context limit (cost86). **The PCA is now
`session_01N6xeVcU5K2Heo5VSSgfKh4`** (since 8:29 pm; `session_015vTqvkMg3piq1bTzKMxrUU` is retired). Read
`meta/global.sessionUrl` before messaging.

**Released in this stretch.** Each has its PCF Done line with W-T-P-E-O and its What's New line. Each shared-file change
was sent to the PCA with exact lines.
- **Test-only #940:** `head-search-browser.mjs` expected the 40px Search button (was 36px), now 94/0. This clears the
  old backlog item.
- **v11.31 (#941, round #938, J34):** in Blank lines the model above the paper looks like Trace over. A new box chooses
  "As traced" or "Dark ink" (`writingModelStyle`). Corrected in review: the labels were cut at 390px.
- **v11.32 (#944, J36, URGENT Owner answer "1. Yes. 2. Keep it now"):** every page's tab reads "MSA — …" (31 pages,
  26 bn keys). `bookmark-nav.js` strips both prefixes. J36 is done; the tagline is kept.
- **v11.33 (#943, round #942, J29 audit part 36):** text and box colour contrast on MSA pages. #999/#888/#777 →
  #666, field borders → #8c8c8c, and the new token `--hadith-field`.
- **v11.34 (#947, round #945, audit part 37):** contrast inside opened windows. The round left 72 failures; they
  were fixed in review. The Light-look phone ⋯ sheet title "This note" was white on white. Also fixed: note dates,
  the Night sheet labels, the bookmark and Zab field borders, and the suite's missing Zab seed.

**In flight: Builder round #946 = MSA J37** (= QR J16; the Owner chose A at 11:11 pm): a 📜 Mushaf button on the
reading bar beside 📖 Meaning, in full screen too. It is the same switch as `#mushafToggle`. The issue holds the full
spec: layout at five widths in en/bn, four mutations, and the screenshot. Run 1474 started at 11:14 pm and has pushed
to `builder/issue-946-run-1474`. **At your first wake:**
1. Open its PR if the Builder did not (it often does not).
2. Review it by measurement. LOOK at the 390px screenshot in en and bn, normal and full screen.
3. Release it as **v11.35** (read the number off the ledger).
4. Send the PCA the QR notice: the exact lines in `quranrevival.html` and `bn.js`.
5. Reply in J37 and close it; QR's J16 waits on it.

**Next after that:** the J29 audit continues (Hadith, Dua and the shared tools; Seerah has no module yet). Ideas not
yet covered: phone landscape (844×390), 200% zoom, reduced motion. Keep a Builder round running.
**Waiting on the Owner only:** MSA J02, J05, J06, J07, J20, J22, J24; J35's Bangla letter names.

**Lessons from this stretch:**
- **The local `serve.js` can die between wakes** (the container restarts). Every suite then fails "flow ran /
  ERR_CONNECTION_REFUSED", which reads like a broken round. Curl `localhost:8080` before believing a mass failure.
- **Never put a `//` comment in the middle of a JS line.** The v11.32 edit commented out the rest of an expression
  and stopped every page's scripts. The Bangla sweeps caught it. Run `node --check` on every changed `.js`.
- **A Builder that "finished" may have left its own suite red.** #945 pushed with 72 failing assertions and no PR
  or comment. Always run the round's suite yourself before reading its claims.
- **`load-speed-check` is timing-noisy here.** A different page goes over its 20% "second visit" limit on each run, on
  unmodified `main` too. Compare against `main` before blaming a round.
- **A hidden box escapes a fit check.** `writing-sheet-popout`'s fit check skips hidden selects, so a box shown
  only in one mode was never measured. Measure in the mode that shows it.

## LATEST UPDATE — 17 Oct 2026, 5:05 pm Sydney, session `session_01EXxaMgDxPuADkuAus61QVX` (v11.26 → v11.30) — superseded by the 12:40 am block above, kept as history

The MSA Master Architect took over from `session_018mWoDVsH9ncJs1X1xg2PUD` at 2:22 pm and hands over at about 40% context
(Owner rule cost86). **The PCA is now `session_015vTqvkMg3piq1bTzKMxrUU`** (read `meta/global.sessionUrl` before
messaging: `session_01F4rELd6jNvVx14F99bVM4j` and `session_017W7wuohe8qk4GK6qLE8wNN` are older PCA sessions, and the
second is inactive).

**Released in this stretch** (each has its PCF Done line with W-T-P-E-O and its What's New line):
- **v11.27 (#932, round #931, J29 audit part 34):** keyboard leftovers checked clean; text-spacing overflow at 320px fixed
  (topic chip, Import file box, revision id); Hadith Arabic marked `lang="ar"`. **The round's `shell.css` nav change was
  dropped**: its defect did not reproduce and its mutation could not fail the suite.
- **v11.28 (#936, J36):** the Owner's urgent rename. The main page's tab and heading read "Madrasah Study App (MSA)".
  Below 700px the heading shows "MSA", drawn by CSS, so the "← Back to …" pill keeps the full name. **J36 waits on two
  optional Owner ticks:** rename the other pages' "QuranRevival — …" tab titles to "MSA — …"; keep or change the tagline
  "Reviving the Quran, abandoned.".
- **v11.29 (#937, J29 j29p33):** new `app/js/table-focus.js` brings a focused button fully into a sideways-scrolling table
  (People, Catalogue). `audit-part33` now includes 320px.
- **v11.30 (#935, round #934, J35 = QR J12):** Letters mode in the writing window: 28 letters, four forms each, Trace over
  and Blank lines. Three example words were corrected in review, and the data check now asserts the letter's position.
  **QR was sent the change notice** (via the PCA session above).

**In flight: Builder round #938 = MSA J34** (= QR J11; the Owner chose "keep both", 2:43 pm). In Blank lines, the
example above the paper is drawn like Trace over, with a choice of A light (follows the Letter style) or B dark.
Dispatched about 5:01 pm. **At your first wake:** if it has finished, open its PR if the Builder did not; merge `main`
in; review it by measurement (its suite in en and bn at five widths, every mutation, the writing-sheet*/writing-letters
suites, behaviour once, load-speed-check); release it as **v11.31** (read the number off the ledger); then send QR the
change notice for `writing-popout.js` (exact lines and checks) through the PCA.

**Next after that:** the rest of J29's audit (Hadith, Dua, Seerah and the shared tools; the PCF User Manual is the
checklist), then the Architect's backlog. **New backlog item:** `head-search-browser.mjs` fails 18 checks on `main`. It
still expects a 36px Search button, and the button is 40px. It is a stale test: update it in place.
**Waiting on the Owner only:** MSA J02, J05, J06, J07, J20, J22, J24, and J36's two optional ticks. Also ask them to
read J35's Bangla letter names.

**Lessons from this stretch (each cost a re-run):**
- **`ayah-related-hadith-mutations.mjs` edits `app/js/hadith-browser.js` ON DISK while it runs.** Run beside other suites,
  it fed them mutated code, and a commit picked up the mutated line. Run it alone, and read every commit's diff.
- **Never `git checkout` while browser suites run**: they read the working tree through `serve.js`. Wait, or use a
  worktree.
- **A waiter must never `pgrep -f` a name in its own command line** (`until ! pgrep -f "runall.sh"` matched itself and hung).
  Wait on a file the job writes.
- **A data check that asks "does the word contain the letter" is not the check that was meant.** The spec said "in that
  place". Read what an assertion really asserts, and add a positive control for the case the spec names.
- `writing-letters-browser.mjs` re-saves its picture only with `--shot`. Regenerate it after a data change.

## UPDATE — 17 Oct 2026, 1:05 pm Sydney, refreshed 2:25 pm, session `session_018mWoDVsH9ncJs1X1xg2PUD` (v11.23 → v11.26) — superseded by the 5:05 pm block above, kept as history

**REFRESHED 2:25 pm — this paragraph supersedes "Where things stand" below.** `main` is at **v11.26**: audit part 33
(#929, round #928). `zab-bar.js` adds `html { scroll-padding-bottom }`, so Tab stops above the Zab bar and corner. It is a
shared script; the PCA was sent the exact lines and the checks. Keyboard focus was already visible on every MSA page.
Found in that review and filed as J29 **j29p33**: at 320px a button at the clipped edge of the People and Catalogue tables,
which scroll sideways, is only partly in view when focused (on `main` too). Part 33's suite leaves 320 out on purpose and
says why.

**In flight: PR #932** (round #931, audit part 34: Notes pane and Bookmark menu by keyboard, row order, and wider text
spacing). The Builder again opened no PR, so the Architect opened it. **It is not yet reviewed: that is your first job.**
Its PR body lists three points to watch:
- `shell.css` is on every page: run a side-effect probe, plus `navcheck`, `phone-width-overflow` and `qr-stage1-hidden`.
- `import-notes.html` changed again: run `wordpress-import-screen`.
- `hadith-browser.js` changed: keep `/tools/hadith-data-pull/output/…` paths stable.
Widen its suite to 320/390/820/1280/1440, and release it as **v11.27**.

**New MSA jobs from QR, via the PCA (17 Oct 1:08 pm):**
- **J34** = QR J11: in Blank lines, the word above the paper looks like Trace over. It is **Parked** until the Owner ticks
  A or B in QR J11; read the tick there, never ask again. Then build it in `writing-popout.js`.
- **J35** = QR J12: letter writing practice, each of the 28 letters alone and in its beginning, middle and end forms, as
  Trace over and Blank lines. It is planned and needs nothing from the Owner. **Dispatch it as the next Builder round**
  (`writing-sheet.js`, `writing-popout.js`; the letter list goes in one data file with a completeness check). Promised to the
  Owner: a picture of one letter's sheet before the build is finished.
Both files are shared with QR, so each release sends QR the exact lines and checks.

**One more lesson:** write every PCF time from `date -u`, never by hand. One status line this session carried a typed time
4 minutes in the future; it was corrected at the next write.


The MSA Master Architect, taking over from `session_01M6JYqY9wiowXWGQix9WYAC` at 10:52 am on 17 Oct. This session hands over
early on the Owner's **new rule cost86** (17 Oct 12:44 pm, PCA J86, in the PCF General rules). **Read it; it binds you:**
(A) hand over at about **40%** context, not 75%; (C) **no self wake-ups**: set no `send_later` or check-in of your own. You wake
on the 6-hourly PCA keep-alive, a 📣, an Owner comment or a PCA message, and check Builder results at those wakes;
(D) a shared-script change notice to QR gives **the exact lines and the names of the checks that cover them**.
The 9:00 am block below is kept as history.

**Released in this stretch** (each has its J29 Done line with W-T-P-E-O and its What's New line):
- **v11.24 (#923, round #922, audit part 31):** screen-reader names on MSA's pages, English and Bangla. Monitor's ◀ ▶ and its
  date and month fields, and the Import file field, had no name. The Dua cards on tablets were clean. **Fixed in review:**
  `wordpress-import-screen` pinned the file input's exact markup and broke on the new `aria-label`; it now checks for one
  `.xml` picker, never `multiple`.
- **Test-only (#926):** `bangla-sweep-lib.mjs` accepts the proper names MSA and "Open Islamicate Texts Initiative". It had
  been 222/2 on `main` since v11.15 and is now 224/0. Removing the About line's Bangla still fails it (J29 j29p31, answered).
- **v11.25 (#927, round #925, audit part 32):** new `app/js/modal-focus.js` (`trapModal`). Tab stays inside the bookmark
  dialogs, the folder pickers and the Note-window dialogs. Closing a dialog, Note window or folder window returns focus to
  its opener. **Shared note scripts changed** (`note-window.js`, `bookmark-popover.js`, plus the new file they import).
  The PCA was sent the exact lines and the checks.

**Where things stand (1:05 pm Sydney, 17 Oct):** `main` is at **v11.25**. **In flight: Builder round #928** (issue #928,
run 1441, dispatched 11:54 am): audit part 33, a visible keyboard focus on every MSA control and a Tab order that follows
the screen. At your first wake:
1. If it has finished, open its PR if the Builder did not (#925's run opened none).
2. Merge `main` in.
3. **Widen its suite's `WIDTHS` to 320/390/820/1280/1440.** Both #922 and #925 shipped suites covering only 390/1280.
4. Run every mutation, the suites of each file it touches (a CSS focus rule touches many pages, so include
   `phone-width-overflow`, `audit-part28/29/30` and `qr-stage1-hidden`), `behaviour` once and `load-speed-check`.
5. Release it as **v11.26** (read the number off the ledger) and update the PCF.
Next after that: the rest of J29's audit, in the order of the PCF User Manual (keyboard and screen-reader passes are new
dimensions; Hadith, Dua, Seerah and the shared tools only, per PCA J71). Then the Architect's backlog in `ARCHITECT.md`.
**Waiting on the Owner only:** MSA J02, J05, J06, J07, J20, J22, J24.

**Lessons from this stretch:**
- **A fresh container cannot import `playwright`**: it is installed globally, and ES modules ignore global packages. Run
  `mkdir -p node_modules && ln -sfn /opt/node-tools/node_modules/playwright node_modules/playwright && ln -sfn
  /opt/node-tools/node_modules/playwright-core node_modules/playwright-core`. `node_modules` is ignored by git. Without it,
  every browser suite "fails" in a second with `ERR_MODULE_NOT_FOUND`; read the log, not the count.
- **The clone is shallow**: `programme-ledger` reports a baseline "not an ancestor of origin/main" until
  `git fetch --unshallow origin` and a fetch of all branches. Unshallow before believing it.
- **An accessibility attribute breaks any check that pins exact markup.** Run every suite that greps the changed HTML file
  (`grep -l <file> tools/i18n-verify/*.mjs`), not only the browser ones. That is how #923's regression was found.
- **Prove a "red on `main` too" claim** by checking out `origin/main`'s `app/` into the working tree, running the suite, and
  restoring with `git checkout HEAD -- app/`. Then file it, or fix it if it is test-only and small (#926).

## LATEST UPDATE — 17 Oct 2026, 9:00 am Sydney, session `session_01M6JYqY9wiowXWGQix9WYAC` (v11.17 → v11.23), refreshed 10:50 am — READ THIS FIRST

The MSA Master Architect, taking over from `session_01QrqatzKibuMLUrZsW4AgCr` at 9:55 pm on 16 Oct. The 8:35 pm block below
is kept as history.

**Released in this stretch** (each has its Done line in PCF MSA J29 and its line in the User Manual's What's New; the
release lines are appended below by `allocate-version.py`):
- **Audit part 24 (test-only, #906):** Records page and Continue strip checked working; `zab-data` and `zab-bar-browser`
  repaired.
- **v11.18 (#908):** Continue chips carry `back=1` and the topic-study pages show ← Back; hidden modules no longer use up
  the strip's five places. **Fixed in review:** the first build mounted the Back from the shared Bookmark menu and drew a
  SECOND ← Back on `quranrevival.html`, `bookmarks.html` and `asma-study.html`.
- **v11.19 (#911):** Topic study (Deen, Arabic, Hadith) checked; 40px tabs; Breakdown note in Bangla (`way-modal.js`, shared
  with the Qur'an page). `arabic-study` is deliberately not in `load-speed.mjs`.
- **Round #910:** nothing to fix (j29p3 was already fixed in v11.13).
- **Suite health sweep (#917, test-only):** all 129 MSA suites on `main`, **no app defect**; repaired
  `hadith-source-rights` (decision 89's hadith-api grant now cited), `audit-part18` (Continue `back=1`) and `audit-part17`
  (clipboard origin hardcoded to :8080). Report: `docs/reports/2026-10-17-msa-suite-health.md`.
- **v11.20 (#914):** the smallest phone with real-length names (Notes, Mapping My Journey, Bookmarks, Zab).
- **v11.21 (#916 + MSA J33):** Note windows, Bookmark menu and dialog, Zab → Note at 320px; **J33 = the Owner's QR J04**
  (bigger Word card percentage circle), copied byte for byte into the frozen `quranrevival.html` on the PCA's request.
- **v11.22 (#919):** audit part 29: the window ⋯ menu sheet clears the switcher bar; the bookmark dialog's unit buttons 40px and it fits a 320×568 phone.
- **v11.23 (#921):** audit part 30, the third pass at tablet width (768–820px) with real-length content: a Note window's
  title wraps instead of being cut, in every window (`note-window.css`, a shared note script; the PCA was sent the change
  notice and relayed it to QR).

**Where things stand (10:50 am Sydney, 17 Oct):** `main` is at **v11.23**. **In flight: Builder round #922** (issue #922,
audit part 31: Bangla accessible names on the MSA pages, and the Dua cards at tablet width). When its run ends, open its
PR if the Builder did not, merge `main` in if its base is older than v11.23, review by measurement (its suite at
320/390/820/1440 in en and bn, every mutation, the suites of each file it touches, `behaviour` once, `load-speed-check`),
release it as the next free version (v11.24 unless something else took it; read it off `main`), send the PCA a change
notice if a shared note script changed, and update the PCF (J29 Done line with W-T-P-E-O, What's New, `p/mmsa.monitor`).

**Every MSA section of the User Manual has now had a first pass (parts 11–26) and a 320px real-length second pass
(parts 27–29).** The tablet third pass began in v11.23. Next, in this order: the Owner's new words in the PCF; any `PCA ▸` change
request; the rest of the tablet pass (#922 and whatever its review finds); then the Architect's backlog in `ARCHITECT.md`.
**Waiting on the Owner only:** MSA J02, J05, J06, J07, J20, J22, J24.

**PCF rule changes today:** J82 (17 Oct): a job that only reports is status `report` ("Reporting"), never "Needs you"
(J15 and J33 moved). Keep-alives are now every 6 hours.

**Lessons from this stretch:**
- **Dispatch a Builder round only when no `claude.yml` run is in progress.** A queued dispatch is displaced by bot
  comments on an open PR (`issue_comment` runs in the same concurrency group): #910's first start was cancelled that way
  and lost 1 h 50 min.
- **A round dispatched before the previous release merges branches from the older `main` and can redo its fixes**
  (#918 redid two of #916's); merge `main` in and keep the released version where they overlap.
- **The Builder often ends without a PR** (#909, #912, #915), and **runs out of turns on compound shell commands** (#912
  spent 105 turns, mostly refused `;`/`&&` chains). Every issue now says: one command per call.
- **Pass `allocate-version.py`'s MILESTONE and CHANGELOG from files** (`"$(cat file)"`): an apostrophe ("Qur'an") in a
  shell-quoted argument silently emptied both once.
- **A suite that hardcodes `localhost:8080` passes on the Builder and fails on any other port**; use the harness `BASE`.
- **A review must run every suite that asserts a URL the round changes** (v11.18 missed `audit-part18`).
- **Shared-code changes need a side-effect probe**: compare the pages that use the shared file on `main` and on the branch
  (v11.18's duplicate Back was found that way, not by the round's own suite).
- **Container restarts are frequent here** (four in this stretch): they kill servers and background runs. Run long jobs as
  tracked background tasks, write each result to a file as it finishes (`.done` files), and throw away results recorded
  while the server was down (`0 passed`).
- **Never `pkill -f` a name in your own command line** (it killed the shell once again); kill by PID.

## LATEST UPDATE — 16 Oct 2026, 8:35 pm Sydney, session `session_01QrqatzKibuMLUrZsW4AgCr` (v11.02 → v11.16) — READ THIS FIRST

The MSA Master Architect (MMSA was renamed **MSA, Madrasah Study App**, by the Owner at 5:36 pm; the project id,
repository and database paths stay `mmsa`). This session was summarised once and has run long; a fresh session
should take over from here.

**Where things stand.** `main` is at **v11.16** (read it off `app/js/version.js`). The release lines v11.02–v11.16 are
appended below this block by `allocate-version.py`. **In flight: Builder round #902** (issue #902, dispatched 09:16 UTC):
the User Manual's Bookmarks and Zab features checked end to end, plus their loading speed. When its run completes, open
its PR if the Builder did not, review by measurement (its suite at 320/390/820/1440 in en and bn, each mutation, the
`bookmark*`/`zab*` suites, `load-speed-check.mjs`, `phone-width-overflow`, `qr-stage1-hidden`, `behaviour` once),
allocate the next version, merge, and update the PCF (J29 Done line with W-T-P-E-O, What's New, `p/mmsa.monitor`).

**New rules from the Owner and the PCA today — all binding:**
- **One home for every app part (PCA J71)**, recorded in `CLAUDE.md`: Asma, LDOG and Quran Study live in QuranRevival
  (its own repository and Architect); MSA keeps Hadith, Dua, Seerah and the shared tools (Notes / Mapping My Journey,
  sign-in, Records, Bookmarks, Zab). **MSA's Quran Study, Asma and LDOG are frozen** (safety fixes only; the PCA has
  made two one-line exceptions, v11.13 and v11.15). Every change to a shared in-page note script (`note-window.js`,
  the Notes pane, the Zab bar, "file this note") gets a change notice to the PCA with its commit; if the PCA session is
  inactive, write the notice into the PCF (as done in J29 for v11.15). Keep `/tools/hadith-data-pull/output/…` paths
  stable: QR reads them.
- **Ask only what changes what you do (PCA J70).** MSA has no open Owner questions now: J30 Q1 closed, J03 Q1 and
  J29 17(b) passed to QR.
- **No stale "working" labels (PCA J74):** a job may show "working" only with a line or act stamp from the last 3 hours.
  J17, J19, J23, J25, J30 were marked Done and J03 Parked today.
- **Work cost-effectively (cost76):** run only the tests that cover a change, the full behaviour suite once before a
  release; no padding rounds; short messages.
- **Loading speed in every audit (J29, the Owner's idea):** `tools/i18n-verify/load-speed.mjs` (v11.16) measures a page
  on a slowed phone connection, first and return visit, 390 and 1400px; `load-speed-check.mjs` fails a page more than
  20% slower than `docs/reports/2026-10-16-load-speed-after.json`. Each audit round measures its pages and fixes the
  slowest first.

**Parked, unpublished:** QR's Asma wheel-label fix (QR commit 67bb95b) is in this container's `git stash` only; the
PCA said park it (Asma moves to QR). A safety check blocks committing code copied from another repository: do not
work around it.

**Next rounds, after #902:** the remaining shared-tool sections of the manual not yet audited (Records page, the
Continue strip if not covered), each with its speed check; then Hadith/Dua again only when something changed.
Seerah has no module yet.

**Routines:** the PCA keep-alive (every 3 hours) and the shared 4-hourly check stay. This session's one-shot
wake-ups have all fired.

## LATEST UPDATE — 16 Oct 2026, 1:45 am Sydney, session `session_01VugmUfoMMcfxmnW99UmXgm` (v10.63 → v11.01) — READ THIS FIRST

The 15 Oct evening block below is kept as history.

**Released in this stretch** (each has its Try line in its PCF job, and its line in the User Manual's "🆕 What's New"):
- **v10.64:** audit part 8 (round #858). QCR collection controls and the Trash ← Back are 40px.
- **v10.65:** audit part 9 (round #860). The QCR āyah-number badge is a pill; the verb table and the Mushaf view were audited clean.
- **v10.66:** built by the Architect. The wheel's "Take an Approach" pill is its drawn size again, with an invisible 40px tap area. v10.62 had pushed it out of the hub on 320–360px phones (`wheel-centre-browser` failed 14 checks that v10.62's review never ran).
- **v10.67:** audit part 10 (round #863; the run opened no PR). The QCR and Asma wheels' outer labels are whole (`roomForNumbers`).
- **Test-only, PR #865:** `tablet-wheel-browser`'s 700px floor went from 650 to 635, updated in place. v10.53's 40px tabs took 6px by design (bisected to 04878941).
- **v10.68:** audit part 11 (round #866). The first round to check that each User Manual feature WORKS ("Qur'an: reading"). One fix: the ⋯ tools panel ran off a 320–390px screen.
- **v11.00: QR Stage 1 (PCF J30; the PCA's J50 hand-over; the Owner's three answers, A/A/later).**
  - The app is now QuranRevival. General Study, Nature-Life, Life Skill and Health are hidden by one list, `HIDDEN_FROM_QR` in `app/js/hidden-modules.js`, read by `nav.js` and `continue-strip.js`. Nothing is deleted, and each page still opens at its own address.
  - About says so in English and Bangla, and the User Manual is updated.
  - The Owner asked for the next whole version.
  - The first allocation sat on a stale base (v10.67); it was reverted and re-done on v10.68.
- **v11.01:** audit part 12 (round #870; no PR). The full-screen Āyah card was 16px too tall; the floating Word card opened over the nav row.

**In flight:**
- **Builder round #872**, audit part 13: the manual's "Qur'an: recording progress and status" section, each feature checked working. Dispatched about 1:44 am, 16 Oct. Review it by measurement and release it as **v11.02**.
- The next manual sections after that: Explore; Asma ul Husna; Notes and Mapping My Journey; Zab; Bookmarks; Writing; Hadith and Dua; teaching pages.
- **Skip** "Other study modules" except Deen Study, Arabic and LDOG: General Study, Nature-Life, Life Skill and Health are hidden and on hold (PCA).

**Waiting on the Owner** (tick lists in every report):
- **J30:** v11.00 vs v11.01 for the Stage 1 release (default A, v11.00, as done).
- **J30:** keep a `legacy-v10/` copy like v07–v09 (default A, yes; **not made yet**. When the Owner ticks, copy `app/` as released at v10.68, merge commit 075bc90c, with `js/sw-register.js` registering no service worker, and add it to `brief-integrity.mjs`'s archive checks, as for legacy-v09).
- **J03 Q1:** which keys to add.
- **J29 17b (optional):** a shorter name for the Asma group "All Knowledgeable, All Encompassing, Watches, Hears everything", which is cut on a 1440px wheel in English.

**Holds (PCA J50):**
- No new work in General Study, Nature-Life, Life Skill or Health; fixes that keep them from breaking are fine.
- Nothing for Stage 2 (QR on its own site) until the PCA says.

**Lessons from this stretch:**
- **A round that resizes a control must run the suites that own that control's geometry,** not only its own. v10.62 broke `wheel-centre` silently for four releases.
- **Read the PR's base before allocating.** A Builder dispatched before the previous release merged branches from the older `main`; `git merge-base --is-ancestor origin/main HEAD` must say yes first.
- **The Builder often ends without a PR** (#863, #870), and #866 opened one late. Wait until the branch is quiet for about 15 minutes, check the run, and open the PR yourself.
- **Read a suite's exclusions and its positive-control numbers.** #863 left slice captions out; measuring them found one more cut label.
- **A screenshot that is not the app is not an app task.** The Owner's "make these bigger" picture was the PCF page, so it went to the PCA (J59).
- Run browser suites for a branch from a `git worktree` on `PORT=8082` with `QR_BASE`, with `node_modules` symlinked to `/opt/node22/lib/node_modules`. The repository root needs the same symlink; it is gitignored.

## LATEST UPDATE — 15 Oct 2026, evening, session `session_011ZoZQoxPx6xnm1mzR5hSYn` (v10.56 → v10.63) — READ THIS FIRST

The 12:22 pm block below is kept as history.

**Released in this stretch** (each has its Try line in its PCF job, and its line in the User Manual's "🆕 What's New"):
- **v10.57:** audit part 3 (J29, round #844). `app/css/admin-touch.css` gives 40px controls on Asma, Records, Monitor, People, Classes, Homework, Curriculum, Catalogue and Hadith.
- **v10.58:** audit part 4 (J29, round #847). A 68px Zab spacer on phones, 40px nav-menu controls, and menus that scroll inside themselves.
- **v10.59:** the Owner's photo (J25): **the 🧰 docks in the Wheel / Legend / Unit row on a phone** (`[data-zab-dock]`).
  - The floating corner hides while the dock is on screen.
  - Elsewhere the corner sits above pinned bottom bars (`[data-zab-lift]`: `#tabRow`, `#readQuickRow`).
  - Built by the Architect; suite `zab-dock-browser`.
  - The Owner also confirmed **Zab works on the live Rules** ("Working", J25).
- **v10.60:** audit part 5 (J29, round #850). admin-touch on six more pages, plus the study modules' person picker.
  - Two stale Dawah checks were repaired: the Zab Rules file was missing from `dawah-boundary`'s published list, and `dawah-screen` now accepts `?back=1`.
- **v10.61:** the Owner's J26 choice **A**. Know Your Status shows "Before Al-Fātiḥah: Aʿūdhu billāh ● · Bismillah ●" under each Approach, and the band is capped on wide screens. Built by the Architect; suite `kys-opening-line-browser`. **J26 is done.**
- **v10.62:** audit part 6 (J29, round #853). 40px buttons on the Qur'an page's wheel pill, Read bar and Explore, and "+ New Note".
  - The Notes window's ✕ was off a 320px screen and is back.
  - The review added a 320px case so the `rnpback` mutation can fail.
- **v10.63:** audit part 7, item 1 (J29 item 12, round #856). The "← Back to Know Your Status" pill no longer covers the Approach tab (`bookmark-nav.js` respects `[data-zab-lift]`). `quran-my-status-browser` runs to the end again.

**New PCF General rules, both in `CLAUDE.md`:**
- **Time on every update (PCA J45):** a full UTC `at`, read off the clock. **Read the clock every time** — this session twice wrote a guessed time and had to correct it.
- **🆕 What's New (PCA J46):** one line per release at the top of `p/mmsa.manual`, written in the same step as the release.

**In flight:**
- ~~Builder round #858~~ **released as v10.64** (6:20 pm, 15 Oct, session `session_01VugmUfoMMcfxmnW99UmXgm`): QCR collection controls and the Trash Back button at 40px. Left in J29: the verb table (not audited), the Mushaf view's rendered pages (not measurable here), and the 22px QCR āyah-number badge (older, found in review). The PCA then lifted the hold for audit fixes in QR modules: round #860 (PR #861) released as **v10.65** (the badge fixed; verb table and Mushaf clean). **Found in that review:** `wheel-centre-browser` fails 14 since v10.62 (the 40px Take an Approach button pokes out of the hub at 320/360px): **fixed in v10.66** (drawn size again, 40px tap area via `::before`). **Lesson: a round that resizes a control must run the suites that own that control's geometry (here `wheel-centre-browser`), not only its own.** Then round #863 (wheel labels cut at the wheel's edge) released as **v10.67**; its run opened no PR, so the Architect did. **Open in J29:** one Asma slice caption cut at 1440 en (wording); `tablet-wheel-browser` fails 2 on main (landing wheel 638–644px at 700, wants 650), traced to v10.53's 40px tabs (by design) and the check updated (PR #865). Round #866 (audit part 11: the manual's reading features each checked WORKING) released as **v10.68**. **QR Stage 1 (PCF J30, from the PCA's J50 hand-over):** hide General Study, Nature-Life, Life Skill and Health from every entry point, nothing deleted; Builder round #868 dispatched 11:04 pm; the Owner wants it released as **v11.00** (two tick questions in J30: v11.00 vs v11.01, and a legacy-v10/ copy). **Released as v11.00** (PR #869; About says the app is now QuranRevival). **New PCA hold:** no new work in General Study, Nature-Life, Life Skill or Health.

**THE QR SPLIT (PCA J50, the Owner, 15 Oct ~5:30 pm):** QuranRevival becomes its own separate site and app (Qur'an, Hadith, Dua, Asma and "LDOG"); MMSA stays for Madrasah use. The PCA recommends the same Firebase, a start at madrasatul-muslimeen.github.io/quranrevival/, and a new QR Master Architect from 16 Oct; MMSA removes those parts only after QR is live and redirects work. **Until the PCA sends the hand-over list: start NO new work inside the QR modules beyond fixes already in flight** (round #858 is the last such).

**Waiting on the Owner** (tick lists in every report):
- **J03 Q1:** which keys to add.
- **J50 (PCA-led):** split QuranRevival from MMSA.
  - The facts were sent to the PCA, and the PCA now recommends QR 1 (its own home and menu on the same site, one Firebase).
  - **No split work until the Owner ticks.**

**Lessons from this stretch:**
- **A pinned bar stays on screen while the page scrolls.** v10.58 measured only at the page's end and missed the 🧰 over the tabs; the Owner's photo found it. Measure covering part-way down the page too.
- **Measure at 320px.** v10.62's Notes-window defect existed only there, so its mutation could not fail at 390.
- **An unproven mutation is a finding:** chase it until it fails for the right reason.
- **Never `pkill -f` a name that appears in your own command line;** it killed the shell and both servers.
- **A container restart loses background checks.** Write each check's result to a file in the scratchpad as it finishes, so a restart only costs the unfinished ones.
- **A PCA relay can say a job is filed before it is.** Confirm the write succeeded before replying "filed".
- **The issue body must not contain `@claude`.** It starts a second, duplicate run (#1290 did). Start rounds only with `workflow_dispatch`.
- **Old stale checks found on `main`:** `dawah-*` (fixed in v10.60) and `quran-my-status-browser` (fixed in v10.63). Run the suites of the area a round touches, not only the round's own.

## LATEST UPDATE — 15 Oct 2026, 12:22 pm Sydney, session `session_01EU951Kr2tQxWqNbKLvZjPn` (v10.50 → v10.56) — READ THIS FIRST

**Released in this stretch** (each has its Try line in its PCF job):
- **v10.51 and v10.53**: audit part 1 (J29). The Qur'an face in Bangla, 40px targets, the Unit pill grid, popups below the nav, the Āyah card heading and ladder, and Bangla digits.
- **v10.52**: Keys to Understanding K2 (J03). The saving layer and a Rules candidate (`docs/governance/2026-10-15-ayah-keys-candidate.rules`). This is **not** published.
- **v10.54**: audit part 2 (J29). 40px targets on Mapping My Journey, Bookmarks and the Hadith pickers.
- **v10.55**: **Zab switched on** (J25).
  - The Owner published the Zab Rules ("Published") and said in the chat "Yes, switch Zab on".
  - `firestore.rules` now equals `docs/governance/2026-10-14-zab-candidate.rules`, and `zab-readiness.js` is `ready: true`. See `docs/reports/2026-10-15-zab-enabled.md`.
  - Not yet proved live: the Owner's first Try will show whether the live Rules accept Zab's writes (add an item in 🧰, reload, and it is still there).
- **v10.56**: Arabic word boxes in the Word card's Intermediate "Meanings of this word" rows (J23). Also the Owner's **W-T-P-E-O** rule in `CLAUDE.md`.

**In flight:**
- **Builder round #844**: audit part 3, covering Asma ul Husna, the Writing sheet, Dua cards, Records, Monitor, People, Classes, Homework, Curriculum and Catalogue.
- Its branch is `builder/issue-844-run-1286`. It was dispatched at 11:25 am, 15 Oct, and had opened no PR at 12:08 pm.
- **Next:** review it by measurement and run every mutation it lists. Run `behaviour.mjs` and `phone-width-overflow.mjs`. Note that the Zab bar is now on every page, so check it covers no page's bottom controls. Then open the PR yourself if the Builder did not, release it as the next version, and dispatch the next round.

**Waiting on the Owner** (keep these in every report, as tick lists):
- **J25:** try Zab once, to prove the published Rules work.
- **J26:** one tick for Know Your Status: A, one small line under each Approach (recommended), or B, leave it.
- **J03 Q1:** which keys to add.

**The PCF routines now in force:**
- **PCA J37:** rewrite `p/mmsa.monitor` at every step, and stamp `act {at, by:"MMSA", what}` on every job you write.
- **PCA J39:** every finished job ends its Done line with a one-line W-T-P-E-O check.
- **"Important" marks:** check for `important: true` and `imp: true`, and do those first.
- **PCA J43:** when the session gets long, write this block and send the PCA "PCA ▸ handover ready".

**Lessons from this stretch:**
- Changing `firestore.rules` or a readiness gate needs the Owner's own word in this chat. The session's safety check refused it on a PCF relay alone.
- Run browser suites for a second branch on `PORT=8081 node serve.js` with `QR_BASE=http://localhost:8081`, from a `git worktree`. That way the suites running on :8080 are not disturbed.
- The phone-width suite is `phone-width-overflow.mjs`, not `...-browser.mjs`.

## LATEST UPDATE — 15 Oct 2026, 1:45 am Sydney, session `session_01EU951Kr2tQxWqNbKLvZjPn` (v10.44 → v10.50) — READ THIS FIRST

The 14 Oct block below is kept as history.

- **`main` is v10.50.** **The Zab plan (PCF J25, the Owner's answers 1 B, 2 A, 3 B, 4 B) is complete**, rounds Z1–Z6:
  - v10.45: saving layer and Rules candidate;
  - v10.46: the bar on every page;
  - v10.47: tasks and links;
  - v10.48: ideas and shopping;
  - v10.49: → Note into Mapping My Journey, plus a visible ← Back on `journey-map.html` for `back=1`;
  - v10.50: pockets inside pockets and the phone Drawer.
- **Zab is behind `app/js/zab-readiness.js` (`ready: false`).** Nothing of it shows or reads until two things happen:
  - the Owner publishes `docs/governance/2026-10-14-zab-candidate.rules`. It is final: today's live Rules plus 143 Zab lines, nothing removed. J25 "ready to publish".
  - the Architect then enables the gate with a recorded decision, copying `siyagah-flags-readiness.js`, AND syncs `firestore.rules` to the published file in the same change.

  Then post a Try (phone) line in J25.
- **Nothing is in flight.** No Builder round is running and no PR is open.
- **Waiting on the Owner:**
  - J25: publish the Zab Rules.
  - J23: the two questions from the Owner's deleted J27:
    - restore the Arabic word boxes as on Basic, and on which tab;
    - which "Attach" button. The Note editor's 🖼 picker opens the file chooser on a real tap (new check in `journey-note-images-browser`). If the Owner means the PCF's own attach, that goes to the PCA, who alone changes the PCF page code.
  - J26: Know Your Status, A or B.
  - J22: the Owner's tries only.
- **Possible next, with nothing needed from the Owner:**
  - The Owner's standing rule says audit the app feature by feature (the PCF User Manual, J19, is the checklist; it is current to v10.44). Add Zab to the manual first.
  - The J26 polish (cap the band's width on wide screens) is noted in J26's plan.
- **Lessons from this stretch:**
  - Builder rounds often stop early (Z3 pushed no browser checks and no PR); write the missing suite yourself.
  - Look at every screenshot: Z2's item text was squeezed to a few letters wide with every check green.
  - A mutation that crashes with a timeout is detected but uncounted; wrap each width's flow so it fails by name.
  - Read every time off the clock (`TZ=Australia/Sydney date`) and keep the PCF monitor line under an hour old.
  - Cross-check PCA relays against the PCF itself: the Owner had answered 4 Zab choices, not 2.

## LATEST UPDATE — 14 Oct 2026, session `session_01EU951Kr2tQxWqNbKLvZjPn` (v10.39 → v10.44) — READ THIS FIRST

The 13 Oct block below is superseded by this one and kept as history.

- **`main` is v10.44** (read it off `app/js/version.js`). This session released:
  - v10.40 (J24, the dragged wheel no longer hides Wheel / Legend / Unit);
  - v10.41–v10.43 (J23: level sentences, the top of the card in layout B, the mark choice B question);
  - v10.44 (J26: the "Before Al-Fātiḥah" band; new permanent key `opening:taawwudh`, stored in chunk `surah_1`).

  It also copied the Owner's published guardian Rules into `firestore.rules` (J15, PRs #808/#810; the Owner confirmed a
  student works) and published Scholars Database v1.5 (J17, PR #817).
- **Nothing is in flight.** No Builder round is running and no PR is open.
- **New General rules in the PCF, binding on every session:**
  - "Keep working, never idle" (also in `CLAUDE.md`).
  - URGENT/NOW first, dimmed is not ignored.
  - An hourly status (monitor) line with Sydney time.
  - The work-design rule "space and elegance" (14 Oct): calm and tidy, nothing crowded, nothing wasted, lines aligned,
    extra detail one tap away. Look at the screenshots in review.
- **The Project Chief Architect (PCA) session** coordinates through `PCA ▸` lines in the PCF and cross-session
  messages. Act on them within the brief; verify the Owner's own words in the PCF (comments by "You").
- **Waiting on the Owner (tick boxes in the PCF):**
  - J26 Q5: should Know Your Status list the two new items (A, one calm line under each Approach's tiles) or not (B)?
  - J22: remove Tawakkul's Bismillah row with ×, and try saving for everyone.
  - J24: add the Bangla Approach-list heading in the Catalogue.
  - J03 Q1: which keys to add.
  - J20: paste Approach 1's line into the Catalogue.
  - Older: J02, J05, J06, J07 (Upgrade by about 6 Jan 2027).
- **Next for the Architect:**
  - J25, Zab inside QuranRevival: write the plan once the SIY Architect's "how Zab is built" guide (SIY J02) exists;
    the PCA was asked for it.
  - Otherwise the standing rule applies: audit the app feature by feature (the PCF User Manual is the checklist, J19;
    it is current to v10.44) on phone, tablet and desktop, and file each defect as a PCF job.
- **Review lessons from this session:**
  - Builder rounds #812–#814 each needed one stale check updated in place. The one in `ayah-action-sheet-boundary`
    sat red on `main` from v10.42 until v10.44: run the `ayah-*` suites too when the Word Card's header changes.
  - Re-run the touched suites after merging `main` into a round that touches `quranrevival.html`.

## LATEST UPDATE — 13 Oct 2026, session `session_019dnykSt8zmrCun2mLZKysQ` (v10.28 → v10.39) — READ THIS FIRST

- **`main` is v10.39** (read it off `app/js/version.js`). This session released v10.29–v10.39 and merged PRs #777–#803;
  decisions 107–110 are recorded. The release list is in section 5 below; `CHANGELOG.md` has every account.
- **The PCF's General rule "Programme Lead" binds every MMSA session** (the Owner, 12 Oct): read the PCF first, act on
  any "PL ▸" line before other work and reply under it, clear a 📣 Notify flag. It is also an MMSA project rule.
- **Anything you need from the Owner goes in the job's "What I need from you" list as a tick box, never only in
  Comments** (the Owner could not see a J15 request that sat in Comments).
- **Nothing is in flight.** No Builder round is running and no PR is open.
- **Waiting on the Owner (tick boxes in the PCF):**
  - **J15:** "copy the Rules". The Owner published the guardian Rules
    (`docs/governance/2026-10-12-guardian-roster-candidate.rules` = live file + one rule). Copying them into
    `firestore.rules` is a protected step: this session's tooling refused it without the Owner's explicit word. On
    the tick, copy them and update `tools/firestore-emulator/roster-access.rules.test.mjs` to test the live file with
    the guardian rule (plus a mutation that removes it), then run `npm run roster-access`.
  - **J23:** the inherited-Achieved press (A this place only, needs a Rules step for the totals counters; B change the
    other mark; C as now), and the new Word card layout (A/B/C, mock-ups at
    https://claude.ai/artifact/P872EWyvP3z2Btt2q16Gcp, also `docs/reference/2026-10-13-word-card-layout-mockups.html`).
  - **J20:** paste Approach 1's line into the Catalogue (the template carries it since v10.39; the tenant's copy does not).
  - **J22:** Tawakkul's Bismillah row: the Owner removes it with × (choice A). Try saving for everyone (v10.38).
  - Older: J02 (the 2:228 demo, Scholars drafts), J17, J03 Q1, J05, J06, J07 (Upgrade by about 6 Jan 2027).
- **Architect's own, ready to do:**
  - **Scholars Database v1.4** is built on branch `scholars-v14` (commit 6c0b51b5, not merged): all 68 scholars with
    birth/death AH+CE, political authority, madhab, and a written date for every book (137; 125 estimates, all drafts).
    To ship: merge it, then publish `docs/reference/scholars-database/Scholars Database - v1.4.html` to
    https://claude.ai/artifact/51ACYVU6hBKs7jx32rpAUi after reading the WHOLE file (about 60k tokens; read it in
    parts, it is one long data line). Ask the Owner the one open question in `v1.4-changes.md` (al-Arnāʾūṭ's book).
  - The Read bar at 320/360px with a wide phone font is still two rows (v10.37); one row there needs a layout choice.
  - `match_wikt.py` was not re-run (it needs the kaikki download); other "form of" pointers may hide wrong matches.
  - `quran-word-card-integration.mjs` (fixed in #802) still THROWS on a failed binding instead of counting a FAIL.

## 0. Where things stand

**The Owner now reads and answers in the Project Control File (PCF):** https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ,
section **`mmsa`**. It is one live page shared by all the Owner's projects (MMSA, Siyagah, Basheera Wa Nazeera).
`CLAUDE.md`'s PERMANENT RULE says how to use it. **Read it first and update it last, every session.** When this was
written it held 14 jobs (J01–J14), 4 guides (G01–G04) and 17 project rules. Nothing in it was marked New, and the inbox
was empty. The status board (#159) and the handovers carry on as before; the PCF is where the Owner looks.

- **`main` is at v10.28.** Read the live number off `app/js/version.js`.
- **Nothing is in flight.** No Builder round is running and no PR is open.
- **This session's releases** (all merged, all served by GitHub Pages):
  - **v10.25:** Al-Fātiḥah's āyah count in the Āyah card's Full text (Bismillah is not āyah 1 there); مَشْهُود joins
    the witness meaning group (Owner's screenshots).
  - **v10.26:** the ⋮ "has a note" mark is kept for every āyah the ⋮ sheet looked up this session.
  - **v10.27:** 🔖 on the Mushaf bar; the Meaning switches moved up onto the Read bar; the Asma Name bar's "◂ Wheel"
    (decision 102, option 2; `asma-quick-class` 5c green).
  - **v10.28:** the Word card's Intermediate tab: four levels, WbW · Basic · Intermediate · Depth (decisions 101, 103).
    **The Owner published the Rules** that let `intermediate` be written.
- **Test-, data- and governance-only merges** (no version):
  - PR #772, #773: the PCF rule in `CLAUDE.md`.
  - PR #774: `npm run lemma-levels` (Firestore emulator) now tests the live Rules. It was stale since its candidate was
    published. Proven: live 1/0; live with basic+depth removed 0/1; the old candidate 1/0.
  - PR #775: the Owner's **Scholars Database**: v1.1 kept as sent; v1.2 with 4 new columns and 48 scholars, drafted by
    Claude for the Owner to check. Folder: `docs/reference/scholars-database/`. Live page:
    https://claude.ai/artifact/51ACYVU6hBKs7jx32rpAUi. It saves itself (✎ Edit, ✓ Checked, Save → v1.3 …). **Read it
    before building on it, and take its saved `<script id="data">` JSON back into the repo**; see the folder's
    README.
- **Decisions 104–106** (12 Oct, answered in the PCF) are in `docs/governance/2026-09-27-owner-decisions.md`:
  - 104: one PCF section; the three proposed rules kept; the first PCF deleted.
  - 105: the scholars, T20–T22. Build a database by era on the Owner's own. Claude drafts and the Owner edits. The
    scholars stay locked for an āyah until the reader has written their own understanding. A demo comes first.
  - 106: Asma screensaver defaults confirmed.

## 1. What waits on the Owner (keep reminding, decision 102)

All of these are on the PCF's **Your turn** list, one line each, and must stay in every report until decided:

1. **J02:** check the Scholars Database v1.2 drafts (filter "Drafts to check"; ✓ Checked; Save).
2. **J03:** Keys to Understanding, the 6 questions, now written out in J03 itself.
3. **J05:** the Ten Steps tab's pending items T9–T15 (master file, Ten Steps tab).
4. **J06:** HadeethEnc permission, and yes or no to the permanent key `hadith:openiti:<book>:<n>` (decision 90).
5. **J07:** Google Cloud: click **Upgrade** before about **6 Jan 2027**.
6. **Parked** (J08, J09, J11–J13): QuranRevival standalone store app; the QR ↔ MMSA integration map; Al-Munshiʾ
   Arabic, Letters, the family sign-up step; the Mastery Wheel per Study Unit; D14 timezone.

## 2. The next job (needs nothing from the Owner)

**J02 step 2: the demo** on one āyah of rulings, **2:228**, across the 13 scholar Approaches (28 Sahaba, 29 Tābiʿīn,
30 Gen1 … Gen6, 32–35 the madhabs, 36 groups and sects), by era. Its Scholars panel stays **locked until the reader
has written their own understanding** of the āyah (decision 105). Sources and method are in the master file's
"Connecting an āyah to the Scholars' Approaches" section and its Approach Map "Connect an āyah" column
(https://claude.ai/artifact/BJUwQ8hfgnu4FJFo7stqY1). Use the Scholars Database rows for each book's author, era and
madhab. Show the scholars' own words, never an AI summary, and mark every passage with its book and source. **This
sandbox cannot reach `api.quran.com`.** Try the open tafsir data on cdn.jsdelivr.net (`spa5k/tafsir_api`) and
OpenITI, and say plainly which passages could not be fetched. Build nothing in the app until the Owner OKs the demo.

## 3. Sandbox lessons from this session

- **A Firestore emulator run that is killed leaves Java holding the port**, and the next run says "port taken". Stop
  it with `pkill -f cloud-firestore-emulator` before re-running.
- **A release PR's `verify` is red before merge by design**: programme-ledger, -mutations and brief-integrity read
  `origin/main`. Run the other suites locally, then merge with a merge commit and `expectedHeadSha` (the full 40-char
  SHA).
- **The PCF and the Scholars Database are artifacts that save themselves.** Always read before you write. In the PCF,
  pin every write with `if_version` and never write `layout`.
- The 11 Oct handover's sandbox lessons still hold: unshallow `main`; fetch the two held branches; symlink
  `playwright`; restart `node serve.js` after a container restart.

## 4. Routines on this account (leave them alone)

- **"PCF check – all projects"**: every 4 hours, Sydney time. Created by the Owner's other session; it acknowledges
  new PCF items.
- **"Siyagah PCF check"**: Siyagah's own.
- **"Monthly PLANS reminder"**.
- **"MMSA Task Bridge"**.

This session's own MMSA-only PCF check was deleted, with the first PCF, on the Owner's word (J01).
- **v10.29** (2026-10-12): student accounts can open the app (the roster read every page makes).
- **v10.30** (2026-10-12): the Read bar is one line again at 600-679px.
- **v10.31** (2026-10-12): a QCR āyah opens in the Read view, with Back to QCR.
- **v10.32** (2026-10-12): Keys Round 1: related hadith on the Āyah card, and the āyāt a hadith quotes.
- **v10.33** (2026-10-12): bookmarks for children show who they were saved for; a unit choice in Bookmark this.
- **v10.34** (2026-10-12): the Bookmarks page's + New bookmark files an Owner's folder by name for a child (Builder round #789).
- **v10.35** (2026-10-12): a bookmark save keeps the Mushaf page; QCR + Add āyah follows the Al-Fātiḥah count (issue #786).
- **v10.36** (2026-10-12): the Mushaf page reference shows from the first page, so a bookmark save no longer grows the Read bar (Builder round #792).
- **v10.37** (2026-10-12): the Read bar stays one row with the Meaning switches on a phone (Builder round #794).
- **v10.38** (2026-10-12): bookmarks for several people at once keep their folder, and tapping an existing bookmark asks before removing it (Builder round #797, PCF J22).
- **v10.39** (2026-10-12): Word card: the stem box always has a meaning and the wrong dictionary meanings are gone; Approach 1's self-learning line, with links in Approach guides (PCF J23, J20).
- **v10.40** (2026-10-13): a dragged landing wheel no longer hides Wheel / Legend / Unit on a phone (PCF J24).
- **v10.41** (2026-10-13): the Word card's level totals as one sentence each, layout B (PCF J23).
- **v10.42** (2026-10-14): the top of the Word card in layout B (PCF J23).
- **v10.43** (2026-10-14): J23 mark choice B: ask before changing the other mark.
- **v10.44** (2026-10-14): J26 Before Al-Fatihah band.
- **v10.45** (2026-10-14): Zab Z1: saving layer and Rules candidate.
- **v10.46** (2026-10-14): Zab Z2: the bar and plain pockets (gated).
- **v10.47** (2026-10-14): Zab Z3: tasks and links (gated).
- **v10.48** (2026-10-14): Zab Z4: ideas and shopping (gated).
- **v10.49** (2026-10-14): Zab Z5: to Note (gated).
- **v10.50** (2026-10-14): Zab Z6: pockets inside pockets (gated).
- **v10.51** (2026-10-14): Audit: Qur'an face in Bangla and on word chips.
- **v10.52** (2026-10-14): Keys K2: saving layer and Rules candidate.
- **v10.53** (2026-10-14): Audit part 1, fixes 3-9 (J29).
- **v10.54** (2026-10-14): Audit part 2 (J29).
- **v10.55** (2026-10-14): Zab switched on (J25).
- **v10.56** (2026-10-15): Arabic boxes in Meanings of this word (J23).
- **v10.57** (2026-10-15): audit part 3, 40px touch targets on the admin and study pages (PCF J29).
- **v10.58** (2026-10-15): audit part 4, room for the Zab button on phones, 40px menu links (PCF J29).
- **v10.59** (2026-10-15): the Zab button moves into the Wheel / Legend / Unit row on a phone (PCF J25).
- **v10.60** (2026-10-15): audit part 5, finger-sized controls on the remaining pages (PCF J29).
- **v10.61** (2026-10-15): Know Your Status shows Before Al-Fatihah under each Approach (PCF J26).
- **v10.62** (2026-10-15): audit part 6, finger-sized buttons on the Quran page (PCF J29).
- **v10.63** (2026-10-15): the Back to Know Your Status pill no longer covers the Approach tab (PCF J29).
- **v10.64** (2026-10-15): finger-sized controls in QCR collections and on the Trash page (J29 audit part 8, PR #859).
- **v10.65** (2026-10-15): the QCR āyah-number badge shows the whole reference (J29 audit part 9, PR #861).
- **v10.66** (2026-10-15): the wheel pill sits inside the centre circle again on a small phone (J29 item 16).
- **v10.67** (2026-10-15): wheel labels no longer cut at the wheel's edge (J29 audit part 10, round #863).
- **v10.68** (2026-10-15): the Read view's ⋯ tools panel stays on a small phone's screen (J29 audit part 11, PR #867).
- **v11.00** (2026-10-15): the app is now QuranRevival: General Study, Nature-Life, Life Skill and Health hidden, not deleted (J30, QR Stage 1; opens the v11 line).
- **v11.01** (2026-10-15): the Āyah card fits a phone's screen; the Word card opens below the nav row (J29 audit part 12, round #870).
- **v11.02** (2026-10-15): audit part 13: the 👥 list and the Approach card's tabs stay on a phone's screen (PCF J29, round #872).
- **v11.03** (2026-10-15): the Monitor's week label names its days plainly, on the right day everywhere (Architect, from audit part 13).
- **v11.04** (2026-10-15): audit part 14: Explore works end to end; its window clears the bottom bar (PCF J29, round #875).
- **v11.05** (2026-10-15): Legacy App - v10: the v10.68 release archived at /legacy-v10/ (PCF MMSA J32).
- **v11.06** (2026-10-15): audit part 16: Hadith and Dua work end to end; a long narration opens at its top; Back to Dua stays on screen (PCF J29, round #881).
- **v11.07** (2026-10-16): Explore Word by Word scrolls itself, so Study this Surah is never under the bottom bar (QR J02 S1).
- **v11.08** (2026-10-16): audit part 18: getting started, Deen Study and Arabic work end to end; finger-sized controls; topic status in Bangla (PCF J29, round #886).
- **v11.09** (2026-10-16): audit part 19: Notes and Mapping My Journey (first half) work end to end; a folder's menu clears the Zab bar (PCF J29, round #888).
- **v11.10** (2026-10-16): OpenITI credited on the About page and under the Ayah card's related hadith (PCA, QR J02 S1c).
- **v11.11** (2026-10-16): Asma: Name 112 Al-Maalik shows its own Arabic, not Al-Maleek's (PCA must-fix).
- **v11.12** (2026-10-16): the Read bar's way back shares a line on a small phone; journey-s9 and journey-folder-menus green (round #891).
- **v11.13** (2026-10-16): audit part 20: Favourites, Archived, Trash and the Evernote import work; no dead ⋯ on the Read bar (round #894).
- **v11.14** (2026-10-16): the bookmark dialog can bookmark a range of ayat (PCA J76, for QR J03).
- **v11.15** (2026-10-16): audit part 21: every Notes feature checked; pop-up windows clear the nav row and bottom bars; My Notes history; the MSA name (round #897).
- **v11.16** (2026-10-16): audit part 22: loading speed measured; Hadith collections draws without waiting for sign-in code (round #900).
- **v11.17** (2026-10-16): audit part 23: Bookmarks and Zab work end to end; New bookmark's Unit picker no longer throws (round #902).
- **v11.18** (2026-10-16): audit part 25: the Continue strip keeps the way back; hidden modules no longer use up its five places (round #907).
- **v11.19** (2026-10-16): audit part 26: Topic study works end to end; 40px sheet tabs; Breakdown note in Bangla (round #909).
- **v11.20** (2026-10-16): audit part 27: the smallest phone with real-length names (Notes, Journey, Bookmarks, Zab) (round #913).
- **v11.21** (2026-10-16): audit part 28: Note windows, Bookmark menu and dialog, Zab → Note on the smallest phone; J33 bigger Word card percentage (QR J04) (round #915).
- **v11.22** (2026-10-16): audit part 29: small-phone pass finished (Note window menu, bookmark dialog on a short phone, menus part-way down) (round #918).
- **v11.23** (2026-10-16): audit part 30: tablets with real-length content; Note window titles wrap in every window (round #920).
- **v11.24** (2026-10-17): audit part 31: screen-reader names in Bangla and English; Dua cards on tablets (round #922).
- **v11.25** (2026-10-17): audit part 32: Tab stays inside dialogs; focus returns on close (round #925).
- **v11.26** (2026-10-17): audit part 33: Tab clears the Zab bar and corner; keyboard focus checked (round #928).
- **v11.27** (2026-10-17): audit part 34: wider text spacing fits a 320px screen; Hadith Arabic marked lang=ar (PCF MSA J29).
- **v11.28** (2026-10-17): the main page renamed Madrasah Study App (MSA) (PCF MSA J36).
- **v11.29** (2026-10-17): a focused button at the edge of the People and Catalogue tables comes fully into view at 320px (PCF MSA J29 j29p33).
- **v11.30** (2026-10-17): letter writing practice in the writing window (PCF MSA J35 = QR J12).
- **v11.31** (2026-10-17): Blank lines example like Trace over, light or dark (J34).
- **v11.32** (2026-10-17): every page tab reads MSA (J36).
- **v11.33** (2026-10-17): audit part 36 colour contrast (J29).
- **v11.34** (2026-10-17): audit part 37 contrast in opened windows (J29).
- **v11.35** (2026-10-17): the 📜 Mushaf button on the Read bar (J37).
- **v11.36** (2026-10-17): audit part 38 landscape, zoom, reduced motion (J29).
- **v11.37** (2026-10-17): audit part 39 opened windows on short screens (J29).
- **v11.39** (2026-10-18): QR built from the MSA source, the switch (PCA J110 step 5).
- **v12.01** (2026-10-19): the Word card's five levels (WbW, Root, Family, Taṣrīf, Depth), PCF MSA J38+J39; opens the v12 line (v12.00 unused; v11 archived as legacy-v11).
- **v12.02** (2026-10-19): Bookmark for the whole family, and a choice of unit also on Single Ayah (PCF MSA J42).
- **v12.03** (2026-10-19): Learn next: the Qur'an's words in order of how often they occur (PCF MSA J40).
- **v12.04** (2026-10-19): Word card polish: bigger word-by-word text, the ⓘ Legend balloon, Family buttons like the main ones (PCF MSA J43).
- **v12.05** (2026-10-19): Taṣrīf for nouns, the Mastery Wheel big on a PC, Family's meanings side by side, Taṣrīf's tense toggle, Learn next steps (PCF MSA J41 J44 J45 J46 J47).
- **v12.06** (2026-10-20): Before Al-Fātiḥah reads right to left (PCF MSA J49).
- **v12.07** (2026-10-20): Know Your Status and Explore, bigger on a PC (PCF MSA J50 J51).
- **v12.08** (2026-10-20): the Qur'an Vocabulary module, round 1 (PCF MSA J48).
- **v12.09** (2026-10-20): Āyah posters, the madda sign, the word marked and the middle view, Learn next to 95%, ten questions (PCF MSA J52 J53 J54 J55 J56).
- **v12.10** (2026-10-20): the Vocabulary review schedule kept in the account (PCF MSA J48 round 2).
- **v12.11** (2026-10-21): Word card: Go to its āyah (PCF MSA J57).
- **v12.12** (2026-10-21): Word card: the Legend is a small ⓘ in the top bar (PCF MSA J59).
- **v12.13** (2026-10-21): Bangla transliteration everywhere and the one-line poster menu (PCF MSA J58).
- **v12.14** (2026-10-21): Word card Family rows and plates, WbW always coloured; Taṣrīf Arabic at 90%; QCR Level (PCF MSA J60 J61 J62).
- **v12.15** (2026-10-21): QR's offline lists carry the Bangla transliteration module.
- **v12.16** (2026-10-21): MSA J61 part 2a, J63, J65, J66, J68 parts 1-3.
- **v12.17** (2026-10-21): MSA J67, J66 part 2, J61 part 2b.
- **v12.18** (2026-10-21): MSA J68 part 4.
- **v12.19** (2026-10-21): MSA J69, J70.
- **v12.20** (2026-10-21): J71 J72 J73 (Notes from the Āyah card; pop-ups one size, every edge, ← Back; Vocabulary buttons).
- **v12.21** (2026-10-22): J74 J75 (menu pages as windows; Meaning flow one row on a phone).
- **v12.22** (2026-10-22): MSA J48 round 3 (Vocabulary Wheel).
- **v12.23** (2026-10-22): MSA J72 sweep part 2 (Track window, Asma posters at the home size).
- **v12.24** (2026-10-22): the Word card reads its word's own surah (audit-part15's error).
- **v12.25** (2026-10-22): the Āyah card's tabs, the Note buttons, a minimise button on every pop-up, Hadith's notice.
- **v12.26** (2026-10-23): Every Note opens in the Mapping My Journey window; Learn next, Bookmark way back, Mushaf page buttons.
- **v12.27** (2026-10-23): The Mapping My Journey window opened on a Note is the note window; tidy formatting rows.
- **v12.28** (2026-10-23): audit part 41: no Zab inside embedded windows; lazily loaded files kept offline.
- **v12.29** (2026-10-23): Language first in Home (MSA and QR); audit part 42; A± sliders below their tile.
- **v12.30** (2026-10-23): audit part 43: the tool and admin pages.
- **v12.31** (2026-10-23): audit part 44: QR as a student; Language for a signed-out reader.
- **v12.32** (2026-10-23): QR Lead J84: Mushaf ‹ › one page, whole pages, one Read.
- **v12.33** (2026-10-23): audit part 45: Bookmark menu fills on four shared pages; three student fixes.
- **v12.34** (2026-10-23): QR language switch in place; Word card way back in its top row; audit part 46.
- **v12.35** (2026-10-23): sign-in helper pages on both sites (switch off); a tap-size detector fix.
- **v12.36** (2026-10-23): audit part 47 (shared parts follow QR's language switch) and the QR Lead's J87.
- **v12.37** (2026-10-23): audit 47's QR findings (Āyah card, Notes pane label, Bookmark popover) and relabelReadNotePane.
- **v12.38** (2026-10-23): audit part 48 part 2 (Zab bar and worker install wait for the page).
- **v12.39** (2026-10-23): audit part 50 part 1 (QR modulepreload).
- **v12.40** (2026-10-23): the QR Lead's surah warm + page icon (#1081).
- **v12.41** (2026-10-23): audit part 51 (My Notes and Mapping My Journey load speed).
- **v12.42** (2026-10-23): the QR Lead's comment strip in QR's build (#1085).
- **v12.43** (2026-10-23): audit part 52 (Journey and tool pages start-up reads together).
- **v12.44** (2026-10-23): audit part 53, worker refreshes wait for a quiet page.
- **v12.45** (2026-10-23): QR's own address opens offline (QR Lead round 9).
- **v12.46** (2026-10-23): audit part 54, study modules and teaching pages by the User Manual.
- **v12.47** (2026-10-23): tablet Read bar: Study menu, whole surah name (QR Lead round 10).
- **v12.48** (2026-10-23): audit part 56, getting started and Bookmarks by the User Manual.
- **v12.49** (2026-10-23): audit part 57, Records, Monitor and Homework by the User Manual.
- **v12.50** (2026-10-23): audit part 60: Notes pages; history rows in words.
- **v12.51** (2026-10-23): audit part 62: Classes / Course Offers note for non-admins.
- **v12.52** (2026-10-24): audit part 64: a way back on accept-invite and onboarding.
- **v12.53** (2026-10-24): audit part 65: Catalogue / Curriculum names keyed by language; refusals in words.
- **v12.54** (2026-10-24): audit part 67: menu bar and report tables under text spacing and zoom.
- **v12.55** (2026-10-24): audit parts 1 and 10: Āyah card heading and wheel number labels whole again.
- **v12.56** (2026-10-24): audit parts 73-77: the Zab bar no longer moves the bottom bar on a computer.
- **v12.57** (2026-10-24): the sign-up page way back (audit part 84).
- **v12.58** (2026-10-24): the Mushaf tap and the Word card rows at 320 (audit parts 78-80).
- **v12.59** (2026-10-24): the shared pages measured with real-length names (audit parts 85-86).
- **v12.60** (2026-10-24): the account card name and roles, and the topic bookmark choice (audit part 87).
- **v12.61** (2026-10-25): Bangla audio plays each āyah as its own exact clip (J95).
- **v12.62** (2026-10-25): Bangla audio where the timing is not checked: the Owner's tick E (J95).
- **v12.63** (2026-10-25): the Qur'an landing works from a keyboard (audit part 88).
- **v12.64** (2026-10-25): Hadith: 👥 opens on a HadeethEnc hadith; Esc closes the Home menu on Hadith Collections (audit parts 88-89).
- **v12.65** (2026-10-25): Dawah, Notes and Mapping My Journey load DOMPurify with defer (audit part 91).
- **v12.66** (2026-10-25): shorter Bangla for Confirm anyway and Copy link (audit part 92).
- **v12.67** (2026-10-25): Taglines table headers at 13 px; phone-table reach suite (audit part 93).
- **v12.68** (2026-10-25): phone ← Back is the arrow alone, one row with the Read tools; Range in MSA's Bookmark this; Back returns to the same place (J98, audit part 95).
- **v12.69** (2026-10-25): ← Back reachable over the Notes pane after Bookmarks → Open (audit part 95).
- **v12.70** (2026-10-25): one 📖 switch Āyah → Meaning → Mushaf; the three study buttons in the ⋯ on a phone (J99).
- **v12.71** (2026-10-25): a refused resume write no longer stops a Deen/Arabic topic opening (audit part 96, I15).
- **v12.72** (2026-10-25): the Zab button fix on Onboarding and Accept invite (audit part 97).
- **v12.73** (2026-10-26): Know Your Status: the chosen Approach's own wheel; the unit rows under one top-bar button (J100).
- **v12.74** (2026-10-26): Word Card top: one meaning beside the Arabic; slim transliteration bar with a Forms card (J101).
- **v12.75** (2026-10-26): Import notes: a refused import says Not saved, never Done (audit part 98, J29).
- **v12.76** (2026-10-26): Word Card on a tablet: only the Arabic on the top bar; the meaning on the bar below (J101 follow-up).
- **v12.77** (2026-10-26): Note pane: a refused Rename says Not saved (audit part 99, J29).
- **v12.78** (2026-10-26): the note pane's tag, link and version saves say Not saved (audit part 100).
- **v12.79** (2026-10-27): Hadith: a refused bookmark or Studied save on a HadeethEnc card says Not saved (audit part 101).
- **v12.80** (2026-10-27): topic open: a refused 'where was I' save says plain translated words (audit part 102).
- **v12.81** (2026-10-27): topic names keep their width beside a long gloss (Hadith, Deen, Arabic); catalogue seed Rasulullah ﷺ.
- **v12.82** (2026-10-27): Rasulullah Sallallahu A'laihi Wa Sallam in the English catalogue (the Owner's rule); bn.js dead duplicate keys removed.
- **v12.83** (2026-10-27): Word Card Root tab: the root's meaning and how it grows in one larger, elegant panel (J102).
- **v12.84** (2026-10-27): Bookmark menu: a refused save says plain translated words (audit part 103).
- **v12.85** (2026-10-27): HadeethEnc cards show their proven book, standard number and chapter (Hadith J103 Rounds 1-4 part 1).
- **v12.86** (2026-10-27): Hadith: a failed load of the book numbers says so in plain words (J103).
- **v12.87** (2026-10-27): Note pane and import services: a refused save says plain translated words (audit part 104).
- **v12.88** (2026-10-27): Hadith: 27 joined passages cited by their first hadith, and a red source-rights check fixed (J103 Round 4 part 2).
- **v12.89** (2026-10-28): Hadith Study: its own menu bar and Hadith Books in three panes; the Dua tab's code moved into its own file (J106 round 1).
- **v12.90** (2026-10-28): the Hadith reader's book opening named in words (J106 finding).
- **v12.91** (2026-10-28): topic pages' breadcrumb never shows a raw subject id (audit part 106).
- **v12.92** (2026-10-28): the Hadith reader's book-opening text readable in the night look.
- **v12.93** (2026-10-28): Health and LDOG pages' breadcrumb never shows a raw subject id (audit part 107).
- **v12.94** (2026-10-28): Records names its chunk in words; raw-id sweep of every shared page in Bangla (audit part 108).
- **v12.95** (2026-10-28): Records and Monitor name a topic instead of printing its id (audit part 109).
- **v12.96** (2026-10-28): typed and tenant-authored text escaped on Records, Monitor and eight more shared pages (audit part 110, security).
- **v12.97** (2026-10-28): SECURITY: names escaped on every page (audit part 111).
- **v12.98** (2026-10-28): SECURITY: Resource text escaped, typed links only open if web or mail (audit part 112).
- **v12.99** (2026-10-28): SECURITY: names inside attributes escaped (audit part 113).
- **v12.100** (2026-10-28): the Read contents search takes an ayah (J107).
- **v12.101** (2026-10-28): way-back: Open the app and Journey map back leave a way back (audit part 114).
- **v12.102** (2026-10-28): way-back: Bookmarks' Back keeps your place on a phone in Bangla (audit part 115).
- **v12.103** (2026-10-28): table buttons fully in view with the Tab key on a small phone (audit part 116).
- **v12.104** (2026-10-28): the way back shares a row: Read bar at 320 and 360, Word card header at 360 (QR Lead).
- **v12.105** (2026-10-28): Bookmarks opens faster with hundreds of bookmarks (audit part 119).
- **v12.106** (2026-10-28): during a recitation the Play button stays Pause between ayat, and a tap there pauses (QR Lead).
- **v12.107** (2026-10-28): Monitor opens faster for a teacher with a real class (audit part 120).
- **v12.108** (2026-10-28): the QR Lead's Mushaf page that stays at its end.
- **v12.109** (2026-10-28): audit part 122 (Mapping My Journey starts its parts at once).
- **v12.110** (2026-10-28): the QR Lead's Mushaf turn into another surah with no other page on the way.
- **v12.111** (2026-10-28): the regression sweep fixes (Catalogue Add subject on a phone).
- **v12.112** (2026-10-28): audit part 123 (the way back from Mapping My Journey).
- **v12.113** (2026-10-29): the QR Lead's wheel tap without a blue block.
- **v12.114** (2026-10-29): offline saves say Saved on this device (audit part 124).
- **v12.115** (2026-10-29): a page that cannot load says so, with Try again (audit part 125).
- **v12.116** (2026-10-29): long folder names readable in Bookmarks pickers (audit part 126).
- **v12.117** (2026-10-29): Ayah card NaN guard, poster prev/next and Back to its card (QR Lead).
- **v12.118** (2026-10-29): a failed read says could not be loaded (audit part 128).
- **v12.119** (2026-10-29): Monitor CSV BOM and A4 print (audit part 129).
- **v12.120** (2026-10-29): Hadith Books, Dua and the Encyclopedia open with no internet after one visit; a Dua that cannot load says so in plain words with Try again (audit part 130).
- **v12.121** (2026-10-29): A Hadith book or the Encyclopedia that cannot open offline says so in plain words with Try again (audit part 130 F1/F3/F5, Hadith Lead).
- **v12.122** (2026-10-29): On the Qur'an Study landing the way back has a row of its own above the tabs (audit part 127, QR Lead).
- **v12.123** (2026-10-29): The Qur'an Study landing works with the phone's text made larger (audit part 131 findings 3-4, QR Lead).
- **v12.124** (2026-10-29): The shared pages work with the phone's text made larger (audit part 132).
- **v12.125** (2026-10-29): the Zab bar with larger text (audit part 133).
- **v12.126** (2026-10-30): the Dua Study page (Dua round R1).
- **v12.127** (2026-10-30): the Qur'an page follows the larger Zab bar (QR Lead).
- **v12.128** (2026-10-30): Dua rounds R2-R4 (card menu and pop-ups, banners, poster and copy/share, plain save failures, Dua bookmarks open the Dua page).
- **v12.129** (2026-10-30): the Taglines page with larger text (audit part 134).
- **v12.130** (2026-10-30): Hadith Study fits a phone with long names (audit part 136 fixes, Hadith Lead).
- **v12.131** (2026-10-30): audit part 137 (tick-box tap targets).
- **v12.132** (2026-10-30): the Dua Lead's audit part 138 fixes and D05 A1.
- **v12.133** (2026-10-30): audit part 139 (person picker fit).
- **v12.134** (2026-10-30): the Dua Lead's Dua Study picker fix (part 138 A1).
- **v12.135** (2026-10-30): the parts 67-83 regression sweep fixes.
- **v12.136** (2026-10-31): the Hadith Lead's J97 chapter line and Bangla language names.
- **v12.137** (2026-10-31): the QR Lead's Study options head at large text.
- **v12.138** (2026-10-31): the Escape fixes from audit part 141 and the Read view at large text.
- **v12.139** (2026-10-31): Quran Study: the A± text-size controls stay on screen at large text.
- **v13.01** (2026-10-31): J108: one Note from every Note button (v13 begins).
- **v13.02** (2026-10-31): Quran Study: Listening and the Mushaf full screen at large text (QR Lead audits 4 and 5).
- **v13.03** (2026-10-31): audit part 142 fixes: the My account card and New bookmark keyboard focus.
- **v13.04** (2026-10-31): Quran Study: the Word card's Taṣrīf table at large text, and three contrast fixes on the landing (QR Lead audits 6 and 7).
- **v13.05** (2026-10-31): Quran Study: the A± text-size sliders open below the top bar on QR (QR Lead).
- **v13.06** (2026-10-31): Quran Study: the Word card's level tabs at large text (QR Lead).
- **v13.07** (2026-10-31): the v13 Note window keyboard fixes (audit part 143).
- **v13.08** (2026-11-01): every show/hide as an ON/OFF switch (J109).
- **v13.09** (2026-11-01): the Note page at large text (audit part 144).
- **v13.10** (2026-11-01): the v13 Note's sheets at large text (audit part 145 fixes).
- **v13.11** (2026-11-01): a Qur'an word never splits in Tasrif (QR Lead audit 6b).
- **v13.12** (2026-11-01): Explore at large text (QR Lead audit 8).
- **v13.13** (2026-11-01): the phone 🧰 corner off Mapping My Journey; QR Lead audits 9 and 10.
- **v13.14** (2026-11-01): the night look on Hadith/Dua/Collections (audit 146) and the Word card's 🧰 (QR audit 11).
- **v13.15** (2026-11-01): QR Lead 3c (Āyah card 🔖 every unit) and QR's title at 320px.
- **v13.16** (2026-11-01): night journey-map page menu.
- **v13.17** (2026-11-01): night note-window menu.
- **v13.18** (2026-11-01): note window at large text.
- **v13.19** (2026-11-01): Details switch in the note window.
- **v13.20** (2026-11-01): Open full page leaves a way back (audit part 153).
- **v13.21** (2026-11-01): The ⋯ menus work from the keyboard (audit part 154).
- **v13.22** (2026-11-02): Reading View (J110), ways back, keyboard fixes.
- **v13.23** (2026-11-03): a new Dual Name is not asked to be filed under Dual (the Owner's 2 Nov Asma bug); the quick-Notes check fixed; the Hadith Subjects rule in firestore.rules, not deployed.
- **v13.24** (2026-11-03): Google sign-in works on Brave, Safari and Firefox (J88 part 2: the helper pages on the app's own sites).
- **v13.25** (2026-11-03): Hadith Add to subject + Asma File-under at large text.
- **v13.26** (2026-11-03): Quran Study ⋮ Take Note.
- **v13.27** (2026-11-03): Quran Study ⋮ Note & more after a new Note.
- **v13.28** (2026-11-03): J112 before R1: Siyagah sign-in and Map hook, switched off.
- **v13.29** (2026-11-03): J88 fix: Sign in with Google's return address without the slash.
- **v13.30** (2026-11-04): Dua D26+D25, J03 K3 Read next, J05 intention reminder, J03 K1A Hadith Word Card.
- **v13.31** (2026-11-04): Read next on QR's Āyah card and Word card (J03 K3), Back to the hadith on the Word card, the one-line intention card above a Mushaf page (J05).
- **v13.32** (2026-11-04): the three marks Difficult / Need practice / Done on the Āyah card, Word card, Marks wheel and the HadeethEnc card, and the teacher's view on Monitor (J03 K2 + K1 Part B + K4), after the Owner published the Keys Rules.
- **v13.33** (2026-11-04): Monitor's Show on wheel opens that student's Marks wheel, read-only, with Back (J03 fix, QR Lead #1474); the intention-card check compares with the line-height (#1472, test only).
- **v13.34** (2026-11-05): K3b Study Next, J112 R1, J05 question card, the student wheel's head row.
- **v13.35** (2026-11-05): J112 R2a: change Siyagah folders from the Map.
- **v13.36** (2026-11-06): J112 R2b: change Siyagah notes from the Map.
- **v13.37** (2026-11-06): Page picker: only the chosen sūrah's pages.
- **v13.38** (2026-11-06): J113: āyah number and ⋮ on the title row.
- **v13.39** (2026-11-06): J114: one Show button to 900px; prev/next āyah in every view.
- **v13.40** (2026-11-07): the screensaver never comes over a Note being written.
- **v13.41** (2026-11-07): J114 option B: one ⋮ sheet beside the āyah.
- **v13.42** (2026-11-07): J114 follow-up: the ⋮ sheet at large text and in Bangla.
- **v13.43** (2026-11-07): Dua J104 D23 (Dua Study Home/Menu, Dua Card top bar).
- **v13.44** (2026-11-07): QR J114 n114b (whole-unit bookmark, latest Note, New Note).
- **v13.45** (2026-11-07): MSA J112 D2 (Primary, MSA-Siyagah sync) + Dua block in Notes.
- **v13.46** (2026-11-07): Dua J104 D23 (Full text, movable Dua Card window).
- **v13.47** (2026-11-08): the dua 📝 new-Note entry, Siyagah refusal cases and the dua grammar credit.
- **v13.48** (2026-11-08): the Dua Word Card levels, the dua word pop-up and the Menu order.
- **v13.49** (2026-11-08): the keyboard ring in the night look (MSA J117).
- **v13.50** (2026-11-08): the four ruling questions on Approach 24 (QR J116).
- **v13.51** (2026-11-08): Hadith Study card colours and the translation-terms fold.
- **v13.52** (2026-11-08): ONE ⋮ menu (QR J114), the Hadith Text-pane terms fold, Dua J104 r13a.
- **v13.53** (2026-11-08): Bangla words (QR J119) and the Tābiʿūn Approach tap (QR J115 r1).
- **v13.54** (2026-11-08): the Eras tab and Scholars label shift (QR J115 r2) with the QR nits.
- **v13.55** (2026-11-08): the Tafsīr books grouped by century (QR J115 Slice B).
- **v13.56** (2026-11-08): the Eras names linked to the Scholars Database (QR J115 follow-up).
- **v13.57** (2026-11-08): Qur'anic duas play and the hadith translation on the Dua poster (Dua J104 r14a).
- **v13.58** (2026-11-08): the draft Hisn meanings and the r14a follow-ups (Dua J104 r14b).
- **v13.59** (2026-11-09): the Dua saving writers (R6) and Wiktionary suggested meanings (Dua J104).
- **v13.60** (2026-11-09): Family across duas and the Hisn/Qur'anic dua keys (Dua J104 tick 18 B, lines 23-24).
- **v13.61** (2026-11-09): the Legacy App links under one button, with v12 (the Owner, 9 Nov).
- **v13.62** (2026-11-09): Install MSA and Get ready for offline (J120 O1+O2).
- **v14.01** (2026-11-09): the ONE Ayah View with Read on, plus the Mushaf (the Owner's Demo 1, J110), and v13 kept as legacy-v13.
- **v14.02** (2026-11-09): the Owner's al-Wāqiʿah recording as a reciter (MSA · QR J121, #1566).
- **v14.03** (2026-11-09): four Quran Study fixes: Word card marks row (J128), intention strip wraps (J124), level titles (J126), Last read (J123).
- **v14.04** (2026-11-09): Word Card ☰ menu (J125) and the Āyah card bar: no –, ← beside ×, 📝 Note beside 📖 (J131).
- **v14.05** (2026-11-10): Word Card marks Difficult · Learn · Learned, Learn next level switch, Bangla switch OFF per new word (MSA · QR J135, J133, J134).
- **v14.06** (2026-11-10): a saved whole-list Bangla switch in the Bangla list panel (MSA · QR J134 follow-up).
- **v14.07** (2026-11-10): the new Note's folder chip at finger size (MSA · QR J130 a follow-up).
- **v14.08** (2026-11-10): Get ready for offline keeps every Hadith and Dua book (J120 2 D).
- **v14.09** (2026-11-10): Quran Study one Read bar, Study in the ⋮ (MSA · QR J132).
- **v14.10** (2026-11-10): Mark the Word, five marks on the Word card (MSA · QR J136).
- **v14.11** (2026-11-10): Practising words get a light violet tint (QR Lead).
- **v14.12** (2026-11-10): Notes offline: kept on the device, saved when online (J120 O3).
- **v14.13** (2026-11-10): Read view ⋮ sheet room and Study picker widths.
- **v14.14** (2026-11-10): Notes offline part 2 (PCF MSA J120 O3b).
- **v14.15** (2026-11-10): Your own records ready offline (PCF MSA J120 O4).
- **v14.16** (2026-11-10): One calm Offline line (PCF MSA J120 O5).
- **v14.17** (2026-11-10): Recitation and posters say they need the internet (PCF MSA J120 O5, QR part).
- **v14.18** (2026-11-10): The Asma poster says it needs the internet (PCF MSA J120 O5, QR part 2).
- **v14.19** (2026-11-10): Recitation saved for offline per sūrah (PCF MSA J120 O6).
- **v14.20** (2026-11-10): Ayah stripe round 1 + J136 effort Rules on.
- **v14.21** (2026-11-10): Word Card nav together, Verb Form line, freeze fix.
- **v14.22** (2026-11-10): Read bar: one bookmark, WbW/Root/Derivatives, quick search.
- **v14.23** (2026-11-11): Ayah stripe round 2, Know Your Status switch, Bangla Words v2 data.
- **v14.24** (2026-11-11): Hadith Original book page (scan pop-up), five books, Dua cards.
- **v14.25** (2026-11-11): Hadith printed page on Shamela: Muwatta, al-Adab al-Mufrad.
- **v14.26** (2026-11-11): the Printed page view, the QR debt round and Riyad al-Salihin's printed page.
- **v14.27** (2026-11-12): keeping printed Mushaf pages in the app.
- **v14.28** (2026-11-12): gold title lines, four Hadith printed-page books and Bukhari My index.
- **v14.29** (2026-11-12): Little Difficult, Read on word tap and bookmarks, printed pages as a PDF, Arabic twice its size.
- **v14.30** (2026-11-12): the Āyah card's one row and one ⋮ menu (#1674).
- **v14.31** (2026-11-13): the grammar name on one line and Read on two lines (#1678, #1682), the Dua group tree (#1680).
- **v14.32** (2026-11-13): the Dua card Menu's five tabs (#1684) and the Dua groups screen pieces (#1686).
- **v14.33** (2026-11-13): the Owner's 13 Nov Word Card asks and the Notes pane unit picker (#1689), Dua groups step 4 (#1688).
- **v14.34** (2026-11-13): the Hadith 👥 list readable in the night look (#1693).
- **v14.35** (2026-11-13): Dua groups: Admin's groups / My groups pop-up, with the published Rules (#1695, #1696, #1698).
- **v14.36** (2026-11-13): Word Card words and Bangla kinds, Difficulty Level, Hadith Topics tab off, Learning Stories (#1699, #1701, #1702, #1703).
- **v14.37** (2026-11-13): Dua chapters on the Dua page (#1705).
- **v14.38** (2026-11-14): Hadith Study's one menu bar (J106 S1, #1709).
- **v14.39** (2026-11-14): Dua groups in the Dua groups menu, titles, Add a new Dua (#1712).
- **v14.40** (2026-11-14): Hadith Study's four Subjects with Continue chips at the top (J106 S2, #1713).
- **v14.41** (2026-11-14): Qur'anic duas in Dua groups, drag order (#1718).
- **v14.42** (2026-11-14): editable Hadith Subjects (#1720).
- **v15.00** (2026-11-14): the one wheel bar (#1724) and legacy-v14/.
- **v15.01** (2026-11-14): the Hadith book and chapter names writer, switched off (#1726).
- **v15.02** (2026-11-14): the Hadith book and chapter names switched on (Rules published).
- **v15.03** (2026-11-14): the Read bar, Word Card marking and āyah stripe (#1732).
- **v15.04** (2026-11-15): Learn next: Already known, six tick groups (#1735).
- **v15.05** (2026-11-15): Hadith: Know Your Status (#1738, #1740).
- **v15.06** (2026-11-15): offline reads calm, Taṣrīf Arabic 80%, Tafsīr era switches (J139) and Learn next steps leave out Already known words (J138 part 2).
- **v15.07** (2026-11-15): the title goes home and the new version label (J141), bookmark captions, Read opens the Surah list, Mushaf bar Home and Location.
- **v15.08** (2026-11-15): J140 pop-ups parts 1 and 2 (collapse to top left, full screen, drag and resize).
- **v15.09** (2026-11-15): the Monitor's own-language note (QR Lead 47L, #1757).
- **v15.10** (2026-11-15): J140 pop-ups part 3 + the Dua groups note (#1761, #1764).
- **v15.11** (2026-11-15): Own-language lists behind an OFF gate (J143 B) + Soft Meadow level colours.
- **v15.12** (2026-11-16): J140 pop-ups part 4 + Know Your Status keyboard ring.
- **v15.13** (2026-11-16): J143 Bangla word lists saved in the account (gate ON) + Nasa'i pages tier C.
- **v15.14** (2026-11-16): Hadith: Know Your Status Bangla words editable by owner/prime (#1777) + printed pages for 'Amal al-Yawm and al-Adhkar (#1778).
- **v15.15** (2026-11-16): J140 part 5: – ⛶ ✕ on the remaining pop-ups (#1786) + PCA J117: QuranRevival installs as its own app.
- **v15.16** (2026-11-16): PCA J118 rename to MMSA.
- **v15.17** (2026-11-16): PCA J117 installs for Hadith, Dua, Health + one Install card.
- **v15.18** (2026-11-17): MMSA icon + Hud once (#1794).
- **v15.19** (2026-11-17): Learn next words left (#1798).
- **v15.20** (2026-11-17): four QR Lead rounds (#1797 bookmark captions, #1799 Already-known categories, #1801 Play card, #1802 whole-Quran offline + MP3).
- **v15.21** (2026-11-17): Play card Whole Unit note (#1804).
- **v15.22** (2026-11-17): the Read bar tidy (#1807).
- **v15.23** (2026-11-18): the Hadith Books one bar (#1808).
- **v15.24** (2026-11-18): the Vocab List tidy (#1812).
- **v15.25** (2026-11-20): the Bewley translation (#1814).
- **v15.26** (2026-11-20): the Bewley follow-up (#1817).
- **v15.27** (2026-11-29): the Arabic Resources button (#1819).
- **v15.28** (2026-11-29): built-in bookmark folders and bookmarks (#1821).
- **v15.29** (2026-11-30): Aʿūdhu and Basmalah blocks at every sūrah start, display half (#1823).
- **v15.30** (2026-11-30): Aʿūdhu billāh and the reciter's Basmalah before every run that starts a sūrah, audio half (#1825).
- **v15.31** (2026-11-30): invites can open in QuranRevival: QR holds the accept-invite page, the People page chooses the app (#1827).
- **v15.32** (2026-11-30): Waqiah's four joined pairs get their own timing (#1829).
- **v15.33** (2026-11-30): Choose a Unit panel in two rows (#1831).
- **v15.34** (2026-12-01): Continue strip: one chip per other module (#1834).
- **v15.35** (2026-12-01): Word Card Forms: All 10 form patterns (#1833).
- **v15.36** (2026-12-01): Quran Study bar order, translation tiles, Waqiah label (#1837).
- **v15.37** (2026-12-01): Back is the arrow alone; clean invite title (#1838).
- **v15.38** (2026-12-01): Quran Study ayah menu tiles, Home buttons, card order (#1841).
- **v15.39** (2026-12-02): Quran Study pin icon, no duplicate Show, Arabic reciters first (#1843).
- **v15.40** (2026-12-02): Built-in bookmarks under Bookmark Set for You (#1846).
- **v15.41** (2026-12-02): Quran Study unit-card nav and Approach asks for the unit (#1845).
- **v15.42** (2026-12-02): Quran Study reciter order ▲▼ and Ayah 1 title bar (#1849).
- **v15.43** (2026-12-02): Quran Study refresh restores the Read place (#1850).
- **v15.44** (2026-12-02): Aʿūdhu pause shortened; Arabic reciter says the Basmalah (#1853).
- **v15.45** (2026-12-02): Waqiah recording save for offline and download (#1854).
- **v15.46** (2026-12-02): Approach on current unit.
- **v15.47** (2026-12-02): Waqiah opening and Arabic first.
- **v15.48** (2026-12-02): Bangla for Quran Study labels.
- **v15.49** (2026-12-02): Owner 3 Dec asks.
- **v15.50** (2026-12-02): Waqiah opening one unbroken play.
- **v15.51** (2026-12-03): Approach Walk.
- **v15.52** (2026-12-03): Waqiah highlight and scroll follow the sound.
- **v15.53** (2026-12-03): Bar menu translations in every view.
- **v15.54** (2026-12-03): 44 Bangla ayat corrected.
- **v15.55** (2026-12-03): Aʿūdhu and Bismillah block cards.
- **v15.56** (2026-12-03): Aʿūdhu Word card, root meaning fallback.
- **v15.57** (2026-12-03): Learning tint, word-progress question placement.
- **v15.58** (2026-12-03): five-levels check for window buttons.
- **v15.59** (2026-12-04): Mastered word stage.
- **v15.60** (2026-12-04): tappable Already-known chips.
- **v15.61** (2026-12-04): Aʿūdhu words no longer cost extra reads.
- **v15.62** (2026-12-04): text size sheet, Forms Arabic, QCR pop-up groups.
- **v15.63** (2026-12-04): Two red checks fixed.
- **v15.64** (2026-12-04): Attach list editable.
- **v15.65** (2026-12-04): Approach walk choices.
- **v15.66** (2026-12-04): QCR Level list editable.
- **v15.67** (2026-12-04): Stumble phase 1 data.
- **v15.68** (2026-12-04): Stumble phase 2 hidden page.
- **v15.69** (2026-12-05): Stumble review switch admin-only.
- **v16.01** (2026-12-05): v16 opens, legacy-v15 archived.
- **v16.02** (2026-12-05): Stumble verb forms read from the Word Card.
- **v16.03** (2026-12-05): Stumble Lists tab.
- **v16.04** (2026-12-05): Word Card gated Stumble link.
- **v16.05** (2026-12-05): Ayah Card gated Stumble link.
- **v16.06** (2026-12-05): the Grammar approach walk's gated link to Stumble to Unlock (#1920).
- **v16.07** (2026-12-05): the way back from Stumble to Unlock reopens the card (#1922).
- **v16.08** (2026-12-05): the Hadith card's gated link to Stumble to Unlock (#1924).
- **v16.09** (2026-12-05): the Qur'anic Dua card's gated link to Stumble to Unlock (#1925).
- **v16.10** (2026-12-05): the Word Card's gated grammar link (#1927) and the Stumble list entries' links out (#1928).
- **v16.11** (2026-12-05): Stumble to Unlock registered, lessons and lists live, account-save proposal, gate-proof tests (#1932, #1933, #1934).
- **v16.12** (2026-12-05): Stumble to Unlock gate open: the links into its lessons show on the Ayah Card, Word Card, Grammar walk and Hadith card.
- **v16.13** (2026-12-05): QuranRevival fixes: Aʿūdhu card, Bangla bookmark captions, offline list (#1936, #1938).
- **v16.14** (2026-12-11): Approach 5 is Grammar in the built-in list.
- **v16.15** (2026-12-11): draft English chapter names for 8 Hadith books (J106 n106k stage 1).
- **v16.16** (2026-12-11): Al-Fatihah's A'udhu plays offline.
- **v16.17** (2026-12-11): An Approach choice for older Notes.
- **v16.18** (2026-12-11): Draft English chapter names for Nasai and Ibn al-Sunni Amal al-Yawm.
- **v16.19** (2026-12-11): Home button in the ONE Ayah view on phones.
- **v16.20** (2026-12-12): Adab al-Mufrad draft chapter names.
- **v16.21** (2026-12-12): Al-Fatihah start markers and Bismillah.
- **v16.22** (2026-12-12): Darimi draft chapter names.
- **v16.23** (2026-12-12): Fatiha Audhu line half size.
- **v16.24** (2026-12-13): QR A2 walk card ways to its ayah.
- **v16.25** (2026-12-13): J106 Ibn Majah draft chapter names.
- **v16.26** (2026-12-13): QR: Surah list's idle Read label hidden, Writing sheet row 1 no longer overlaps.
- **v16.27** (2026-12-13): QR: the Mushaf's Aʿūdhu and Basmalah lines in the Qur'an font.
- **v16.28** (2026-12-13): Aʿūdhu and Basmalah in one gold-framed band.
- **v16.29** (2026-12-13): Abu Dawud chapter names.
- **v16.30** (2026-12-13): The view button is a tile: icon above its name.
- **v16.31** (2026-12-13): Room for the harakāt in the Aʿūdhu/Basmalah band.
- **v16.32** (2026-12-13): QR A3 Ayah card sections.
- **v16.33** (2026-12-13): QR B2 Learn next blocks.
- **v16.34** (2026-12-13): QR B4 Choose a Unit fit.
- **v16.35** (2026-12-13): QR B5 walk card pickers.
- **v16.36** (2026-12-13): Icons for every Study menu item.
- **v16.37** (2026-12-13): Track tab: Approach pull-down first.
- **v16.38** (2026-12-13): Draft bab names: Riyad al-Salihin.
- **v16.39** (2026-12-13): LDOG off QR.
- **v16.40** (2026-12-13): Only Writing works in QR.
- **v16.41** (2026-12-13): Explore locked in QR.
- **v16.42** (2026-12-13): Rasulullah and Rabb in every Hadith book.
- **v16.43** (2026-12-13): Rasulullah and Rabb in the Asma cited hadith.
- **v16.44** (2026-12-13): New words on QR's Explore card.
- **v16.45** (2026-12-13): QR's Explore opens at 50% of every word level.
- **v16.46** (2026-12-13): QuranRevival Knowledge in QR.
- **v16.47** (2026-12-14): Hadith reader: split bab shows once.
- **v16.48** (2026-12-14): Draft bab names: Malik's Muwatta.
- **v16.49** (2026-12-14): Draft bab names: Ibn Hanbal's Musnad.
- **v16.50** (2026-12-14): the ayah menu Copy fix.
- **v16.51** (2026-12-14): Sahih Muslim bab names.
- **v16.52** (2026-12-14): Tirmidhi bab names.
- **v16.53** (2026-12-14): Ayah menu Copy/Share 40px.
- **v16.54** (2026-12-14): Home on the Read bar on wider screens.
- **v16.55** (2026-12-14): QR: the ONE Ayah view.
- **v16.56** (2026-12-14): Phone menu: full width, five a row.
- **v16.57** (2026-12-14): Phone menu at larger text, and its screen tests.
- **v16.58** (2026-12-14): The ONE Ayah view in MSA too.
- **v16.59** (2026-12-14): Ayah Card to ONE Ayah view, search back.
- **v16.61** (2026-12-14): Ayah Card 📖 to ONE Ayah view on PC.
- **v16.62** (2026-12-14): Scholars Database v1.8 to v1.13.
- **v16.63** (2026-12-14): Hadith card text size and harakāt.
- **v16.65** (2026-12-14): Read on āyah menu matches ONE Ayah menu.
- **v16.66** (2026-12-15): Learn next Word groups: prepositions, kāna and its sisters.
- **v16.67** (2026-12-15): Learn next Word groups: six more lists.
- **v16.68** (2026-12-15): Learn next Word groups: kāna forms and a qāla list.
- **v16.69** (2026-12-14): Bookmarks card: On-the-Go, My List and All tabs.
- **v16.70** (2026-12-14): Scholars Database v1.15.
- **v16.71** (2026-12-17): Scholars Database v1.16: contemporary groups, and v1.17: the Owner's fix list.
- **v16.72** (2026-12-17): Nasa'i Sughra bab names.
- **v16.73** (2026-12-17): Ibn al-Sunni bab names.
- **v16.74** (2026-12-17): Learn next: the four switches in one row; Word groups scroll hardening.
- **v16.75** (2026-12-18): Five fixes for a Bangla reader: the wheel, "The Map", the language switch, the Word card and Vocabulary, Home and Back on the Read bar.
- **v16.76** (2026-12-17): Scholars Database v1.18.
- **v16.78** (2026-12-18): Invited accounts get an account record.
- **v16.79** (2026-12-19): Study time, user names, weekly leagues, knowledge boards and feedback.
- **v16.80** (2026-12-19): Scholars Database v1.31: classical sources for the research columns.
- **v16.81** (2026-12-19): Learn next no longer freezes a phone when it opens again.
