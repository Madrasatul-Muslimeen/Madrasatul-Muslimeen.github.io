// PCF MSA J196 stage 2 -- counting attempts: the pure rules.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { countsAsNew, attemptSummary, addAttempt, SAME_ACT_MS } from "../../app/js/attempts.js";

let pass = 0, fail = 0;
const check = (name, fn) => {
  try { const r = fn(); if (r?.then) throw new Error("async check"); pass++; console.log(`  PASS  ${name}`); }
  catch (e) { fail++; console.log(`  FAIL  ${name} ${e.message}`); }
};
const now = Date.parse("2026-12-27T12:00:00Z");
const at = (msAgo) => new Date(now - msAgo).toISOString();

check("an empty or missing list counts", () => { assert.equal(countsAsNew(undefined, "again", now), true); assert.equal(countsAsNew([], "again", now), true); });
check("the same act within 10 minutes does not count", () => assert.equal(countsAsNew([{ at: at(SAME_ACT_MS - 1000), how: "again" }], "again", now), false));
check("the same act after 10 minutes counts", () => assert.equal(countsAsNew([{ at: at(SAME_ACT_MS + 1000), how: "again" }], "again", now), true));
check("a different act within 10 minutes counts", () => assert.equal(countsAsNew([{ at: at(1000), how: "learning" }], "practising", now), true));
check("summary: how many, and the latest date", () => {
  const chunk = { attempts: { "ayah:1:1::a": [{ at: at(5000), how: "again" }, { at: at(90000), how: "learning" }] } };
  assert.deepEqual(attemptSummary(chunk, "ayah:1:1", "a"), { attempts: 2, lastAt: at(5000) });
  assert.deepEqual(attemptSummary(chunk, "ayah:1:2", "a"), { attempts: 0, lastAt: null });
  assert.deepEqual(attemptSummary(null, "ayah:1:1", "a"), { attempts: 0, lastAt: null });
});
check("adding the same attempt twice (a chunk read again) counts it once", () => {
  const chunk = { entries: {} }; const a = { at: at(0), how: "again" };
  addAttempt(chunk, "ayah:1:1::a", a); addAttempt(chunk, "ayah:1:1::a", { ...a });
  assert.equal(chunk.attempts["ayah:1:1::a"].length, 1);
  addAttempt(chunk, "ayah:1:1::a", null);
  assert.equal(chunk.attempts["ayah:1:1::a"].length, 1);
});

const noon = new Date(2026, 11, 27, 12, 0, 0).getTime(); // local time: the rule is the device's calendar day
const local = (msAgo) => new Date(noon - msAgo).toISOString();
check("listened: once a day, however long ago today", () => assert.equal(countsAsNew([{ at: local(3 * 3600e3), how: "listened" }], "listened", noon), false));
check("listened: counts again the next day", () => assert.equal(countsAsNew([{ at: local(13 * 3600e3), how: "listened" }], "listened", noon), true));
check("a word's attempts are kept with its sūrah's records, not the whole-subject document", () => {
  const src = readFileSync(new URL("../../app/js/records.js", import.meta.url), "utf8"); // records.js imports Firebase, so it is read, not imported
  assert.match(src, /unitType === "qword" && Number\.isFinite\(Number\(parts\[0\]\)\)\) return `surah_/);
});

console.log(`\n==== attempts (J196): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
