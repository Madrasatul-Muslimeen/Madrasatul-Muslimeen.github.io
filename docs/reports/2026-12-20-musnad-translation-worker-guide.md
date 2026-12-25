# Musnad translation: guide for the session doing the work

Read `docs/reports/2026-12-20-musnad-translation-job.md` (the rules, the style, why) first; this file is the procedure. Work from the repository root. Never edit a chunk file by hand: only through `apply`. Never bump `app/js/version.js`.

## Two roles (a chunk needs both; they must be DIFFERENT sessions)
- **Translator** (passes 0 and 1): translate, then re-read your own work against the Arabic and correct it.
- **Reviewer** (pass 2): a session that did not write the translation. Read the Arabic FIRST for each hadith, form your own understanding, then read the two translations and look for what is missing, added or changed. Then `finish`.

## Translator, per chunk
1. `node tools/hadith-data-pull/musnad-translation.mjs next 0`  (the first chunk that needs translating)
2. `... show <chunk> 0`  prints the 50 hadith with their numbers `n`.
3. Write `{"<n>": {"en": "...", "bn": "..."}, ...}` for EVERY n (a file in the scratchpad), then `... apply <chunk> 0 <file>`. A refusal names the hadith that is missing or the rule broken: fix and apply again. Nothing is written on a refusal.
4. `... show <chunk> 1`, re-read each translation against its Arabic, write `{"<n>": {"en": "ok" | {"fixed": "<new text>"}, "bn": "ok" | {"fixed": "..."}, "note": "..."}}` for EVERY n, `... apply <chunk> 1 <file>`. Say "ok" only after really re-reading; a fix must differ from the old text. If the Arabic truly says ilah or a person as "lord", add `"ack": ["God"]` / `["Lord"]` to that hadith's entry.
5. Commit the chunk file (`git add tools/hadith-data-pull/output/musnad-translation` and commit, push) after EVERY chunk, so no work is lost.

## Reviewer, per chunk
`... next 2`, `... show <chunk> 2`, as above with `apply <chunk> 2 <file>` (same format as pass 1), then `... finish <chunk>` (refused unless all three steps and the lint are clean), commit, push.

## Rules that are never relaxed
Every hadith of a chunk in every step; no "skip", no "same as before", no placeholder; every Arabic clause, narrator, number and Qur'an verse present; the Owner's wording (see the job file). If a hadith is truly unclear or looks corrupt in the Arabic, translate what is there, say so in `note`, and carry on; do not omit it.

## Stop and report
Stop after the number of chunks you were given, or when about 30% of your context is used, whichever is first; make sure everything is committed and pushed; run `... status` and `... check` (exit 0) and report: chunks done, hadith fixed in each review, any `note`s that need a person, any rule that was unclear. Send the report to the session that started you (`send_message` to `@parent`).
