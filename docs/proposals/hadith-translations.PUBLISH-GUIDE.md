# Publishing the rules for hidden AI translations — step by step (for the Owner)

**What this does.** It lets the app keep every AI translation of Musnad Ahmad hidden from everyone except you, until you tick it. Without it the tick panel stays off.

**What it changes.** Nothing that exists. The file adds ONE new block to your current rules and removes nothing (checked line by line: 0 lines removed, 83 added). Every other collection keeps exactly the rules it has now.

**The file to publish:** `docs/proposals/hadith-translations.DEPLOYMENT-candidate.rules` (in this repository, on GitHub, after the Architect has merged it).

## Before you start
- Wait until the Architect tells you "the rules file is merged and checked". Do not publish the older "proposed" file in `tests/firestore/`; that one is only a piece and would break the app.
- You need to be signed in to Firebase with the account that owns the project `study-monitoring`.

## Steps
1. **Open the file on GitHub.** In this repository go to `docs/proposals/` and click `hadith-translations.DEPLOYMENT-candidate.rules`.
2. **Copy all of it.** Use the "Copy raw file" button (two squares icon, top right of the file). Check it copied: the file is about 3,800 lines long.
3. **Open Firebase.** Go to console.firebase.google.com, click the project **study-monitoring**.
4. **Go to the rules.** In the left menu click **Build → Firestore Database**, then the **Rules** tab. (Menu words can differ slightly; you are looking for the page that shows the rules text.)
5. **Keep a way back, and check nothing is lost.** Before changing anything, click inside the text, select all, copy, and paste it into a note on your phone or computer named "old rules 26 Dec". This is your way back. **Then send that text to the Architect** (paste it in the chat) so they can compare it line by line with the repository's `firestore.rules`. The two were last proven identical on 10 Sep 2026; if you published anything since that is not in the repository, pasting the whole new file would undo it. Publish only after the Architect says the comparison is clean.
6. **Replace the rules.** Click inside the rules text, select all (Ctrl+A, or Cmd+A on a Mac), and paste the new file over it.
7. **Look for red.** If the editor shows any red error mark, STOP, do not publish, and tell the Architect. No red means go on.
8. **Click Publish.** Wait for the green "published" message.
9. **Tell the Architect "rules published".** They then switch the tick panel on in a release. Nothing shows in the app before that.

## What you should see afterwards
Nothing yet. The tick panel appears under Musnad hadith (only for you) after the Architect's release. If the AI translations have not been loaded into Firestore yet, it says "No translation has been loaded for this hadith yet." That is correct.

## The way back
If anything goes wrong: go to the same **Rules** tab, paste your note "old rules 26 Dec" over everything, and click **Publish**. If the console shows a history of earlier versions, you can pick the one before today and publish that instead.

## Honest limits
- The rules have passed the Architect's emulator test as a small extract. The whole-file version above was checked for balance and that it only adds; the Architect should run the emulator test on the whole file (`FULL_RULES_FILE`) before you publish. Wait for their word.
- Publishing the rules does not load any translations and does not show anything to readers.
