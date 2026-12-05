// Mutation proof for the Stumble account-save proposal. Each entry breaks ONE condition of the proposal (every occurrence is
// replaced, and the count is printed); the suite must go RED on every one. A mutation whose anchor is missing FAILS the run.
//   npx firebase emulators:exec --only firestore --project demo-mmsa-stumble-progress --config stumble-progress.firebase.json "node stumble-progress-v1.mutate.mjs"
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
const SRC = path.resolve("../../tests/firestore/stumble-progress-v1.proposed.rules");
const src = fs.readFileSync(SRC, "utf8");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sp-mut-"));
const MAY = "personInTenant(tenantId, personId) && canRecordFor(tenantId, personId)";
const M = [
  // ---- stumbleTerms
  ["terms-shape-hasOnly-open", "d().keys().hasOnly([\n                 'tenantId', 'personId', 'clock', 'unlocked',", "d().keys().hasAny([\n                 'tenantId', 'personId', 'clock', 'unlocked',"],
  ["terms-tenantId-empty-ok", "&& d().tenantId is string && d().tenantId.size() > 0\n            && d().personId is string && d().personId.size() > 0\n            && docKey == d().tenantId + '__' + d().personId", "&& d().tenantId is string\n            && d().personId is string && d().personId.size() > 0\n            && docKey == d().tenantId + '__' + d().personId"],
  ["terms-docKey-free", "&& docKey == d().tenantId + '__' + d().personId\n            && d().clock", "&& d().clock"],
  ["terms-clock-negative-ok", "&& d().clock is number && d().clock >= 0", "&& d().clock is number"],
  ["terms-unlocked-not-map-ok", "d().unlocked is map && d().unlocked.size() <= 500", "d().unlocked.size() <= 500"],
  ["terms-unlocked-uncapped", "&& d().unlocked.size() <= 500", ""],
  ["terms-schemaVersion-free", "&& d().schemaVersion is number\n            && d().createdAt is timestamp && d().updatedAt is timestamp\n            && d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumbleTermsMayAct", "\n            && d().createdAt is timestamp && d().updatedAt is timestamp\n            && d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumbleTermsMayAct"],
  ["terms-createdAt-free", "&& d().createdAt is timestamp && d().updatedAt is timestamp\n            && d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumbleTermsMayAct", "&& d().updatedAt is timestamp\n            && d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumbleTermsMayAct"],
  ["terms-updatedAt-free", "&& d().createdAt is timestamp && d().updatedAt is timestamp\n            && d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumbleTermsMayAct", "&& d().createdAt is timestamp\n            && d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumbleTermsMayAct"],
  ["terms-createdBy-empty-ok", "&& d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumbleTermsMayAct", "&& d().createdBy is string;\n      }\n\n      function stumbleTermsMayAct"],
  ["terms-act-any-signed-in", "function stumbleTermsMayAct(tenantId, personId) {\n        return " + MAY + ";", "function stumbleTermsMayAct(tenantId, personId) {\n        return signedIn();"],
  ["terms-act-no-personInTenant", "function stumbleTermsMayAct(tenantId, personId) {\n        return " + MAY + ";", "function stumbleTermsMayAct(tenantId, personId) {\n        return canRecordFor(tenantId, personId);"],
  ["terms-act-no-canRecordFor", "function stumbleTermsMayAct(tenantId, personId) {\n        return " + MAY + ";", "function stumbleTermsMayAct(tenantId, personId) {\n        return personInTenant(tenantId, personId);"],
  ["terms-probe-gone", "allow get: if signedIn() && !exists(/databases/$(database)/documents/stumbleTerms/$(docKey));", ""],
  ["terms-probe-any-doc", "allow get: if signedIn() && !exists(/databases/$(database)/documents/stumbleTerms/$(docKey));", "allow get: if signedIn();"],
  ["terms-read-no-personInTenant", "allow get: if stumbleTermsMayAct(resource.data.tenantId, resource.data.personId);", "allow get: if canRecordFor(resource.data.tenantId, resource.data.personId);"],
  ["terms-read-no-canRecordFor", "allow get: if stumbleTermsMayAct(resource.data.tenantId, resource.data.personId);", "allow get: if personInTenant(resource.data.tenantId, resource.data.personId);"],
  ["terms-list-allowed", "allow get: if stumbleTermsMayAct(resource.data.tenantId, resource.data.personId);", "allow read: if stumbleTermsMayAct(resource.data.tenantId, resource.data.personId);"],
  ["terms-create-no-shape", "allow create: if stumbleTermsShapeOk()\n                    && stumbleTermsMayAct(d().tenantId, d().personId)", "allow create: if stumbleTermsMayAct(d().tenantId, d().personId)"],
  ["terms-create-no-act-check", "&& stumbleTermsMayAct(d().tenantId, d().personId)\n                    && d().createdBy == myUid();", "&& d().createdBy == myUid();"],
  ["terms-create-createdBy-free", "&& stumbleTermsMayAct(d().tenantId, d().personId)\n                    && d().createdBy == myUid();", "&& stumbleTermsMayAct(d().tenantId, d().personId);"],
  ["terms-update-no-shape", "allow update: if resource != null\n                    && stumbleTermsShapeOk()\n                    && stumbleTermsMayAct(resource.data.tenantId, resource.data.personId)", "allow update: if resource != null\n                    && stumbleTermsMayAct(resource.data.tenantId, resource.data.personId)"],
  ["terms-update-no-act-check", "&& stumbleTermsMayAct(resource.data.tenantId, resource.data.personId)\n                    && d().createdBy", "&& d().createdBy"],
  ["terms-update-createdBy-free", "&& d().createdBy == resource.data.createdBy\n                    && d().createdAt == resource.data.createdAt;\n\n      allow delete: if false; // I4/D6 -- an unlock", "&& d().createdAt == resource.data.createdAt;\n\n      allow delete: if false; // I4/D6 -- an unlock"],
  ["terms-update-createdAt-free", "&& d().createdBy == resource.data.createdBy\n                    && d().createdAt == resource.data.createdAt;\n\n      allow delete: if false; // I4/D6 -- an unlock", "&& d().createdBy == resource.data.createdBy;\n\n      allow delete: if false; // I4/D6 -- an unlock"],
  ["terms-delete-allowed", "allow delete: if false; // I4/D6 -- an unlock", "allow delete: if stumbleTermsMayAct(resource.data.tenantId, resource.data.personId); // I4/D6 -- an unlock"],
  // ---- stumblePrompts
  ["prompts-shape-hasOnly-open", "d().keys().hasOnly([\n                 'tenantId', 'personId', 'surah', 'prompts',", "d().keys().hasAny([\n                 'tenantId', 'personId', 'surah', 'prompts',"],
  ["prompts-tenantId-empty-ok", "&& d().tenantId is string && d().tenantId.size() > 0\n            && d().personId is string && d().personId.size() > 0\n            && d().surah is int", "&& d().tenantId is string\n            && d().personId is string && d().personId.size() > 0\n            && d().surah is int"],
  ["prompts-surah-not-int", "&& d().surah is int && d().surah >= 1", "&& d().surah >= 1"],
  ["prompts-surah-zero-ok", "&& d().surah is int && d().surah >= 1", "&& d().surah is int"],
  ["prompts-surah-over-114-ok", "&& d().surah >= 1 && d().surah <= 114", "&& d().surah >= 1"],
  ["prompts-docKey-free", "&& docKey == d().tenantId + '__' + d().personId + '__s' + string(d().surah)", ""],
  ["prompts-not-map-ok", "d().prompts is map && d().prompts.size() <= 2000", "d().prompts.size() <= 2000"],
  ["prompts-uncapped", "&& d().prompts.size() <= 2000", ""],
  ["prompts-schemaVersion-free", "&& d().schemaVersion is number\n            && d().createdAt is timestamp && d().updatedAt is timestamp\n            && d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumblePromptsMayAct", "\n            && d().createdAt is timestamp && d().updatedAt is timestamp\n            && d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumblePromptsMayAct"],
  ["prompts-createdAt-free", "&& d().createdAt is timestamp && d().updatedAt is timestamp\n            && d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumblePromptsMayAct", "&& d().updatedAt is timestamp\n            && d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumblePromptsMayAct"],
  ["prompts-updatedAt-free", "&& d().createdAt is timestamp && d().updatedAt is timestamp\n            && d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumblePromptsMayAct", "&& d().createdAt is timestamp\n            && d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumblePromptsMayAct"],
  ["prompts-createdBy-empty-ok", "&& d().createdBy is string && d().createdBy.size() > 0;\n      }\n\n      function stumblePromptsMayAct", "&& d().createdBy is string;\n      }\n\n      function stumblePromptsMayAct"],
  ["prompts-act-any-signed-in", "function stumblePromptsMayAct(tenantId, personId) {\n        return " + MAY + ";", "function stumblePromptsMayAct(tenantId, personId) {\n        return signedIn();"],
  ["prompts-act-no-personInTenant", "function stumblePromptsMayAct(tenantId, personId) {\n        return " + MAY + ";", "function stumblePromptsMayAct(tenantId, personId) {\n        return canRecordFor(tenantId, personId);"],
  ["prompts-act-no-canRecordFor", "function stumblePromptsMayAct(tenantId, personId) {\n        return " + MAY + ";", "function stumblePromptsMayAct(tenantId, personId) {\n        return personInTenant(tenantId, personId);"],
  ["prompts-probe-gone", "allow get: if signedIn() && !exists(/databases/$(database)/documents/stumblePrompts/$(docKey));", ""],
  ["prompts-probe-any-doc", "allow get: if signedIn() && !exists(/databases/$(database)/documents/stumblePrompts/$(docKey));", "allow get: if signedIn();"],
  ["prompts-read-no-personInTenant", "allow get: if stumblePromptsMayAct(resource.data.tenantId, resource.data.personId);", "allow get: if canRecordFor(resource.data.tenantId, resource.data.personId);"],
  ["prompts-read-no-canRecordFor", "allow get: if stumblePromptsMayAct(resource.data.tenantId, resource.data.personId);", "allow get: if personInTenant(resource.data.tenantId, resource.data.personId);"],
  ["prompts-list-allowed", "allow get: if stumblePromptsMayAct(resource.data.tenantId, resource.data.personId);", "allow read: if stumblePromptsMayAct(resource.data.tenantId, resource.data.personId);"],
  ["prompts-create-no-shape", "allow create: if stumblePromptsShapeOk()\n                    && stumblePromptsMayAct(d().tenantId, d().personId)", "allow create: if stumblePromptsMayAct(d().tenantId, d().personId)"],
  ["prompts-create-no-act-check", "&& stumblePromptsMayAct(d().tenantId, d().personId)\n                    && d().createdBy == myUid();", "&& d().createdBy == myUid();"],
  ["prompts-create-createdBy-free", "&& stumblePromptsMayAct(d().tenantId, d().personId)\n                    && d().createdBy == myUid();", "&& stumblePromptsMayAct(d().tenantId, d().personId);"],
  ["prompts-update-no-shape", "allow update: if resource != null\n                    && stumblePromptsShapeOk()\n                    && stumblePromptsMayAct(resource.data.tenantId, resource.data.personId)", "allow update: if resource != null\n                    && stumblePromptsMayAct(resource.data.tenantId, resource.data.personId)"],
  ["prompts-update-no-act-check", "&& stumblePromptsMayAct(resource.data.tenantId, resource.data.personId)\n                    && d().createdBy", "&& d().createdBy"],
  ["prompts-update-createdBy-free", "&& d().createdBy == resource.data.createdBy\n                    && d().createdAt == resource.data.createdAt;\n\n      allow delete: if false; // I4/D6\n", "&& d().createdAt == resource.data.createdAt;\n\n      allow delete: if false; // I4/D6\n"],
  ["prompts-update-createdAt-free", "&& d().createdBy == resource.data.createdBy\n                    && d().createdAt == resource.data.createdAt;\n\n      allow delete: if false; // I4/D6\n", "&& d().createdBy == resource.data.createdBy;\n\n      allow delete: if false; // I4/D6\n"],
  ["prompts-delete-allowed", "allow delete: if false; // I4/D6\n", "allow delete: if stumblePromptsMayAct(resource.data.tenantId, resource.data.personId); // I4/D6\n"],
];
// Mutants that cannot change any outcome, listed by name so nobody wonders why they are absent (same convention as bangla-words.mutate.mjs):
//   *-shape-hasAll-gone, *-personId-empty-ok, terms-clock-not-number: every key is also type-checked with `is` / `>=` below hasAll, and a
//   missing, mistyped or empty-path value makes that check an evaluation error, which is a denial. hasAll stays for a clear failure.
console.log("equivalent by construction (not run): terms/prompts shape-hasAll-gone, terms/prompts personId-empty-ok, terms clock-not-number");
let caught = 0, missing = 0;
for (const [name, old, rep] of M) {
  const n = src.split(old).length - 1;
  if (n !== 1) { console.log(`ANCHOR ${n === 0 ? "MISSING" : "AMBIGUOUS (" + n + ")"} ${name}`); missing++; continue; }
  const file = path.join(dir, `${name}.rules`);
  fs.writeFileSync(file, src.split(old).join(rep));
  const r = spawnSync("node", ["--test", "stumble-progress-v1.rules.test.mjs"], { env: { ...process.env, MUTANT_FILE: file }, encoding: "utf8" });
  const red = r.status !== 0;
  console.log(`${red ? "caught   " : "UNPROVEN "} ${name}`);
  if (red) caught++;
}
console.log(`mutations caught: ${caught} of ${M.length}${missing ? `; ${missing} anchor(s) wrong` : ""}`);
process.exit(caught === M.length && !missing ? 0 : 1);
