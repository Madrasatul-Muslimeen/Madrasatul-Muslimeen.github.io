// PCF MSA J196 stage 2 -- counting attempts at an Approach, each with its date. Pure: no Firebase, no DOM.
//
// Stored in the person's own records chunk (the document that already holds the claim), as
// `attempts.<unitKey>::<trackableId>` = [{ at, how, by }]. Nothing is ever removed (I4): a count only grows.
// `how` is the act: a stage pressed ("learning" … "mastered") or "again" (+1 I did it again).

/** The same act within this time counts once (the Owner's order: "the same act within 10 minutes counts once"). */
export const SAME_ACT_MS = 10 * 60 * 1000;

/** Acts counted once per calendar day (the device's day), not once per 10 minutes: an āyah listened to the end. */
const ONCE_A_DAY = new Set(["listened"]);
const dayOf = (ms) => new Date(ms).toDateString();

/** Is this act a new attempt? False when the same `how` was already recorded less than 10 minutes ago (or today). */
export function countsAsNew(list, how, nowMs = Date.now()) {
  return !(Array.isArray(list) ? list : []).some((a) => a?.how === how
    && (ONCE_A_DAY.has(how) ? dayOf(Date.parse(a.at)) === dayOf(nowMs) : nowMs - Date.parse(a.at) < SAME_ACT_MS));
}

/** { attempts: how many, lastAt: the latest ISO date or null } for one Approach on one unit. */
export function attemptSummary(chunk, unitKey, trackableId) {
  const list = chunk?.attempts?.[`${unitKey}::${trackableId}`];
  if (!Array.isArray(list) || !list.length) return { attempts: 0, lastAt: null };
  return { attempts: list.length, lastAt: list.reduce((m, a) => (a?.at > m ? a.at : m), "") || null };
}

/** Carries a just-saved attempt into an in-memory chunk, so the card shows it without reading again. */
export function addAttempt(chunk, entryKey, attempt) {
  if (!chunk || !attempt) return;
  chunk.attempts = chunk.attempts ?? {};
  const list = chunk.attempts[entryKey] ?? [];
  if (list.some((x) => x.at === attempt.at && x.how === attempt.how)) return; // a re-read chunk may already carry it
  chunk.attempts[entryKey] = [...list, attempt];
}
