/**
 * The ONE switch for the Owner-only tick of the AI translations of Musnad Ahmad (hadithTranslations/{docId}).
 *
 * OFF. The Rules block is a CANDIDATE (tests/firestore/hadith-translations-v1.proposed.rules): merged as a candidate only,
 * NOT in firestore.rules, NOT published (an Owner Control Gate). While this is false nothing reads the collection, nothing
 * is drawn and no write can be attempted. The MSA Architect flips it to true in the same release that merges the block
 * into firestore.rules, after the Owner publishes the Rules. Nothing else turns it on: no URL parameter, no storage key.
 * The Owner's rule (25 Dec 2026): no reader sees an AI translation unless the Owner has ticked it.
 */
export const HADITH_TRANSLATIONS_PUBLISHED = false;
export const translationsEnabled = () => HADITH_TRANSLATIONS_PUBLISHED === true;
