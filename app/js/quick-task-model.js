// J200 Quick Task (the Owner, 2 Jan 2027): what the person is memorising now -- an Āyah, a Du'ā or a Hadith.
// PURE: no page, no network, no storage. The Firestore half is quick-task.js.
//
// Stored per person in `userPrefs/{uid}.quickTask.items.<key>`. One map key per item, so two devices adding different
// items never overwrite each other. Nothing is ever deleted (I4): "Done" sets doneAt and the item leaves the list.

export const KINDS = Object.freeze(["ayah", "dua", "hadith"]);
export const LIMITS = Object.freeze({ live: 100, title: 200, text: 4000 });
const SAFE_KEY = /^(ayah|dua|hadith)_[A-Za-z0-9_-]{1,60}$/;

const text = (v, max) => (typeof v === "string" ? v.replace(/[<>]/g, " ").trim().slice(0, max) : "");
const time = (v) => (Number.isFinite(v) && v > 0 ? v : null);

/** A stored or new item in one closed shape, or null. */
export function cleanItem(raw) {
  if (!raw || typeof raw !== "object" || !KINDS.includes(raw.kind) || typeof raw.key !== "string" || !SAFE_KEY.test(raw.key)) return null;
  if (!raw.key.startsWith(`${raw.kind}_`)) return null;
  const item = {
    key: raw.key, kind: raw.kind,
    title: text(raw.title, LIMITS.title), ar: text(raw.ar, LIMITS.text),
    en: text(raw.en, LIMITS.text), bn: text(raw.bn, LIMITS.text),
    addedAt: time(raw.addedAt) ?? 0, doneAt: time(raw.doneAt),
  };
  // Only a Qur'an āyah (and a du'ā that is one) has a recording to play.
  if (Number.isInteger(raw.surah) && raw.surah >= 1 && raw.surah <= 114 && Number.isInteger(raw.ayah) && raw.ayah >= 1 && raw.ayah <= 286) {
    item.surah = raw.surah; item.ayah = raw.ayah;
  }
  return item;
}

export const canPlay = (item) => Number.isInteger(item?.surah) && Number.isInteger(item?.ayah);

/** Every readable item in the stored map, split into the list to memorise (oldest first) and the learnt (newest first). */
export function splitItems(map) {
  const all = Object.values(map && typeof map === "object" ? map : {}).map(cleanItem).filter(Boolean);
  return {
    live: all.filter((i) => !i.doneAt).sort((a, b) => a.addedAt - b.addedAt),
    learnt: all.filter((i) => i.doneAt).sort((a, b) => b.doneAt - a.doneAt),
  };
}

export const ayahKey = (surah, ayah) => `ayah_${surah}_${ayah}`;
