// The app language, synced to the ACCOUNT (v07.37).
//
// The owner's ask, in their words: "A setting user does in one device
// should reflect in any device when signing, setting again is just
// annoying." Before this the language lived in localStorage alone (their
// own v07.30 call, taken to keep it off the startup path), so it was per
// BROWSER -- set Bangla on the phone and the tablet still opened in
// English.
//
// ---------------------------------------------------------------------
// WHERE IT IS STORED, AND WHY THAT COSTS NOTHING
// ---------------------------------------------------------------------
// On `userIndex/{uid}`, as one extra field. That document is ALREADY read
// by every signed-in page in this app, in the same auth bootstrap that
// resolves the person's default tenant -- so this adds:
//
//   - no new Firestore read (the snapshot is already in hand)
//   - no new collection
//   - nothing at all to the pre-first-paint path
//
// which is the whole reason it is here rather than in a `userPrefs`
// collection of its own. The load-speed contract (Architecture Part 8)
// allows exactly three reads after first paint -- userIndex, enrolments,
// bookmarks -- and this rides on the first of them. I9 is satisfied
// because the startup path did not change at all.
//
// It DOES need one firestore.rules change: userIndex's update rule pins
// the writable fields with hasOnly(), so 'appLang' had to be added to that
// list. Nothing else in the rules moved.
//
// ---------------------------------------------------------------------
// WHY THIS IS A SEPARATE FILE FROM js/prefs.js
// ---------------------------------------------------------------------
// prefs.js is imported by PURE RENDERERS -- asma-renderer.js reads
// getAppLang(), nav.js reads APP_LANGS -- and those must never gain a
// Firebase dependency (I2). So prefs.js stays Firebase-free and owns the
// synchronous, localStorage half; this file owns the Firestore half and is
// imported only by page controllers, which already talk to Firebase.
//
// ---------------------------------------------------------------------
// WHICH VALUE WINS
// ---------------------------------------------------------------------
// The account's, on load; and every change on any device writes to the
// account. So the last change made ANYWHERE is what every other device
// picks up next time it loads. That is exactly what the owner asked for,
// and it means there is no merge to reason about: no timestamps compared,
// no per-device precedence. A change made offline is queued by Firestore's
// own persistence (D5) and lands when that device reconnects, so the
// "last change" is really the last one to reach the server.

import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { TENANT } from "./collections.js";
import { createDocument, updateDocument } from "./envelope.js";
import { safeWrite } from "./errors.js";
import { adoptAppLang, mountAppLangControl, reloadOnAppLangChange } from "./prefs.js";
import "./titles-refresh.js"; // J195: the Owner's titles on every page with a top bar

/**
 * Adopt the account's language, given the userIndex snapshot the calling
 * page has ALREADY read. Pass the snapshot itself; a missing document, a
 * document with no appLang, or a value matching this device is a no-op.
 *
 * Returns true if it reloaded the page, in which case the caller should
 * stop what it is doing:
 *
 *   if (adoptAppLangFromUserIndex(userIndexSnap)) return;
 *
 * That one line is the entire read side, and it goes immediately after the
 * existing getDoc so the language settles before anything renders.
 */
// v16.75 (a Bangla reader's report): whether this account HAS a userIndex
// document, as the page's own boot read found it. null = not known (the
// page did not pass a snapshot here). A person who joined without the
// onboarding page has none, and an update to a missing document is refused
// as a permission error -- the "blocked" banner that reader saw.
let userIndexExists = null;

// v16.75 (ABR's review): a choice the account refused to save is marked on
// this device, so the next start does not put the account's older language
// back over it. The mark goes once a save of that choice succeeds.
const UNSAVED_KEY = "mm_app_lang_unsaved";
function unsavedLang() { try { return localStorage.getItem(UNSAVED_KEY); } catch { return null; } }
function setUnsavedLang(lang) { try { if (lang) localStorage.setItem(UNSAVED_KEY, lang); else localStorage.removeItem(UNSAVED_KEY); } catch { /* storage off: nothing to keep */ } }

export function adoptAppLangFromUserIndex(userIndexSnap) {
  if (userIndexSnap && typeof userIndexSnap.exists === "function") userIndexExists = userIndexSnap.exists();
  if (unsavedLang()) return false; // this device holds a newer choice the account has not taken yet
  const stored = userIndexSnap?.exists?.() ? userIndexSnap.data()?.appLang : null;
  if (!stored || !adoptAppLang(stored)) return false;
  location.reload();
  return true;
}

/**
 * Same thing when the snapshot is not already in hand. Only for a caller
 * with no userIndex read of its own -- prefer the function above, which
 * costs nothing.
 */
export async function adoptAppLangForUid(db, uid) {
  if (!uid) return false;
  try {
    return adoptAppLangFromUserIndex(await getDoc(doc(db, TENANT.USER_INDEX, uid)));
  } catch {
    // Best-effort: never let a preference read break a page's bootstrap.
    return false;
  }
}

/**
 * Save the chosen language to the account. Goes through safeWrite() like
 * every other write in this app, so a failure is reported to the reader,
 * logged, and recorded in the session buffer the admin self-check (F-008)
 * reads -- I15, the standard way, rather than a second private channel.
 *
 * Usually an UPDATE: userIndex/{uid} is created when the person sets up
 * their own account (onboarding), and every caller here has already read it.
 *
 * An INVITED account never went through onboarding, so it has no userIndex
 * document. v16.75 kept such a person's choice on the device only. v16.77,
 * the Owner's call ("Make the record"): make the document now, carrying the
 * language, so the choice follows them to every device. Same shape that
 * identity.js's upsertUserIndex() creates -- an empty tenant list, no
 * default tenant, platformAdmin false (I10; the create rule requires it) --
 * so start-up picks the same study as before. Nothing else is written, and
 * no one else's document is ever touched (the rule pins uid == self).
 */
export async function pushAppLang(db, uid, lang) {
  if (!uid) return { ok: true };
  if (userIndexExists === false) {
    const outcome = await safeWrite(
      () => createDocument(
        db, TENANT.USER_INDEX, uid,
        { tenantIds: [], defaultTenantId: null, platformAdmin: false, appLang: lang },
        uid
      ),
      { collection: TENANT.USER_INDEX, docId: uid, action: "createUserIndexForAppLang" }
    );
    // Created (or queued offline): later changes are plain updates.
    if (outcome.ok) userIndexExists = true;
    return outcome;
  }
  return safeWrite(
    () => updateDocument(db, TENANT.USER_INDEX, uid, { appLang: lang }),
    { collection: TENANT.USER_INDEX, docId: uid, action: "setAppLang" }
  );
}

// How long to wait for the save before giving up and reloading anyway.
// Offline, Firestore's own persistence queues the write and it lands on
// reconnect -- so a slow answer is not a failure and must not hold the
// reader up. Only a real REJECTION (permission denied, most likely because
// the rules change below has not been deployed yet) is worth stopping for.
const SAVE_WAIT_MS = 1500;

/**
 * The Language control in Home -> Settings, wired to save to the account.
 *
 * Drop-in replacement for prefs.js's mountAppLangControl() on any page that
 * has a db and a signed-in uid. The local change always applies -- that is
 * what the reader asked for, and it must never depend on the network. Only
 * the SAVE can fail.
 */
export function mountSyncedAppLangControl(container, { db, uid, onChange = reloadOnAppLangChange } = {}) {
  return mountAppLangControl(container, async (lang) => {
    const outcome = await Promise.race([
      pushAppLang(db, uid, lang),
      new Promise((resolve) => setTimeout(() => resolve({ ok: true, pending: true }), SAVE_WAIT_MS)),
    ]);
    // v16.75 (a Bangla reader's report: "pop-up this and not change the
    // language"): the page must change language even when the SAVE fails.
    // What failed is only the part that would have carried the choice to
    // another device. A reloading page waits a few seconds first, so the
    // reason safeWrite() put on screen can still be read.
    if (outcome.ok && !outcome.pending && !outcome.skipped) setUnsavedLang(null);
    else if (!outcome.ok) setUnsavedLang(lang);
    if (outcome.ok) onChange(lang);
    else setTimeout(() => onChange(lang), onChange === reloadOnAppLangChange ? 3000 : 0);
  });
}
