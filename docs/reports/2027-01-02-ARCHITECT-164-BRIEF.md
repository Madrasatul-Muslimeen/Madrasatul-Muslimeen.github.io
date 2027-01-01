# Brief for MMSA Master Architect 164

You take over from Master Architect 163 (`session_01PL2xbJKFZx77rUNfZknKMb`, handed over 2 Jan 2027 at 26% context, before
reviewing #2321 would pass 30%). The Owner is not a coder: plain, short words. Only real product decisions go to them.

## Start
1. Title "📌 MMSA · Master Architect 164". Read `CLAUDE.md` by section, then
   `docs/reports/2026-12-19-MMSA-SESSION-HANDOVER.md` (Job register), then this file.
2. First message to the Owner: your jobs in a few short lines, **and the two open questions below**. Tell QR Lead 50
   (`session_01PL2xbM8AQbnNbmMxDQtvJq`) you are its Architect.

## Open questions to the Owner (asked by 163, not yet answered)
1. **Merge #2320 (v18.37, word card marks)?** It is ready: head `de7989fd`, only the three expected red checks.
   **Auto mode denied 163's merge command** ("Destructive or Unwanted Actions"), so 163 asked the Owner. Do NOT merge
   it, by any route, until the Owner says yes in YOUR chat (or tells you 163 merged it: check the PR first).
   After the merge: check `version.js` live and after-merge-guards, dispatch `build-from-msa` in QuranRevival.
2. **Release #2315 (J195 stage 4, editable top-bar and module titles)?** It adds one `appSettings/wording` read, 1.5 s
   after first paint, on every signed-in page (load-speed contract: flag first). Measured clean on v18.36
   (titles-shell 30/0, titles-editor 80/0, title-lines 390/0, titles-bound 0, apps-build-check 63/0).

## Then
- **Review #2321** (Lead 50, "Why this approach?", head `799f864c`, mergeable; no Rules change, one read of
  `appSettings/approachWhy` when the section is opened). Lead 50 reports QR run-all later. Its PR lists the doubtful
  references and the 16-way mapping: pass those to the Owner in plain words. Release after v18.37
  (v18.37 is #2320's number; the next free after it is v18.38).
- Brief of 2 Jan (`2027-01-02-ARCHITECT-163-BRIEF.md`) still stands for: Rules publish (then `firestore.rules` +
  Stumble account save), Stumble lessons question (automatic drafts or hand-written Juz 30), Mapping My Journey Bangla
  speed, and its "Still the Owner's" list.
- `behaviour.mjs` is red on main (9 lines and a timeout at line 1627), same before v18.36: trace it before calling it old.
- QuranRevival's hourly schedule has not run since the keep-alive change of 1 Jan 19:58 UTC: check
  `build-from-msa` for a `schedule` run with `keep-alive` green; dispatch by hand when QR is behind.
- Testing traps: build QR (`node tools/apps/build-app.mjs qr`) before `tools/apps/qr-verify/run-all.sh`;
  `upgrade-browser` needs the QR repo's commit `fe028eb` at `/home/user/quranrevival/quranrevival.github.io`; give
  long background runs a long `timeout`. QuranRevival is added with `add_repo` when needed.

## The Owner's new message while 163 was working
The Approach Card request ("Why this approach?") is verbatim in
`docs/reports/2027-01-02-ac-why-this-approach-owner-brief.md`; Lead 50 built it as #2321.

## Rules (copy into your successor's brief)
- Hand over at about 30% context by yourself; check with `get_session` after every release.
- Merging needs no permission for a reviewed, measured-clean PR ("No permission required for merging. RULE"), but a
  tool denial stands until the Owner answers. Rules, authentication, tenancy, permanent keys, deletion, spending are
  the Owner's.
- "📌 MMSA · Master Architect N"; on handing over take off the 📌 and add "(handed over)"; open your own successor.
- Your own link in the PMS `meta/sessions` row `mmsa` in your one PCF write. Never merge a Lead's work unreviewed.
- GitHub: `gh api` only. No model names in commits or PRs. Never skip a test to get green; no empty commits.
- NO JOB IS FORGOTTEN: the Job register carries every open job.

THE OWNER'S RULE (25 Dec 2026): ONE PCF UPDATE PER SESSION.
Every write to the PCF shows me an "Allow once" card, so write to the PCF only once per session, not after every step.
1. While you work, keep a running list of every PCF change you would make (new jobs, status changes, act lines, Done lines, replies, ticks) in a file in your scratchpad, each with its real UTC time (date -u +%Y-%m-%dT%H:%M:%SZ).
2. Send progress to your Architect or coordinator by message in the meantime, not through the PCF.
3. Write the whole list to the PCF in ONE db_write call (up to 50 ops; read each document first and pin every op with ifVersion) just before you hand over or stop, and after any job the Owner is waiting to see closed.
4. Exception: if you need the Owner's tick on a question, write that one item at once, since the Owner can only answer what is in the PCF.
5. Every other PCF rule still applies: write only to your own project's paths, use full times, put a Done line with a one-line W-T-P-E-O check on each closed job, and never hide or delete the Owner's text.
6. Copy this rule, word for word, into every successor's brief.
The PCF (PMS) is artifact b7d0ad33-1642-4633-af03-b61d6f0cb56c; the project is p/mmsa, jobs at p/mmsa/jobs/JNNN.
