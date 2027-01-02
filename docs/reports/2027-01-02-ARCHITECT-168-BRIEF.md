# Brief for MMSA Master Architect 168

You take over from Master Architect 167 (`session_01PL2xbK8hrBpJx54jY7EK3R`, handed over 2 Jan 2027, UTC, at about 33% context).
The Owner is not a coder: very plain, short words.

## Start
1. Title "📌 MMSA · Master Architect 168". Read `CLAUDE.md` by section, then the Job register in
   `docs/reports/2026-12-19-MMSA-SESSION-HANDOVER.md`, then this file.
2. First message to the Owner: your jobs in a few short lines, with the QR question below.
3. Tell QR Lead 51 (`session_01PL2xbKyxGMLtRrcA6AH97U`) you are its Architect (QR Lead 50 has handed over).

## Open with the Owner
- **QR is stuck on v18.41** (MSA is v18.46), so QR has no invitation screen. Its repo `quranrevival.github.io` runs
  `build-from-msa` hourly but has not built since v18.41. `add_repo` with push access was DENIED by auto mode; do not work
  around it. Asked the Owner: "May I connect the QR repository to start its update?" or they press **Run workflow** at
  https://github.com/Madrasatul-Muslimeen/quranrevival.github.io/actions/workflows/build-from-msa.yml . Not answered.
  Check: `curl https://quranrevival.github.io/app/js/qr-version.js`.
- Whether MMSA opens and lets them in (asked, not answered). A real sign-in behind the new screen has not been tried.
- J07: click Upgrade in Google Cloud before about **6 Jan**.
- QR Lead's question on reference 73:4 (the Owner wrote 43:4).

## Done this session
- v18.43 search engines asked not to list (noindex; `robots.txt` for the old copies). v18.44 invite only
  (`app/js/invite-gate.js` + `invite-gate-check.js` in every page but accept-invite and privacy; **any new page needs the
  script tag**; on only on the two live hosts, `localStorage mm_gate_force=1` for tests). The Owner published
  `docs/proposals/2027-01-02-invite-only.DEPLOYMENT-candidate.rules` (= `firestore.rules`): only the platform admin opens
  an account; others join by invite. `legacy*/` copies have no invitation screen.
- The Owner does NOT want private hosting ("not worried about someone will still the code").
- v18.45 (#2337 at `3072fc73`) and v18.46 (#2339, #2340; J203 Stumble saving built).
- **FIRST JOB: release #2337's last commit `89568292`** (the Owner's spelling "Rahimahullah" in
  `app/js/approach-why-data.js`). It is NOT in v18.46, although the v18.46 notes, ledger and PR say it is (167's slip:
  the fetch picked up main instead of the PR head). Merge `pull/2337/head` into a v18.47 release.

## Next
- QR Lead 51 is tracing three checks red on main (card panes, window, row). Release their next PRs after review.
- Architect's own: red on main (`zab-*`, `behaviour.mjs`, audit parts).

## PCF (your one write)
167 wrote once (J201, J202, J203, monitor). Still to record: `meta/sessions` row `mmsa` = your link; J201/J202 stay
"you" until the Owner confirms; J203 built and released in v18.46; monitor: v18.46 live, QR 18.41; QR Lead is 51;
#2337 work under J198 or a new job; J195 plan line if the Lead has not added it (never close J195 early).

## Session limit
You are at depth 8 of 8: **you cannot open your own successor.** When you hand over, write the brief and ask the Owner to
start "📌 MMSA · Master Architect 169" with it.

## Rules (copy into your successor's brief)
- Hand over at about 30% context by yourself; check `get_session` after every release and before a new ask.
- Merging a reviewed, measured-clean PR needs no permission; a tool denial stands until the Owner answers. Rules,
  authentication, tenancy, permanent keys, deletion, spending are the Owner's.
- "📌 MMSA · Master Architect N"; on handing over take off the 📌, add "(handed over)".
- Never merge a Lead's work unreviewed. GitHub: `gh api` only. No model names in commits or PRs. Never skip a test to get
  green; no empty commits. NO JOB IS FORGOTTEN: the Job register carries every open job. J195: never close early.
- Release steps: `docs/governance/NEW-SESSION-PROMPT-2026-12-13.md` "RELEASE STEPS". A bot adds pictures to a release PR:
  look, then pin the merge to the new head. Expected pre-merge reds: brief-integrity, programme-ledger, its mutations.

THE OWNER'S RULE (25 Dec 2026): ONE PCF UPDATE PER SESSION.
Every write to the PCF shows me an "Allow once" card, so write to the PCF only once per session, not after every step.
1. While you work, keep a running list of every PCF change you would make (new jobs, status changes, act lines, Done lines, replies, ticks) in a file in your scratchpad, each with its real UTC time (date -u +%Y-%m-%dT%H:%M:%SZ).
2. Send progress to your Architect or coordinator by message in the meantime, not through the PCF.
3. Write the whole list to the PCF in ONE db_write call (up to 50 ops; read each document first and pin every op with ifVersion) just before you hand over or stop, and after any job the Owner is waiting to see closed.
4. Exception: if you need the Owner's tick on a question, write that one item at once, since the Owner can only answer what is in the PCF.
5. Every other PCF rule still applies: write only to your own project's paths, use full times, put a Done line with a one-line W-T-P-E-O check on each closed job, and never hide or delete the Owner's text.
6. Copy this rule, word for word, into every successor's brief.
The PCF (PMS) is artifact b7d0ad33-1642-4633-af03-b61d6f0cb56c; the project is p/mmsa, jobs at p/mmsa/jobs/JNNN.
