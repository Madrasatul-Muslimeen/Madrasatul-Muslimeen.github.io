# QR Lead 47L — handover to the next Quran Study Lead session (3 Dec 2026)

Written by the QR Lead 47L session when the Owner asked for a session change that drops nothing (the Owner, 3 Dec 2026: "carry on all pending, ongoing tasks and
what's waiting for me to new session without dropping any task undone"). **Read this, then the brief (`CLAUDE.md`), then the PCF.** The Owner is a non-coder:
plain words, tick-box questions starting "🟨 ⚠️ OWNER:", keep working on other things while a question waits.

## Who and how
- You are **MSA-QR Lead** (Quran Study). The Architect is session `session_01PL2xbHo8LUvVNU3MNajeeA` (MMSA Architect 118L); it merges and releases. **You never merge, never allocate a
  version, never touch `app/js/version.js`, `CHANGELOG.md`, `CLAUDE.md`, `firestore.rules`, workflows, `sw.js`.** Work on your own branch from fresh `origin/main`; open a PR (ready, base `main`),
  paste the checks, include the line `keep1116: save, update, reopen: nothing the Owner/students saved is cleared.`, call `subscribe_pr_activity`, then `send_message` the Architect the FINAL head sha.
- Commits end `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: <url>`; PR bodies end with the 🤖 Generated with Claude Code line and the session URL.
- GitHub is `gh api` REST (GraphQL is refused). Codex review bot always fails (usage limit): ignore it.
- Every new check needs a mutation that fails by name; a stale check is UPDATED in place with the reason, never deleted. New Bangla strings go in the Quran Study block of `app/js/i18n/bn.js`; a deliberate change
  to an existing Bangla value must be named, with who asked, in `INTENDED_CHANGES` in `tools/i18n-verify/bn-duplicate-keys.mjs`.
- Tests run from the repository root, `node serve.js` on :8080 (it dies often: `(nohup node serve.js >/tmp/serve.log 2>&1 &)`), `QR_BASE=http://localhost:8080`. **Never run two browser suites at once** (the slow
  `opening-audio-browser.mjs` plays real audio and crashed with "page closed" when another Chromium was running). Do not edit app files while a mutation run is going (mutations read from disk).
  `node tools/offline/build-offline-files.mjs` regenerates `app/offline-files.json` (conflicts there are resolved by regenerating). Also run `node tools/apps/apps-build-check.mjs` (59) and `node tools/i18n-verify/brief-integrity.mjs` (16).

## Released this stretch (all merged by the Architect)
‹ › on unit cards; Take an Approach asks for a unit (#1845, now replaced); reciter order of play ▲▼; Waqiah āyah-1 title bar; Aʿūdhu gap; Basmalah by an Arabic reciter; refresh restores the place;
ZikrullahTV Studio save-for-offline and download (#1854/#1857); **#1858 Take an Approach goes on the unit on screen with a "Change unit" note; #1861 al-Wāqiʿah says Aʿūdhu and Basmalah from its own
recording (0.3–3.44 s and 3.44–8.57 s), Arabic first unless the reader set an order; #1864 Bangla for the nine new labels.**

## In the PR opened on 3 Dec 2026 (branch `claude/qr-lead-47l-owner-asks-3dec`) — see its description for check results
1. The Approach "Change unit" note shows the first **7** taps per device (the Owner: "First few times means 7 times").
2. Bangla "Taking an Approach on: {unit}" uses **পদ্ধতি** (the Owner: "Yes, make it পদ্ধতি").
3. Word Card ▸ Forms ▸ "All 10 form patterns": the pop-up box was wider than a phone (right edge and ✕ cut). Fixed in CSS (`.word-card-dpop-box` min-width/max-width) and the ✕ stays right when the head wraps.
   Check added to `word-card-all-forms-browser.mjs` (mutation `boxwide`).
4. Broken Bangla in 44 āyāt (e.g. 16:44 "নিꦣ2503;দশাবলী"): character references with the "&" lost. `app/js/bn-text-repair.js` decodes them when a sūrah loads (`quran-data.js`);
   `tools/i18n-verify/bn-text-repair.mjs` (mutations nodecode, anychar, noload).
5. A 🔖 chip on the Ayah stripe for an āyah where a saved bookmark STARTS (the āyah itself; first āyah of its page / rukūʿ / juz / hizb / sūrah / range). `ayah-stripe-bookmark-browser.mjs`.

## WAITING ON THE OWNER (carry every one; do not re-ask what is answered)
- **Archive upload.** The Owner said "Archive means uploading the file to Archive." Uploading the Wāqiʿah recording (`tools/quran-data-pull/output/audio/waqiah.webm`, 13 MB) to archive.org needs the
  Owner's own archive.org account and a key; this sandbox cannot reach archive.org and holds no key. **Not done.** Next step: ask the Owner (tick boxes) either to upload it themselves (give them the exact
  clicks) or to approve giving a key through the credential form; then point the app's recitation list at the archive.org URL (the allow-list in `recitation-offline.js`/`sw.js` is closed to other hosts: the Architect owns `sw.js`).
- **Listen** to the v15.47 Wāqiʿah opening (Aʿūdhu, Basmalah, then āyah 1 in Arabic, then the chosen translations) and say how it sounds. Only a listen can judge it. The Owner's order rule: Arabic first unless they use ▲▼.
- **Bangla source text** (a DATA decision for the Owner): besides the decoded references, the packaged Bangla translation is MISSING letters in those 44 āyāt (16:44 reads "নিেদশাবলী", should be
  "নিদর্শনাবলী"/"নির্দেশাবলী"; 2:230 "কতৃক" for "কর্তৃক"). A display fix cannot invent them. Ask whether to re-pull the Bangla translation from another source (`tools/quran-data-pull`) or hand-correct the 44.
- **Bangla wording check**: all the new labels were written by Claude; ask the Owner (or a Bangla reader) to check them.
- **Phone check** by the Owner of items 1–5 above once released.

## Pending / ongoing
- The Approach "walk": the Owner asked to be shown the demo again to understand the options (artifact https://claude.ai/artifact/STvswEaEVgkNcDbX6U93s9; manual in Docs). Their answers so far: take an Approach on the unit
  already on screen and let the reader change it (built); show guidance only the first 7 times (built for the Change-unit note). **The full step-by-step walk (question → ways → check → record) is NOT built.**
  Ask the Owner, with tick boxes, whether they want it and in what shape, after they have seen the demo. Do not build it unasked.
- Bangla for the two stripe labels was added with item 5; nothing else is owed in Bangla.
- Keep checking the Owner's messages for new asks; carry on with the standing rule ("do not wait for permission except something needs my choice").
