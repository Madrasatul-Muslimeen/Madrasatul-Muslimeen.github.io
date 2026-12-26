# Hadith Lead 19L → 20L handover (26 Dec 2026)

Read after `2026-12-26-hadith-lead-18l-handover.md` (background and rules). Nothing here contains AI translation text.

## Who to talk to
- **MMSA Architect: `session_01PL2xbMV8EJzx7bPof5eoDg`** (a newer one may message you). Owner = `AAAsapp`: plain words, tick-box questions, no jargon, no money, no keys.
- 19L = `session_01PL2xbLCekStcRBXJnmnSLH`. Subscribed to PRs #2146 and #2150 (re-subscribe: subscriptions end with the session).

## Done by 19L
- Cloned both repos (the public one and the PRIVATE `Madrasatul-Muslimeen/hadith-translation-work-private`; `add_repo` with push access, then clone).
- **Passages job, step 1 (translate), first batches DONE in the private repo**, folder `musnad-passages/`: `b01.json` (n = 1, 16342, 16425, 16426, 16427) and `b02.json` (n = 16445, 16446). Format `{"<n>": {"en": "...", "bn": "..."}}`. Pushed to the private repo's default branch.
- 7 of 93 passages translated (about 13% of the 69,400 Arabic characters). Remaining 86 in `musnad-passages-ar.json` order from n=16450.
- Style used (keep it): chain word for word ("X narrated to us, from Y"), Abdullah ibn Ahmad's own wording kept, Companions (RA) / (র.আ), Nabi/Rasulullah Sallallahu A'laihi Wa Sallam in full (Bangla: সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম), numbers like 16630 kept at the start ("১৬৬৩০ -" in Bangla), the "•" kept between reports, Jibril alaihis salam, no God/Lord.

## OPEN, in order
1. **Translate the other 86 passages** (batches of about 6,000 Arabic characters; write `musnad-passages/bNN.json`; commit and push to the PRIVATE repo after each batch). Then a DIFFERENT session re-reads (Arabic first, then translation; fix files by `{"fixed": ...}` notes in `musnad-passages/rN-review1.json`), and a third session re-reads from translation back to Arabic. Plan: the translator session may open the re-read sessions itself with `create_session`.
2. Bangla heading names (`musnad-headings-bn.json`, private) need two re-reads by a different session; then check PR #2146's data file matches it.
3. English draft chapter names say "(peace be upon him)": propose a fix to the Owner (a display-time fold like `app/js/hadith-terms.js`, or a corrected data file).
4. HOLD: never run `publish`; #2110/#2117/#2138 closed.
5. Waiting on the Architect: PR #2146 (Bangla draft chapter names shown marked; needs review and a version) and PR #2150 (the hard rule).

## Rules you must keep
Never merge; never bump `app/js/version.js`; open READY PRs with `gh api`; send each PR to the Architect. All translation text stays in the PRIVATE repo only.

## THE OWNER'S HARD RULE (26 Dec 2026), word for word
The Owner: "Make a HARD rule for yourself. Change session yourself (don't ask and wait) when it is appropriate for efficient work considering usage cost." Do not wait for anyone to say "hand over". When about 30% of your context is used, or a long job would be cheaper to run in a fresh session (a long history is re-sent with every step), you yourself: write the handover (docs PR, ready), send the Architect the report, open the successor with create_session (brief = the handover's rules, the Owner's PCF rule, the open list, the newest Architect id), and tell the Owner in one line. Then stop. Never leave work only in the workspace. Do the PCF write (the ONE per session) just before you hand over. If create_session is refused (lineage depth), say so to the Owner and the Architect at once and leave the handover complete.

## THE OWNER'S RULE (25 Dec 2026): ONE PCF UPDATE PER SESSION.
Every write to the PCF shows me an "Allow once" card, so write to the PCF only once per session, not after every step.
1. While you work, keep a running list of every PCF change you would make (new jobs, status changes, act lines, Done lines, replies, ticks) in a file in your scratchpad, each with its real UTC time (date -u +%Y-%m-%dT%H:%M:%SZ).
2. Send progress to your Architect or coordinator by message in the meantime, not through the PCF.
3. Write the whole list to the PCF in ONE db_write call (up to 50 ops; read each document first and pin every op with ifVersion) just before you hand over or stop, and after any job the Owner is waiting to see closed.
4. Exception: if you need the Owner's tick on a question, write that one item at once, since the Owner can only answer what is in the PCF.
5. Every other PCF rule still applies: write only to your own project's paths, use full times, put a Done line with a one-line W-T-P-E-O check on each closed job, and never hide or delete the Owner's text.
6. Copy this rule, word for word, into every successor's brief.

PCF: slug `b7d0ad33-1642-4633-af03-b61d6f0cb56c`, Hadith job `p/mmsa/jobs/J106`. 19L's one update is written at hand-over (J106 `act`, merged field only so the Owner's comments array is untouched); do not write again before you hand over.
