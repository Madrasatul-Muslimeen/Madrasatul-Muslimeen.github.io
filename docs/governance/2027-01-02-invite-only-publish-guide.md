# Publish guide: invite only (one paste)

This file replaces the one in `2027-01-02-rules-publish-guide.md`: it has those two changes (User Guide, Stumble) **and**
the invite-only lock, so you paste once.

**What the lock does**
1. Only your own admin account can open a new account. Anyone else can only join through an invite you send.
2. Nobody can put themself into your account, and an invited person gets exactly the role you chose.

**The file:** https://raw.githubusercontent.com/Madrasatul-Muslimeen/Madrasatul-Muslimeen.github.io/main/docs/proposals/2027-01-02-invite-only.DEPLOYMENT-candidate.rules

**Steps**
1. Open the file link. Select all, copy.
2. Open https://console.firebase.google.com/project/study-monitoring/firestore/rules
3. Click in the editor, select all, paste, press **Publish**.
4. Tell the Architect "Rules done".

Nothing is deleted. To undo, the Console keeps the earlier versions in the list on the left of that page.

Checked by `tools/firestore-emulator/invite-only.rules.test.mjs` (3 tests; all 3 fail against the repository's current
rules). Not tried on the live project.
