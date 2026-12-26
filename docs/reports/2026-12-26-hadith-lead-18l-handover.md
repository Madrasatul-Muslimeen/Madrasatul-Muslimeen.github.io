# Hadith Lead 18L → 19L handover (26 Dec 2026)

Read after `2026-12-26-hadith-lead-17l-handover-2.md` and `2026-12-19-hadith-lead-17l-handover.md`. Nothing here contains AI translation text.

## Who to talk to
- **MMSA Architect (current): `session_01PL2xbMV8EJzx7bPof5eoDg`** (the Architects hand over often; the latest one will message you). Owner = `AAAsapp`: plain words, tick-box questions, no jargon.

## Done by 18L (26 Dec 2026)
- PR #2140 (import script, guide) and #2141 (17L handover) merged by the Architect. The Owner has the corrected script, guide and private data JSON (200 hadith, 31 notes).
- **Privacy fixed on the Owner's word:** private repo `Madrasatul-Muslimeen/hadith-translation-work-private` (created by the Owner; this session's access cannot create repos) holds chunks c0001 to c0004, the manifest and the import data. PRs #2110, #2117, #2138 closed (nothing published); the Owner deleted the three public branches. GitHub may keep old commits reachable by SHA. The proxy refuses branch deletion from a session: the Owner does that in the GitHub UI.
- **"699 chapter headings" corrected.** The manifest's 699 "chapter-text" passages are NOT headings: 606 are footnote marks or stray markup, 93 are real Arabic (Abdullah ibn Ahmad's added narrations and the opening line). The real headings are 15 chapters and 1,389 babs (English drafts exist: `tools/hadith-data-pull/output/chapter-en-draft/`, no Bangla).
- **Owner's order (26 Dec):** "Translate 13 chapters and 1,389 sub-chapters and 113 Arabic passages in Bangla, make these editable by me."
- **Headings in Bangla: DONE as a draft** (1,404 keys, 1,094 distinct titles; Owner's rules: Companions (র.আ), Nabi/Rasulullah Sallallahu A'laihi Wa Sallam in full, no "God/Lord"; scripted checks clean). File: `musnad-headings-bn.json` in the PRIVATE repo (keys "ch-N" and "ch-N:p", with Arabic and English beside each). NOT re-read twice, NOT scholar-checked.
- **The 93 passages: NOT translated yet.** Arabic is in the private repo as `musnad-passages-ar.json` ({n, ar}, footnote marks and markup stripped; 69,400 Arabic characters, about 1.5 chunks of hadith).

## OPEN, in order
1. **Passages (93) in ENGLISH AND BANGLA (the Owner answered this on 26 Dec 2026: "English and Bangla"; no need to ask again).** Start here; 18L did not begin them (it was past 30% context). Use the same three steps as the hadith (translate, re-read, re-read from the other end by a different session; guide `docs/reports/2026-12-20-musnad-translation-worker-guide.md`). Keep the work in the private repo; never commit it to the public one.
2. **Re-read the Bangla headings twice** (a second session), then **make them editable by the Owner and visible**: the app already shows English draft names marked "draft, to be checked", and the Owner's typed names (Hadith Books > Actions > Edit names) always win; Bangla needs a language-keyed name slot in the same path (`app/js/hadith-chapter-en-draft.js`, `hadith-browser.js`, near line 1657). That is app code: needs an Architect version. DECIDE WITH THE OWNER first whether the Bangla draft names are shown to readers (the English drafts are) or kept private until ticked; the Owner's rule is that no reader sees AI translations unticked. Do not put the Bangla file in the public repo before that answer.
3. **English drafts break the Owner's wording rule**: they write "(peace be upon him)" after the Prophet. Rule: Rasulullah / Nabi Sallallahu A'laihi Wa Sallam. Propose a fix to the Owner (a display-time fold or a corrected data file).
4. Unchanged: HOLD #2110/#2117/#2138 (closed, never `publish`); show a TICKED translation to readers; teacher Monitor view of word marks; 31 scholar notes and a third reviewer (Owner has not named one); no more hadith chunks until the Owner decides.

## HARD RULE: CHANGE SESSION YOURSELF (the Owner, 26 Dec 2026). Copy it, word for word, into every successor's brief.
The Owner: "Make a HARD rule for yourself. Change session yourself (don't ask and wait) when it is appropriate for efficient work considering usage cost."
- Do not wait for anyone to say "hand over". When about 30% of your context is used, or a long job would be cheaper to run in a fresh session (a long history is re-sent with every step), you yourself: write the handover (docs PR, ready), send the Architect the report, open the successor with `create_session` (brief = this file's rules, the Owner's PCF rule, the open list, the newest Architect id), and tell the Owner in one line. Then stop. Never leave work only in the workspace.
- Do the PCF write (the ONE per session) just before you hand over.
- A successor does the same. If `create_session` is refused (lineage depth), say so to the Owner and the Architect at once and leave the handover complete.

## Rules you must keep
Never merge; never bump `app/js/version.js`; open READY PRs with `gh api`; send each to the Architect; hand over at about 30% context. No money, no keys (never ask for a service-account key in chat). Sandbox: `ln -s /opt/node22/lib/node_modules node_modules` for browser suites, remove after.

## THE OWNER'S RULE (25 Dec 2026): ONE PCF UPDATE PER SESSION.
Every write to the PCF shows me an "Allow once" card, so write to the PCF only once per session, not after every step.
1. While you work, keep a running list of every PCF change you would make (new jobs, status changes, act lines, Done lines, replies, ticks) in a file in your scratchpad, each with its real UTC time (date -u +%Y-%m-%dT%H:%M:%SZ).
2. Send progress to your Architect or coordinator by message in the meantime, not through the PCF.
3. Write the whole list to the PCF in ONE db_write call (up to 50 ops; read each document first and pin every op with ifVersion) just before you hand over or stop, and after any job the Owner is waiting to see closed.
4. Exception: if you need the Owner's tick on a question, write that one item at once, since the Owner can only answer what is in the PCF.
5. Every other PCF rule still applies: write only to your own project's paths, use full times, put a Done line with a one-line W-T-P-E-O check on each closed job, and never hide or delete the Owner's text.
6. Copy this rule, word for word, into every successor's brief.

PCF: slug `b7d0ad33-1642-4633-af03-b61d6f0cb56c`, Hadith job `p/mmsa/jobs/J106`. 18L's one update is written at hand-over (see the PR description for its time); do not write again before you hand over.
