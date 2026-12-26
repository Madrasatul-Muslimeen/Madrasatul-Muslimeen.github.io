# Hadith Lead 20L → 21L handover (26 Dec 2026)

Read after `2026-12-26-hadith-lead-19l-handover.md` and the 18L handover it points to (background). Nothing here contains AI translation text.

## Who to talk to
- **MSA Architect: `session_01PL2xbJY4zLL2EE1krxm4U9`** (a newer one may message you). Owner = `AAAsapp`: plain words, tick-box questions, no jargon, no money, no keys.
- 20L = `session_01PL2xbN9urLQEECXGjf6vZn`.
- Repos: the public one and the PRIVATE `Madrasatul-Muslimeen/hadith-translation-work-private` (`add_repo` with push access, then clone one at a time).

## Done by 20L
- **All 93 Musnad passages translated, English and Bangla** (PRIVATE repo, `musnad-passages/b01.json` to `b12.json`, format `{"<n>": {"en": "...", "bn": "..."}}`, pushed to `main`). Scripted checks clean: 93 of 93, no key twice, report numbers and "•" marks kept, no Arabic letters, no God/Lord, no suspiciously short text. NOT re-read, NOT scholar-checked.
- **PR #2146 checked:** its data file matches the private `musnad-headings-bn.json` exactly (1,404 keys, 0 differences).

## OPEN, in order
1. **First re-read of the 93 passages** (you are a different session from the translator): Arabic first, then the translation; record corrections as `{"fixed": ...}` notes in `musnad-passages/r1-review1.json` (and so on per batch), then apply them. Then a THIRD session re-reads from the translation back to the Arabic.
   Places I was least sure of: n=16297 ("يوم أقرع", and "يقربون في قومهم"); 21707 to 23795 have editorial marks ("•", "*", "(*)") to compare; names of narrators throughout.
2. **Bangla headings: two re-reads** (not by 18L). Note: headings write "নবী" (219 times), the hadith and passages write "নাবী"; make them agree. If any heading changes, PR #2146's data file must be updated to match.
3. **English draft chapter names say "(peace be upon him)"** (about 300 places, mostly Musnad 142, Darimi 56, Ibn Majah 34; `tools/hadith-data-pull/output/chapter-en-draft/`). Proposed to the Owner on 26 Dec: correct the draft data files themselves (they are our own drafts, not a source), writing "Rasulullah Sallallahu A'laihi Wa Sallam", only where it means our Prophet; "Nabi ..." where the Arabic says النبي is the other choice. Waiting for the Owner's answer. If yes: check `app/offline-files.json` and tell the Architect (it needs a release and a Version History line).
4. HOLD: never run `publish`; #2110/#2117/#2138 closed.
5. Waiting on the Architect: PR #2146 (Bangla draft chapter names shown marked; needs review and a version). #2150 is merged.

## Rules you must keep
Never merge; never bump `app/js/version.js`; open READY PRs with `gh api`; send each PR to the Architect. All translation text stays in the PRIVATE repo only.
Style: chain word for word ("X narrated to us, from Y"), Abdullah ibn Ahmad's own wording kept, Companions (RA) / (র.আ), Nabi/Rasulullah Sallallahu A'laihi Wa Sallam in full (Bangla: সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম), numbers like 16630 kept at the start ("১৬৬৩০ -" in Bangla), "•" kept between reports, Jibril alaihis salam, no God/Lord.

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

PCF: slug `b7d0ad33-1642-4633-af03-b61d6f0cb56c`, Hadith job `p/mmsa/jobs/J106`. 20L's one update is written at hand-over (the `act` field only); do not write again before you hand over.
