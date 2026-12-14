# Scholars Database

The Owner's chronological grid of scholars, hadith compilers and mufassirūn. The Owner sent it on 12 Oct 2026 with
"keep it in the repo and update it with new resources" (PCF job J02; master file T20–T22).

| File | What it is |
|---|---|
| `Scholars Database - v1.1.html` | The Owner's file as sent, unchanged. 20 scholars, centuries 2–4, 10–11, 14–15. |
| `Scholars Database - v1.2.html` | The live page: https://claude.ai/artifact/51ACYVU6hBKs7jx32rpAUi. The Owner's 20 rows unchanged, four new columns (G Approaches, H Madhab / group, I Qurʾān works, J Open source & rights), and 48 scholars added by Claude for the empty centuries, mostly mufassirūn. Every Claude cell is a **draft** until the Owner presses ✓ Checked. |
| `scholars-database-v1.2.json` | The same rows as data: the source the page is built from, and what the app will read later. |
| `Scholars Database - v1.3.html` | Published to the live page 12 Oct 2026 (PCF J17, the Owner: "add the Political authority of the Century beside the century and the political authority under each scholar"). Where the Owner drew it: a **Political authority** line on each century heading row, and one under each scholar's lifespan. All 14 centuries and 68 scholars drafted by Claude (`centuries[c].draft`, `authorityDraft`), each with its own ✓ Checked. |
| `scholars-database-v1.3.json` | v1.3's data: v1.2 plus `centuries` and each row's `authority`. |
| `Scholars Database - v1.4.html` | Built 12 Oct 2026 for PCF J02 (the Owner: "Add the scholars Birth-death both timing, Political Era, Madhab attachement, etc. for all tafsir scholars") and decision 108 Q3. Not yet published to the live page. Every row checked for birth and death in AH and CE, political authority and madhab; one birth filled, one death corrected; a **written date for every book** (136 of 137; mostly estimates from the death year, marked "est." or "c."). All Claude drafts; no Owner value changed. See `v1.4-changes.md`. |
| `scholars-database-v1.4.json` | v1.4's data: v1.3 plus a `books` list on each row (`title`, `written`, `yearAH` for placing the book in an era, `estimate`, `draft`). |
| `v1.4-changes.md` | What v1.4 changed, the counts, and every value left empty with the reason. |
| `Scholars Database - v1.5.html` | Built 14 Oct 2026 for PCF J17 (the Owner: "You must check the most authentic info about it. other than that, write the limitations."). One row changed, s020 Shuʿayb al-Arnāʾūṭ: his third work read "Tahqīq of Sharḥ Maʿānī al-Āthār", but the book he edited is al-Ṭaḥāwī's **Sharḥ Mushkil al-Āthār** (Muʾassasat al-Risālah, 1st ed. 1415 AH / 1994, 16 vols). The row's notes keep the original wording, give the sources and a short Limitations note. A Claude draft for the Owner to check. Published to the live page. |
| `scholars-database-v1.5.json` | v1.5's data: v1.4 with that one row corrected. |
| `Scholars Database - v1.6.html` | Built 5 Nov 2026 for PCF MSA J03 K3b ("Study Next": each scholar's name on the app's cards opens that scholar's own entry, the Owner's answer). **The data is v1.5's, unchanged** (only `version` and `date`). What is new is in the template: opened as `…v1.6.html?s=<id>&back=1`, the page scrolls to that scholar's row, marks it, and shows a ← Back button that stays on screen (it goes back, or closes the tab the card opened). Opened plainly, as on the live claude.ai page, nothing changes. The app links here (`SCHOLARS_DB_PAGE` in `app/js/read-next.js`), served by GitHub Pages. **v1.3–v1.5 no longer match the template** (it changed at v1.6), so `check-page-data.py` on them compares against the template of their own commit: `git show <commit>:docs/reference/scholars-database/scholars-database.template.html`. |
| `scholars-database-v1.6.json` | v1.6's data: v1.5 with `version` "v1.6" and `date` "2026-11-05", nothing else. |
| `Scholars Database - v1.8.html` | Built 14 Dec 2026 for the Owner's ask (main chat, 14 Dec): "Enable it with MS Excel like functions", "Bring Column E after column B", a **Generation** column after Approaches, four chips under each century heading (1 · Islamic authority, one region per line with → between rulers; 2 · Christian era; 3 · Christian & other powers; 4 · Major political & religious events), and more influential scholars of all eras. The grid is a spreadsheet: click a cell, arrows move, Enter or typing edits, Tab, Esc, Ctrl+Z / Ctrl+Y, Ctrl+C / Ctrl+V, sort by a header, a filter under each column, + Row below, Delete, Download .csv. Columns are lettered A–K (Lifespan is now C). The generation scheme is shown on the page (`genScheme`). Rows s069–s174 (106) are new, Claude's drafts from the standard biographies, marked to check; s001–s068 keep their ids and Approaches text, so the app's `?s=<id>` links still land. v1.7 was the same template with only the 68 old rows (the live claude.ai page between the two stages); it is not kept here. `SCHOLARS_DB_PAGE` now points here. `app/data/tafsir-scholars.json` is still built from v1.5 (the new rows do not reach the app yet). |
| `scholars-database-v1.8.json` | v1.8's data: v1.6's 68 rows with the new fields `generation`, `genNo`, `genEst`, `genNote`, `genEra`, `genDraft`; 106 new rows; `centuries` now 1–15, each with `authority` (lines), `authorityOld`, `ce`, `ceNote`, `world`, `events`; and `genScheme`. |
| `check-page-data.py` | `python3 docs/reference/scholars-database/check-page-data.py v1.5`: the page's embedded data equals the JSON file, and the page is the template apart from the data. |
| `scholars-database.template.html` | The page with `__DATA__` where the JSON goes. |

**Approaches** use the master file's numbers: 28 Sahaba, 29 Tābiʿīn, 30 Gen1 (to 656 AH / 1258), 31 Gen2 (to about
1700), Gen3 (to 1924), Gen4 (to 1945), Gen5 (to 2001), Gen6, 32 Maliki, 33 Hanbali, 34 Hanafi, 35 Shafiʿi, 36 Groups
and sects. A scholar sits in the **century of his death**, as in v1.1.

**Updating.** The Owner edits on the live page (✎ Edit, then Save; each Save adds a version, v1.3, v1.4 …). A session
reads the saved page with the Artifact tool, takes its `<script id="data">` JSON into `scholars-database-v<x>.json`,
and rebuilds the HTML from the template. New rows and resources are added to the JSON, marked `"by": "Claude",
"draft": true`, never written over the Owner's text. Dates and places marked "?" or "some say" are uncertain and need
checking against a biographical dictionary (al-Dhahabī's Siyar, al-Ziriklī's al-Aʿlām) before anything in the app relies on them.
