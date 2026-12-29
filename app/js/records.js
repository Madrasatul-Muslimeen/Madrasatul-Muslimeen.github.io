// F-035..F-041 — Records: chunking, claim, confirm, return, bulk confirm
// (Phase 3, Tracking core)
//
// records/{tenantId}__{personId}__{chunkKey}
//   entries{ "<unitKey>::<trackableId>": {
//     unitType, subjectId, trackableId, claimedStatus, claimedByPersonId,
//     confirmedStatus, confirmState pending|confirmed|returned,
//     confirmedByPersonId, confirmedAt, returnNote, domainIds[], notes,
//     updatedAt } }
//
// I6: confirmation state is frozen when marked, never recalculated -- a
// later claim never rewrites confirmedStatus/confirmedAt/confirmedByPersonId
// on its own; only confirmEntry() ever touches those four fields. A fresh
// claim after a confirmation only resets confirmState back to "pending" so
// the NEW claimedStatus gets its own review -- the frozen confirmedStatus
// value is left exactly as it was until the next real confirm.
//
// I3: viaProgramId/viaSessionId live on activity, never here -- nothing in
// this file writes them. Programs (Phase 7) and sessions (Phase 14) don't
// exist yet; activity.js passes null for both until they do.

import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  arrayUnion,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { TENANT } from "./collections.js";
import { createDocument, updateDocument } from "./envelope.js";
import { countsAsNew } from "./attempts.js";
import { parseUnitKey, isValidStatus } from "./unit-keys.js";
import { t } from "./i18n.js";
import { listEnrollmentsForOffer } from "./course-offers.js";

// ---------------------------------------------------------------------------
// Chunking -- "one doc per surah or subject" (Architecture, Layer 2).
//
// Unit types that carry a surah number as their own first field (ayah,
// range, surah, ruku) chunk together per surah -- a natural, bounded-size
// grouping matching how a student actually works through the Quran.
// Everything else (juz/hizb/rub/manzil/page -- Quran-wide divisions with no
// single surah -- plus hadith/topic/name, which aren't Quran at all) chunks
// per subject instead. This exact split isn't spelled out further in the
// Architecture doc beyond "one doc per surah/subject"; flagged in
// PHASE-3-STATUS.md for the owner to correct if a different grouping was
// intended -- re-chunking later is a data migration, not an architecture
// change (I5 only pins the unit key itself, never the chunk it lands in).
// ---------------------------------------------------------------------------

const SURAH_CHUNKED_TYPES = new Set(["ayah", "range", "surah", "ruku"]);

export function chunkKeyFor(unitKey, subjectId) {
  const { unitType, parts } = parseUnitKey(unitKey);
  if (SURAH_CHUNKED_TYPES.has(unitType)) {
    const surahNum = Number(parts[0]);
    if (Number.isFinite(surahNum)) return `surah_${surahNum}`;
  }
  // PCF J26: Aʿūdhu billāh (`opening:taawwudh`) is kept with Al-Fātiḥah's records, which the page already loads (no new read, I9).
  if (unitType === "opening") return "surah_1";
  // PCF MSA J196 stage 2b: a word's attempts are kept with its sūrah's records (already loaded with the sūrah, and never
  // the one whole-subject document, which every word of the Qur'an would outgrow). No word claims exist elsewhere.
  if (unitType === "qword" && Number.isFinite(Number(parts[0]))) return `surah_${Number(parts[0])}`;
  // Decision 92: a dua's words get one chunk per dua (a few hundred entries at most), never the whole subject's chunk,
  // which 18,040 words would outgrow.
  if (unitType === "duaword") {
    const duaNum = Number(parts[0]);
    if (Number.isInteger(duaNum) && duaNum > 0) return `duawords_${duaNum}`;
  }
  return `subject_${subjectId}`;
}

function recordsDocId(tenantId, personId, chunkKey) {
  return `${tenantId}__${personId}__${chunkKey}`;
}

export async function getRecordsChunk(db, tenantId, personId, chunkKey) {
  const snap = await getDoc(doc(db, TENANT.RECORDS, recordsDocId(tenantId, personId, chunkKey)));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

/**
 * Issue #606 (Owner decisions 76-77) -- Al-Fātiḥah's displayed Ayah 7 has its
 * own record key, `ayah:1:8`. A person who only has the OLD shared `ayah:1:7`
 * marks keeps them on BOTH displayed 6 and 7: on the first claim on either
 * half, if no `ayah:1:8::*` entry exists yet, every `ayah:1:7::*` entry is
 * COPIED to `ayah:1:8::*` with `copiedFrom: "ayah:1:7"`. Additive only (I4):
 * nothing is moved or deleted, and nothing is ever written on load. Returns
 * the keys written ([] when no copy was needed).
 */
export async function copyFatihaSeventhRecords(db, { tenantId, personId }) {
  const docId = recordsDocId(tenantId, personId, "surah_1");
  const snap = await getDoc(doc(db, TENANT.RECORDS, docId));
  if (!snap.exists()) return [];
  const entries = snap.data().entries ?? {};
  const keys = Object.keys(entries);
  if (keys.some((k) => k.startsWith("ayah:1:8::"))) return [];
  const old = keys.filter((k) => k.startsWith("ayah:1:7::"));
  if (!old.length) return [];
  const patch = { tenantId, personId };
  const written = [];
  for (const k of old) {
    const newKey = `ayah:1:8::${k.slice("ayah:1:7::".length)}`;
    patch[`entries.${newKey}`] = { ...entries[k], copiedFrom: "ayah:1:7" };
    written.push(newKey);
  }
  await updateDocument(db, TENANT.RECORDS, docId, patch);
  return written;
}

// ---------------------------------------------------------------------------
// Who confirms -- computed, never configured (Architecture s6).
//   "Does this person have a teacher, guardian or prime? YES -> wait for
//   confirmation. NO -> counts straight away." A teacher's/guardian's own
//   study is self-confirmed -- nobody stands over them in this tenant.
//   Confirmation can be switched on/off per subject (subjectOverride,
//   subjects.confirmationRequired -- true/false forces it, null/undefined
//   defers to the computed rule below).
//
// Deliberately built on deterministic get()s, never a `where(...)` query
// against memberships/tenantPeople: a Firestore security rule can only
// allow a LIST (query) request if it can prove, from the query's own
// filters alone, that every possible result satisfies the rule -- the same
// limitation D9 already worked around for tenantMemberUids. memberships/
// tenantPeople weren't built with that list-safety in mind (only
// tenantMemberUids was), so this reads each known, addressable document
// directly instead.
// ---------------------------------------------------------------------------

const MEMBERSHIP_ROLES = ["owner", "prime", "teacher", "guardian", "student", "self"];

/** Every role this person holds in this tenant, via one get() per possible role (deterministic ids, no query). */
async function getPersonRoles(db, tenantId, personId) {
  const snaps = await Promise.all(
    MEMBERSHIP_ROLES.map((role) => getDoc(doc(db, TENANT.MEMBERSHIPS, `${tenantId}__${personId}__${role}`)))
  );
  return MEMBERSHIP_ROLES.filter((_, i) => snaps[i].exists());
}

/**
 * tenantPeople.managedByPersonId is the actually-populated signal for "this
 * person is a managed child with a guardian" -- memberships.guardianOf[]
 * exists in the schema but nothing in the codebase writes to it yet, so
 * checking it here would silently never fire. One get(), same collection/
 * rule already exercised successfully elsewhere (own record, rosters).
 */
async function personIsManaged(db, personId) {
  const snap = await getDoc(doc(db, TENANT.TENANT_PEOPLE, personId));
  return !!snap.data()?.managedByPersonId;
}

/** subjects/{tenantId}__{subjectId}.confirmationRequired -- true/false override, null/missing = defer to the computed rule. */
export async function getSubjectConfirmationOverride(db, tenantId, subjectId) {
  const snap = await getDoc(doc(db, TENANT.SUBJECTS, `${tenantId}__${subjectId}`));
  if (!snap.exists()) return null;
  const v = snap.data().confirmationRequired;
  return v === true || v === false ? v : null;
}

/**
 * true = this person's marks on this subject wait for confirmation.
 * false = they count straight away (self-confirmed).
 */
export async function computeConfirmationRequired(db, tenantId, personId, subjectOverride) {
  if (subjectOverride === true) return true;
  if (subjectOverride === false) return false;

  const roles = await getPersonRoles(db, tenantId, personId);
  // Owner/prime administer the tenant; nothing stands over them here.
  if (roles.includes("owner") || roles.includes("prime")) return false;
  // "A teacher's own study is self-confirmed" -- a guardian studying (not as
  // someone else's declared student) stands at the same level.
  if (roles.includes("teacher") || roles.includes("guardian")) return false;

  if (await personIsManaged(db, personId)) return true;
  if (roles.includes("student")) return true;

  // 'self' role (or no role rows at all) with no guardian on file.
  return false;
}

// ---------------------------------------------------------------------------
// Claim / confirm / return.
// ---------------------------------------------------------------------------

/**
 * Records (or updates) a claimed status. Computes whether it needs
 * confirmation and sets confirmState accordingly. If self-confirmed, the
 * claim IS the confirmation -- confirmedStatus/confirmedAt/confirmedByPersonId
 * are stamped immediately. If confirmation is needed, those three fields are
 * left exactly as they were (I6 -- frozen until a real confirmEntry() call);
 * only confirmState resets to "pending" so the new claim gets reviewed.
 */
export async function claimStatus(db, {
  tenantId, personId, subjectId, unitKey, trackableId,
  statusId, notes, domainIds, claimedByPersonId, claimedByUid,
  countAttempt = false, // PCF MSA J196: a stage pressed on the Āyah, Page or Unit card is an attempt too
}) {
  if (!isValidStatus(statusId)) {
    throw new Error(`claimStatus: "${statusId}" is not one of the six recognised statuses.`);
  }

  const chunkKey = chunkKeyFor(unitKey, subjectId);
  const docId = recordsDocId(tenantId, personId, chunkKey);
  const entryKey = `${unitKey}::${trackableId}`;
  const { unitType } = parseUnitKey(unitKey);

  const subjectOverride = await getSubjectConfirmationOverride(db, tenantId, subjectId);
  const needsConfirmation = await computeConfirmationRequired(db, tenantId, personId, subjectOverride);

  const existingSnap = await getDoc(doc(db, TENANT.RECORDS, docId));
  const prevEntry = existingSnap.exists() ? (existingSnap.data().entries?.[entryKey] ?? {}) : {};
  const nowIso = new Date().toISOString();

  const entry = {
    unitType,
    subjectId,
    trackableId,
    claimedStatus: statusId,
    claimedByPersonId,
    confirmedStatus: needsConfirmation ? (prevEntry.confirmedStatus ?? null) : statusId,
    confirmState: needsConfirmation ? "pending" : "confirmed",
    confirmedByPersonId: needsConfirmation ? (prevEntry.confirmedByPersonId ?? null) : claimedByPersonId,
    confirmedAt: needsConfirmation ? (prevEntry.confirmedAt ?? null) : nowIso,
    returnNote: needsConfirmation ? (prevEntry.returnNote ?? null) : null,
    domainIds: domainIds ?? [],
    notes: notes ?? "",
    updatedAt: nowIso,
  };

  // Clearing a status is not an attempt; the same stage pressed again within 10 minutes counts once.
  const attempt = countAttempt && !["not_started", "not_applicable"].includes(statusId)
    && countsAsNew(existingSnap.data?.()?.attempts?.[entryKey], statusId)
    ? { at: nowIso, how: statusId, by: claimedByPersonId ?? null } : null;

  if (existingSnap.exists()) {
    // Dot-path update: touches only this one entry, never the rest of the map.
    await updateDocument(db, TENANT.RECORDS, docId, { [`entries.${entryKey}`]: entry, ...(attempt ? { [`attempts.${entryKey}`]: arrayUnion(attempt) } : {}), tenantId, personId });
  } else {
    await createDocument(db, TENANT.RECORDS, docId, { tenantId, personId, entries: { [entryKey]: entry }, ...(attempt ? { attempts: { [entryKey]: [attempt] } } : {}) }, claimedByUid);
  }

  return { chunkKey, entryKey, needsConfirmation, attempt };
}

/**
 * PCF MSA J196 -- one attempt at an Approach with no change of status ("+1 I did it again"). `how` names the act. Append-only:
 * the list only grows (I4). Resolves { entryKey, attempt: null } when the same act was already counted in the last 10 minutes.
 */
export async function recordAttempt(db, { tenantId, personId, subjectId, unitKey, trackableId, how, byPersonId, uid }) {
  const docId = recordsDocId(tenantId, personId, chunkKeyFor(unitKey, subjectId));
  const entryKey = `${unitKey}::${trackableId}`;
  const snap = await getDoc(doc(db, TENANT.RECORDS, docId));
  const nowIso = new Date().toISOString();
  if (snap.exists() && !countsAsNew(snap.data().attempts?.[entryKey], how)) return { entryKey, attempt: null };
  const attempt = { at: nowIso, how, by: byPersonId ?? null };
  if (snap.exists()) await updateDocument(db, TENANT.RECORDS, docId, { [`attempts.${entryKey}`]: arrayUnion(attempt), tenantId, personId });
  else await createDocument(db, TENANT.RECORDS, docId, { tenantId, personId, attempts: { [entryKey]: [attempt] } }, uid);
  return { entryKey, attempt };
}

/**
 * PCF MSA J198 -- the Approach Card's "How hard is it for you?": one difficulty mark for one Approach on one unit, or `level: null`
 * to take it off. Append-only (I4): the latest entry is the value. It never changes a status and is not an attempt.
 */
export async function setDifficulty(db, { tenantId, personId, subjectId, unitKey, trackableId, level, byPersonId, uid }) {
  const docId = recordsDocId(tenantId, personId, chunkKeyFor(unitKey, subjectId));
  const entryKey = `${unitKey}::${trackableId}`;
  const mark = { at: new Date().toISOString(), level: level ?? null, by: byPersonId ?? null };
  const snap = await getDoc(doc(db, TENANT.RECORDS, docId));
  if (snap.exists()) await updateDocument(db, TENANT.RECORDS, docId, { [`difficulty.${entryKey}`]: arrayUnion(mark), tenantId, personId });
  else await createDocument(db, TENANT.RECORDS, docId, { tenantId, personId, difficulty: { [entryKey]: [mark] } }, uid);
  return { entryKey, mark };
}

/**
 * PCF MSA J198 -- the Hifz tool's "Revise again": the date the learner chose for one Approach on one unit (`on` is "YYYY-MM-DD"), or
 * `on: null` to take it off. A note to oneself, shown with the claim; nothing reminds. Append-only (I4): the latest entry is the value.
 * It never changes a status and is not an attempt.
 */
export async function setReviseDate(db, { tenantId, personId, subjectId, unitKey, trackableId, on, byPersonId, uid }) {
  if (on != null && !/^\d{4}-\d{2}-\d{2}$/.test(on)) throw new Error(`setReviseDate: "${on}" is not a YYYY-MM-DD date.`);
  const docId = recordsDocId(tenantId, personId, chunkKeyFor(unitKey, subjectId));
  const entryKey = `${unitKey}::${trackableId}`;
  const mark = { at: new Date().toISOString(), on: on ?? null, by: byPersonId ?? null };
  const snap = await getDoc(doc(db, TENANT.RECORDS, docId));
  if (snap.exists()) await updateDocument(db, TENANT.RECORDS, docId, { [`revise.${entryKey}`]: arrayUnion(mark), tenantId, personId });
  else await createDocument(db, TENANT.RECORDS, docId, { tenantId, personId, revise: { [entryKey]: [mark] } }, uid);
  return { entryKey, mark };
}

/** Explicit confirm by a teacher/guardian/prime/owner (or self). Freezes confirmedStatus at whatever claimedStatus is right now (I6). */
export async function confirmEntry(db, { tenantId, personId, chunkKey, entryKey, confirmedByPersonId }) {
  const docId = recordsDocId(tenantId, personId, chunkKey);
  const snap = await getDoc(doc(db, TENANT.RECORDS, docId));
  if (!snap.exists()) throw new Error(`confirmEntry: no records chunk at ${docId}.`);
  const entry = snap.data().entries?.[entryKey];
  if (!entry) throw new Error(`confirmEntry: no entry "${entryKey}" in ${docId}.`);

  const nowIso = new Date().toISOString();
  await updateDocument(db, TENANT.RECORDS, docId, {
    [`entries.${entryKey}.confirmedStatus`]: entry.claimedStatus,
    [`entries.${entryKey}.confirmState`]: "confirmed",
    [`entries.${entryKey}.confirmedByPersonId`]: confirmedByPersonId,
    [`entries.${entryKey}.confirmedAt`]: nowIso,
    [`entries.${entryKey}.returnNote`]: null,
  });
}

/** "This doesn't look right, please redo." confirmedStatus/confirmedAt stay frozen (I6) -- only confirmState and returnNote change. */
export async function returnEntry(db, { tenantId, personId, chunkKey, entryKey, note }) {
  const docId = recordsDocId(tenantId, personId, chunkKey);
  const snap = await getDoc(doc(db, TENANT.RECORDS, docId));
  if (!snap.exists()) throw new Error(`returnEntry: no records chunk at ${docId}.`);
  if (!snap.data().entries?.[entryKey]) throw new Error(`returnEntry: no entry "${entryKey}" in ${docId}.`);

  await updateDocument(db, TENANT.RECORDS, docId, {
    [`entries.${entryKey}.confirmState`]: "returned",
    [`entries.${entryKey}.returnNote`]: note ?? "Please redo and resubmit.",
  });
}

// ---------------------------------------------------------------------------
// Bulk confirm -- "a surah, a week, a class -- required from the first
// version" (Architecture s6). Class-scope needs classes/enrolments, which
// don't exist until Phase 10; the other two are built here.
// ---------------------------------------------------------------------------

/** Confirms a specific set of entryKeys within one chunk, in one commit. Entries not currently "pending" are left untouched. */
async function bulkConfirmEntries(db, { tenantId, personId, chunkKey, entryKeys, confirmedByPersonId }) {
  const docId = recordsDocId(tenantId, personId, chunkKey);
  const snap = await getDoc(doc(db, TENANT.RECORDS, docId));
  if (!snap.exists()) return { confirmedCount: 0 };
  const entries = snap.data().entries ?? {};
  const nowIso = new Date().toISOString();

  const patch = {};
  let confirmedCount = 0;
  for (const entryKey of entryKeys) {
    const entry = entries[entryKey];
    if (!entry || entry.confirmState !== "pending") continue;
    patch[`entries.${entryKey}.confirmedStatus`] = entry.claimedStatus;
    patch[`entries.${entryKey}.confirmState`] = "confirmed";
    patch[`entries.${entryKey}.confirmedByPersonId`] = confirmedByPersonId;
    patch[`entries.${entryKey}.confirmedAt`] = nowIso;
    patch[`entries.${entryKey}.returnNote`] = null;
    confirmedCount++;
  }
  if (confirmedCount > 0) await updateDocument(db, TENANT.RECORDS, docId, patch);
  return { confirmedCount };
}

/** Bulk confirm -- a surah (or subject) scope: every pending entry in one records chunk. */
export async function bulkConfirmChunk(db, { tenantId, personId, chunkKey, confirmedByPersonId }) {
  const chunk = await getRecordsChunk(db, tenantId, personId, chunkKey);
  if (!chunk) return { confirmedCount: 0 };
  const pendingKeys = Object.keys(chunk.entries ?? {}).filter((k) => chunk.entries[k].confirmState === "pending");
  return bulkConfirmEntries(db, { tenantId, personId, chunkKey, entryKeys: pendingKeys, confirmedByPersonId });
}

/**
 * Bulk confirm -- a week scope: every pending entry touched by activity in
 * that person's activity/{tenantId}__{personId}__{weekKey} doc, across
 * however many records chunks those entries actually live in.
 */
export async function bulkConfirmWeek(db, { tenantId, personId, weekKey, confirmedByPersonId }) {
  const activitySnap = await getDoc(doc(db, TENANT.ACTIVITY, `${tenantId}__${personId}__${weekKey}`));
  if (!activitySnap.exists()) return { confirmedCount: 0 };

  const byChunk = new Map(); // chunkKey -> Set(entryKey)
  for (const e of activitySnap.data().entries ?? []) {
    const chunkKey = chunkKeyFor(e.unitKey, e.subjectId);
    const entryKey = `${e.unitKey}::${e.trackableId}`;
    if (!byChunk.has(chunkKey)) byChunk.set(chunkKey, new Set());
    byChunk.get(chunkKey).add(entryKey);
  }

  let confirmedCount = 0;
  for (const [chunkKey, entryKeySet] of byChunk) {
    const result = await bulkConfirmEntries(db, {
      tenantId, personId, chunkKey, entryKeys: [...entryKeySet], confirmedByPersonId,
    });
    confirmedCount += result.confirmedCount;
  }
  return { confirmedCount };
}

/** Every pending entry for one person, confirmed in one pass regardless of which chunk it lives in -- the building block class-wide bulk confirm below loops per student. */
export async function bulkConfirmAllPendingForPerson(db, { tenantId, personId, confirmedByPersonId }) {
  const pending = await listPendingForPerson(db, tenantId, personId);
  const byChunk = new Map(); // chunkKey -> entryKey[]
  for (const e of pending) {
    if (!byChunk.has(e.chunkKey)) byChunk.set(e.chunkKey, []);
    byChunk.get(e.chunkKey).push(e.entryKey);
  }
  let confirmedCount = 0;
  for (const [chunkKey, entryKeys] of byChunk) {
    const result = await bulkConfirmEntries(db, { tenantId, personId, chunkKey, entryKeys, confirmedByPersonId });
    confirmedCount += result.confirmedCount;
  }
  return { confirmedCount };
}

/**
 * Bulk confirm -- a CLASS scope (Phase 10): every pending entry for every
 * actively-enrolled student in one class, in one pass. This is the third
 * bulk-confirm scope the Architecture doc names ("a surah, a week, a
 * class -- required from the first version") that couldn't be built until
 * classes/enrolments existed (see this file's own bulkConfirmChunk/
 * bulkConfirmWeek comment above). Teachers/students who ended their
 * enrolment aren't included -- an ended enrolment isn't a live roster
 * member any more.
 */
export async function bulkConfirmClass(db, { tenantId, classId, confirmedByPersonId }) {
  const roster = await listEnrollmentsForOffer(db, tenantId, classId); // generic by contextId
  const students = roster.filter((e) => e.status === "active" && e.roleInClass === "student");
  const perStudent = [];
  let totalConfirmed = 0;
  for (const s of students) {
    const result = await bulkConfirmAllPendingForPerson(db, { tenantId, personId: s.personId, confirmedByPersonId });
    perStudent.push({ personId: s.personId, confirmedCount: result.confirmedCount });
    totalConfirmed += result.confirmedCount;
  }
  return { totalConfirmed, perStudent };
}

// ---------------------------------------------------------------------------
// Pending review -- for a teacher/guardian/prime looking across a person's
// whole record. Scans every chunk for the person (load-speed note: fine for
// this phase's review screen; not a startup-path read, and a person's total
// chunk count is bounded by "surahs they've touched" + "subjects they've
// touched", not by raw entry count).
// ---------------------------------------------------------------------------

/**
 * Every records entry for a person, across however many chunks they touch --
 * one query (list-safety: tenantId+personId are both fixed by the query's
 * own filters, the exact fields canRecordFor's rule checks -- same proof
 * D9/PHASE-3-STATUS.md already established for memberships/records list
 * reads), never a per-surah loop. Read-only, on-demand only (Explore's own
 * per-surah chunk reads are a separate, existing path -- this is for
 * "everything this person has, regardless of which chunk it landed in":
 * Phase 8's Monitor report and this function's own listPendingForPerson
 * below.
 */
export async function listAllRecordsForPerson(db, tenantId, personId) {
  const q = query(
    collection(db, TENANT.RECORDS),
    where("tenantId", "==", tenantId),
    where("personId", "==", personId)
  );
  const snap = await getDocs(q);
  const out = [];
  for (const d of snap.docs) {
    const chunkKey = d.id.replace(`${tenantId}__${personId}__`, "");
    const entries = d.data().entries ?? {};
    for (const [entryKey, entry] of Object.entries(entries)) {
      out.push({ chunkKey, entryKey, ...entry });
    }
  }
  return out;
}

/**
 * PCF MSA J196 (4) -- each records chunk's `attempts` for one person, for the weekly and monthly report. The same
 * tenantId + personId query as listAllRecordsForPerson (equality only: no index), read-only, and called only when the report
 * is opened.
 */
export async function listAttemptChunksForPerson(db, tenantId, personId) {
  const q = query(
    collection(db, TENANT.RECORDS),
    where("tenantId", "==", tenantId),
    where("personId", "==", personId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ attempts: d.data().attempts ?? {} }));
}

export async function listPendingForPerson(db, tenantId, personId) {
  const all = await listAllRecordsForPerson(db, tenantId, personId);
  return all.filter((e) => e.confirmState === "pending");
}

// ---------------------------------------------------------------------------
// Reading a confirmation state out loud (full app translation, phase 4).
//
// The three states are stored as bare identifiers -- pending / confirmed /
// returned -- and Records printed them straight into its State column, so a
// Bangla-only reader saw three English words in an otherwise Bangla table.
// Same split as STATUSES in unit-keys.js: the identifier stays the stored,
// canonical value (I6 freezes it), and this is the one place it becomes text
// a person reads. Translated at call time, so a mid-session language change
// is picked up.
// ---------------------------------------------------------------------------

// Moved to js/labels.js in phase 6 and RE-EXPORTED here, not copied: this
// module owns writing a confirmState, but asma-renderer.js has to print
// one and is a pure renderer (I2) that must never import Firebase, which
// this file does. Same shape as course-offers.js's role-label re-exports.
export { confirmStateLabel } from "./labels.js";
