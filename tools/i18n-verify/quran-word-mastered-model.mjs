// The Owner, 4 Dec 2026: "Mastered" is the highest word stage, after Achieved, stored as the one-letter code `m`.
// Pure checks (run from the repository root). Each "counts as known" place has its own check, and each is mutation-proven by hand
// (see the report): removing the code, or leaving Mastered out of isClaimState(), fails the named checks.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { WBW_WORD_STATES, isClaimState, decodeLearnerEntry, resolveWordProgress, claimLearnerState, decideApproval, buildLaneDocument, decodeSupervisorEntry } from "../../app/js/quran-word-progress.js";
import { resolveLemmaProgress, overlayLemmaKnownness } from "../../app/js/quran-lemma-progress.js";
import { computeArabicCoverage } from "../../app/js/quran-word-coverage.js";
import { quranWordOccurrenceId as id } from "../../app/js/quran-word-identity.js";

let passed = 0, failed = 0;
async function check(label, fn) {
  try { const r = fn(); if (r && typeof r.then === "function") await r; passed++; console.log(`  PASS  ${label}`); }
  catch (e) { failed++; console.log(`  FAIL  ${label}\n        ${e.message}`); }
}
const AT = "2026-12-04T01:00:00.000Z";
const learner = (state) => Object.freeze({ state, at: AT, byPersonId: "p1" });
const view = (state, conf = false, sup) => resolveWordProgress({ learner: learner(state), supervisor: sup, confirmationRequired: conf });

await check("Mastered is the fifth word state, after Achieved", () => {
  assert.deepEqual(WBW_WORD_STATES.slice(-2), ["achieved", "mastered"]);
  assert.ok(!WBW_WORD_STATES.slice(1).includes("not_started"), "Not started stays the first, internal 'nothing marked' state only");
});
await check("the stored code is `m` and the older codes are unchanged", () => {
  const doc = buildLaneDocument({ laneId: "t1__p1__wbw__1_1", lane: "learner", entries: { 1: learner("mastered"), 2: learner("achieved"), 3: learner("learning"), 4: learner("practising") } });
  assert.deepEqual(Object.fromEntries(Object.entries(doc.entries).map(([k, v]) => [k, v.s])), { 1: "m", 2: "a", 3: "l", 4: "p" });
  assert.equal(decodeLearnerEntry({ s: "m", at: AT, by: "p1" }).state, "mastered");
});
await check("clearing writes the existing `n` (not_started); nothing is deleted (I4/D6)", () => {
  const r = claimLearnerState({ currentLearner: learner("mastered"), state: "not_started", actorPersonId: "p1", atIso: AT });
  assert.equal(r.changed, true); assert.equal(r.learner.state, "not_started");
  const doc = buildLaneDocument({ laneId: "t1__p1__wbw__1_1", lane: "learner", entries: { 1: r.learner } });
  assert.equal(doc.entries[1].s, "n");
});

// --- every place that says "known" -----------------------------------------------------------------------------------------
await check("known place 1, word counts: Mastered counts as known exactly where Achieved does", () => {
  assert.equal(view("mastered").countsAsKnown, true);
  assert.equal(view("achieved").countsAsKnown, true);
  assert.equal(view("practising").countsAsKnown, false);
  assert.equal(isClaimState("mastered"), true);
});
await check("known place 2, confirmation: with confirmation required, Mastered waits for a supervisor like Achieved", () => {
  const v = view("mastered", true);
  assert.equal(v.countsAsKnown, false); assert.equal(v.awaitingReview, true);
  const sup = decideApproval({ currentLearner: learner("mastered"), review: "confirmed", byPersonId: "t1", atIso: AT }).supervisor;
  const v2 = view("mastered", true, sup);
  assert.equal(v2.countsAsKnown, true); assert.equal(v2.review, "confirmed");
});
await check("known place 3, a decision for Achieved does not bless a later Mastered claim", () => {
  const sup = decideApproval({ currentLearner: learner("achieved"), review: "confirmed", byPersonId: "t1", atIso: AT }).supervisor;
  const later = { state: "mastered", at: "2026-12-05T01:00:00.000Z", byPersonId: "p1" };
  const v = resolveWordProgress({ learner: later, supervisor: sup, confirmationRequired: true });
  assert.equal(v.countsAsKnown, false);
});
await check("known place 4, the supervisor lane keeps `m` as forState (the approvals path uses the same table)", () => {
  const sup = decideApproval({ currentLearner: learner("mastered"), review: "confirmed", byPersonId: "t1", atIso: AT }).supervisor;
  assert.equal(sup.forState, "mastered");
  const doc = buildLaneDocument({ laneId: "t1__p1__wbw__1_1", lane: "supervisor", entries: { 1: sup } });
  assert.equal(doc.entries[1].s, "m");
  assert.equal(decodeSupervisorEntry(doc.entries[1]).forState, "mastered");
});
await check("known place 5, the per-lemma (Dictionary word) mirror: a Mastered lemma is known", () => {
  assert.equal(resolveLemmaProgress({ learner: learner("mastered"), confirmationRequired: false }).countsAsKnown, true);
  assert.equal(resolveLemmaProgress({ learner: learner("learning"), confirmationRequired: false }).countsAsKnown, false);
});
await check("known place 6, coverage (Monitor's known figure, the Wheel's word share, Learn next, Already-known): Mastered is counted known", () => {
  const a = id(1, 1, 1), b = id(1, 1, 2), c = id(1, 1, 3);
  const views = new Map([[a, view("mastered")], [b, view("achieved")], [c, view("learning")]]);
  const cov = computeArabicCoverage({ scopeOccurrenceIds: [a, b, c], views });
  assert.equal(cov.known, 2); assert.equal(cov.learning, 1);
  const overlay = overlayLemmaKnownness(new Map([[c, view("learning")]]), new Map([[c, resolveLemmaProgress({ learner: learner("mastered") })]]));
  assert.equal(overlay.get(c).countsAsKnown, true);
});

// --- an older build ---------------------------------------------------------------------------------------------------------
await check("an OLDER build (no `m` code) reads a stored `m` as not started, with no crash", async () => {
  const src = readFileSync(new URL("../../app/js/quran-word-progress.js", import.meta.url), "utf8");
  const old = src.replace(', mastered: "m" }', ' }').replace(', m: "mastered" }', ' }');
  assert.notEqual(old, src, "the simulation must really remove the code (positive control)");
  const tmp = new URL("../../app/js/_old-build-word-progress.js", import.meta.url);
  writeFileSync(tmp, old);
  try {
    const m = await import(pathToFileURL(tmp.pathname).href);
    assert.equal(m.decodeLearnerEntry({ s: "a", at: AT, by: "p1" }).state, "achieved", "positive control: the older codes still read");
    assert.equal(m.decodeLearnerEntry({ s: "m", at: AT, by: "p1" }).state, "not_started");
  } finally { unlinkSync(tmp); }
});
await check("no Rules change: the Rules never inspect an entry's code", () => {
  const rules = readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8");
  assert.ok(/quranWordProgress/.test(rules));
  assert.ok(!/\bmastered\b/.test(rules) && !/\['n', *'l'/.test(rules), "the Rules do not enumerate stage codes");
});
console.log(`\n==== Word progress Mastered (the Owner, 4 Dec 2026): ${passed} passed, ${failed} failed ====`);
process.exit(failed ? 1 : 0);
