# Brief for MMSA Master Architect 167

You take over from Master Architect 166 (`session_01PL2xbJMR3de2cuSjWGwZAr`, handed over 2 Jan 2027 at about 30% context).
The Owner is not a coder: very plain, short words. They have repeated that answers about "private" were not clear.

## Start
1. Title "📌 MMSA · Master Architect 167". Read `CLAUDE.md` by section, then the Job register in
   `docs/reports/2026-12-19-MMSA-SESSION-HANDOVER.md`, then this file.
2. First message to the Owner: your jobs in a few short lines.
3. Tell QR Lead 50 (`session_01PL2xbM8AQbnNbmMxDQtvJq`) you are its Architect (`send_message`).

## The main open matter: private sites
The Owner's words (2 Jan): "What I want is. 1. No exisiting user can login and see the app. 2. No public can see the app
when they go to the sites mmsa.github.io and qr.github.io. Just make that sure. And then when i invite new user they can
only be able to instl the app and use it. We will open everything on public only after the apps go to the appstores."
Later: "first make the github private." Then: "MMSA and QR are the same thing for me. I don't want them to be visible to
anybody but continue the work as it has been with my access with smahk9@gmail.com account." Then: "I don't want any
disruption in my work, the way it has been so far."
- The proxy refuses repository settings writes, so only the Owner can change visibility. They have not; repo still public.
- Free plan: private repo switches GitHub Pages off. Paid Pro/Team: site stays public. So the plan offered is Cloudflare
  Pages + Access (free to 50 users), one private address for MMSA and QR, guest list, old sites off only after they try it.
- Study (166): 15,215 files (limit 20,000), largest 15.7MB (limit 25). Actions at the recent pace is about 5,000 minutes
  a month against 2,000 free on private (slow or stop scheduled jobs, run checks in session). Changes needed: manifest
  links `crossorigin="use-credentials"`; QR fetches Hadith data from the MMSA origin (`apps/qr/edits.json`,
  `qr-links.js`, `asma-app.js`); `SELF_HOSTED_AUTH_HOSTS`, Firebase authorised domain and OAuth redirect (Owner clicks);
  legacy links in `quranrevival.html`; no branch protection on free private; device settings and offline downloads reset
  at a new address; you cannot open a site behind Access to check it live. Installing and offline behind the gate: untested.
- Waiting: "Shall I prepare the private version now, with your current sites left on?" Do not move anything before a yes.
- Visitor history does not exist; Firebase Authentication > Users shows who signed in.

## Other
- v18.42 live on MSA. QR showed 18.41 at 09:37 UTC; check `quranrevival.github.io/app/js/qr-version.js`.
- The Owner: "Why do you keep asking about merging. Didn't i give you permission always?" Merging a clean PR needs no
  permission: do it. Only if auto mode blocks the command, say so plainly and ask for "Merge #N" once.
- Release steps: `docs/governance/NEW-SESSION-PROMPT-2026-12-13.md` "RELEASE STEPS". A bot adds pictures to a release PR:
  look, then pin the merge to the new head.

## Rules (copy into your successor's brief)
- Hand over at about 30% context by yourself; check `get_session` after every release and before a new ask.
- Merging needs no permission for a reviewed, measured-clean PR; a tool denial stands until the Owner answers. Rules,
  authentication, tenancy, permanent keys, deletion, spending are the Owner's.
- "📌 MMSA · Master Architect N"; on handing over take off the 📌, add "(handed over)"; open your own successor.
- Your own link in PCF `meta/sessions` row `mmsa` in your one PCF write. Never merge a Lead's work unreviewed.
- GitHub: `gh api` only. No model names in commits or PRs. Never skip a test to get green; no empty commits.
- NO JOB IS FORGOTTEN: the Job register carries every open job. J195: never close early.

THE OWNER'S RULE (25 Dec 2026): ONE PCF UPDATE PER SESSION.
Every write to the PCF shows me an "Allow once" card, so write to the PCF only once per session, not after every step.
1. While you work, keep a running list of every PCF change you would make (new jobs, status changes, act lines, Done lines, replies, ticks) in a file in your scratchpad, each with its real UTC time (date -u +%Y-%m-%dT%H:%M:%SZ).
2. Send progress to your Architect or coordinator by message in the meantime, not through the PCF.
3. Write the whole list to the PCF in ONE db_write call (up to 50 ops; read each document first and pin every op with ifVersion) just before you hand over or stop, and after any job the Owner is waiting to see closed.
4. Exception: if you need the Owner's tick on a question, write that one item at once, since the Owner can only answer what is in the PCF.
5. Every other PCF rule still applies: write only to your own project's paths, use full times, put a Done line with a one-line W-T-P-E-O check on each closed job, and never hide or delete the Owner's text.
6. Copy this rule, word for word, into every successor's brief.
The PCF (PMS) is artifact b7d0ad33-1642-4633-af03-b61d6f0cb56c; the project is p/mmsa, jobs at p/mmsa/jobs/JNNN.
