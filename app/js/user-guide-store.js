// Reads and writes the User Guide's one saved copy, appSettings/userGuide (same pattern as titles-store.js).
// firestore.rules: anyone, signed in or not, reads appSettings/userGuide (the Owner, 27 Dec 2026: "Yes, anyone can read"); only the
// older app's Admin writes it. Every reader gets the Owner's latest copy; with no connection, the copy kept on this device, or the
// starting guide (user-guide-data.js).
import { getDoc, doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { CURRENT_SCHEMA_VERSION } from "./envelope.js";
import { LEGACY } from "./collections.js";
import { GUIDE_CACHE_KEY, GUIDE_DOC_ID, cleanGuide } from "./user-guide-model.js";

export function cachedGuide() {
  try { return cleanGuide(JSON.parse(localStorage.getItem(GUIDE_CACHE_KEY) || "null")); } catch { return null; }
}
function keep(guide) {
  try { localStorage.setItem(GUIDE_CACHE_KEY, JSON.stringify(guide)); } catch { /* storage off or full */ }
}

/** The saved copy, or null when none is saved yet (the starting guide stands). Throws when the read fails. */
export async function readGuide(db) {
  const snap = await getDoc(doc(db, LEGACY.APP_SETTINGS, GUIDE_DOC_ID));
  const guide = snap.exists() ? cleanGuide(snap.data()) : null;
  if (guide) keep(guide);
  return guide;
}

/** Saves the whole guide. Throws when the rules refuse (not the Admin account) or the write fails.
    Anyone may read this document (firestore.rules), so it carries no account id: not the envelope's createdBy, only the schema
    version and the time it was saved (ABR on #2217). Each save replaces the whole document, so nothing older lingers in it. */
export async function saveGuide(db, guide) {
  const clean = cleanGuide(guide);
  if (!clean) throw new Error("The guide has no sections to save.");
  await setDoc(doc(db, LEGACY.APP_SETTINGS, GUIDE_DOC_ID), {
    title: clean.title, sections: clean.sections, schemaVersion: CURRENT_SCHEMA_VERSION, updatedAt: serverTimestamp(),
  });
  keep(clean);
  return clean;
}

/** The older app's Admin role (firestore.rules isAdmin()), the one account that may save appSettings. */
export async function canSaveGuide(db, uid) {
  if (!uid) return false;
  try {
    const snap = await getDoc(doc(db, LEGACY.USERS, uid));
    return snap.exists() && snap.data().role === "admin";
  } catch { return false; }
}
