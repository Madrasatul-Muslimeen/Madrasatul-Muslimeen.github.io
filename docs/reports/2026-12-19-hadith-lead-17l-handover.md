# Hadith Lead 17L handover (19 Dec 2026)

Read after `2026-12-19-hadith-lead-16l-handover.md` (still the base).

**Done, no code changed:**
- Word-by-word Hadith study report to the Owner (PCF MSA J03: agreed, shipped v13.30 / v13.32 / v13.34, nothing waits on the Owner).
- Audit (the Owner: "do the audit first"): `hadith-word-card-browser` 158/0, `hadith-key-marks-browser` 52/0, `hadith-kys-words-browser` 53/0 (run with `ln -s /opt/node22/lib/node_modules node_modules`, then remove it). Looked at card 65070 in English 1280px and Bangla 390px: Words switch, 66 word buttons, Qur'an-root words link out (green, with back), ويوشك opens the five-level sheet, marks Difficult / Need practice / Done show on the card and the sheet, Bangla reads.
- Known gap (by design): a word with no Qur'an root shows "not in the data" at Root, Family and Forms. Fixing it needs a Hadith word dictionary (new data, Owner's choice).

**Waiting on the Owner:** the audit result, then whether to build a Hadith word dictionary. Older waits are in the 16L handover.
