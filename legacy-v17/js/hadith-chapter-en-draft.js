// DRAFT English chapter names for the Hadith books (PCF MSA J106 n106k, the Owner's "A, Draft them", 11 Dec 2026). Sahih al-Bukhari joined
// on 20 Dec 2026 (PR #1810's names, on the Owner's word): the Owner's MyIndex names only 5 of its kitab rows in the app, so the draft fills the rest.
// Translated from each book's Arabic titles and marked "draft, to be checked" wherever they show. They are shown ONLY where the
// madrasah has no English name of its own: a name the Owner types in Hadith Books > Actions > Edit names always wins.
// One small file per book, read the first time that book's chapter list is drawn (I9: nothing at startup).
export const DRAFT_EN_BOOKS = new Set([
  "0275AbuDawudSijistani.Sunan.JK000142-ara1",
  "0273IbnMaja.Sunan.JK000141-ara1",
  "0255CabdAllahDarimi.Sunan.JK000842-ara1",
  "0256Bukhari.AdabMufrad.JK000011-ara1",
  "0256Bukhari.Sahih.JK000110-ara1",
  "0179MalikIbnAnas.Muwatta.Shamela0028107-ara1",
  "0241IbnHanbal.Musnad.Shamela0025794-ara1",
  "0261Muslim.Sahih.Shamela0001727-ara1",
  "0279Tirmidhi.Sunan.JK000140-ara1",
  "0303Nasai.CamalYawmWaLayla.JK000735-ara1",
  "0303Nasai.SunanSughra.JK000130-ara1",
  "0364IbnSunniDinawari.CamalYawmWaLayl.JK000943-ara1",
  "0676Nawawi.Adhkar.JK001249-ara1",
  "0676Nawawi.ArbacunaNawawiyya.Shamela0012836-ara1",
  "0676Nawawi.RiyadSalihin.Shamela0012014-ara1",
]);
const BASE_URL = "../tools/hadith-data-pull/output/chapter-en-draft/";
const cache = new Map();

export const hasDraftChapterEn = (versionUri) => DRAFT_EN_BOOKS.has(versionUri);

/** Resolves to { "<chapter id>": "English name", __babs: { "<chapter id>:<path index>": "English name" } } (J106 n106m: the
 *  bab names inside the chapter files) for a book that has a draft file; rejects for any other book. */
export function loadDraftChapterEn(versionUri, { fetchImpl = fetch, baseUrl = BASE_URL } = {}) {
  if (!hasDraftChapterEn(versionUri)) return Promise.reject(new Error("No draft English names for this book."));
  if (!cache.has(versionUri)) {
    cache.set(versionUri, fetchImpl(`${baseUrl}${encodeURIComponent(versionUri)}.json`).then((res) => {
      if (!res.ok) throw new Error(`Could not load the draft names (${res.status}).`);
      return res.json();
    }).then((doc) => ({ ...(doc?.chapters ?? {}), __babs: doc?.babs ?? {} })).catch((err) => { cache.delete(versionUri); throw err; }));
  }
  return cache.get(versionUri);
}
