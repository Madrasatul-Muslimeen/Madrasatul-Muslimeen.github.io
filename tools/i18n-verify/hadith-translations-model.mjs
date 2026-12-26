// The Owner-only tick model for AI translations: payloads bound to the CANDIDATE Rules text, and proved UNWIRED.
// Run from the repository root: node tools/i18n-verify/hadith-translations-model.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
let pass = 0, fail = 0;
function check(name, fn) {
  try { const r = fn(); if (r && typeof r.then === "function") throw new Error("async body: a promise counts as a pass"); pass++; console.log("PASS", name); }
  catch (e) { fail++; console.log("FAIL", name, "-", e.message); }
}
const M = await import(pathToFileURL(path.resolve(process.env.MODEL_FILE || "app/js/hadith-translations-model.js")).href);
const rules = fs.readFileSync("tests/firestore/hadith-translations-v1.proposed.rules", "utf8");
const listIn = (re) => { const m = rules.match(re); assert.ok(m, "rules text not found: " + re); return [...m[1].matchAll(/'([A-Za-z]+)'/g)].map((x) => x[1]).sort(); };
const now = new Date("2026-12-26"), uid = "uid-owner";
const base = { tenantId: "t1", collection: "musnad-ahmad", n: 17, en: "E", bn: "B", uid, now };

check("id is {tenant}__{collection}__{n}", () => assert.equal(M.translationDocId("t1", "musnad-ahmad", 17), "t1__musnad-ahmad__17"));
check("a new document is UNTICKED and carries only fields the create rule allows", () => {
  const d = M.newTranslationDoc(base);
  assert.equal(d.approved, false);
  const allowed = listIn(/create:[\s\S]*?keys\(\)\.hasOnly\(\[([^\]]*)\]/);
  for (const k of Object.keys(d)) assert.ok(allowed.includes(k), "create writes a field the Rules refuse: " + k);
  const required = listIn(/keys\(\)\.hasAll\(\[([^\]]*)\]/);
  for (const k of required) assert.ok(k in d, "create omits a required field: " + k);
});
check("the cap equals the Rules' cap", () => assert.ok(rules.includes(`size() <= ${M.TEXT_MAX}`)));
check("the schema version equals the Rules'", () => assert.ok(rules.includes(`get('schemaVersion', 0) == ${M.SCHEMA_VERSION}`)));
check("a tick writes only the tick fields and an un-tick only approved+updatedAt", () => {
  const tickFields = listIn(/the tick \(or un-tick\)\s*\(\s*request\.resource\.data\.diff\(resource\.data\)\.affectedKeys\(\)\.hasOnly\(\[([^\]]*)\]/);
  const t = M.tickPatch({ approved: true, uid, now });
  assert.deepEqual(Object.keys(t).sort(), tickFields);
  assert.equal(t.approvedBy, uid);
  assert.deepEqual(Object.keys(M.tickPatch({ approved: false, uid, now })).sort(), ["approved", "updatedAt"]);
});
check("a correction writes only the correction fields, and refuses a ticked document", () => {
  const f = listIn(/a text correction[\s\S]*?affectedKeys\(\)\.hasOnly\(\[([^\]]*)\]/);
  const p = M.correctionPatch({ approved: false }, { en: "x", bn: "y", note: "n" }, now);
  assert.deepEqual(Object.keys(p).sort(), f);
  assert.throws(() => M.correctionPatch({ approved: true }, { en: "x" }, now));
});
check("bad identity or over-long text is refused", () => {
  assert.throws(() => M.newTranslationDoc({ ...base, collection: "Bad Collection" }));
  assert.throws(() => M.newTranslationDoc({ ...base, n: 0 }));
  assert.throws(() => M.newTranslationDoc({ ...base, en: "x".repeat(M.TEXT_MAX + 1) }));
});
check("readers are shown a document only when approved === true", () => {
  assert.equal(M.visibleToReaders({ approved: true }), true);
  for (const v of [{ approved: false }, {}, null, { approved: "true" }, { approved: 1 }]) assert.equal(M.visibleToReaders(v), false);
  assert.deepEqual(M.readerFilter("t1"), { tenantId: "t1", approved: true });
});
check("the model is imported ONLY by the data layer and the owner panel, and the switch is ON only because the Rules are in firestore.rules", () => {
  const files = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(js|mjs|html)$/.test(e.name)) files.push(p); } })("app");
  const positive = files.filter((f) => /hadith-names-model/.test(fs.readFileSync(f, "utf8")) && !f.endsWith("hadith-names-model.js"));
  assert.ok(positive.length > 0, "positive control: the scan must see a known importer");
  const hits = files.filter((f) => !f.endsWith("hadith-translations-model.js") && /hadith-translations-model/.test(fs.readFileSync(f, "utf8"))).map((f) => path.basename(f)).sort();
  assert.deepEqual(hits, ["hadith-study-actions.js", "hadith-translations-ui.js"]);
  const sw = fs.readFileSync("app/js/hadith-translations-switch.js", "utf8");
  // UPDATED IN PLACE (v17.27, 26 Dec 2026): the Owner published the hadithTranslations Rules ("rules published", 26 Dec), the block is
  // now in firestore.rules, and the switch is ON. The pairing is what the check guards: the switch may be ON only while the block is there.
  const rules = fs.readFileSync("firestore.rules", "utf8");
  const blockLive = /match \/hadithTranslations\/\{docId\}/.test(rules);
  assert.ok(blockLive, "positive control: firestore.rules carries the hadithTranslations block (published by the Owner 26 Dec 2026)");
  assert.match(sw, /HADITH_TRANSLATIONS_PUBLISHED = true;/, "the switch is ON now that the Rules are published");
  assert.ok(!/HADITH_TRANSLATIONS_PUBLISHED = true;/.test(sw) || blockLive, "the switch may be ON only while the Rules block is in firestore.rules");
});
check("the panel draws nothing and reads nothing while the switch is off, and only for the Musnad owner", () => {
  const ui = fs.readFileSync("app/js/hadith-translations-ui.js", "utf8");
  assert.match(ui, /if \(!translationsEnabled\(\)/);
  assert.match(ui, /collectionName !== "musnad-ahmad"/);
  assert.match(ui, /actions\.getTranslationOwnerSession\(\)/);
  const act = fs.readFileSync("app/js/hadith-study-actions.js", "utf8");
  assert.match(act, /effRoles\.includes\("owner"\)/, "a prime must not be given the tick");
});
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
