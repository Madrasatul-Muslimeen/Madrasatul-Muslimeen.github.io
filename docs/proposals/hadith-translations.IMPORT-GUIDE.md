# Loading the first 200 translations into Firestore — step by step (for the Owner)

**What this does.** It puts the 200 checked AI translations (English and Bangla) of Musnad Ahmad into Firestore, **all unticked**, so only you can see them in the tick panel. Nothing is shown to readers. It never ticks anything, never overwrites a document that already exists, and never deletes.

**Why you run it, not me.** Writing 200 documents at once needs a *service-account key*: a secret file that gives full access to your Firebase project. Nobody else may hold it and it must **never be pasted into chat**. You run the script on your own computer.

**Before you start:** the Architect must have merged release v17.27 (the tick panel and the rules). The Architect tells you when. The rules must already be published (you did that).

## What you need
- A computer (not a phone) with **Node.js 20 or newer** (nodejs.org, the "LTS" button, default options).
- Three things from me in the chat: the script `import-translations.mjs` (it is also in the repository under `tools/hadith-data-pull/`), the private data file `musnad-first-200-data.json`, and this guide.
- Your **tenant id** and your **user id** (steps 5 and 6).

## Steps
1. **Make a new empty folder** on your computer, for example `musnad-import`, and put the script and the data file in it.
2. **Open a terminal in that folder** (Windows: open the folder, click the address bar, type `cmd`, press Enter. Mac: right-click the folder, "New Terminal at Folder").
3. **Install the one tool the script needs:** type `npm install firebase-admin@14.7.0` (exactly this, with the version) and press Enter. Wait until it finishes.
4. **Download your service-account key (the secret).** Firebase console → project **study-monitoring** → the gear icon → **Project settings** → **Service accounts** tab → **Generate new private key** → confirm. Save the file into the same folder and rename it `key.json`. Do not send it to anyone.
5. **Find your tenant id and user id.** Firebase console → **Firestore Database** → collection **tenantMemberUids**. Find the document that is yours (its name looks like `abc__xyz`; the part after the two underscores `__` is your user id, and you can confirm it under **Authentication → Users → User UID**). The part *before* `__` is the **tenant id**.
6. **Do a dry run first (writes nothing).** Type, replacing the two words in capitals with your own:
   `node import-translations.mjs --data musnad-first-200-data.json --tenant TENANTID --uid USERID`
   You should see: `200 documents ready (all unticked)` and `DRY RUN: nothing was written.` If you see anything else, stop and tell me.
7. **Write them.** Type the same line and add ` --key key.json --write` at the end. You should see `done: 200 created, 0 already existed`. If it says some already existed, that is fine: they were left alone.
8. **Look at the result.** Open the app, go to Hadith → Books → Musnad Ahmad → any of the first 200 hadith. Under the Arabic you should see "AI translation (only you can see this)" (only you see it). Open it: you see the English, the Bangla, and a button "Tick: let readers see it". **Do not tick anything until you have read it.**
9. **Delete the secret.** Delete `key.json` from your computer. In Firebase console → Service accounts you can also delete the key (Google Cloud console → IAM → Service accounts → Keys). Keep the data file private.

## The way back
Nothing visible changes for readers, so there is nothing to undo for them. If you want the 200 documents removed, tell the Architect: deletion needs an administrator action, because the app never deletes.

## Honest limits
- I could not run the write step myself (no key, and none must be shared). The script's dry run, its document shape, and its refusal to set `approved` to true are tested; the real write happens for the first time on your machine.
- Passage numbers: the documents are numbered by the book's passage number (the same number the Books reader uses), not by the "Hadith N" count in your reading file.
