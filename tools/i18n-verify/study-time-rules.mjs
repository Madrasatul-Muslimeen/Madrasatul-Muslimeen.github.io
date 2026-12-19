// Study time (v16.76, 18 Dec 2026; weekly leagues): every field the app's study time code writes is one the Rules allow, and every field
// the Rules allow is one the code writes (the FORWARD/BACKWARD comparison rules-authorisation-executable.mjs makes for the
// other collections). Reads source text only: the modules import Firebase from its web address, so node cannot run them.
//   node tools/i18n-verify/study-time-rules.mjs [repo root]
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const root = path.resolve(process.argv[2] || process.cwd());
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log(`  PASS ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${e.message}`); }
}

const rules = read("docs/proposals/study-time.candidate.rules");
const live = read("firestore.rules");
function block(text, head) {
  const i = text.indexOf(`match /${head}`);
  assert.ok(i >= 0, `match /${head} not found`);
  let depth = 0, j = text.indexOf("{\n", i);
  for (let k = j; k < text.length; k++) {
    if (text[k] === "{") depth++;
    else if (text[k] === "}" && --depth === 0) return text.slice(i, k + 1);
  }
  throw new Error(`unclosed block ${head}`);
}
const ids = (s) => [...s.matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);
function list(b, re) { const m = b.match(re); assert.ok(m, `list not found: ${re}`); return new Set(ids(m[1])); }
const createList = (b) => list(b, /allow create:[\s\S]*?keys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
const updateList = (b) => list(b, /allow update:[\s\S]*?affectedKeys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
function frozen(file, name) {
  const m = read(file).match(new RegExp(`export const ${name} = Object\\.freeze\\(\\[([\\s\\S]*?)\\]\\)`));
  assert.ok(m, `${name} not found in ${file}`);
  return new Set([...m[1].matchAll(/"([A-Za-z]+)"/g)].map((x) => x[1]));
}
function same(a, b, what) {
  assert.deepEqual([...a].filter((x) => !b.has(x)).sort(), [], `${what}: written but not allowed`);
  assert.deepEqual([...b].filter((x) => !a.has(x)).sort(), [], `${what}: allowed but never written`);
}
/** Keys an object literal in a function's body names, e.g. `{ uid, date, sec: ... }` -> uid, date, sec. */
function keysIn(file, fnName) {
  const src = read(file);
  const i = src.indexOf(`function ${fnName}(`);
  assert.ok(i >= 0, `${fnName} not found in ${file}`);
  const body = src.slice(src.indexOf("{\n", i), src.indexOf("\n}\n", i));
  return new Set([...body.matchAll(/[{,]\s*([a-zA-Z]+)\s*(?=[:,}])/g)].map((m) => m[1]));
}

check("POSITIVE CONTROL: the candidate has the five blocks and firestore.rules carries them unchanged", () => {
  for (const c of ["studyTime/", "studyProfiles/", "userNames/", "studyLeague/", "studyBoards/", "appFeedback/"]) {
    assert.equal(block(live, c), block(rules, c), `${c} differs between firestore.rules and the candidate`);
  }
});
check("NO DELETE: every block refuses delete (I4, the Owner: \"Data not deleted\")", () => {
  for (const c of ["studyTime/", "studyProfiles/", "userNames/", "studyLeague/", "studyBoards/", "appFeedback/"]) {
    assert.match(block(rules, c), /allow (update, )?delete: if false;/, `${c} may delete`);
  }
});
const ST = "app/js/study-time.js", SP = "app/js/study-time-profile.js", PG = "app/js/study-time-page.js";
check("studyTime create: the declared fields are the Rules' list", () => same(frozen(ST, "STUDY_TIME_CREATE_FIELDS"), createList(block(rules, "studyTime/")), "studyTime create"));
check("studyTime update: the declared fields are the Rules' list", () => same(frozen(ST, "STUDY_TIME_UPDATE_FIELDS"), updateList(block(rules, "studyTime/")), "studyTime update"));
check("studyTime: the writer names only declared fields", () => {
  const k = keysIn(ST, "studyTimeWrite"), d = frozen(ST, "STUDY_TIME_CREATE_FIELDS");
  for (const f of ["uid", "date", "tenantId", "personId", "schemaVersion", "createdAt", "createdBy", "updatedAt"]) assert.ok(k.has(f), `writer does not send ${f}`);
  for (const f of k) if (!["create", "data"].includes(f)) assert.ok(d.has(f), `writer sends ${f}, not declared`);
});
const LG = "app/js/study-league.js";
check("studyLeague entries create/update: the declared fields are the Rules' lists", () => {
  same(frozen(LG, "LEAGUE_ENTRY_CREATE_FIELDS"), createList(block(rules, "entries/")), "league entry create");
  same(frozen(LG, "LEAGUE_ENTRY_UPDATE_FIELDS"), updateList(block(rules, "entries/")), "league entry update");
});
check("studyLeague groups: the declared fields are the Rules' lists", () => {
  same(frozen(LG, "LEAGUE_GROUP_FIELDS"), createList(block(rules, "groups/")), "league group create");
  same(frozen(LG, "LEAGUE_GROUP_FIELDS"), updateList(block(rules, "groups/")), "league group update");
});
check("studyLeague: the day cap in the Rules is the module's DAY_MAX", () => {
  const src = read(LG);
  const cap = Number(src.match(/export const DAY_CAP_MIN = (\d+)/)[1]) + Number(src.match(/export const STEADY_BONUS = (\d+)/)[1]);
  assert.match(block(rules, "entries/"), new RegExp(`<= ${cap} `), `Rules day cap is not ${cap}`);
  assert.match(block(rules, "groups/"), new RegExp(`< ${src.match(/export const GROUP_SIZE = (\d+)/)[1]}\\)`), "group size differs");
});
const SB = "app/js/study-boards.js";
check("studyBoards create/update: the declared fields are the Rules' lists", () => {
  same(frozen(SB, "BOARD_CREATE_FIELDS"), createList(block(rules, "studyBoards/")), "boards create");
  same(frozen(SB, "BOARD_UPDATE_FIELDS"), updateList(block(rules, "studyBoards/")), "boards update");
});
check("profile pictures: the Rules accept exactly the module's pictures of non-living things", () => {
  const m = read(SB).match(/PROFILE_ICONS = Object\.freeze\(\[([\s\S]*?)\]\)/);
  const mine = [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
  const r = rules.match(/function studyIconOk\(i\) \{[\s\S]*?i in \[([\s\S]*?)\]/);
  assert.ok(r, "studyIconOk not found");
  assert.deepEqual([...r[1].matchAll(/'([^']+)'/g)].map((x) => x[1]), mine);
});
check("the boards' word totals in the Rules are the module's", () => {
  const src = read(SB), b = block(rules, "studyBoards/");
  for (const [, key, total] of src.matchAll(/key: "(\w+)", name: "[^"]+", unit: "\w+", total: (\d+)/g)) {
    assert.match(b, new RegExp(`sbCount\\(m, '${key}', ${total}\\)`), `${key} total`);
  }
});
check("the boards code stays off the startup path: the Qur'an page loads it only by import()", () => {
  const qr = read("app/quranrevival.html");
  assert.ok(/import\("\.\/js\/study-boards\.js"\)/.test(qr), "quranrevival.html does not import study-boards.js by import()");
  assert.ok(!/from "\.\/js\/study-boards\.js"/.test(qr), "quranrevival.html imports study-boards.js statically");
});
check("the league code stays off the startup path: study-time.js loads it only by import()", () => {
  const st = read(ST);
  assert.match(st, /import\("\.\/study-league\.js"\)/);
  assert.doesNotMatch(st, /^import .*study-league/m);
});
check("studyProfiles create/update: the declared fields are the Rules' lists", () => {
  same(frozen(SP, "PROFILE_CREATE_FIELDS"), createList(block(rules, "studyProfiles/")), "profile create");
  same(frozen(SP, "PROFILE_UPDATE_FIELDS"), updateList(block(rules, "studyProfiles/")), "profile update");
});
check("appFeedback create/update: the declared fields are the Rules' lists", () => {
  same(frozen(PG, "FEEDBACK_CREATE_FIELDS"), createList(block(rules, "appFeedback/")), "feedback create");
  same(frozen(PG, "FEEDBACK_UPDATE_FIELDS"), updateList(block(rules, "appFeedback/")), "feedback update");
});
check("the feature keys are safe Firestore field names (the Rules cap the map at 40)", () => {
  const src = read(ST);
  const m = src.match(/export const FEATURE_LABELS = Object\.freeze\(\{([\s\S]*?)\}\);/);
  const keys = [...m[1].matchAll(/(\w+):\s*"/g)].map((x) => x[1]);
  assert.ok(keys.length > 10 && keys.length <= 40, `${keys.length} keys`);
  for (const k of keys) assert.match(k, /^[a-zA-Z]+$/);
});
check("the recorder stays off the startup path: only screensaver-idle.js loads it, and only by import()", () => {
  const idle = read("app/js/screensaver-idle.js");
  assert.match(idle, /import\("\.\/study-time\.js"\)/);
  assert.doesNotMatch(idle, /^import .*study-time/m);
});

console.log(`\n==== Study time rules: ${passed} passed, ${failed} failed ====`);
process.exit(failed === 0 ? 0 : 1);
