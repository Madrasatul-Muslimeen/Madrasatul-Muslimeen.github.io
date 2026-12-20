// Built-in bookmark folders and bookmarks (the Owner, 30 Nov 2026): "Enable each bookmark folder to have an option to enable
// them to be built-in bookmark folder for user. Also enable user to have them removed if they want. Also enable a bookmark to
// make it built-in option for users."
//
// PURE: no Firebase, no DOM. The design is an OVERLAY, not a copy:
//   * the owner/prime marks one of THEIR folders (with the folders and bookmarks inside it) or one bookmark as built-in; a snapshot
//     of it is stored ONCE in ONE additive field `builtInBookmarks` on the TENANT document (the tenant `allow update` rule names no
//     field list, as for `learnNextKnownGroups` and `moduleResources`: no Rules change);
//   * every member of the tenant then sees it in their Bookmarks, drawn from that one place -- nothing is written to anyone's own
//     bookmarks, so a built-in added later reaches existing members too, and a change by the owner reaches everyone;
//   * a person can REMOVE a built-in from THEIR list: its id goes into `hiddenBuiltIn` on THEIR OWN bookmarks document (the same
//     person-writable document as their bookmarks), and it can be restored. The owner can also stop a built-in being built-in for
//     everyone (retired, not deleted: I4/D6).
// A built-in is read-only for a person (it cannot be renamed or moved, being everyone's); they may remove it, or save their own bookmark.
export const BUILT_IN_FIELD = "builtInBookmarks";
export const HIDDEN_FIELD = "hiddenBuiltIn";
const PREFIX = "bi-";
/** The one drawing-only folder every built-in sits under (the Owner, 2 Dec 2026). Its name is the translation KEY; the menu translates it. */
export const SET_FOR_YOU_ID = "bi-set-for-you";
export const SET_FOR_YOU_NAME = "Bookmark Set for You";
const ID = /^[A-Za-z0-9_-]{1,100}$/;
const MAX_FOLDERS = 200, MAX_ITEMS = 1000, MAX_HIDDEN = 1000, MAX_NAME = 200, MAX_SETTINGS_JSON = 8000;

export const isBuiltInId = (id) => typeof id === "string" && id.startsWith(PREFIX);
/** The built-in's own id for a person's folder/bookmark id (idempotent). */
export const builtInIdFor = (id) => (isBuiltInId(id) ? id : `${PREFIX}${id}`);

const text = (s, max) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");
const plain = (v) => { try { return JSON.parse(JSON.stringify(v)); } catch { return null; } };

function cleanFolder(raw) {
  if (!raw || typeof raw !== "object" || !ID.test(raw.id ?? "") || !isBuiltInId(raw.id)) return null;
  const name = text(raw.name, MAX_NAME);
  if (!name) return null;
  const parentId = typeof raw.parentId === "string" && ID.test(raw.parentId) && isBuiltInId(raw.parentId) ? raw.parentId : null;
  const out = { id: raw.id, name, parentId };
  if (raw.retired === true) out.retired = true;
  return out;
}
function cleanItem(raw) {
  if (!raw || typeof raw !== "object" || !ID.test(raw.id ?? "") || !isBuiltInId(raw.id)) return null;
  const name = text(raw.name, MAX_NAME);
  const moduleId = typeof raw.moduleId === "string" && /^[a-z][a-z0-9_]{0,39}$/.test(raw.moduleId) ? raw.moduleId : "";
  const subjectId = typeof raw.subjectId === "string" ? raw.subjectId.slice(0, 200) : "";
  if (!name || !moduleId || !subjectId) return null;
  let settings = null;
  if (raw.settings && typeof raw.settings === "object" && !Array.isArray(raw.settings)) {
    const c = plain(raw.settings);
    settings = c && JSON.stringify(c).length <= MAX_SETTINGS_JSON ? c : null;
  }
  const position = typeof raw.position === "string" || typeof raw.position === "number" ? raw.position : null;
  const out = {
    id: raw.id, name, moduleId, subjectId, position, settings,
    programId: typeof raw.programId === "string" && raw.programId.length <= 80 ? raw.programId : "none",
    folderId: typeof raw.folderId === "string" && ID.test(raw.folderId) && isBuiltInId(raw.folderId) ? raw.folderId : null,
  };
  if (raw.retired === true) out.retired = true;
  return out;
}

/** The stored built-ins of a tenant document, made safe: { folders, items }. Odd data is dropped, never thrown. */
export function builtInFromTenantDoc(tenantDoc) {
  const raw = tenantDoc?.[BUILT_IN_FIELD];
  const out = { folders: [], items: [] };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const seenF = new Set(), seenI = new Set();
  for (const f of Array.isArray(raw.folders) ? raw.folders.slice(0, MAX_FOLDERS) : []) { const c = cleanFolder(f); if (c && !seenF.has(c.id)) { seenF.add(c.id); out.folders.push(c); } }
  for (const i of Array.isArray(raw.items) ? raw.items.slice(0, MAX_ITEMS) : []) { const c = cleanItem(i); if (c && !seenI.has(c.id)) { seenI.add(c.id); out.items.push(c); } }
  return out;
}

const upsert = (list, item) => { const i = list.findIndex((x) => x.id === item.id); if (i >= 0) { const next = [...list]; next[i] = item; return next; } return [...list, item]; };

/** The ids of a folder and every live folder inside it (a person's own folders). */
function folderTree(bookmarksDoc, folderId) {
  const all = (bookmarksDoc?.folders ?? []).filter((f) => !f.removed);
  if (!all.some((f) => f.id === folderId)) return [];
  const ids = [folderId];
  for (let k = 0; k < ids.length && ids.length < MAX_FOLDERS; k++) for (const f of all) if (f.parentId === ids[k] && !ids.includes(f.id)) ids.push(f.id);
  return ids;
}

/** A NEW settings object with a person's folder (its sub-folders and the live bookmarks in them) made built-in. Making it built-in again refreshes
 *  the snapshot and clears `retired`. Unchanged when the folder is not a live folder of that document. */
export function withFolderBuiltIn(settings, bookmarksDoc, folderId) {
  const s = builtInFromTenantDoc({ [BUILT_IN_FIELD]: settings });
  const ids = folderTree(bookmarksDoc, folderId);
  if (!ids.length) return s;
  let { folders, items } = s;
  for (const id of ids) {
    const f = bookmarksDoc.folders.find((x) => x.id === id);
    // inside the selected tree the parent is the copy of its parent; the selected folder itself keeps a built-in parent that is still active
    const parent = id !== folderId && ids.includes(f.parentId) ? builtInIdFor(f.parentId)
      : id === folderId && f.parentId && s.folders.some((x) => x.id === builtInIdFor(f.parentId) && !x.retired) ? builtInIdFor(f.parentId) : null;
    const c = cleanFolder({ id: builtInIdFor(id), name: f.name, parentId: parent });
    if (c) folders = upsert(folders, c);
  }
  for (const b of bookmarksDoc.saved ?? []) {
    if (b.removed || !ids.includes(b.folderId)) continue;
    const c = cleanItem({ ...b, id: builtInIdFor(b.id), folderId: builtInIdFor(b.folderId) });
    if (c) items = upsert(items, c);
  }
  return { folders: folders.slice(0, MAX_FOLDERS), items: items.slice(0, MAX_ITEMS) };
}

/** A NEW settings object with one of a person's bookmarks made built-in: unfiled, or inside its folder when that folder is already built-in. */
export function withBookmarkBuiltIn(settings, bookmarksDoc, bookmarkId) {
  const s = builtInFromTenantDoc({ [BUILT_IN_FIELD]: settings });
  const b = (bookmarksDoc?.saved ?? []).find((x) => x.id === bookmarkId && !x.removed);
  if (!b) return s;
  const inFolder = b.folderId && s.folders.some((f) => f.id === builtInIdFor(b.folderId) && !f.retired) ? builtInIdFor(b.folderId) : null;
  const c = cleanItem({ ...b, id: builtInIdFor(b.id), folderId: inFolder });
  return c ? { folders: s.folders, items: upsert(s.items, c).slice(0, MAX_ITEMS) } : s;
}

/** A NEW settings object with a built-in (a folder with everything in it, or one bookmark) RETIRED for everyone. It is kept, marked, not deleted. */
export function withBuiltInRetired(settings, id) {
  const s = builtInFromTenantDoc({ [BUILT_IN_FIELD]: settings });
  const bid = builtInIdFor(id);
  const gone = new Set(s.folders.some((f) => f.id === bid) ? [bid] : []);
  for (let grew = true; grew; ) { grew = false; for (const f of s.folders) if (f.parentId && gone.has(f.parentId) && !gone.has(f.id)) { gone.add(f.id); grew = true; } }
  return {
    folders: s.folders.map((f) => (gone.has(f.id) ? { ...f, retired: true } : f)),
    items: s.items.map((i) => (i.id === bid || gone.has(i.folderId) ? { ...i, retired: true } : i)),
  };
}

/** Is this person's folder/bookmark (by its own id) currently built-in? */
export function isMadeBuiltIn(settings, id) {
  const s = builtInFromTenantDoc({ [BUILT_IN_FIELD]: settings });
  const bid = builtInIdFor(id);
  return s.folders.some((f) => f.id === bid && !f.retired) || s.items.some((i) => i.id === bid && !i.retired);
}

/** The built-in ids this person removed from their own list (from their own bookmarks document). */
export function hiddenBuiltInOf(bookmarksDoc) {
  const raw = bookmarksDoc?.[HIDDEN_FIELD];
  return Array.isArray(raw) ? [...new Set(raw.filter((x) => typeof x === "string" && ID.test(x) && isBuiltInId(x)))].slice(0, MAX_HIDDEN) : [];
}
/** A NEW hidden list with one id removed from the person's list (or restored). */
export function withBuiltInHidden(hiddenIds, id, hide) {
  const set = new Set(hiddenBuiltInOf({ [HIDDEN_FIELD]: hiddenIds }));
  if (!isBuiltInId(id)) return [...set];
  if (hide) set.add(id); else set.delete(id);
  return [...set].slice(0, MAX_HIDDEN);
}

/** What this person actually gets: the live built-ins that they have not removed (a removed folder takes its contents with it). */
function visibleBuiltIn(settings, hiddenIds) {
  const s = builtInFromTenantDoc({ [BUILT_IN_FIELD]: settings });
  const hidden = new Set(hiddenBuiltInOf({ [HIDDEN_FIELD]: hiddenIds }));
  const liveF = s.folders.filter((f) => !f.retired);
  const hiddenF = new Set(liveF.filter((f) => hidden.has(f.id)).map((f) => f.id));
  for (let grew = true; grew; ) { grew = false; for (const f of liveF) if (f.parentId && hiddenF.has(f.parentId) && !hiddenF.has(f.id)) { hiddenF.add(f.id); grew = true; } }
  const folders = liveF.filter((f) => !hiddenF.has(f.id));
  const items = s.items.filter((i) => !i.retired && !hidden.has(i.id) && !hiddenF.has(i.folderId));
  return { folders, items, liveF, liveI: s.items.filter((i) => !i.retired) };
}

/** A COPY of the person's bookmarks document with the built-ins added (flagged `builtIn: true`), for drawing; never saved. A built-in whose parent folder is
 *  retired or gone comes up to the top level. The person's own entries are untouched. */
export function overlayBuiltIn(bookmarksDoc, settings, hiddenIds) {
  const v0 = visibleBuiltIn(settings, hiddenIds ?? hiddenBuiltInOf(bookmarksDoc));
  // The owner who made their OWN folder/bookmark built-in still has the original: they see that one, not a second "built-in" copy of it. (Someone
  // else, who has no such original, sees the built-in.) What was in a skipped folder is shown by the original folder, so it is skipped too.
  const own = new Set([...(bookmarksDoc?.folders ?? []), ...(bookmarksDoc?.saved ?? [])].filter((x) => !x.removed).map((x) => builtInIdFor(x.id)));
  const skippedF = new Set(v0.folders.filter((f) => own.has(f.id)).map((f) => f.id));
  const v = { folders: v0.folders.filter((f) => !skippedF.has(f.id)), items: v0.items.filter((i) => !own.has(i.id) && !skippedF.has(i.folderId)) };
  const have = new Set(v.folders.map((f) => f.id));
  // The Owner, 2 Dec 2026: "Show built-in bookmarks under the same Bookmark naming 'Bookmark Set for You' folder." Every built-in sits under ONE folder
  // made for drawing only (never stored, never hidden by itself: a person removes the built-ins inside it one by one). It exists only when there is something in it.
  const withRoot = v.folders.length > 0 || v.items.length > 0;
  const topOf = (id) => (withRoot && (!id || !have.has(id)) ? SET_FOR_YOU_ID : id && have.has(id) ? id : null);
  const folders = v.folders.map((f) => ({ id: f.id, name: f.name, parentId: topOf(f.parentId), builtIn: true, removed: false }));
  if (withRoot) folders.unshift({ id: SET_FOR_YOU_ID, name: SET_FOR_YOU_NAME, parentId: null, builtIn: true, setForYou: true, removed: false });
  const saved = v.items.map((i) => ({ id: i.id, name: i.name, moduleId: i.moduleId, subjectId: i.subjectId, programId: i.programId, position: i.position, settings: i.settings, folderId: topOf(i.folderId), builtIn: true, removed: false }));
  return { ...(bookmarksDoc ?? {}), folders: [...(bookmarksDoc?.folders ?? []), ...folders], saved: [...(bookmarksDoc?.saved ?? []), ...saved] };
}

/** The built-ins this person removed, to offer "Restore": only the top ones (a removed folder is listed, not what is in it). [{ id, kind, name }] */
export function removedBuiltIn(settings, hiddenIds) {
  const s = builtInFromTenantDoc({ [BUILT_IN_FIELD]: settings });
  const hidden = new Set(hiddenBuiltInOf({ [HIDDEN_FIELD]: hiddenIds }));
  const liveF = s.folders.filter((f) => !f.retired);
  const topHiddenFolder = (f) => hidden.has(f.id) && !(f.parentId && liveF.some((p) => p.id === f.parentId) && hidden.has(f.parentId));
  return [
    ...liveF.filter(topHiddenFolder).map((f) => ({ id: f.id, kind: "folder", name: f.name })),
    ...s.items.filter((i) => !i.retired && hidden.has(i.id) && !(i.folderId && hidden.has(i.folderId))).map((i) => ({ id: i.id, kind: "bookmark", name: i.name })),
  ];
}

/** Save the whole built-in settings on the tenant document (additive field). `updateDocument` is envelope.js's. */
export async function saveBuiltInSettings(db, tenantId, settings, updateDocument) {
  const clean = builtInFromTenantDoc({ [BUILT_IN_FIELD]: settings });
  await updateDocument(db, "tenants", tenantId, { [BUILT_IN_FIELD]: clean });
  return clean;
}
