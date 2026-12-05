// Stumble to Unlock -- the PROPOSED account-save Rules (tests/firestore/stumble-progress-v1.proposed.rules), executed against the
// Firestore emulator. Isolated: never loads firestore.rules as the ruleset, never touches a production project id.
//
// The ruleset under test = the proposal's own match blocks (read from the proposal file, so it cannot drift from a copy)
// + the DEPLOYED helper functions lifted by name out of firestore.rules (so a helper changing there changes what is tested).
// Every denial is paired with an allow that differs in ONE fact, so a rule that refuses everything for the wrong reason cannot pass.
// MUTANT_FILE=<path> runs the same cases against a deliberately broken copy (stumble-progress-v1.mutate.mjs).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { initializeTestEnvironment, assertFails as aF, assertSucceeds as aS } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, collection, query, where } from "firebase/firestore";

// name the failing assertion by its line in this file
const callSite = () => new Error().stack.split("\n").find((l) => l.includes("stumble-progress-v1.rules.test.mjs") && !/at (assertFails|assertSucceeds|callSite)/.test(l))?.trim();
const assertFails = async (p) => { const w = callSite(); try { return await aF(p); } catch (e) { e.message = `EXPECTED DENY but allowed @ ${w}: ${e.message}`; throw e; } };
const assertSucceeds = async (p) => { const w = callSite(); try { return await aS(p); } catch (e) { e.message = `EXPECTED ALLOW but denied @ ${w}: ${e.message}`; throw e; } };

const PROJECT = "demo-mmsa-stumble-progress";
const HOST = "127.0.0.1";
const PORT = 8101;
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
assert.match(PROJECT, /^demo-/);
assert.notEqual(PROJECT, "study-monitoring");

const production = fs.readFileSync(path.join(root, "firestore.rules"), "utf8");
const candidate = process.env.MUTANT_FILE
  ? fs.readFileSync(process.env.MUTANT_FILE, "utf8")
  : fs.readFileSync(path.join(root, "tests/firestore/stumble-progress-v1.proposed.rules"), "utf8");

// Lift one top-level (4-space) helper out of the deployed rules, brace-matched. Throws by name if it is not found.
function lift(sigRe) {
  const m = new RegExp(`^    function ${sigRe}[^\\n]*`, "m").exec(production);
  assert.ok(m, `helper not found in firestore.rules: ${sigRe}`);
  let i = production.indexOf("{", m.index), depth = 0, j = i;
  for (; j < production.length; j++) {
    if (production[j] === "{") depth++;
    else if (production[j] === "}" && --depth === 0) break;
  }
  return production.slice(m.index, j + 1);
}
const HELPERS = [
  "signedIn\\(", "myUid\\(", "tenantMemberRef\\(", "tenantMemberHeld\\(", "tenantMemberDoc\\(", "myRolesIn\\(", "hasRoleIn\\(",
  "myPersonIdIn\\(", "tenantPersonRef\\(", "isPlatformAdmin\\(", "isOwnerIn\\(", "isPrimeIn\\(", "isTeacherIn\\(",
  "isGuardianIn\\(", "canAdminIdentity\\(", "isGuardianOf\\(", "teacherStudentLinkRef\\(", "isCoEnrolledTeacherOf\\(",
  "isSelfPerson\\(", "canRecordFor\\(", "personInTenant\\(tenantId, personId\\)", "d\\(\\) \\{",
].map(lift);
assert.equal(HELPERS.length, 22);
const head = "service cloud.firestore {\n  match /databases/{database}/documents {";
assert.ok(candidate.includes(head), "the proposal no longer opens with the expected service/match header");
const rules = candidate.replace(head, head + "\n" + HELPERS.join("\n") + "\n");
if (process.env.DUMP_RULES) fs.writeFileSync(process.env.DUMP_RULES, rules);
const matchBlocks = [...new Set([...candidate.matchAll(/match \/(\w+)\//g)].map((m) => m[1]))].filter((n) => n !== "databases");
assert.deepEqual(matchBlocks, ["stumbleTerms", "stumblePrompts"], `the proposal must govern exactly the two Stumble collections, saw: ${matchBlocks.join(",")}`);
assert.ok(!/match \/tenantInvites\//.test(candidate), "the proposal must not be a copy of the deployed production rules");

const T = "t1", T2 = "t2";
const ts = new Date("2026-12-05T00:00:00.000Z");
const meta = (uid) => ({ schemaVersion: 1, createdAt: ts, updatedAt: ts, createdBy: uid });
const termsId = (t, p) => `${t}__${p}`;
const promptsId = (t, p, s) => `${t}__${p}__s${s}`;
const terms = (t, p, uid, over = {}) => ({ tenantId: t, personId: p, clock: 3, unlocked: { t_fil: { state: "taught", since: 1 } }, ...meta(uid), ...over });
const prompts = (t, p, uid, surah = 1, over = {}) => ({ tenantId: t, personId: p, surah, prompts: { "s1-a1-w1-p1": { guess: "x", right: true } }, ...meta(uid), ...over });
const entries = (n, prefix) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${prefix}${i}`, { state: "taught", since: i }]));

test("proposed Stumble account-save Rules: isolated allow/deny cases", async () => {
  const env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host: HOST, port: PORT, rules } });
  try {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const member = (uid, personId, roles, tenantId = T) =>
        setDoc(doc(db, "tenantMemberUids", `${tenantId}__${uid}`), { tenantId, uid, personId, roles });
      await member("uid-owner", "pO", ["owner"]);
      await member("uid-prime", "pP", ["prime"]);
      await member("uid-teacher", "pT", ["teacher"]);
      await member("uid-coteacher", "pCT", ["teacher"]);
      await member("uid-student", "pS", ["student"]);
      await member("uid-student2", "pS2", ["student"]);
      await member("uid-guardian", "pG", ["guardian"]);
      await member("uid-other", "pX", ["student"], T2);
      await member("uid-otherprime", "pQ", ["prime"], T2);
      await setDoc(doc(db, "userIndex", "uid-admin"), { platformAdmin: true });
      const person = (personId, tenantId, over = {}) => setDoc(doc(db, "tenantPeople", personId), { tenantId, ...over });
      await person("pS", T, { authUid: "uid-student" });
      await person("pS2", T, { authUid: "uid-student2" });
      await person("pC", T, { managedByPersonId: "pG" });
      await person("pX", T2, { authUid: "uid-other" });
      await person("pE", "", { authUid: "uid-empty" });          // a legacy person whose tenantId is the empty string
      await setDoc(doc(db, "teacherStudentLinks", `${T}__pCT__pS`), { active: true });
    });
    const put = (col, k, data) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), col, k), data));
    const wipe = () => env.withSecurityRulesDisabled(async (ctx) => {
      for (const k of [termsId(T, "pS"), termsId(T, "pS2"), termsId(T, "pC"), termsId(T, "pX"), termsId(T2, "pX"), termsId(T, "other"), termsId("", "pS")]) await deleteDoc(doc(ctx.firestore(), "stumbleTerms", k));
      for (const k of [promptsId(T, "pS", 1), promptsId(T, "pS", 2), promptsId(T, "pS", 114), promptsId(T, "pS", 115), promptsId(T, "pS", 0), promptsId(T, "pS2", 1), promptsId(T, "pC", 1), promptsId(T, "pX", 1), promptsId(T2, "pX", 1), promptsId(T, "pS", "x")]) await deleteDoc(doc(ctx.firestore(), "stumblePrompts", k));
    });
    const db = (uid) => env.authenticatedContext(uid).firestore();
    const owner = db("uid-owner"), prime = db("uid-prime"), teacher = db("uid-teacher"), coteacher = db("uid-coteacher");
    const student = db("uid-student"), student2 = db("uid-student2"), guardian = db("uid-guardian");
    const other = db("uid-other"), otherprime = db("uid-otherprime"), stranger = db("uid-nobody"), admin = db("uid-admin");
    const anon = env.unauthenticatedContext().firestore();
    const tRef = (c, k) => doc(c, "stumbleTerms", k);
    const pRef = (c, k) => doc(c, "stumblePrompts", k);
    // positive control: the documents under test are really absent, so every setDoc below is a CREATE
    await env.withSecurityRulesDisabled(async (ctx) => {
      assert.equal((await getDoc(doc(ctx.firestore(), "stumbleTerms", termsId(T, "pS")))).exists(), false);
      assert.equal((await getDoc(doc(ctx.firestore(), "stumblePrompts", promptsId(T, "pS", 1)))).exists(), false);
    });

    // ===== 1. WHO MAY CREATE: exactly canRecordFor + personInTenant. Each actor carries its OWN uid so only the role can refuse it. =====
    const deny = [[student2, "uid-student2"], [teacher, "uid-teacher"], [guardian, "uid-guardian"], [other, "uid-other"], [otherprime, "uid-otherprime"], [stranger, "uid-nobody"]];
    const allow = [[student, "uid-student"], [coteacher, "uid-coteacher"], [owner, "uid-owner"], [prime, "uid-prime"], [admin, "uid-admin"]];
    for (const [c, uid] of deny) {
      await assertFails(setDoc(tRef(c, termsId(T, "pS")), terms(T, "pS", uid)));
      await assertFails(setDoc(pRef(c, promptsId(T, "pS", 1)), prompts(T, "pS", uid)));
    }
    await assertFails(setDoc(tRef(anon, termsId(T, "pS")), terms(T, "pS", "uid-student")));
    await assertFails(setDoc(pRef(anon, promptsId(T, "pS", 1)), prompts(T, "pS", "uid-student")));
    for (const [c, uid] of allow) {
      await assertSucceeds(setDoc(tRef(c, termsId(T, "pS")), terms(T, "pS", uid)));
      await assertSucceeds(setDoc(pRef(c, promptsId(T, "pS", 1)), prompts(T, "pS", uid)));
      await wipe();
    }
    // the guardian of a child writes the CHILD's document, and only the child's (pairs the guardian denial on pS above)
    await assertSucceeds(setDoc(tRef(guardian, termsId(T, "pC")), terms(T, "pC", "uid-guardian")));
    await assertSucceeds(setDoc(pRef(guardian, promptsId(T, "pC", 1)), prompts(T, "pC", "uid-guardian")));
    await wipe();
    // THE ISOLATING CASE: pX writes for THEMSELVES but under ANOTHER tenant's id. isSelfPerson(pX) is true, so canRecordFor() passes;
    // only personInTenant() stands in the way. The one fact that differs: the tenantId.
    await assertFails(setDoc(tRef(other, termsId(T, "pX")), terms(T, "pX", "uid-other")));
    await assertFails(setDoc(pRef(other, promptsId(T, "pX", 1)), prompts(T, "pX", "uid-other")));
    await assertSucceeds(setDoc(tRef(other, termsId(T2, "pX")), terms(T2, "pX", "uid-other", {})));
    await assertSucceeds(setDoc(pRef(other, promptsId(T2, "pX", 1)), prompts(T2, "pX", "uid-other")));
    await wipe();

    // ===== 2. createdBy must be the writer (one fact: whose uid is written) =====
    await assertFails(setDoc(tRef(student, termsId(T, "pS")), terms(T, "pS", "uid-owner")));
    await assertFails(setDoc(pRef(student, promptsId(T, "pS", 1)), prompts(T, "pS", "uid-owner")));
    await assertSucceeds(setDoc(tRef(student, termsId(T, "pS")), terms(T, "pS", "uid-student")));
    await assertSucceeds(setDoc(pRef(student, promptsId(T, "pS", 1)), prompts(T, "pS", "uid-student")));
    await wipe();

    // ===== 3. stumbleTerms SHAPE: each fact differing from an accepted create =====
    const tb = () => terms(T, "pS", "uid-student");
    const tput = (data, k = termsId(T, "pS")) => setDoc(tRef(student, k), data);
    await assertFails(tput({ ...tb(), extra: 1 }));                                             // hasOnly
    await assertFails(tput((({ clock, ...r }) => r)(tb())));                                    // hasAll (clock)
    await assertFails(tput((({ unlocked, ...r }) => r)(tb())));                                 // hasAll (unlocked)
    // empty tenantId: a legacy person whose tenantId is "" makes personInTenant("", pE) TRUE and an administrator passes canRecordFor,
    // so only `tenantId.size() > 0` stands in the way (the one fact that differs: the empty string)
    await assertFails(setDoc(tRef(admin, termsId("", "pE")), terms("", "pE", "uid-admin")));
    await assertFails(setDoc(pRef(admin, promptsId("", "pE", 1)), prompts("", "pE", "uid-admin")));
    await assertSucceeds(setDoc(tRef(admin, termsId(T, "pS")), terms(T, "pS", "uid-admin")));
    await assertSucceeds(setDoc(pRef(admin, promptsId(T, "pS", 1)), prompts(T, "pS", "uid-admin")));
    await wipe();
    await assertFails(tput({ ...tb(), personId: "" }, termsId(T, "")));                         // empty personId
    await assertFails(tput(tb(), termsId(T, "other")));                                         // document id != tenantId__personId
    await assertFails(tput({ ...tb(), clock: "3" }));                                           // clock is a number
    await assertFails(tput({ ...tb(), clock: -1 }));                                            // clock >= 0
    await assertFails(tput({ ...tb(), unlocked: [] }));                                         // unlocked is a map
    await assertFails(tput({ ...tb(), unlocked: "x" }));
    await assertFails(tput({ ...tb(), unlocked: entries(501, "t_") }));                         // > 500
    await assertFails(tput({ ...tb(), schemaVersion: "1" }));
    await assertFails(tput({ ...tb(), createdAt: "2026-12-05" }));
    await assertFails(tput({ ...tb(), updatedAt: "2026-12-05" }));
    await assertFails(tput({ ...tb(), createdBy: "" }));
    await assertSucceeds(tput({ ...tb(), clock: 0 }));                                          // clock == 0 is fine
    await wipe();
    await assertSucceeds(tput({ ...tb(), unlocked: entries(500, "t_") }));                      // exactly 500
    await wipe();
    await assertSucceeds(tput({ ...tb(), unlocked: {} }));                                      // an empty map
    await wipe();

    // ===== 4. stumblePrompts SHAPE =====
    const pb = () => prompts(T, "pS", "uid-student");
    const pput = (data, k = promptsId(T, "pS", 1)) => setDoc(pRef(student, k), data);
    await assertFails(pput({ ...pb(), extra: 1 }));
    await assertFails(pput((({ prompts: _p, ...r }) => r)(pb())));                              // hasAll (prompts)
    await assertFails(pput((({ surah, ...r }) => r)(pb())));                                    // hasAll (surah)
    await assertFails(pput({ ...pb(), surah: 2 }));                                             // document id says s1, field says 2
    await assertFails(pput({ ...pb(), surah: "1" }));                                           // surah is an int
    await assertFails(pput({ ...pb(), surah: 1.5 }, promptsId(T, "pS", 1.5)));
    await assertFails(pput({ ...pb(), surah: 0 }, promptsId(T, "pS", 0)));                      // surah >= 1
    await assertFails(pput({ ...pb(), surah: 115 }, promptsId(T, "pS", 115)));                  // surah <= 114
    await assertFails(pput({ ...pb(), prompts: [] }));                                          // prompts is a map
    await assertFails(pput({ ...pb(), prompts: entries(2001, "p") }));                          // > 2000
    await assertFails(pput({ ...pb(), schemaVersion: "1" }));
    await assertFails(pput({ ...pb(), createdAt: "2026-12-05" }));
    await assertFails(pput({ ...pb(), updatedAt: "2026-12-05" }));
    await assertFails(pput({ ...pb(), createdBy: "" }));
    await assertFails(pput({ ...pb(), personId: "" }, promptsId(T, "", 1)));
    await assertSucceeds(pput({ ...pb(), surah: 114 }, promptsId(T, "pS", 114)));               // upper edge
    await assertSucceeds(pput(pb()));                                                           // lower edge
    await wipe();
    await assertSucceeds(pput({ ...pb(), prompts: entries(2000, "p") }));                       // exactly 2000
    await wipe();
    await assertSucceeds(pput({ ...pb(), prompts: {} }));
    await wipe();
    // each surah is its OWN document: s2 beside s1, so a long surah cannot crowd out another
    await assertSucceeds(pput(pb()));
    await assertSucceeds(pput({ ...pb(), surah: 2 }, promptsId(T, "pS", 2)));
    await wipe();

    // ===== 5. READ: the same people, and only get by id =====
    await put("stumbleTerms", termsId(T, "pS"), terms(T, "pS", "uid-student"));
    await put("stumblePrompts", promptsId(T, "pS", 1), prompts(T, "pS", "uid-student"));
    for (const [c] of allow) {
      await assertSucceeds(getDoc(tRef(c, termsId(T, "pS"))));
      await assertSucceeds(getDoc(pRef(c, promptsId(T, "pS", 1))));
    }
    for (const [c] of deny) {
      await assertFails(getDoc(tRef(c, termsId(T, "pS"))));
      await assertFails(getDoc(pRef(c, promptsId(T, "pS", 1))));
    }
    await assertFails(getDoc(tRef(anon, termsId(T, "pS"))));
    await assertFails(getDoc(pRef(anon, promptsId(T, "pS", 1))));
    // the read-before-create probe: a missing document may be read by any signed-in user, but not by nobody
    await assertSucceeds(getDoc(tRef(stranger, termsId(T, "pS2"))));
    await assertSucceeds(getDoc(pRef(stranger, promptsId(T, "pS2", 1))));
    await assertFails(getDoc(tRef(anon, termsId(T, "pS2"))));
    await assertFails(getDoc(pRef(anon, promptsId(T, "pS2", 1))));
    // ...and the probe does not leak an EXISTING document of someone else (the one fact that differs: it exists)
    await assertFails(getDoc(tRef(stranger, termsId(T, "pS"))));
    // THE ISOLATING CASE for READ: a seeded t1__pX document read by pX, whose person belongs to t2
    await put("stumbleTerms", termsId(T, "pX"), terms(T, "pX", "uid-other"));
    await put("stumblePrompts", promptsId(T, "pX", 1), prompts(T, "pX", "uid-other"));
    await assertFails(getDoc(tRef(other, termsId(T, "pX"))));
    await assertFails(getDoc(pRef(other, promptsId(T, "pX", 1))));
    await put("stumbleTerms", termsId(T2, "pX"), terms(T2, "pX", "uid-other"));
    await put("stumblePrompts", promptsId(T2, "pX", 1), prompts(T2, "pX", "uid-other"));
    await assertSucceeds(getDoc(tRef(other, termsId(T2, "pX"))));
    await assertSucceeds(getDoc(pRef(other, promptsId(T2, "pX", 1))));
    // no list: a whole-collection read is refused for everyone, administrators included (one fact: get by id is allowed above)
    for (const c of [student, owner, admin, coteacher]) {
      await assertFails(getDocs(collection(c, "stumbleTerms")));
      await assertFails(getDocs(collection(c, "stumblePrompts")));
      // ...even a query narrowed to exactly one person's document, which a `read` rule WOULD allow (the one fact: get vs list)
      await assertFails(getDocs(query(collection(c, "stumbleTerms"), where("tenantId", "==", T), where("personId", "==", "pS"))));
      await assertFails(getDocs(query(collection(c, "stumblePrompts"), where("tenantId", "==", T), where("personId", "==", "pS"))));
    }
    await wipe();

    // ===== 6. UPDATE =====
    await put("stumbleTerms", termsId(T, "pS"), terms(T, "pS", "uid-student"));
    await put("stumblePrompts", promptsId(T, "pS", 1), prompts(T, "pS", "uid-student"));
    const tup = (c, patch) => updateDoc(tRef(c, termsId(T, "pS")), { updatedAt: ts, ...patch });
    const pup = (c, patch) => updateDoc(pRef(c, promptsId(T, "pS", 1)), { updatedAt: ts, ...patch });
    for (const [c] of deny) {
      await assertFails(tup(c, { clock: 9 }));
      await assertFails(pup(c, { prompts: {} }));
    }
    for (const [c] of allow) {
      await assertSucceeds(tup(c, { clock: 9 }));
      await assertSucceeds(pup(c, { prompts: { "s1-a2-w1-p1": { guess: "y", right: false } } }));
    }
    await assertFails(tup(anon, { clock: 9 }));
    // identity and ownership never change (each paired with the accepted update above)
    await assertFails(tup(student, { tenantId: T2 }));
    await assertFails(tup(student, { personId: "pS2" }));
    await assertFails(tup(student, { createdBy: "uid-owner" }));
    await assertSucceeds(tup(student, { createdBy: "uid-student" }));                           // the same value is fine
    await assertFails(tup(student, { createdAt: new Date("2027-01-01T00:00:00.000Z") }));
    await assertSucceeds(tup(student, { createdAt: ts }));
    await assertFails(tup(student, { extra: 1 }));
    await assertFails(tup(student, { unlocked: entries(501, "t_") }));                          // over the cap
    await assertSucceeds(tup(student, { unlocked: entries(500, "t_") }));
    await assertFails(tup(student, { unlocked: [] }));
    await assertFails(tup(student, { clock: -1 }));
    await assertFails(tup(student, { updatedAt: "x" }));
    await assertFails(pup(student, { tenantId: T2 }));
    await assertFails(pup(student, { personId: "pS2" }));
    await assertFails(pup(student, { surah: 2 }));                                              // a surah document is never repointed
    await assertFails(pup(student, { createdBy: "uid-owner" }));
    await assertSucceeds(pup(student, { createdBy: "uid-student" }));
    await assertFails(pup(student, { createdAt: new Date("2027-01-01T00:00:00.000Z") }));
    await assertSucceeds(pup(student, { createdAt: ts }));
    await assertFails(pup(student, { extra: 1 }));
    await assertFails(pup(student, { prompts: entries(2001, "p") }));
    await assertSucceeds(pup(student, { prompts: entries(2000, "p") }));
    await assertFails(pup(student, { prompts: [] }));
    await assertFails(pup(student, { updatedAt: "x" }));
    // a hand-seeded document with an EMPTY createdBy cannot be updated through the shape check (createdBy is pinned to the stored value on update)
    await put("stumbleTerms", termsId(T, "pS"), terms(T, "pS", ""));
    await assertFails(tup(student, { clock: 9 }));
    await put("stumbleTerms", termsId(T, "pS"), terms(T, "pS", "uid-student"));
    await assertSucceeds(tup(student, { clock: 9 }));                                           // paired: a normal one
    await put("stumblePrompts", promptsId(T, "pS", 1), prompts(T, "pS", ""));
    await assertFails(pup(student, { prompts: {} }));
    await put("stumblePrompts", promptsId(T, "pS", 1), prompts(T, "pS", "uid-student"));
    await assertSucceeds(pup(student, { prompts: {} }));
    await wipe();
    // an update of a document that is not there is a create, not an update: it must pass the CREATE rule (createdBy == writer)
    await assertFails(updateDoc(tRef(student, termsId(T, "pS")), { clock: 1 }));                // nothing to update
    await assertFails(updateDoc(pRef(student, promptsId(T, "pS", 1)), { prompts: {} }));

    // ===== 7. I4/D6: nothing deletes. Paired on the ACTOR: each could write the document above. =====
    await put("stumbleTerms", termsId(T, "pS"), terms(T, "pS", "uid-student"));
    await put("stumblePrompts", promptsId(T, "pS", 1), prompts(T, "pS", "uid-student"));
    for (const c of [student, owner, prime, admin, coteacher]) {
      await assertFails(deleteDoc(tRef(c, termsId(T, "pS"))));
      await assertFails(deleteDoc(pRef(c, promptsId(T, "pS", 1))));
    }
    await assertSucceeds(getDoc(tRef(student, termsId(T, "pS"))));
    await assertSucceeds(getDoc(pRef(student, promptsId(T, "pS", 1))));
    await wipe();

    // ===== 8. The cost of a write does not grow with the document (the Phase 4 Activity candidate failed on this) =====
    await assertSucceeds(tput({ ...tb(), unlocked: entries(500, "t_") }));
    await assertSucceeds(tup(student, { unlocked: entries(500, "u_") }));                       // overwrite a full document
    await assertSucceeds(tup(student, { clock: 10 }));
    await wipe();
    await assertSucceeds(pput({ ...pb(), prompts: entries(2000, "p") }));
    await assertSucceeds(pup(student, { prompts: entries(2000, "q") }));
    await wipe();

    // ===== 9. The two collections do not leak into each other, nor into banglaWords' territory =====
    await assertFails(setDoc(doc(student, "stumbleTerms", termsId(T, "pS")), prompts(T, "pS", "uid-student")));   // a prompts-shaped document in terms
    await assertFails(setDoc(doc(student, "stumblePrompts", promptsId(T, "pS", 1)), terms(T, "pS", "uid-student")));
    await assertSucceeds(setDoc(doc(student, "stumbleTerms", termsId(T, "pS")), terms(T, "pS", "uid-student")));   // paired: each in its own
    await assertSucceeds(setDoc(doc(student, "stumblePrompts", promptsId(T, "pS", 1)), prompts(T, "pS", "uid-student")));
    await assertFails(setDoc(doc(student, "stumbleOther", "x"), { a: 1 }));                       // nothing else is opened by this proposal
    await wipe();
  } finally {
    await env.cleanup();
  }
});
