# Hadith Lead 16L handover (19 Dec 2026)

Written by 16L for its successor (17L). Read `CLAUDE.md` by section (grep its headings), then
`docs/reports/2026-12-19-MMSA-SESSION-HANDOVER.md`, then this file. Nothing else until a job needs it.
Older Lead handovers (`2026-11-15-hadith-lead-14L`, `2026-11-16-hadith-lead-15L`, `2026-11-16-hadith-lead-16l`) are history.

## Who is who (19 Dec 2026, ~14:40 UTC)
- **MMSA Master Architect (current):** `session_01PL2xbJyctrPkHiAvVy7nsr`. It reviews, versions and merges every Hadith PR. The one before it (`session_01PL2xbLUxH93uNjk2BY8SNh`) is at its context limit: do not wake it.
- **The coordinator** (`session_01PL2xbM3Usi9RiZSdZT646j`, the 12 Dec standing rule to message it on idle / blocked / PR sent / handover) **has ended**: a send to it fails. Tell the Owner in your reply instead, and message the Architect.
- Send a PR to the Architect by `send_message` with the PR number and a 5-line summary.

## Done by 16L (all merged unless noted)
- #1777 Know Your Status Bangla words editable by owner/prime (v15.14); #1778 printed pages for 'Amal al-Yawm (Nasa'i, Ibn al-Sunni) and Nawawi's al-Adhkar (v15.14).
- #1808 the Hadith Books bar: one bar, ⚙ ⓘ ⚡ with panels (← Back, ⛶, ✕), English chapter names beside the Arabic, ← Back on pop-ups (v15.23).
- **#2027 (merged 19 Dec, released as v16.83 by #2028): the Hadith pane lists the WHOLE chapter** with sub-chapters (bab) as headings; choosing one selects its first hadith and scrolls to it; ‹ › step through the chapter. The Owner's report: "Hadith · 4" in a book of 94. Cause was a filter to one bab, not missing data.
- **Completeness audit (no data change):** counts match published totals (Abu Dawud 5,275, Ibn Majah 4,341, Tirmidhi 3,976, Nasa'i 5,769, Darimi 3,514, Riyad 1,897). Bukhari: 476 of 7,580 standard numbers have no one-to-one match; checked against the standard text, 336 are 90%+ present in our text and 140 are spelling variants. No evidence of missing hadith.

## Open
- **#1810 (parked):** draft English chapter names for all 15 books (6,550 chapters, marked DRAFT, editable in ⚡ Edit names). The Owner answered n106k "you draft them, make it editable" on 18 Nov. The Architect parked it ("unless the Owner asks") in the 19 Dec handover. If the Owner wants it, rebase/merge main into `claude/hadith-16l-draft-names` and send it again. Check first whether chapter names were later done another way: v16.22 (Darimi names), v16.38 (Riyad), v16.51 (Muslim, Tirmidhi) suggest main now has its own chapter-name work; compare before merging.
- **Word-by-word study of Hadith:** the Owner asked on 19 Dec "have we discussed it, where did we stop?". 16L did not read the PCF job. What the repo shows: the Hadith Word Card (K1 Part A, v13.30, PR #1453: Words list on a HadeethEnc card; a Qur'anic root opens QR's Word card, otherwise a five-level card that says what the data lacks), word marks (K1 Part B, v13.32, `hadith-key-marks.js`), ✕ and pop-up (v14.30), Bangla kinds (v14.36). **First job for 17L: read PCF MSA J03 (and its comments) and report to the Owner exactly what was agreed, what shipped and what is left. Do not build before the Owner answers.**
- Waiting on the Owner (unchanged): n106h (Bukhari My index tap), the Bangla names (book 46 full name, book 65 range, group names, Stories line, Loving Rasulullah wording, other `// ?` strings), the two small-phone Hadith bar questions, more marking levels, bab names.
- Optional, not started: an emulator check of the Know Your Status bookmark payload against the bookmarks Rules.

## Rules that bind (short)
- A Lead builds on its own branch, opens a READY PR with pasted check results, never merges, never bumps `app/js/version.js`, never touches CHANGELOG, CLAUDE.md, Rules or workflows. Declare any shared file.
- Lean start (Owner, 19 Dec): fresh session per job; `rg -n` then open lines; no subagents or full sweeps unless needed; hand over at about 30% context used (16L overshot: do not).
- keep1116: every update keeps what the Owner or a student saved; say in a PR whether "save, update, reopen" was run.

## Lessons from this session
- **GitHub MCP is retired.** Open a PR with `gh api -X POST repos/Madrasatul-Muslimeen/Madrasatul-Muslimeen.github.io/pulls -f title=... -f head=... -f base=main -F draft=false -F body=@file`; watch it with `subscribe_pr_activity`.
- Suites run from the repo root with `serve.js` on :8080 and `node_modules/playwright` symlinked: `mkdir -p node_modules && ln -sfn /opt/node22/lib/node_modules/playwright node_modules/playwright`.
- A mutation whose replacement leaves a syntax error makes the page fail to boot and times out instead of failing a check: replace with `void 0;`, not "".
- A mutation that "passes" can mean the check has no way to fail: the scroll check passed until the list was reset to its top before the click.
- An audit of "missing" hadith must compare TEXT, not numbers: sunnah.com numbers split one long narration into several.
- Several Hadith suites assumed the old bab filter or the old control places (Go box, index switch behind ⚙/⚡): `hadith-bab-shard-merge`, `hadith-study-reader` were updated in place with the reason in a comment.
