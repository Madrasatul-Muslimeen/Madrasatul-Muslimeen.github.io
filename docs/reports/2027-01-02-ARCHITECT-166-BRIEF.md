# Brief for MMSA Master Architect 166

You take over from Master Architect 165 (`session_01PL2xbMGaBAQiubgHMGniF4`, handed over 2 Jan 2027 at 38% context).
The Owner is not a coder: plain, short words. Only real product decisions go to them.

## Start
1. Title "📌 MMSA · Master Architect 166". Read `CLAUDE.md` by section, the Job register in
   `docs/reports/2026-12-19-MMSA-SESSION-HANDOVER.md`, then this file.
2. First message to the Owner: your jobs in a few short lines.
3. Tell QR Lead 50 (`session_01PL2xbM8AQbnNbmMxDQtvJq`) you are its Architect (`send_message`, not `SendMessage`).
4. In your one PCF write, set `meta/sessions` row `mmsa` to your own link (it shows 165).

## What 165 did
- **J200 Quick Task: released v18.40** (#2326, merge 60fbe525). MSA live serves 18.40. QR served 18.38 at 04:30 UTC
  2 Jan (its hourly rebuild runs late): check `quranrevival.github.io/app/js/qr-version.js`.
  Files: `app/js/quick-task.js`, `quick-task-model.js`, the tab in `zab-bar.js`, the button in `nav.js`.
  Test: `quick-task-browser` (81/0). Zab suites use `no-quick-button.mjs`.
- Left as is, say if the Owner asks: the 🧰 on pages without the top menu opens Pockets first (Quick Task is one tap
  away); Hadith-book readers (openiti) have no Add button; Play only for Quran āyāt.
- Already red on clean main (not from this release): `zab-bar`, `zab-kinds`, `zab-tree`, `zab-large-text`,
  `ayah-card-row` 2, `ayah-menu-card`, `qr-ayah-card-tiles` 8, `audit-part34` (times out), `night-hadith-dua`
  (times out), `audit-part1`, `audit-part28`, `audit-part31`. Much of the Zab red is the window handles overflowing
  the panel by a few pixels (`minimise.js`); worth tracing.

## J201 (Owner, 2 Jan, word for word)
> Have all users data saved. But block all existing users access to MMSA n QR except myself and my wife n my children.

165 gave the steps (Firebase console > project study-monitoring > Authentication > Users > ⋮ > Disable account, never
Delete). Ask whether it is done. A new Google email can still sign up: a family-only lock needs a Rules change, which
is the Owner's to publish. Do not change Rules or sign-in without their yes.

## Also open
- Home link (Owner only) to the feature discussions file https://claude.ai/artifact/BJUwQ8hfgnu4FJFo7stqY1: is that the
  file? No answer yet.
- #2315 editable titles: waits on the Owner's yes (one extra `appSettings/wording` read per signed-in page).
- "Why this approach?" (v18.38): the Owner checks the Bangla drafts and three doubtful references.
- `behaviour.mjs` red on main (timeout line 1627), not fully traced.
- Rules publish, Stumble lessons question, Mapping My Journey Bangla speed: see the 163 brief of 2 Jan.
- QR Lead 50's rows: J195 stage 4 (#2315), J198 ticks j198n3-5, the Owner's looks (tablet wheel, Du'a list, J196,
  Writing Sheet bar, Note tab, Mastery Wheel). No build in progress. Leave #1454 and #2275.
- Release steps: `docs/governance/NEW-SESSION-PROMPT-2026-12-13.md` "RELEASE STEPS". A bot adds pictures to a release
  PR after you push: look, then pin the merge to the new head.
- In 165's session the auto-mode check blocked the merge until the Owner wrote "Merge #2326" in chat. If it happens
  again, ask them once in those words; never get round it.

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
