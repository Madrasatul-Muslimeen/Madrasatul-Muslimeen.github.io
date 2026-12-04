// Ayah Collections (QCR) — 26 Aug 2026.
//
// The owner's own ask, from a QCR-authoring file they uploaded: a named
// collection of āyāt pulled from across the whole Qur'an (not one surah),
// browsable as a wheel — for QCR's own 18 collections first, and built so
// any future named collection reuses the same mechanism (their own words:
// "there will be many of such topic n groups of Ayat").
//
// A demo was shown and confirmed before this was built (the standard
// practice this project uses for a genuine design/scope decision) — the
// owner then added three things the demo hadn't covered: add/remove/move
// an āyah between collections and across several at once; edit/add/archive
// the collections themselves; and a tapped āyah must land on the real,
// working Ayah Note screen, not a preview.
//
// STORAGE, decided per the owner's own "whatever is easier to do, do it":
// a real, small, tenant-scoped Firestore document —
// ayahCollections/{tenantId} — authored the same way Subjects/Approaches
// already are in Catalogue. NOT bundled platform data (the shape this
// project's own earlier proposal suggested): the owner needs to add,
// rename, archive and move things themselves, which a static JS file can't
// do without a code redeploy each time. One document per tenant, not one
// per collection — the whole thing is a few hundred short unit-key strings
// (tens of KB, nowhere near Firestore's document limit), and keeping every
// collection in one document is what makes "move an āyah from one
// collection to another" a single atomic write instead of two separate
// ones that could partially fail.
//
// I2-ISH, NOT PURE: unlike taglines.js (fully pure — its own page does the
// Firestore calls), this file also carries the read/write pair itself
// (getQcrDoc/saveQcrCollections), because every manage action here writes
// immediately rather than being batched behind a manual Save button —
// centralising the read-patch-write shape here is what keeps
// quranrevival.html from repeating it seven times over (once per action),
// the same reasoning bookmarks.js already applies to its own folder/
// bookmark helpers. Every editing helper below this point (add/rename/
// archive a collection; add/remove/move an āyah) is still pure — array in,
// array out — so the actual page controller decides when to persist.
//
// I4: a COLLECTION is a real, named, authored resource — like a Subject, a
// tagline, a bookmark — so archiving it never deletes it (setCollection
// Status, never removed-from-the-array). Membership of one āyah in one
// collection is treated differently, deliberately: it is a many-to-many tag,
// not a resource of its own, so removing/moving one is a plain array splice
// with no soft-delete flag — the same "remove-from-level" shape the owner's
// own QCR file already used, and nothing is lost by it (the āyah, and every
// OTHER collection that also lists it, are untouched).
//
// I5: every item is a permanent unit key (buildUnitKey.ayah/range), never a
// stored name — renaming a collection or re-titling anything never touches
// what a claim/bookmark/note is keyed against elsewhere in the app.
// I11: title is language-keyed, same langText() shape as every other
// tenant-authored name in this app.

import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { t, num } from "./i18n.js";
import { TENANT } from "./collections.js";
import { createDocument, updateDocument } from "./envelope.js";
import { DEFAULT_QCR_COLLECTIONS } from "./qcr-data.js";

// TOPIC bar round (Note view's own 🗂 drawer) -- "Yr Level" asks which year
// band(s) a GROUP (collection) targets, Yr 1 through Yr 12 plus a Regular
// adult catch-all. Deliberately a NEW, additive field (yrLevels), not a
// replacement for the existing `badge` field: badge is free text copied
// verbatim from the owner's own uploaded QCR file (values like "Y6–12",
// "All years", "Mixed — pending split") that don't map cleanly onto a fixed
// picklist, and I4 says don't reshape data that already means something.
// Stored as plain ids (I5 -- never the translated label itself); yrLevelLabel()
// is the only place one turns into display text, the same "Ruku' {ruku}"/
// "Surah {surah}" parameterized-template shape every other numbered label in
// this app already uses, so a translator writes ONE template ("Yr {n}") for
// all twelve rather than twelve separate strings.
//
// Scoped to QCR only for now, on purpose -- CLAUDE.md already carries a
// bigger, not-yet-scoped idea ("every study item labelled by year band,
// across every module") as its own future round; this is that idea's first,
// narrower instance, not that round arriving early.
// PCF MSA J62 (the Owner, 21 Oct 2026): "Rename Yr Level to Level. Add 'Non-Muslim- 13-yo' as a level." -- one more id,
// added at the end, and then (the Owner, the same day: "Add another level for only 'Non-Muslim'") a plain Non-Muslim
// before it (I5: the ids already saved keep their meaning; nothing stored is reshaped).
export const YR_LEVEL_IDS = [...Array.from({ length: 12 }, (_, i) => `yr${i + 1}`), "adult", "nonmuslim", "nonmuslim13"];

export function yrLevelLabel(id) {
  if (id === "adult") return t("Regular adult");
  if (id === "nonmuslim") return t("Non-Muslim");
  if (id === "nonmuslim13") return t("Non-Muslim 13-yo");
  const n = Number(String(id).replace("yr", ""));
  return Number.isFinite(n) ? t("Yr {n}", { n: num(n) }) : String(id ?? "");
}

// ---------------------------------------------------------------------------
// Editable Levels (the Owner, 5 Dec 2026, "QCR Level: A"; Architect-approved).
// The built-in Levels (yr1..yr12, adult, nonmuslim, nonmuslim13) keep their ids and their tags in each collection's
// `yrLevels`, exactly as before (I5). On top of them the tenant's doc may carry:
//   levels:    [{ id, title:{en,bn}, order, status }]  -- an entry for a built-in id RENAMES or ARCHIVES it; an entry with a new
//                                                          `lv_` id is a custom Level. Archived = hidden, never deleted (I4/D6).
//   levelTags: { [collectionId]: [lv_ ids] }           -- which collections carry which CUSTOM Level.
// Custom tags live in a doc-level map, NOT inside each collection, because an older build rebuilds every collection through its own
// normalizeCollection() when it saves and would drop an unknown per-collection field; a doc-level map is merged around by
// updateDocument() and so survives an old tab's save untouched. No Rules change (ayahCollections update is canAdminCatalogue).
// ---------------------------------------------------------------------------
export const LEVEL_ID_PATTERN = /^lv_[a-z0-9]{6,}$/;

/** The ONE generator for a custom Level id. */
export function newLevelId() {
  return `lv_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function normalizeLevelEntry(l) {
  return {
    id: String(l?.id ?? ""),
    title: l?.title && typeof l.title === "object" ? l.title : { en: "" },
    order: Number.isFinite(Number(l?.order)) ? Number(l.order) : 999,
    status: l?.status === "archived" ? "archived" : "active",
  };
}

/** The stored Level entries of a tenant doc (unknown / malformed rows are kept out, never rewritten). */
export function storedLevelsFrom(docData) {
  return Array.isArray(docData?.levels) ? docData.levels.filter((l) => l && typeof l.id === "string" && l.id).map(normalizeLevelEntry) : [];
}

/** The doc-level custom-tag map, kept exactly: only well-formed collection ids and `lv_` ids survive a read. */
export function levelTagsFrom(docData) {
  const raw = docData?.levelTags;
  const out = {};
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const [cid, ids] of Object.entries(raw)) if (Array.isArray(ids)) out[cid] = ids.filter((v) => typeof v === "string");
  }
  return out;
}

/** Everything the Level list shows: the built-ins (in their own order, then the custom ones by `order`), each as
 *  { id, builtin, title|null, status, order }. A stored entry for a built-in id only overrides its title/status. */
export function allLevels(stored) {
  const by = new Map((stored ?? []).map((l) => [l.id, l]));
  const builtin = YR_LEVEL_IDS.map((id, i) => {
    const o = by.get(id);
    return { id, builtin: true, title: o && o.title && (o.title.en || o.title.bn) ? o.title : null, status: o?.status === "archived" ? "archived" : "active", order: i };
  });
  const custom = (stored ?? []).filter((l) => !YR_LEVEL_IDS.includes(l.id)).sort((a, b) => a.order - b.order)
    .map((l) => ({ id: l.id, builtin: false, title: l.title, status: l.status, order: 1000 + l.order }));
  return [...builtin, ...custom];
}

export function activeLevels(stored) {
  return allLevels(stored).filter((l) => l.status === "active");
}

/** Display text of one Level id: a renamed/custom title in the reader's language, else the built-in label. */
export function levelLabel(stored, id, lang = "en") {
  const l = allLevels(stored).find((x) => x.id === id);
  const named = l?.title ? (l.title[lang] || l.title.en || Object.values(l.title).find(Boolean)) : "";
  return named || yrLevelLabel(id);
}

function upsertLevel(stored, entry) {
  const list = stored ?? [];
  return list.some((l) => l.id === entry.id) ? list.map((l) => (l.id === entry.id ? normalizeLevelEntry({ ...l, ...entry }) : l)) : [...list, normalizeLevelEntry(entry)];
}

export function addLevel(stored, title) {
  const order = (stored ?? []).reduce((m, l) => Math.max(m, l.order), 0) + 10;
  return upsertLevel(stored, { id: newLevelId(), title, order, status: "active" });
}
export function renameLevel(stored, id, title) {
  const cur = (stored ?? []).find((l) => l.id === id);
  return upsertLevel(stored, { id, title, order: cur?.order ?? 999, status: cur?.status ?? "active" });
}
export function setLevelStatus(stored, id, status) {
  const cur = (stored ?? []).find((l) => l.id === id);
  return upsertLevel(stored, { id, title: cur?.title ?? { en: "" }, order: cur?.order ?? 999, status: status === "archived" ? "archived" : "active" });
}

/** Tick / untick one CUSTOM Level on a collection (a built-in id goes through setCollectionYrLevels as it always did). */
export function setCollectionLevelTag(levelTags, collectionId, levelId, on) {
  const cur = (levelTags ?? {})[collectionId] ?? [];
  const next = on ? [...new Set([...cur, levelId])] : cur.filter((v) => v !== levelId);
  return { ...(levelTags ?? {}), [collectionId]: next };
}

function normalizeCollection(c) {
  return {
    id: String(c?.id ?? ""),
    title: c?.title ?? { en: "" },
    badge: String(c?.badge ?? ""),
    order: Number.isFinite(Number(c?.order)) ? Number(c.order) : 999,
    status: c?.status === "archived" ? "archived" : "active",
    items: Array.isArray(c?.items) ? c.items.map(String) : [],
    yrLevels: Array.isArray(c?.yrLevels) ? c.yrLevels.filter((v) => YR_LEVEL_IDS.includes(v)) : [],
  };
}

/** The collections to work with. The tenant's own saved list wins the moment
 *  it exists; until then the 18 seeded collections show, so a brand-new
 *  tenant is never staring at an empty QCR palette. Same fallback shape as
 *  taglines.js's taglinesFrom(). */
export function collectionsFrom(docData) {
  const stored = docData?.collections;
  if (Array.isArray(stored) && stored.length) return stored.map(normalizeCollection);
  return DEFAULT_QCR_COLLECTIONS.map(normalizeCollection);
}

/** True when the tenant has never saved its own list — what's on screen is
 *  still the 18 seeded collections. */
export function isUsingDefaultCollections(docData) {
  return !(Array.isArray(docData?.collections) && docData.collections.length);
}

export function activeCollections(collections) {
  return collections.filter((c) => c.status === "active").sort((a, b) => a.order - b.order);
}

export function newCollectionId() {
  return `qcrc_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function nextCollectionOrder(collections) {
  return collections.reduce((max, c) => Math.max(max, c.order), 0) + 10;
}

// ---------------------------------------------------------------------------
// Pure editing helpers — array in, array out. The page controller decides
// when to persist (saveQcrCollections, below).
// ---------------------------------------------------------------------------

export function addCollection(collections, partial) {
  return [
    ...collections,
    normalizeCollection({
      ...partial,
      id: partial.id || newCollectionId(),
      order: partial.order ?? nextCollectionOrder(collections),
      items: partial.items ?? [],
    }),
  ];
}

export function renameCollection(collections, id, title) {
  return collections.map((c) => (c.id === id ? normalizeCollection({ ...c, title }) : c));
}

/** Replaces one collection's own Yr Level tags outright -- the caller (the
 *  Note view's own Yr Level checklist) already knows the full new set from
 *  its own checkbox state, same "replace the whole field" shape as
 *  setCollectionStatus below. Unlike collection MEMBERSHIP (addItem/
 *  removeItem, a many-to-many tag with no soft-delete per this file's own
 *  header), Yr Level is a property of the collection itself, so it's a real
 *  edit -- gated the same owner/prime-only way renameCollection is. */
export function setCollectionYrLevels(collections, id, yrLevels) {
  const clean = [...new Set((yrLevels ?? []).filter((v) => YR_LEVEL_IDS.includes(v)))];
  return collections.map((c) => (c.id === id ? normalizeCollection({ ...c, yrLevels: clean }) : c));
}

/** I4: archive/restore only — a collection's id, title and items are never
 *  destroyed, just hidden from the ordinary (non-"show archived") list. */
export function setCollectionStatus(collections, id, status) {
  return collections.map((c) =>
    c.id === id ? normalizeCollection({ ...c, status: status === "archived" ? "archived" : "active" }) : c
  );
}

/** Adds a unit key to one collection's own item list. A no-op (returns the
 *  same array reference, not a copy) if it's already there — silently
 *  re-adding the same āyah would just be clutter, not a real edit. */
export function addItem(collections, collectionId, unitKey) {
  const col = collections.find((c) => c.id === collectionId);
  if (!col || col.items.includes(unitKey)) return collections;
  return collections.map((c) => (c.id === collectionId ? { ...c, items: [...c.items, unitKey] } : c));
}

/** Removes a unit key from one collection's own item list — a plain splice
 *  (this file's own header explains why membership itself isn't I4-soft-
 *  deleted). Every other collection that also lists the same āyah is
 *  untouched. */
export function removeItem(collections, collectionId, unitKey) {
  return collections.map((c) =>
    c.id === collectionId ? { ...c, items: c.items.filter((k) => k !== unitKey) } : c
  );
}

/** Removes a unit key from fromId and adds it to toId, in one pass — the
 *  owner's own "moving one Ayah to another... level" ask. A no-op move
 *  (fromId === toId) is left alone rather than dropping and re-appending it. */
export function moveItem(collections, fromId, toId, unitKey) {
  if (fromId === toId) return collections;
  return addItem(removeItem(collections, fromId, unitKey), toId, unitKey);
}

// ---------------------------------------------------------------------------
// Firestore — one document per tenant, read-patch-write. See this file's
// own header for why the read/write pair lives here rather than in every
// caller.
// ---------------------------------------------------------------------------

export async function getQcrDoc(db, tenantId) {
  const snap = await getDoc(doc(db, TENANT.AYAH_COLLECTIONS, tenantId));
  return snap.exists() ? snap.data() : null;
}

/** Writes the WHOLE collections array back — every manage action in this
 *  feature calls this once, immediately, rather than batching edits behind
 *  a manual Save (unlike taglines.html): Explore's own QCR palette has no
 *  room for a persistent save bar, and an owner navigating away mid-edit
 *  should never lose a rename/archive/add that already looked like it took
 *  effect on screen. */
export async function saveQcrCollections(db, { tenantId, collections, docExists, uid, levels, levelTags }) {
  // `levels` / `levelTags` ride along only once the tenant has custom Level data, so an untouched tenant's document is written exactly as before.
  const extra = {};
  if (Array.isArray(levels) && levels.length) extra.levels = levels;
  if (levelTags && Object.keys(levelTags).length) extra.levelTags = levelTags;
  if (docExists) {
    await updateDocument(db, TENANT.AYAH_COLLECTIONS, tenantId, { collections, tenantId, ...extra });
  } else {
    await createDocument(db, TENANT.AYAH_COLLECTIONS, tenantId, { tenantId, collections, ...extra }, uid);
  }
}
