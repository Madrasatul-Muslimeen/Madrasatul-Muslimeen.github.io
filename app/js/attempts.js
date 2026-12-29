// PCF MSA J196 stage 2 -- counting attempts at an Approach, each with its date. Pure: no Firebase, no DOM.
//
// Stored in the person's own records chunk (the document that already holds the claim), as
// `attempts.<unitKey>::<trackableId>` = [{ at, how, by }]. Nothing is ever removed (I4): a count only grows.
// `how` is the act: a stage pressed ("learning" … "mastered") or "again" (+1 I did it again).

/** The same act within this time counts once (the Owner's order: "the same act within 10 minutes counts once"). */
export const SAME_ACT_MS = 10 * 60 * 1000;

/** Is this act a new attempt? False when the same `how` was already recorded less than 10 minutes ago. */
export function countsAsNew(list, how, nowMs = Date.now()) {
  return !(Array.isArray(list) ? list : []).some((a) => a?.how === how && nowMs - Date.parse(a.at) < SAME_ACT_MS);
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

// PCF MSA J198 -- the Approach Card's difficulty, kept per Approach and unit in the same records chunk, as
// `difficulty.<unitKey>::<trackableId>` = [{ at, level, by }]: nothing is removed (I4), the latest entry is the value,
// and a `level` of null takes the mark off. `level` is one of ayah-keys.js's eight permanent level ids.

/** The level id last marked for one Approach on one unit, or null. */
export function difficultyOf(chunk, unitKey, trackableId) {
  const list = chunk?.difficulty?.[`${unitKey}::${trackableId}`];
  if (!Array.isArray(list) || !list.length) return null;
  return list.reduce((last, a) => (!last || a.at >= last.at ? a : last), null)?.level ?? null;
}

/** The dates of one Approach's attempts on one unit, oldest first. */
export function attemptDates(chunk, unitKey, trackableId) {
  const list = chunk?.attempts?.[`${unitKey}::${trackableId}`];
  return Array.isArray(list) ? list.map((a) => a.at).filter(Boolean).sort() : [];
}

/** Carries a just-saved difficulty mark into an in-memory chunk. */
export function addDifficulty(chunk, entryKey, mark) {
  if (!chunk || !mark) return;
  chunk.difficulty = chunk.difficulty ?? {};
  const list = chunk.difficulty[entryKey] ?? [];
  if (list.some((x) => x.at === mark.at && x.level === mark.level)) return;
  chunk.difficulty[entryKey] = [...list, mark];
}

// PCF MSA J198 -- the Hifz tool's "Revise again" date, kept per Approach and unit in the same records chunk, as
// `revise.<unitKey>::<trackableId>` = [{ at, on, by }]: nothing is removed (I4), the latest entry is the value, `on: null` clears it.

/** The date ("YYYY-MM-DD") last chosen for one Approach on one unit, or null. */
export function reviseOf(chunk, unitKey, trackableId) {
  const list = chunk?.revise?.[`${unitKey}::${trackableId}`];
  if (!Array.isArray(list) || !list.length) return null;
  return list.reduce((last, a) => (!last || a.at >= last.at ? a : last), null)?.on ?? null;
}

/** Carries a just-saved revise date into an in-memory chunk. */
export function addRevise(chunk, entryKey, mark) {
  if (!chunk || !mark) return;
  chunk.revise = chunk.revise ?? {};
  const list = chunk.revise[entryKey] ?? [];
  if (list.some((x) => x.at === mark.at && x.on === mark.on)) return;
  chunk.revise[entryKey] = [...list, mark];
}

/** The local calendar day `days` days after `from` (a Date), as "YYYY-MM-DD"; `months` adds whole months instead. */
export function dayAfter(from, { days = 0, months = 0 } = {}) {
  const y = from.getFullYear(), m = from.getMonth() + months;
  let d = from.getDate();
  if (months) d = Math.min(d, new Date(y, m + 1, 0).getDate()); // 31 Jan + 1 month is the last day of February
  const at = new Date(y, m, d + days);
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`;
}

// PCF MSA J196 (4) -- the weekly and monthly report (the Owner's approved demo: Day or Week | Approaches | Words | Total).
// Pure: the caller hands in each records chunk's `attempts` map.

const QURAN_APPROACH_UNITS = new Set(["ayah", "range", "surah", "ruku", "page", "juz", "hizb", "rub", "manzil", "opening"]);

/** "word" (a Qur'an word), "approach" (a Qur'an unit), or null (another subject: not part of this report). */
function reportKindOf(entryKey) {
  const type = String(entryKey).split(":")[0];
  if (type === "qword") return "word";
  return QURAN_APPROACH_UNITS.has(type) ? "approach" : null;
}

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/**
 * The attempts of this week (seven days, starting on `weekStartsOn`, 0 = Sunday) or this month (1–7, 8–14, 15–21, 22–end),
 * by the reader's own calendar day. `chunks`: [{ attempts: { "<unitKey>::<trackableId>": [{ at }] } }].
 * Returns { rows: [{ from: Date, to: Date, approaches, words }], approaches, words }.
 */
export function attemptReport(chunks, { period = "week", now = new Date(), weekStartsOn = 6 } = {}) {
  const today = startOfDay(now);
  const rows = [];
  if (period === "month") {
    const last = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    for (let day = 1; day <= last; day += 7) {
      const end = day + 7 > last || (day === 22) ? last : day + 6;
      rows.push({ from: new Date(today.getFullYear(), today.getMonth(), day), to: new Date(today.getFullYear(), today.getMonth(), end), approaches: 0, words: 0 });
      if (end === last) break;
    }
  } else {
    const first = addDays(today, -((today.getDay() - weekStartsOn + 7) % 7));
    for (let i = 0; i < 7; i++) rows.push({ from: addDays(first, i), to: addDays(first, i), approaches: 0, words: 0 });
  }
  for (const chunk of chunks ?? []) {
    for (const [entryKey, list] of Object.entries(chunk?.attempts ?? {})) {
      const kind = reportKindOf(entryKey);
      if (!kind || !Array.isArray(list)) continue;
      for (const a of list) {
        const when = new Date(a?.at);
        if (Number.isNaN(when.getTime())) continue;
        const day = startOfDay(when).getTime();
        const row = rows.find((r) => day >= r.from.getTime() && day <= r.to.getTime());
        if (row) row[kind === "word" ? "words" : "approaches"] += 1;
      }
    }
  }
  return { rows, approaches: rows.reduce((n, r) => n + r.approaches, 0), words: rows.reduce((n, r) => n + r.words, 0) };
}
