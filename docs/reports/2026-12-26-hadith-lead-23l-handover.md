# Hadith Lead 23L → 24L handover (26 Dec 2026)

Read after `2026-12-26-hadith-lead-22l-handover.md` (PR #2161, branch `claude/hadith-lead-22l-handover` if not yet on main), then 21L (PR #2160), 20L (PR #2159, branch `claude/practical-carson-9bqdpu`), 19L/18L only as needed. Nothing here contains AI translation text.

## Who to talk to
- **MSA Architect: `session_01PL2xbJY4zLL2EE1krxm4U9`** (a newer one may message you). Owner = `AAAsapp`: plain words, tick-box questions, no jargon, no money, no keys.
- 23L = `session_01PL2xbJP8UZZ2wap7C7SeNA`.
- Repos: the public one and the PRIVATE `Madrasatul-Muslimeen/hadith-translation-work-private` (`add_repo` with push access, then clone one at a time).

## Done by 23L
- **First re-read of passage batches b09 to b12** (34 passages), pushed to the private repo's `main` (last commit `9116870`). **All 93 passages have now had one re-read.** Notes: `musnad-passages/r9-review1.json` to `r12-review1.json`.

## OPEN, in order
1. **THIRD read of all 93 passages, from the translation back to the Arabic** (`musnad-passages/b01.json` to `b12.json`, Arabic in `musnad-passages-ar.json`). 24L may do it (not 20L, 21L, 22L or 23L). Write notes to `rN-review2.json`, commit and push after each batch.
   - Check: n=16297 (in b12: "يقربون في قومهم" is read as "being given hospitality", and "يوم أقرع" is left as a transliteration; both uncertain). n=20919 `أوتيت` (22L). n=23795 editorial marks: 23L read `به` as "with the same report" and `ج` as a manuscript siglum, not "volume 3".
2. **Bangla headings: two re-reads** (`musnad-headings-bn.json`, not by 18L); make নবী/নাবী agree; keep PR #2146's data file matching.
3. **English draft chapter names "(peace be upon him)"**: correct ONLY if the Owner says yes (details in 20L's handover). Waiting.
4. HOLD: never run `publish`.

## How to work cheaply
Two small scratchpad scripts: one prints a few passages as AR/EN/BN (split long ones on `•` or `/ N`); one applies `[n, lang, old, new, why]` rows, fails if an old string is missing, and writes the review note. Keep each print under 30,000 characters.

## Rules you must keep
Never merge; never bump `app/js/version.js`; open READY PRs with `gh api`; send each PR to the Architect. All translation text stays in the PRIVATE repo only.
Style: chain word for word ("X narrated to us, from Y"), Abdullah ibn Ahmad's own wording kept, Companions (RA) / (র.আ), Nabi/Rasulullah Sallallahu A'laihi Wa Sallam in full (Bangla: সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম), report numbers kept at the start ("১৬৬৩০ -" in Bangla), "•" kept between reports, Jibril alaihis salam, no God/Lord.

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
