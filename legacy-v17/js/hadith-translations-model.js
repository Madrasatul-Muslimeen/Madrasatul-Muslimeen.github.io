/**
 * The pure half of the Owner-only tick for the Musnad AI translations (hadithTranslations/{docId}).
 * No Firebase and no DOM import, and NOTHING IMPORTS THIS YET: it is the data shape and the payload builders for a screen
 * that is not built, against Rules that are a CANDIDATE (tests/firestore/hadith-translations-v1.proposed.rules, merged as
 * a candidate only, NOT in firestore.rules, NOT deployed). The Owner's rule (25 Dec 2026): no reader sees an AI translation
 * until the Owner ticks it.
 *
 * One document per hadith, id {tenantId}__{collection}__{n}. A tick is approved:true + approvedBy + approvedAt; an un-tick
 * is approved:false. A text correction is refused by the Rules while a document is ticked, so un-tick first.
 */
export const TEXT_MAX = 20000; // the same cap the Rules apply to en and bn
export const SCHEMA_VERSION = 1;
const COLLECTION_RE = /^[a-z0-9-]{1,40}$/;

export const translationDocId = (tenantId, collection, n) => `${tenantId}__${collection}__${n}`;

/** A new, always UNTICKED document (what the bulk import and an Owner create write). */
export function newTranslationDoc({ tenantId, collection, n, en, bn, uid, now, note }) {
  if (!tenantId || !COLLECTION_RE.test(collection || "") || !Number.isInteger(n) || n < 1) throw new Error("hadithTranslations: bad identity");
  if (typeof en !== "string" || typeof bn !== "string" || en.length > TEXT_MAX || bn.length > TEXT_MAX) throw new Error("hadithTranslations: bad text");
  if (!uid || !now) throw new Error("hadithTranslations: uid and now are required");
  const d = { tenantId, collection, n, schemaVersion: SCHEMA_VERSION, createdBy: uid, createdAt: now, updatedAt: now, en, bn, approved: false };
  if (note) d.note = String(note);
  return d;
}

/** The tick (approved true) or un-tick (approved false). Nothing else may travel with it. */
export function tickPatch({ approved, uid, now }) {
  if (!uid || !now) throw new Error("hadithTranslations: uid and now are required");
  if (approved === true) return { approved: true, approvedBy: uid, approvedAt: now, updatedAt: now };
  return { approved: false, updatedAt: now };
}

/** A text correction. Refuses a ticked document up front, as the Rules will. */
export function correctionPatch(current, { en, bn, note }, now) {
  if (current?.approved === true) throw new Error("hadithTranslations: un-tick before correcting");
  const p = { updatedAt: now };
  if (typeof en === "string") { if (en.length > TEXT_MAX) throw new Error("hadithTranslations: en too long"); p.en = en; }
  if (typeof bn === "string") { if (bn.length > TEXT_MAX) throw new Error("hadithTranslations: bn too long"); p.bn = bn; }
  if (typeof note === "string") p.note = note;
  return p;
}

/** Whether a reader may be shown this document. The ONLY test the screen may use for what readers see. */
export const visibleToReaders = (docData) => docData?.approved === true;

/** What a reader's list query must ask for (Firestore refuses a query that could return an unticked document). */
export const readerFilter = (tenantId) => ({ tenantId, approved: true });
