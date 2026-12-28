/**
 * The ONE switch for the Owner-only tick of the AI translations of Musnad Ahmad (hadithTranslations/{docId}).
 *
 * ON since v17.27 (26 Dec 2026): the Owner published the Rules block (docs/proposals/hadith-translations.DEPLOYMENT-candidate.rules, which
 * is now firestore.rules), and the same release merged it into firestore.rules and flipped this to true. While false nothing reads the
 * collection, nothing is drawn and no write can be attempted. Nothing else turns it on: no URL parameter, no storage key. The panel still
 * draws only for the signed-in OWNER on a Musnad hadith; readers never see a translation until the Owner ticks it.
 * The Owner's rule (25 Dec 2026): no reader sees an AI translation unless the Owner has ticked it.
 */
export const HADITH_TRANSLATIONS_PUBLISHED = true;
export const translationsEnabled = () => HADITH_TRANSLATIONS_PUBLISHED === true;
