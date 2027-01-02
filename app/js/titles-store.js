// J195 stage 1: reads and writes appSettings/wording (titles.js holds the rules of what it means).
// Load speed (I9, flagged to the Architect): the first paint uses the copy kept on this device; ONE read of one small
// document follows after first paint, so the Owner's words reach every signed-in user. The current firestore.rules file:
// signed-in users read appSettings, legacy Admin writes it. Signed-out readers keep the app's own words.
import { getDoc, doc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { createDocument, updateDocument } from "./envelope.js";
import { LEGACY } from "./collections.js";
import { TITLES_CACHE_KEY, TITLES_DOC_ID, cleanSettings, setTitleSettings } from "./titles.js";

export function loadCachedTitles() {
  try { setTitleSettings(JSON.parse(localStorage.getItem(TITLES_CACHE_KEY) || "null")); } catch { /* storage off: the app's words */ }
}

function keep(settings) {
  try { localStorage.setItem(TITLES_CACHE_KEY, JSON.stringify(settings)); } catch { /* storage off or full */ }
}

/** Reads the doc; returns true when what is shown should be drawn again. A failed read keeps what is shown. */
export async function refreshTitles(db) {
  const before = JSON.stringify(cleanSettings(JSON.parse(localStorage.getItem(TITLES_CACHE_KEY) || "null")));
  const snap = await getDoc(doc(db, LEGACY.APP_SETTINGS, TITLES_DOC_ID));
  const next = setTitleSettings(snap.exists() ? snap.data() : null);
  keep(next);
  return JSON.stringify(next) !== before;
}

let once = null;
/** One read per page, however many ask (quranrevival.html and titles-refresh.js). */
export function refreshTitlesOnce(db) { return (once ??= refreshTitles(db)); }

/** Writes the whole titles map (never deletes: titles.js switches an entry off). Throws when the rules refuse (I15). */
export async function saveTitles(db, settings, uid) {
  const clean = cleanSettings(settings);
  const ref = doc(db, LEGACY.APP_SETTINGS, TITLES_DOC_ID);
  const snap = await getDoc(ref);
  if (snap.exists()) await updateDocument(db, LEGACY.APP_SETTINGS, TITLES_DOC_ID, { titles: clean.titles });
  else await createDocument(db, LEGACY.APP_SETTINGS, TITLES_DOC_ID, { titles: clean.titles }, uid);
  setTitleSettings(clean);
  keep(clean);
  return clean;
}
