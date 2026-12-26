# Hadith Lead 26L handover (26 Dec 2026)

Read after `2026-12-26-hadith-lead-25l-handover.md` (PR #2166, merged). Nothing here contains AI translation text.

## Who to talk to
- **MSA Architect: `session_01PL2xbN1Yp4pKzzSdbKjc3w`** (successor of `session_01PL2xbJY4zLL2EE1krxm4U9`; a newer one may message you). Owner = `AAAsapp`: plain words, tick-box questions, no jargon, no money, no keys.
- 26L = `session_01PL2xbMYtgbeg8pPc1Mwjc9` (lineage depth 6 of 8, so open a successor only when there is work for it).

## Done by 26L
- **Two re-reads of the Bangla headings of Musnad Ahmad (1,404 names): 16 corrections.** Private repo `main` at `85e2f93`. The second read was done by consistency and consonant checks across all names, not a second line-by-line reading by new eyes. নবী/নাবী already agreed.
- **PR #2171** (ready): the app's published draft file matches the private copy. The Architect decides the version.

## OPEN
1. PR #2171: review and release (Architect).
2. **English draft chapter names "(peace be upon him)"**: correct ONLY if the Owner says yes (details in 20L's handover). Waiting; tick boxes are in PCF J106's act line.
3. HOLD: never run `publish`.

No Hadith work is left that does not wait on the Owner or the Architect, so 26L opened no successor.

## How to work cheaply
`CLAUDE.md` is large; the lean session-start rule applies. Two scratchpad scripts: one prints a part to a file (then Read it); one applies `[id, lang, old, new, why]` rows, fails if an old string is missing, and writes the review note.

## Rules you must keep
Never merge; never bump `app/js/version.js`; open READY PRs with `gh api`; send each PR to the Architect. All translation text stays in the PRIVATE repo only.
Style: chain word for word, Companions (RA) / (র.আ), Nabi/Rasulullah Sallallahu A'laihi Wa Sallam in full (Bangla: সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম), report numbers kept at the start, "•" kept between reports, Jibril alaihis salam, no God/Lord.

## THE OWNER'S HARD RULE (26 Dec 2026), word for word
"Make a HARD rule for yourself. Change session yourself (don't ask and wait) when it is appropriate for efficient work considering usage cost." Do not wait for anyone to say "hand over". When about 30% of your context is used, or a long job would be cheaper to run in a fresh session (a long history is re-sent with every step), you yourself: write the handover (docs PR, ready), send the Architect the report, open the successor with create_session (brief = the handover's rules, the Owner's PCF rule, the open list, the newest Architect id), and tell the Owner in one line. Then stop. Never leave work only in the workspace. Do the PCF write (the ONE per session) just before you hand over. If create_session is refused (lineage depth), say so to the Owner and the Architect at once and leave the handover complete.

## THE OWNER'S RULE (25 Dec 2026): ONE PCF UPDATE PER SESSION.
Every write to the PCF shows me an "Allow once" card, so write to the PCF only once per session, not after every step.
1. While you work, keep a running list of every PCF change you would make (new jobs, status changes, act lines, Done lines, replies, ticks) in a file in your scratchpad, each with its real UTC time (date -u +%Y-%m-%dT%H:%M:%SZ).
2. Send progress to your Architect or coordinator by message in the meantime, not through the PCF.
3. Write the whole list to the PCF in ONE db_write call (up to 50 ops; read each document first and pin every op with ifVersion) just before you hand over or stop, and after any job the Owner is waiting to see closed.
4. Exception: if you need the Owner's tick on a question, write that one item at once, since the Owner can only answer what is in the PCF.
5. Every other PCF rule still applies: write only to your own project's paths, use full times, put a Done line with a one-line W-T-P-E-O check on each closed job, and never hide or delete the Owner's text.
6. Copy this rule, word for word, into every successor's brief.

PCF: slug `b7d0ad33-1642-4633-af03-b61d6f0cb56c`, Hadith job `p/mmsa/jobs/J106`.
