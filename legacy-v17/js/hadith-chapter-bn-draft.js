// DRAFT Bangla chapter and sub-chapter names for Musnad Ahmad (the Owner, 26 Dec 2026: "Show marked draft"). Translated from the Arabic titles
// and marked "draft, to be checked" wherever they show, only to a Bangla reader, and ONLY where the madrasah has typed no Bangla name of its
// own: a name the Owner types in Hadith Books > Actions > Edit names always wins. One small file per book, read the first time that book's
// chapter list is drawn in Bangla (I9: nothing at startup). Mirrors hadith-chapter-en-draft.js (same keys: "ch-N", "ch-N:p").
export const DRAFT_BN_BOOKS = new Set(["0241IbnHanbal.Musnad.Shamela0025794-ara1"]);
const BASE_URL = "../tools/hadith-data-pull/output/chapter-bn-draft/";
const cache = new Map();

export const hasDraftChapterBn = (versionUri) => DRAFT_BN_BOOKS.has(versionUri);

/** Resolves to { "<chapter id>": "Bangla name", __babs: { "<chapter id>:<path index>": "Bangla name" } }; rejects for a book with no draft file. */
export function loadDraftChapterBn(versionUri, { fetchImpl = fetch, baseUrl = BASE_URL } = {}) {
  if (!hasDraftChapterBn(versionUri)) return Promise.reject(new Error("No draft Bangla names for this book."));
  if (!cache.has(versionUri)) {
    cache.set(versionUri, fetchImpl(`${baseUrl}${encodeURIComponent(versionUri)}.json`).then((res) => {
      if (!res.ok) throw new Error(`Could not load the draft names (${res.status}).`);
      return res.json();
    }).then((doc) => ({ ...(doc?.chapters ?? {}), __babs: doc?.babs ?? {} })).catch((err) => { cache.delete(versionUri); throw err; }));
  }
  return cache.get(versionUri);
}
