// F-042 -- PCF MSA J196: counting what a person listens to (the Architect's approved shape, 28 Dec 2026).
//
// A listen counts ONCE per āyah per day, when that āyah's recitation plays to its end (any reciter, Arabic or meaning).
//   records/{tenant}__{person}__surah_{n}.listens["ayah:s:a"] = { n: days listened, last: "YYYY-MM-DD" }  -- one running total per āyah (at most one per āyah of the sūrah)
//   activity/{tenant}__{person}__{week}.listenDays["YYYY-MM-DD"] = ["ayah:s:a", ...]                        -- the day's āyāt, which also stops a second count that day
// entries[] in both documents is left as it is (I4: nothing is rewritten or removed). No Rules change: records and activity allow updates of any field.
// The day is the UTC date, as every activity entry uses (activity.js).

import { doc, getDoc, arrayUnion } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { TENANT } from "./collections.js";
import { createDocument, updateDocument } from "./envelope.js";
import { weekKeyFor } from "./activity.js";

export const FLUSH_EVERY = 20;
export const dayOf = (date) => date.toISOString().slice(0, 10);

/** Writes the āyāt of one sūrah heard on one day. Already-counted āyāt are skipped. Activity is written first, so a failure can never count twice. */
export async function recordListens(db, { tenantId, personId, surah, ayahKeys, date, weekStartsOn, uid }) {
  const day = dayOf(date);
  const weekKey = weekKeyFor(date, weekStartsOn);
  const activityId = `${tenantId}__${personId}__${weekKey}`;
  const week = await getDoc(doc(db, TENANT.ACTIVITY, activityId));
  const heard = new Set(week.exists() ? week.data().listenDays?.[day] ?? [] : []);
  const fresh = [...new Set(ayahKeys)].filter((k) => !heard.has(k));
  if (!fresh.length) return { fresh, day };
  if (week.exists()) await updateDocument(db, TENANT.ACTIVITY, activityId, { [`listenDays.${day}`]: arrayUnion(...fresh), tenantId, personId, weekKey });
  else await createDocument(db, TENANT.ACTIVITY, activityId, { tenantId, personId, weekKey, entries: [], listenDays: { [day]: fresh } }, uid);

  const recordsId = `${tenantId}__${personId}__surah_${surah}`;
  const chunk = await getDoc(doc(db, TENANT.RECORDS, recordsId));
  const had = chunk.exists() ? chunk.data().listens ?? {} : {};
  const next = Object.fromEntries(fresh.map((k) => [k, { n: (had[k]?.n ?? 0) + 1, last: day }]));
  if (chunk.exists()) await updateDocument(db, TENANT.RECORDS, recordsId, { ...Object.fromEntries(Object.entries(next).map(([k, v]) => [`listens.${k}`, v])), tenantId, personId });
  else await createDocument(db, TENANT.RECORDS, recordsId, { tenantId, personId, entries: {}, listens: next }, uid);
  return { fresh, day, listens: next };
}

/**
 * Gathers finished āyāt and hands them on in batches: every FLUSH_EVERY new ones, and whenever flush() is called (playback stops,
 * the page is hidden). `who()` says whose listen it is now (null = do not count); `write(batch)` stores one person/day/sūrah batch.
 * A failed write is NOT kept for retry: the caller's write reports it to the reader (I15) and the āyah can simply be heard again.
 */
export function createListenTally({ who, write, now = () => new Date(), flushEvery = FLUSH_EVERY }) {
  const pending = new Map(); // "tenant|person|day|surah" -> batch
  const seen = new Set();    // "tenant|person|day|key": already queued or written by this page
  let size = 0;
  function flush() {
    const batches = [...pending.values()];
    pending.clear(); size = 0;
    return Promise.all(batches.map(async (b) => {
      const ok = await write(b);
      if (!ok) for (const k of b.ayahKeys) seen.delete(`${b.tenantId}|${b.personId}|${dayOf(b.date)}|${k}`);
    }));
  }
  function finished(surah, fromAyah, toAyah = fromAyah) {
    const person = who();
    if (!person) return;
    const date = now();
    for (let a = fromAyah; a <= toAyah; a++) {
      const key = `ayah:${surah}:${a}`;
      const mark = `${person.tenantId}|${person.personId}|${dayOf(date)}|${key}`;
      if (seen.has(mark)) continue;
      seen.add(mark);
      const id = `${person.tenantId}|${person.personId}|${dayOf(date)}|${surah}`;
      if (!pending.has(id)) pending.set(id, { ...person, surah, date, ayahKeys: [] });
      pending.get(id).ayahKeys.push(key);
      size++;
    }
    if (size >= flushEvery) flush().catch(() => {});
  }
  return { finished, flush, size: () => size };
}

/** How much of a unit has been listened to: { heard, total, days } for the āyāt `from`..`to` of a sūrah, from its records chunk. */
export function listenSummary(chunk, surah, from, to) {
  let heard = 0, days = 0;
  for (let a = from; a <= to; a++) {
    const n = chunk?.listens?.[`ayah:${surah}:${a}`]?.n ?? 0;
    if (n) { heard++; days += n; }
  }
  return { heard, total: Math.max(0, to - from + 1), days };
}
