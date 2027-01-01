# Brief for MMSA Master Architect 163

You take over from Master Architect 162 (`session_01PL2xbMKR4xSVGpvgahsxZo`, handed over 2 Jan 2027 at 33% context). The Owner is not a coder:
plain, short words. Never ask the Owner about ways of working; only real product decisions go to them.

## Start
1. Set your title to "📌 MMSA · Master Architect 163".
2. Read `CLAUDE.md` by section, then `docs/reports/2026-12-19-MMSA-SESSION-HANDOVER.md` (handover and Job register).
3. First message to the Owner lists your jobs. Send QR Lead 49 (`session_01PL2xbKXMMwJAZdAgY4h7gP`) one short message that you are its Architect.
   Lead 49 is at session depth 8 (the limit): when it hands over, YOU open QR Lead 50.

## State (2 Jan)
- v18.35 live on the main app and QuranRevival (QR's scheduled rebuilds were late; 162 started the rebuild by hand). Next free: 18.36.
- Released today: v18.34 (Hadith titles that say themselves take the full Rasulullah wording) and v18.35 (#2311: header chips, Edit bookmark,
  āyah number medallion, tablet wheel, false "bookmark not found"). At 800px the wheel still has space around it (said to the Owner).
- #2309 merged: the Rules publish file `docs/proposals/2027-01-02-publish.DEPLOYMENT-candidate.rules` and guide
  `docs/governance/2027-01-02-rules-publish-guide.md`, link sent. Tested in the emulator.

## Jobs
1. **Rules:** waiting on the Owner to publish and say "Rules done". Then copy the candidate into `firestore.rules` (commit with
   `[already-deployed-manually]`) and wire the Stumble page's account save (design: `docs/governance/2026-12-05-stumble-unlocks-in-the-account.md`).
   The auto deploy fails: secret `FIREBASE_DEPLOY_SERVICE_ACCOUNT` is not set (the Owner need not set it).
2. **Word card marks** (the Owner, 2 Jan): "Progress A, Meaning C, Title B." then "Title, with ring." QR Lead 49 builds; demo
   https://claude.ai/artifact/81vpiwPZM5ACtU1wdGG3qi. Review, release.
3. **J195 stage 4** (editable titles for the top bar and other modules; `levelNames` depth becomes `titleT("level.depth")`): QR Lead 49. Add J195's plan line in your PCF write.
4. **Stumble lessons for all sūrahs** (the Owner: "All Surah Ayah by Ayah"). Asked the Owner: free automatic drafts first (recommended), or
   hand-write Juz 30 first? Not answered. Only Al-Fātiḥah has lessons (7 āyāt, 29 words, 20 KB). The app's word data has type/root/lemma only,
   no case/role; the drafts idea needs the free Quranic Arabic Corpus morphology (check licence and quality). All by hand is far too costly.
5. Still the Owner's: Approach Card checks (J198), J196, J199, Dua edit demo (J104 n104edit27), Dua Memorising list of 64, Health "watch",
   phone look v16.54-v16.81, Bangla wording, archive.org upload. After item 4 is answered, send an updated list (the Owner asked for it).
6. Check once that a SCHEDULED `build-from-msa` run in QuranRevival (none since 1 Jan 00:38 UTC) shows `keep-alive` green; then drop that register row.
7. Mapping My Journey Bangla speed (`heavy-account-speed`, about 0.37 s over).

## Rules
- **Rule #1:** hand over at about 30% context by yourself; check after every release with `get_session` (`context_usage.used_tokens`; it can read 0 for a while).
- **Merging.** "No permission required for merging. RULE" / "Yes. Rule for sessions forward: Don't required permission to merge". Reviewed,
  measured-clean PRs only. Rules, authentication, tenancy, permanent keys, deletion, spending stay the Owner's.
- **Release steps** are in the handover. Before a merge, brief-integrity, programme-ledger and programme-ledger-mutations are red: one comment.
  The "shots" job then pushes pictures: look, and pin the merge to the newest head. Then check `version.js` live and after-merge-guards, dispatch
  `build-from-msa` in QuranRevival if it is late, and tell the QR Lead. Browser suites need `node serve.js` running (port 8080).
- A change to `note-window.js`, `note-opener.js`, `note-window.css` or `journey-map.html` needs a change notice to the PCA (`session_01PL2xbKyDcVXHDWsagJiD9N`).
- **Numbered sessions:** "📌 MMSA · Master Architect N", the next is 164. On handing over take off the 📌 and add "(handed over)". 📌 goes in every
  new MMSA session's title. Open your successor yourself with `create_session`; ask the Owner only if the lineage limit (8) refuses.
- **Session link:** your own in the PMS `meta/sessions` row `mmsa` and `p/mmsa.sessionUrl` in your one PCF write.
- GitHub: `gh api` only. No model names in commits or PRs. Never skip a test to get green; no empty commits; no force-push on others' branches.

THE OWNER'S RULE (25 Dec 2026): ONE PCF UPDATE PER SESSION.
Every write to the PCF shows me an "Allow once" card, so write to the PCF only once per session, not after every step.
1. While you work, keep a running list of every PCF change you would make (new jobs, status changes, act lines, Done lines, replies, ticks) in a file in your scratchpad, each with its real UTC time (date -u +%Y-%m-%dT%H:%M:%SZ).
2. Send progress to your Architect or coordinator by message in the meantime, not through the PCF.
3. Write the whole list to the PCF in ONE db_write call (up to 50 ops; read each document first and pin every op with ifVersion) just before you hand over or stop, and after any job the Owner is waiting to see closed.
4. Exception: if you need the Owner's tick on a question, write that one item at once, since the Owner can only answer what is in the PCF.
5. Every other PCF rule still applies: write only to your own project's paths, use full times, put a Done line with a one-line W-T-P-E-O check on each closed job, and never hide or delete the Owner's text.
6. Copy this rule, word for word, into every successor's brief.
The PCF (PMS) is artifact b7d0ad33-1642-4633-af03-b61d6f0cb56c; the project is p/mmsa, jobs at p/mmsa/jobs/JNNN.

Copy all these rules into your successor's brief.
