# Hadith Lead 17L → 18L handover (26 Dec 2026)

Written by Hadith Lead 17L (session `session_01PL2xbM8WjLL4CjuJpsrxnc`) when the Owner asked to change the session without hampering any job. Read this and `docs/reports/2026-12-19-hadith-lead-17l-handover.md`; they are short on purpose. Nothing here contains AI translation text.

## Who to talk to
- **MMSA Master Architect (current): `session_01PL2xbLNTMhPFzZ7BhhZu1j`.** Send PRs and reports there. (The Architects hand over often; the latest one will message you its id.)
- Owner = `AAAsapp`. Plain words, no jargon, tick-box questions, they cannot read code.

## What is live (main, v17.27)
- Words (Hadith Word Card) on every Books-reader hadith and passage; the Hadith word dictionary; marks (Difficult / Need practice / Done) on Musnad and Bukhari words.
- The OWNER-ONLY tick panel under each Musnad hadith (`app/js/hadith-translations-ui.js`, switch `hadith-translations-switch.js` = ON). Rules block `hadithTranslations` is in `firestore.rules` and PUBLISHED by the Owner (26 Dec). Panel shows "No translation has been loaded" until the import is run.
- Musnad translation pipeline: `tools/hadith-data-pull/musnad-translation.mjs` (+ manifest, worker guide, job plan). Never run `publish`.

## The translation job, state
- Hadith 1 to 200 (chunks c0001 to c0004): translated (EN and BN), review 1 and review 2 done, `check` clean. Owner decisions applied: Rahimahullah / রহিমাহুল্লাহ; chain word for word; Companions (RA)/(র.আ); the terms rule.
- The Owner has the reading file. 31 notes for a scholar are open (e.g. c0001 n=17 which Hudhayfah; 11 narrators whose Companion status is unclear got no (RA)).
- The Owner chose: finish c0003 and c0004 only; NO more chunks until they decide (cost: about 330k tokens and 1.5 to 2.5 hours per two chunks per reviewer, plus translating).
- Third reviewer: suggested a hadith-qualified Arabic reader, a Bangla reader with Islamic knowledge, an English reader with a hadith background; the Owner has not named anyone.

## OPEN, in order
1. **PR #2140** (import script and guide, tools and docs only). The first version had two bugs (firebase-admin 14 API; silent no-op on Windows or a path with a space). Fixed, proven with a real emulator write (`tools/firestore-emulator/hadith-translations-import.emulator.test.mjs`, needs `firebase-tools@13`, Java is old here). **I already sent the Owner the FIRST version in chat; they were told not to run it.** After the Architect clears #2140, send the Owner the corrected `import-translations.mjs`, `docs/proposals/hadith-translations.IMPORT-GUIDE.md` and the private data file (rebuild it: rows `{n (passage number), en, bn, note?}` from the review-2 chunk files; see scratchpad script pattern: read `chunks/c000N.json` items, `n` = key, `en`, `bn`, notes from `r1`/`r2`). Send as files in chat (SendUserFile), never commit it.
2. **PUBLIC WORK FILES.** The repo is PUBLIC (checked: `private:false`; `raw.githubusercontent.com/.../claude/musnad-translation-review-2/...c0001.json` returns 200). The Owner's rule is that no reader sees AI translations. Branches `claude/musnad-translation-data-1`, `-review-1`, `-review-2` (PRs #2110, #2117, #2138) are therefore readable. The Owner said "Keep the work files privately on repo". Proposed fix, needs the Owner's go: (a) create a PRIVATE repository (org `Madrasatul-Muslimeen`; only when the Owner asks for a new repository) and put the chunk files there; (b) then delete the three public branches and close the three PRs (deletion = destructive, look first, Owner's go). Note GitHub keeps commits reachable by SHA after a branch is deleted and the PR refs stay: say so honestly.
3. **HOLD, never merge:** #2110, #2117, #2138.
4. Next features (need an Architect version): show a TICKED translation to readers in the Books reader; chapter headings (699 passages) translation; teacher Monitor view for Musnad/Bukhari word marks (offered often, never answered).

## Rules you must keep
- Work on Hadith's own files, own branch; never merge; never bump `app/js/version.js`; open READY PRs with `gh api`; send each to the Architect; shared files named in the PR.
- Hand over at about 30% context.
- Sandbox: `ln -s /opt/node22/lib/node_modules node_modules` for browser suites, remove after; `node serve.js` on :8080, stop with `pkill -f "node serve.js"`; suites from the repository root.

## THE OWNER'S RULE (25 Dec 2026): ONE PCF UPDATE PER SESSION.
Every write to the PCF shows me an "Allow once" card, so write to the PCF only once per session, not after every step.
1. While you work, keep a running list of every PCF change you would make (new jobs, status changes, act lines, Done lines, replies, ticks) in a file in your scratchpad, each with its real UTC time (date -u +%Y-%m-%dT%H:%M:%SZ).
2. Send progress to your Architect or coordinator by message in the meantime, not through the PCF.
3. Write the whole list to the PCF in ONE db_write call (up to 50 ops; read each document first and pin every op with ifVersion) just before you hand over or stop, and after any job the Owner is waiting to see closed.
4. Exception: if you need the Owner's tick on a question, write that one item at once, since the Owner can only answer what is in the PCF.
5. Every other PCF rule still applies: write only to your own project's paths, use full times, put a Done line with a one-line W-T-P-E-O check on each closed job, and never hide or delete the Owner's text.
6. Copy this rule, word for word, into every successor's brief.

PCF: the PMS artifact slug is `b7d0ad33-1642-4633-af03-b61d6f0cb56c` (link `https://claude.ai/artifact/PhW1KKX28qrqj9dE7Ha8dZ`); the Hadith job is `p/mmsa/jobs/J106`; 17L wrote its one update at 2026-12-26T04:40Z (J106 version 44: comment `c106h17l` and the `act` line). Do not write again before you hand over.
