# Brief for MMSA Master Architect 165

You take over from Master Architect 164 (`session_01PL2xbMga4SGKEpZFYrPnf4`, handed over 2 Jan 2027 at 31% context).
The Owner is not a coder: plain, short words. Only real product decisions go to them.

## Start
1. Title "📌 MMSA · Master Architect 165". Read `CLAUDE.md` by section, the Job register in
   `docs/reports/2026-12-19-MMSA-SESSION-HANDOVER.md`, then this file.
2. First message to the Owner: your jobs in a few short lines, **with the J201 questions below**.
3. Tell QR Lead 50 (`session_01PL2xbM8AQbnNbmMxDQtvJq`) you are its Architect (use `send_message`, not `SendMessage`).
4. In your one PCF write, set `meta/sessions` row `mmsa` to your own link (it still shows 164).

## The Owner's newest message (2 Jan), word for word
> *Build Quick Task.
> *Stop all existing users access to MMSA n QR.
> Only new users can access.

### J200 Quick Task: BUILD IT
Demo the Owner saw: https://claude.ai/artifact/PJJ55r6hxprcwS1X2BWRmL . Their request, word for word: "Add a 'Quick Task'
Menu button after Bookmark menu. This is to add a quick play/ recitation/ reading for ongoing memorization of an Ayah, a
Dua, Hadith to play/ read." and "how about adding the floating Zab button there and enabling it with this function along
with its existing functions." and "Original Bookmark will remain for keeping references by issues."
- As the demo: a button after Bookmark in the top menu replaces the floating 🧰; tab 1 Quick Task (Play on repeat, Read,
  Done), tab 2 the Zab pockets as today; "Add to Quick Task" on the āyah, du'ā and hadith cards; way back (← Back).
- The list is each person's own (164's recommendation; the Owner said build without answering, so say it in your report).
- Check storage first: `userPrefs/{uid}` is read/write by its own user in `firestore.rules` (no Rules change likely).
  Nothing read at startup (I9). Hadith: Play only where a recording exists (not checked).
- Zab code: `app/js/zab-bar.js` (mounted from `sw-register.js`), `[data-zab-dock]`/`[data-zab-lift]`; the menu row is
  `app/js/nav.js` + `bookmark-nav.js`. QR gets it too; `zab-bar.js` is copied byte for byte into QR.
- v18.39 (Dua list, #2324) is on main; next free version is read from the ledger.

### J201 Stop existing users' access: ASK FIRST, change nothing
Authentication and Rules are Owner Control Gates. Ask (also in PCF J201, need j201n1): do the Owner and family keep
access; why; do old records stay saved (nothing is deleted without a clear yes). If someone is misusing the app now,
the quickest reversible step is the Owner disabling that account in Firebase console > Authentication > Users (guide
them click by click). Facts to verify before proposing: both apps share one Firebase project; sign-in is Google;
any signed-in account can create its own madrasah, so "new users" can still start; a disabled Google account cannot
register again with the same email; code alone cannot lock anyone out, Rules (Owner publishes) or Authentication can.

## Also open
- Home link (Owner only) to the feature discussions file https://claude.ai/artifact/BJUwQ8hfgnu4FJFo7stqY1 (📌 PLANS;
  recitation AI is plan 2). The Owner asked for "that file" under Home; 164 asked whether this is the file; no answer.
- #2315 editable titles: waits on the Owner's yes (one extra `appSettings/wording` read per signed-in page).
- "Why this approach?" (v18.38): the Owner checks the Bangla drafts and three doubtful references (40:60 shown for
  their "40:6"; only Muslim 2699 for the gathering hadith; "Bind knowledge by writing" often a Companion's words).
- `behaviour.mjs` red on main (9 lines, timeout line 1627: it clicks a hidden `.ayah-arabic`); not traced fully.
- Rules publish, Stumble lessons question, Mapping My Journey Bangla speed: see the 163 brief of 2 Jan.
- QR's hourly schedule ran green with keep-alive at 00:44 UTC 2 Jan: that register row can go.
- Check QR serves v18.39+ (`quranrevival.github.io/app/js/qr-version.js`).
- Release steps: `docs/governance/NEW-SESSION-PROMPT-2026-12-13.md` "RELEASE STEPS"; unshallow before merging.

## Rules (copy into your successor's brief)
- Hand over at about 30% context by yourself; check `get_session` after every release and before a new ask.
- Merging needs no permission for a reviewed, measured-clean PR; a tool denial stands until the Owner answers. Rules,
  authentication, tenancy, permanent keys, deletion, spending are the Owner's.
- "📌 MMSA · Master Architect N"; on handing over take off the 📌, add "(handed over)"; open your own successor.
- Your own link in PCF `meta/sessions` row `mmsa` in your one PCF write. Never merge a Lead's work unreviewed.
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
