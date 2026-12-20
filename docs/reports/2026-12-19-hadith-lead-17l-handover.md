# Hadith Lead 17L handover (19 Dec 2026)

Read after `2026-12-19-hadith-lead-16l-handover.md` (still the base).

**Done, no code changed:**
- Word-by-word Hadith study report to the Owner (PCF MSA J03: agreed, shipped v13.30 / v13.32 / v13.34, nothing waits on the Owner).
- Audit (the Owner: "do the audit first"): `hadith-word-card-browser` 158/0, `hadith-key-marks-browser` 52/0, `hadith-kys-words-browser` 53/0 (run with `ln -s /opt/node22/lib/node_modules node_modules`, then remove it). Looked at card 65070 in English 1280px and Bangla 390px: Words switch, 66 word buttons, Qur'an-root words link out (green, with back), ويوشك opens the five-level sheet, marks Difficult / Need practice / Done show on the card and the sheet, Bangla reads.
- Known gap (by design): a word with no Qur'an root shows "not in the data" at Root, Family and Forms. Fixing it needs a Hadith word dictionary (new data, Owner's choice).

**Waiting on the Owner:** the audit result, then whether to build a Hadith word dictionary. Older waits are in the 16L handover.

## Update, later 19 Dec
- **PR #2030** (Words + Hadith Word Card on the Books reader's hadith): ready; Codex P2 (label "Passage" not "Hadith") fixed in 58da7c6. Architect queue: #2032, #2031, then #2030.
- **PR #2033** (Hadith word dictionary, top 5,000 Qur'an-rootless forms, build tools `hadith-dictionary-forms.mjs` + `hadith-dictionary-build.py`, CAMeL data via `camel_data -i morphology-db-msa-r13` and `disambig-mle-calima-msa-r13`; pip needs `--no-deps` workarounds for docopt in this sandbox): ready. Touches `hadith-word-card.js` near #2030: the second to merge needs a small merge.
- **Owner's decisions (19 Dec):** Musnad translation route C (sources first, free or not; the Owner decides what to take; gaps translated FULL, never partial); dictionary yes. Plan: `2026-12-19-musnad-translation-and-hw-dictionary-plan.md`.
- **Waiting on the Owner:** ask Darussalam/sunnah.com about reuse, or start the full translation? Is `hadithword:<book>:<number>:<place>` fine for book-hadith marks (permanent key; marks are off on book hadith until then)? Dictionary growth beyond 5,000 forms.

## Final state, 20 Dec 2026 (17L hands over: context past 30%)

**Open PRs, in the Architect's order (all ready, CI green, Codex clean; the Architect is session_01PL2xbJ5ao54uDVqk49wdUe):**
1. **#2030** Words + Hadith Word Card on Books-reader hadith (Bukhari, Musnad, ...). Suite `hadith-books-words-browser.mjs`.
2. **#2033** Hadith word dictionary (top 5,000 Qur'an-rootless forms; build tools `hadith-dictionary-forms.mjs` + `hadith-dictionary-build.py`; data `output/hadith-words/dictionary.json`; `DICTIONARY-NOTICE.txt`). I already merged main and #2030's branch into it (conflicts in `hadith-word-card.js`, `offline-files.json` resolved; regenerate offline-files.json with `node tools/offline/build-offline-files.mjs` after any merge).
3. **#2039** marks on the words of Musnad Ahmad / Saheeh Bukhari (`HADITH_KEY_COLLECTIONS` = hadeethenc, musnad-ahmad, saheeh-bukhari; key `hadithword:<book>:<passage n>:<place>`). Merged #2033's branch in too. **Owner Control Gate (permanent key names):** the Owner's own words, event uuids in my transcript: 19 Dec 2026 19:23Z c698d1bf-198e-8de6-94c5-a0b7d7cfdd33 "Mark on Hadith Words. Fine."; 19:45Z 28ef9b4d-bb52-806c-9104-c8a760f56efa "Marks on Book: Musnad-Ahmad, Saheeh-Bukhari." (sent to the Architect.)
Merged already: #2034 (handover/plan), #2036 (Musnad pilot), #2038 (honorific rule).

**Owner decisions this session:** Musnad translation route C (sources first, free or not; Owner decides; gaps translated FULL); dictionary yes; marks on book-hadith words with the two book names; Nabi Sallallahu A'laihi Wa Sallam confirmed; Companion honorific (RA) in English, (র.আ) in Bangla (in `hadith-translation-terms-rule.md`).

**Next, nothing started:**
- Teacher's Monitor view reading the book-word marks (`keys-teacher-view.js` reads only `hadeethenc`): offered to the Owner, no answer yet.
- Musnad translation: the 20-hadith pilot is `docs/reports/2026-12-19-musnad-translation-pilot.md`; waiting on a scholar's marking and on the Owner's choice of sources (ask Darussalam / sunnah.com about reuse, or translate in full as drafts). Plan: `2026-12-19-musnad-translation-and-hw-dictionary-plan.md`. sunnah.com blocks this sandbox (Cloudflare), so its coverage and terms are unverified.
- Dictionary growth beyond 5,000 forms (20,000 = 96% of rootless words); the grammar tool judges a word alone, so some picks are wrong (labelled suggestions).
- Pre-existing, not mine: `offline-ready-browser` fails 3 checks on main (manifest app name, install line).

**Sandbox notes:** Playwright for suites: `ln -s /opt/node22/lib/node_modules node_modules` (remove after; never commit). CAMeL Tools install needs `pip install --no-deps` for camel-tools and muddler (docopt will not build), data via `camel_data -i morphology-db-msa-r13` and `disambig-mle-calima-msa-r13` with `CAMELTOOLS_DATA` set to an existing folder.
