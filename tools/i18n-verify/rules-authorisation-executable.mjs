// MAP -- NO AUTHORISATION MAY SIT UNEXECUTABLE, AND NO WRITE MAY SIT
// UNAUTHORISED.
//
// Why this file exists. Three rounds in a row found the same defect by hand:
// an accepted Rules candidate authorised a field change that NO CODE COULD
// PERFORM.
//
//   P6-C  ADR-010 §5's retire-and-create had no retire function at all.
//   P6-D  `noteFolders` was create-only while the candidate's own comment said
//         "a folder may be renamed, reordered, re-parented or retired".
//   P5-F  a `noteSources` link could be created and never retired, though the
//         candidate says "a link may be retired" and its emulator suite had
//         already PROVEN the server allows it.
//   P6-E  a `notePlacements` `order` could never be changed -- with a composite
//         index already specified to serve exactly that ordering.
//
// Each was invisible to every existing suite, because every existing suite
// tests what the code DOES. Nothing compared what the Rules PERMIT against
// what the data layer can perform. This does, in both directions:
//
//   FORWARD   every field an accepted `allow update` may change must be
//             written by some data-layer update. Otherwise an accepted
//             decision is unexecutable.
//   BACKWARD  every field a data-layer update writes must be one that
//             `allow update` may change. Otherwise the write is denied in
//             production -- and a pure suite would never notice, because the
//             stub has no rules.
//
// It is deliberately DERIVED from the Rules text rather than from a list kept
// here. A new authorised field fails this check the day it is authorised.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { writePlan } from "../../app/js/hadith-names-model.js";

const root = path.resolve(process.argv[2] || process.cwd());
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
// UPDATED IN PLACE 11 Nov 2026 (QR Lead 46L): the Owner PUBLISHED the J136 effort Rules ("Rules Published", PCF MSA J136 n136d), so
// firestore.rules is now docs/proposals/word-effort.DEPLOYMENT-candidate.rules, which is the 9 Nov dua-keys file plus exactly three
// effort edits. The checks that pinned the dua-keys file byte for byte now pin the effort file byte for byte AND prove that
// taking those three edits out gives the dua-keys file again (stripEffort), so the "only the effort lines" claim stays checked.
const EFFORT_DEPLOYMENT = () => read("docs/proposals/word-effort.DEPLOYMENT-candidate.rules");
function stripEffort(text) {
  let t = text;
  const a = "'entries', 'effort',";
  assert.equal(t.split(a).length - 1, 1, "stripEffort: the 'effort' field-list edit is not present exactly once");
  t = t.replace(a, "'entries',");
  const b = "\n            && effortOk()";
  assert.equal(t.split(b).length - 1, 1, "stripEffort: the `&& effortOk()` edit is not present exactly once");
  t = t.replace(b, "");
  const lines = t.split("\n");
  const i = lines.findIndex((l) => l === "      function effortOk() {");
  assert.ok(i >= 7, "stripEffort: function effortOk() not found");
  assert.equal(lines[i - 7], "      }", "stripEffort: the added block does not start where expected");
  lines.splice(i - 7, 10);
  return lines.join("\n");
}
// UPDATED IN PLACE 14 Nov 2026 (Architect 103L): the Owner PUBLISHED the Dua groups Rules ("Rules published", 21:00Z 13 Nov 2026, to the
// Dua Lead; PCF MSA J104 line 26), so firestore.rules is now docs/proposals/dua-groups.DEPLOYMENT-candidate.rules: the word-effort file plus
// exactly the candidate's duaGroups block. The checks that pinned the effort file byte for byte now pin the groups file AND prove that
// taking that one block out gives the effort file again (stripGroups), so "only the duaGroups block was added" stays checked.
const GROUPS_DEPLOYMENT = () => read("docs/proposals/dua-groups.DEPLOYMENT-candidate.rules");
function stripGroups(text) {
  const cand = read("docs/proposals/dua-groups.candidate.rules");
  const block = cand.slice(cand.indexOf("    // ====="), cand.lastIndexOf("  }\n}"));
  assert.ok(block.length > 1000 && block.includes("match /duaGroups/"), "stripGroups: POSITIVE CONTROL, the candidate's block was not found");
  assert.equal(text.split("\n\n" + block).length - 1, 1, "stripGroups: the duaGroups block is not present exactly once");
  return text.replace("\n\n" + block, "\n");
}
// UPDATED IN PLACE 14 Nov 2026 (Architect 109L): the Owner PUBLISHED the Hadith names Rules (PCF MSA J106 S3 part 2), so firestore.rules
// is now docs/proposals/hadith-names.DEPLOYMENT-candidate.rules: the Dua groups file plus exactly the hadithNames block. The checks that
// pinned the groups file byte for byte now read stripNames(firestore.rules), which proves that taking that one block out gives the
// groups file again, so "only the hadithNames block was added" stays checked.
const NAMES_DEPLOYMENT = () => read("docs/proposals/hadith-names.DEPLOYMENT-candidate.rules");
function stripNames(text) {
  const cand = read("tests/firestore/hadith-names-v1.proposed.rules");
  const block = cand.slice(cand.indexOf("    // hadithNames/{tenantId} -- NEW."), cand.lastIndexOf("  }\n}"));
  assert.ok(block.length > 1000 && block.includes("match /hadithNames/"), "stripNames: POSITIVE CONTROL, the extract's block was not found");
  assert.equal(text.split("\n\n" + block).length - 1, 1, "stripNames: the hadithNames block is not present exactly once");
  return text.replace("\n\n" + block, "\n");
}
// UPDATED IN PLACE 16 Nov 2026 (Architect 114L): the Owner PUBLISHED the Bangla words Rules (PCF MSA J143, "J143 Rules published.",
// 16 Nov 2026), so firestore.rules is now docs/proposals/bangla-words.DEPLOYMENT-candidate.rules: the Hadith names file plus exactly
// the banglaWords block. The checks that pinned the names file byte for byte now read stripBangla(firestore.rules), which proves that
// taking that one block out gives the names file again, so "only the banglaWords block was added" stays checked.
const BANGLA_DEPLOYMENT = () => read("docs/proposals/bangla-words.DEPLOYMENT-candidate.rules");
function stripBangla(text) {
  const cand = read("docs/proposals/bangla-words.candidate.rules");
  const block = cand.slice(cand.indexOf("    // ====="), cand.lastIndexOf("  }\n}"));
  assert.ok(block.length > 1000 && block.includes("match /banglaWords/"), "stripBangla: POSITIVE CONTROL, the extract's block was not found");
  assert.equal(text.split("\n\n" + block).length - 1, 1, "stripBangla: the banglaWords block is not present exactly once");
  return text.replace("\n\n" + block, "\n");
}
// UPDATED IN PLACE 15 Dec 2026 (main chat's build thread, the Owner's "Build this feature with your proposals"): firestore.rules
// is now docs/proposals/study-time.DEPLOYMENT-candidate.rules, the Bangla words file plus exactly the study time block
// (studyTime, studyProfiles, userNames, studyLadder, appFeedback). The Deploy Firestore Rules workflow publishes it once the
// Owner approves the run. stripStudy() proves taking that one block out gives the Bangla words file again.
const STUDY_DEPLOYMENT = () => read("docs/proposals/study-time.DEPLOYMENT-candidate.rules");
function stripStudy(text) {
  const cand = read("docs/proposals/study-time.candidate.rules");
  const block = cand.slice(cand.indexOf("    // ====="), cand.lastIndexOf("  }\n}"));
  assert.ok(block.length > 1000 && block.includes("match /studyTime/{dayKey}"), "stripStudy: POSITIVE CONTROL, the candidate's block was not found");
  assert.equal(text.split("\n\n" + block).length - 1, 1, "stripStudy: the study time block is not present exactly once");
  return text.replace("\n\n" + block, "\n");
}

// 26 Dec 2026 (the Owner: "rules published"): the hadithTranslations block (Musnad AI translations, owner-only tick) is the LAST thing
// added to production, so firestore.rules is now docs/proposals/hadith-translations.DEPLOYMENT-candidate.rules, the study time file plus
// exactly that block. stripTranslations() takes it out again so every earlier byte-for-byte check below still compares like with like.
const TRANSLATIONS_DEPLOYMENT = () => read("docs/proposals/hadith-translations.DEPLOYMENT-candidate.rules");
function stripTranslations(text) {
  const marker = "\n\n    // =====================================================================\n    // MUSNAD AHMAD AI TRANSLATIONS";
  const i = text.indexOf(marker);
  assert.ok(i > 0, "stripTranslations: POSITIVE CONTROL, the hadithTranslations block was not found");
  assert.equal(text.split(marker).length - 1, 1, "stripTranslations: the hadithTranslations block is not present exactly once");
  assert.ok(text.slice(i).includes("match /hadithTranslations/{docId}"), "stripTranslations: the block does not hold the match");
  return text.slice(0, i + 1) + text.slice(text.lastIndexOf("  }\n}"));
}
// UPDATED 2 Jan 2027 (Architect 167): the Owner published the invite-only file (user guide read + Stumble save + invite
// only). firestore.rules is that file byte for byte; peeled, it is the 26 Dec file the checks below start from.
const INVITE_DEPLOYMENT = () => read("docs/proposals/2027-01-02-invite-only.DEPLOYMENT-candidate.rules");
const stripInvite = (rules) => (rules === INVITE_DEPLOYMENT() ? TRANSLATIONS_DEPLOYMENT() : rules);
const PUBLISHED_RULES = () => stripInvite(read("firestore.rules"));
const FR = () => stripTranslations(PUBLISHED_RULES());

let passed = 0, failed = 0;
function check(name, fn) {
  try {
    const r = fn();
    if (r && typeof r.then === "function") throw new TypeError("check() is synchronous.");
    passed++; console.log(`  PASS  ${name}`);
  } catch (e) {
    failed++; console.log(`  FAIL  ${name}\n        ${e.message}`);
  }
}

// The envelope stamps these on every document (I17). They are never a caller's
// to send, so they are not part of what a data-layer update must cover.
const ENVELOPE = new Set(["schemaVersion", "createdAt", "updatedAt", "createdBy"]);

const PHASE5 = "docs/governance/phase5-note-foundation-rules-candidate-2026-09-15.rules";
const PHASE6 = "docs/governance/phase6-journey-map-rules-candidate-2026-09-15.rules";
const PHASE4 = "docs/governance/phase4-activity-evidence-rules-candidate-2026-09-14.rules";

/**
 * Everything between `match /<collection>/{...} {` and the brace that closes it.
 *
 * The opening brace is the LAST one on the match line, not the first: a path
 * segment is itself written `{noteKey}`, so scanning forward from `match` finds
 * the wildcard's brace, closes on its own `}`, and returns a two-token block in
 * which nothing is found and everything passes. That is exactly how this file's
 * own first run reported five collections as create-only.
 */
function matchBlock(source, collectionPath) {
  const start = source.indexOf(`match /${collectionPath}`);
  assert.notEqual(start, -1, `no match block for ${collectionPath}`);
  const lineEnd = source.indexOf("\n", start);
  const open = source.lastIndexOf("{", lineEnd);
  assert.ok(open > start, `${collectionPath}: no opening brace on the match line`);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}" && --depth === 0) {
      const block = source.slice(open, i);
      assert.ok(block.length > 200, `${collectionPath}: block parsed as ${block.length} chars -- the parser is broken`);
      return block;
    }
  }
  throw new Error(`unterminated match block for ${collectionPath}`);
}

const idsIn = (text) => [...text.matchAll(/'([A-Za-z][A-Za-z0-9]*)'/g)].map((m) => m[1]);

/**
 * What an `allow update` on this collection may change.
 *
 * Two forms appear in these candidates and both are handled:
 *   - an explicit `affectedKeys().hasOnly([...])`, which says it outright;
 *   - a shape list minus the fields an `...IdentityUnchanged()` helper and
 *     `createdByFrozen()` freeze.
 * `allow update ... : if false` means create-only.
 */
function authorisedUpdate(source, collectionPath, identityFn) {
  const block = matchBlock(source, collectionPath);
  if (/allow update[^:]*:\s*if false/.test(block) || !/allow update/.test(block)) {
    return { updateAllowed: false, mutable: new Set() };
  }
  // `\s*`: the round 14 candidate wraps the call (`affectedKeys()` newline `.hasOnly([...])`).
  const affected = block.match(/affectedKeys\(\)\s*\.hasOnly\(\[([^\]]*)\]\)/);
  if (affected) {
    return {
      updateAllowed: true,
      mutable: new Set(idsIn(affected[1]).filter((f) => !ENVELOPE.has(f))),
    };
  }
  const shape = block.match(/keys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
  assert.ok(shape, `${collectionPath}: neither affectedKeys nor a shape list found`);
  const all = idsIn(shape[1]);
  assert.ok(all.length > 3, `${collectionPath}: shape list parsed as ${all.length} fields -- the parser is broken`);

  // The identity helper may live outside the match block (shared across
  // collections in the same file), so it is looked up in the whole source.
  const identity = source.match(new RegExp(`function ${identityFn}\\(\\)[\\s\\S]*?;\\s*\\n\\s*\\}`));
  assert.ok(identity, `${collectionPath}: ${identityFn}() not found`);
  const frozen = new Set([
    ...[...identity[0].matchAll(/d\(\)\.(?:get\(')?([A-Za-z][A-Za-z0-9]*)/g)].map((m) => m[1]),
    "createdBy",
  ]);
  assert.ok(frozen.size > 2, `${collectionPath}: ${identityFn}() parsed as ${frozen.size} frozen fields -- the parser is broken`);
  return {
    updateAllowed: true,
    mutable: new Set(all.filter((f) => !frozen.has(f) && !ENVELOPE.has(f))),
  };
}

/**
 * What an `allow create` on this collection permits and requires.
 *
 * `keys().hasOnly([...])` is the permitted set, `keys().hasAll([...])` the
 * required one. Both are inside the shape function, in that order.
 */
function authorisedCreate(source, collectionPath) {
  const block = matchBlock(source, collectionPath);
  // 9 Nov 2026 (R6): prefer the DOCUMENT's key list, `d().keys()`, because a helper earlier in a block (duaEdits' title check,
  // `t.keys().hasOnly(['en', 'bn'])`) can carry a hasOnly of its own. The size assertions below still catch a wrong pick.
  const only = block.match(/\bd\(\)\.keys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/) || block.match(/keys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
  const all = block.match(/\bd\(\)\.keys\(\)\.hasAll\(\[([\s\S]*?)\]\)/) || block.match(/keys\(\)\.hasAll\(\[([\s\S]*?)\]\)/);
  assert.ok(only, `${collectionPath}: no hasOnly list found`);
  assert.ok(all, `${collectionPath}: no hasAll list found`);
  const permitted = new Set(idsIn(only[1]));
  const required = new Set(idsIn(all[1]));
  assert.ok(permitted.size > 3, `${collectionPath}: hasOnly parsed as ${permitted.size} fields -- the parser is broken`);
  assert.ok(required.size > 3, `${collectionPath}: hasAll parsed as ${required.size} fields -- the parser is broken`);
  return { permitted, required };
}

// Small local helpers in the data layer expand into a fixed field set. They
// are resolved here rather than guessed, and asserted to still look like
// themselves -- a change to either would otherwise silently shrink the field
// sets this check compares.
function spreadHelpers(source) {
  const ownership = source.match(/function ownership\([\s\S]*?return \{([^}]*)\};/);
  const relation = source.match(/function relationBase\([\s\S]*?return \{([^}]*)\};/);
  assert.ok(ownership, "note-foundation.js: ownership() not found");
  assert.ok(relation, "note-foundation.js: relationBase() not found");
  const ownerFields = ownership[1].split(",").map((f) => f.trim().split(":")[0].trim()).filter(Boolean);
  assert.deepEqual(ownerFields.slice().sort(), ["ownerPersonId", "ownerUid", "tenantId"],
    "ownership() no longer returns the three fields this check resolves it to");
  assert.ok(relation[1].includes("ownership") && relation[1].includes("noteId"),
    "relationBase() no longer spreads ownership() plus noteId");
  return { owner: ownerFields, relationBase: [...ownerFields, "noteId"] };
}

/** Every field name any create of `tenantKey` in `source` writes, spreads resolved. */
function dataLayerCreates(source, tenantKey, helpers) {
  const results = [];
  const re = new RegExp(
    String.raw`(?:createDocument\(\s*\w+\s*,\s*TENANT\.` + tenantKey +
    String.raw`|transaction\.create\(\s*TENANT\.` + tenantKey + String.raw`)`, "g");
  for (const m of source.matchAll(re)) {
    // The payload is the balanced { … } that follows.
    const openBrace = source.indexOf("{", m.index + m[0].length);
    assert.notEqual(openBrace, -1, `${tenantKey}: no payload object after a create`);
    let depth = 0, i = openBrace;
    for (; i < source.length; i++) {
      if (source[i] === "{") depth++;
      else if (source[i] === "}" && --depth === 0) break;
    }
    const payload = source.slice(openBrace + 1, i);
    const fields = new Set();
    // `...ownership(...)` / `...owner` / `...relationBase(owner, noteId)`
    if (/\.\.\.\s*relationBase/.test(payload)) for (const f of helpers.relationBase) fields.add(f);
    if (/\.\.\.\s*(owner\b|ownership)/.test(payload)) for (const f of helpers.owner) fields.add(f);
    // `name: value` and bare `name` shorthand, at the payload's top level only.
    let d = 0, token = "";
    const flush = () => {
      const bare = token.trim();
      if (/^[A-Za-z][A-Za-z0-9]*$/.test(bare)) fields.add(bare);
      else {
        const kv = bare.match(/^([A-Za-z][A-Za-z0-9]*)\s*:/);
        if (kv) fields.add(kv[1]);
      }
      token = "";
    };
    for (const ch of payload) {
      if ("{[(".includes(ch)) d++;
      else if ("}])".includes(ch)) d--;
      if (ch === "," && d === 0) flush(); else token += ch;
    }
    flush();
    results.push(fields);
  }
  return results;
}

/** Every field name any `transaction.update(TENANT.X, …, { … })` in `source` writes. */
function dataLayerUpdates(source, tenantKey) {
  const fields = new Set();
  const re = new RegExp(String.raw`transaction\.update\(\s*TENANT\.${tenantKey}\s*,[^,]*,\s*\{([^}]*)\}`, "g");
  let hits = 0;
  for (const m of source.matchAll(re)) {
    hits++;
    for (const f of m[1].matchAll(/([A-Za-z][A-Za-z0-9]*)\s*:/g)) fields.add(f[1]);
    // `{ status }` and `{ order }` shorthand carry no colon.
    for (const f of m[1].split(",")) {
      const bare = f.trim();
      if (/^[A-Za-z][A-Za-z0-9]*$/.test(bare)) fields.add(bare);
    }
  }
  return { fields, hits };
}

const p4 = read(PHASE4), p5 = read(PHASE5), p6 = read(PHASE6);
const dataLayer = read("app/js/note-foundation.js");

// Siyagah round 7a (issue #458): `noteFolders` gains color/bold/sectionId and a
// NEW `noteSections` collection appears, in a candidate that is NOT published.
// The Phase 6 loop below keeps judging noteFolders against Phase 6 -- minus the
// fields the round 7 candidate ADDS -- and the ROUND 7 block at the end judges
// those, and noteSections, against the round 7 candidate, both directions.
const ROUND7 = "docs/governance/2026-10-01-siyagah-round7-DEPLOYMENT-candidate.rules";
const r7 = read(ROUND7);
const r7FolderUpdate = authorisedUpdate(r7, "noteFolders/", "folderIdentityUnchanged");
// `importSource` is in the shape list but the update rule pins it to the stored value inline
// (not inside the identity helper this parser reads), so it is frozen: say so, and prove it.
assert.ok(/d\(\)\.get\('importSource', null\) == resource\.data\.get\('importSource', null\)/.test(matchBlock(r7, "noteFolders/")),
  "the round 7 candidate no longer pins importSource on a folder update");
r7FolderUpdate.mutable.delete("importSource");
const r7AddedFolderFields = new Set([...r7FolderUpdate.mutable].filter((f) => !authorisedUpdate(p6, "noteFolders/", "folderIdentityUnchanged").mutable.has(f)));

/** `{ ... }` payloads of the batch form: `collectionName: TENANT.X, docId: ..., data: { ... }`, and the section helper's `fields: { ... }`. */
function dataLayerOtherUpdates(source, tenantKey) {
  const fields = new Set();
  let hits = 0;
  const take = (body) => {
    hits++;
    for (const f of body.split(",")) {
      const bare = f.trim().split(":")[0].trim();
      if (/^[A-Za-z][A-Za-z0-9]*$/.test(bare)) fields.add(bare);
    }
  };
  for (const m of source.matchAll(new RegExp(String.raw`(?<!creates\.push\(\{ )collectionName:\s*TENANT\.${tenantKey}\s*,[^{]*data:\s*\{([^}]*)\}`, "g"))) take(m[1]);
  // The section helper's and the tag helper's `fields: { ... }` live in two different regions of the file (the round 7b marker splits them), so one collection's fields are never read as the other's.
  const split = source.indexOf("Siyagah port round 7b");
  if (split < 0) throw new Error("rules-authorisation-executable: the round 7b marker moved in note-foundation.js");
  const region = tenantKey === "NOTE_SECTIONS" ? source.slice(0, split) : tenantKey === "NOTE_TAGS" ? source.slice(split) : null;
  if (region) for (const m of region.matchAll(/\bfields:\s*\{([^}]*)\}/g)) take(m[1].replace(/\([^)]*\)/g, ""));
  return { fields, hits };
}

const ROUND14_FLAGS = new Set(["pinned", "favourite", "archived", "finalised"]);

const COLLECTIONS = [
  { name: "notes",           rules: p5, matchPath: "notes/",           identity: "noteIdentityUnchanged",      tenantKey: "NOTES" },
  { name: "noteRevisions",   rules: p5, matchPath: "noteRevisions/",   identity: null,                          tenantKey: "NOTE_REVISIONS" },
  { name: "noteSources",     rules: p5, matchPath: "noteSources/",     identity: null,                          tenantKey: "NOTE_SOURCES" },
  { name: "noteFolders",     rules: p6, matchPath: "noteFolders/",     identity: "folderIdentityUnchanged",     tenantKey: "NOTE_FOLDERS" },
  { name: "notePlacements",  rules: p6, matchPath: "notePlacements/",  identity: "placementIdentityUnchanged",  tenantKey: "NOTE_PLACEMENTS" },
];

// --- POSITIVE CONTROL ------------------------------------------------------
// Without this the whole file can pass vacuously: one broken regex makes every
// mutable set empty, every forward assertion trivially true, and every
// backward assertion true as well. So first prove the parser reads something.
check("POSITIVE CONTROL: the parser really reads a mutable set out of the Rules", () => {
  const notes = authorisedUpdate(p5, "notes/", "noteIdentityUnchanged");
  assert.equal(notes.updateAllowed, true);
  assert.deepEqual([...notes.mutable].sort(), ["bodyHtml", "currentRevisionId", "status", "title"],
    "the notes rule's own comment says an update may change the title, the body, the status and the revision pointer -- and nothing else");
});

check("POSITIVE CONTROL: the parser really reads the data layer's update fields", () => {
  const { fields, hits } = dataLayerUpdates(dataLayer, "NOTES");
  assert.ok(hits >= 2, `expected at least 2 transaction.update calls on notes, found ${hits}`);
  assert.ok(fields.has("title") && fields.has("status"), `parsed ${[...fields]}`);
});

// --- the two directions ----------------------------------------------------
for (const { name, rules, matchPath, identity, tenantKey } of COLLECTIONS) {
  const { updateAllowed, mutable } = authorisedUpdate(rules, matchPath, identity);
  const { fields: writtenAll } = dataLayerUpdates(dataLayer, tenantKey);
  // The round 7 fields are judged against the round 7 candidate, in the ROUND 7 block below.
  // The four round 14 flags are judged against the round 14 candidate, in the ROUND 14 block below.
  const written = new Set([...writtenAll].filter((f) => (name !== "noteFolders" || !r7AddedFolderFields.has(f)) && (name !== "notes" || !ROUND14_FLAGS.has(f))));

  if (!updateAllowed) {
    check(`${name} is create-only in the Rules, so the data layer must not update it`, () => {
      assert.deepEqual([...written], [],
        `${name} is frozen after create, but the data layer writes ${[...written]} -- that write is denied in production`);
    });
    continue;
  }

  check(`FORWARD: every field ${name}'s accepted update may change is performable`, () => {
    const unexecutable = [...mutable].filter((f) => !written.has(f));
    assert.deepEqual(unexecutable, [],
      `the accepted Rules authorise changing ${unexecutable.join(", ")} on ${name}, and no data-layer update writes it -- an accepted decision nothing can perform`);
  });

  check(`BACKWARD: every field the data layer writes to ${name} is authorised`, () => {
    const unauthorised = [...written].filter((f) => !mutable.has(f));
    assert.deepEqual(unauthorised, [],
      `the data layer writes ${unauthorised.join(", ")} to ${name}, which the accepted Rules freeze -- that write is denied in production and no pure suite would notice`);
  });
}

// --- CREATE: every payload the data layer writes must fit its own shape ----
//
// The emulator suites prove the RULES are right, using their own fixtures. They
// do not prove the DATA LAYER's payload matches them. A create missing a
// `hasAll` field, or carrying one outside `hasOnly`, is denied in production
// and no pure suite notices -- the harness stub has no rules at all. Same class
// as the BACKWARD direction above, applied to create.
{
  const helpers = spreadHelpers(dataLayer);
  const evidenceStore = read("app/js/study-activity-evidence-store.js");

  check("POSITIVE CONTROL: the parser really reads a create payload", () => {
    const payloads = dataLayerCreates(dataLayer, "NOTE_FOLDERS", helpers);
    assert.equal(payloads.length, 1, `expected one noteFolders create, found ${payloads.length}`);
    assert.deepEqual([...payloads[0]].sort(),
      ["folderId", "name", "order", "ownerPersonId", "ownerUid", "parentFolderId", "semanticRole", "status", "tenantId"],
      "the spread of ownership() must be resolved, not skipped");
  });

  for (const { name, rules, matchPath, tenantKey } of COLLECTIONS) {
    const { permitted, required } = authorisedCreate(rules, matchPath);
    const payloads = dataLayerCreates(dataLayer, tenantKey, helpers);

    check(`${name}: the data layer really has a create for it`, () => {
      assert.ok(payloads.length > 0,
        `no create found for ${name} -- either the collection is written by nothing, or this parser stopped seeing it`);
    });

    payloads.forEach((fields, i) => {
      const withEnvelope = new Set([...fields, ...ENVELOPE]);
      check(`CREATE ${name}[${i}]: carries every field the accepted shape REQUIRES`, () => {
        const missing = [...required].filter((f) => !withEnvelope.has(f));
        assert.deepEqual(missing, [],
          `the accepted shape requires ${missing.join(", ")} on ${name}, and this create does not send it -- the write is denied in production`);
      });
      check(`CREATE ${name}[${i}]: carries nothing the accepted shape FORBIDS`, () => {
        const extra = [...fields].filter((f) => !permitted.has(f));
        assert.deepEqual(extra, [],
          `this create sends ${extra.join(", ")} to ${name}, which the accepted shape forbids -- the write is denied in production`);
      });
    });
  }

  // Phase 4 evidence is written by its own module, not the Note Foundation.
  {
    const { permitted, required } = authorisedCreate(p4, "activity/{activityKey}/evidence/");
    const built = evidenceStore.includes("buildStudyEvidenceDocument");
    check("CREATE Phase 4 evidence: its payload is built by the identity module, and that is where its shape is pinned", () => {
      assert.ok(built,
        "the evidence writer no longer builds its document through buildStudyEvidenceDocument() -- this check can no longer find the payload");
      const idModule = read("app/js/study-activity-evidence-id.js");
      const fn = idModule.slice(idModule.indexOf("export function buildStudyEvidenceDocument"));
      assert.ok(fn.length > 100, "buildStudyEvidenceDocument() not found");
      // It builds `const doc = { … }` and returns that, rather than returning
      // an object literal directly.
      const declared = fn.indexOf("const doc = {");
      assert.notEqual(declared, -1, "buildStudyEvidenceDocument() no longer builds `const doc = { … }`");
      const openBrace = fn.indexOf("{", declared);
      let depth = 0, i = openBrace;
      for (; i < fn.length; i++) {
        if (fn[i] === "{") depth++;
        else if (fn[i] === "}" && --depth === 0) break;
      }
      const fields = new Set([...fn.slice(openBrace + 1, i)
        .matchAll(/(?:^|,)\s*([A-Za-z][A-Za-z0-9]*)\s*(?::|,|$)/g)].map((m) => m[1]));
      assert.ok(fields.size > 3, `evidence payload parsed as ${fields.size} fields -- the parser is broken`);
      const withEnvelope = new Set([...fields, ...ENVELOPE]);
      assert.deepEqual([...required].filter((f) => !withEnvelope.has(f)), [],
        "the evidence writer omits a field its own accepted shape requires");
      assert.deepEqual([...fields].filter((f) => !permitted.has(f)), [],
        "the evidence writer sends a field its own accepted shape forbids");
    });
  }
}

// --- the ASSEMBLED deployment file must authorise the SAME things -----------
//
// The extracts are what the suites run against; the assembled file is what
// would actually be pasted into the Console. A divergence between them was
// already found once by hand (four helpers using defensive `.get(field,
// default)` reads where production reads the field directly), and the parser
// above makes this particular class of divergence cheap to rule out: if the
// assembled file authorises a DIFFERENT set of mutable fields, the data layer
// is correct against the extract and wrong against the thing deployed.
{
  const assembled = read("docs/governance/phase4-6-DEPLOYMENT-candidate-2026-09-17.rules");
  for (const { name, rules, matchPath, identity } of COLLECTIONS) {
    check(`the assembled deployment file authorises exactly the same updates on ${name}`, () => {
      const fromExtract = authorisedUpdate(rules, matchPath, identity);
      const fromDeployment = authorisedUpdate(assembled, matchPath, identity);
      assert.equal(fromDeployment.updateAllowed, fromExtract.updateAllowed,
        `${name}: the extract and the deployment file disagree about whether an update is allowed at all`);
      assert.deepEqual([...fromDeployment.mutable].sort(), [...fromExtract.mutable].sort(),
        `${name}: the file that would be PASTED authorises a different set of mutable fields than the extract every suite is run against`);
    });
  }
}

// --- ROUND 7 (Siyagah, issue #458): sections and folder look/section ---------
{
  const wrote = (tenantKey) => {
    const a = dataLayerUpdates(dataLayer, tenantKey), b = dataLayerOtherUpdates(dataLayer, tenantKey);
    return { fields: new Set([...a.fields, ...b.fields]), hits: a.hits + b.hits };
  };
  const journeyService = read("app/js/journey-map-service.js");
  void journeyService;

  check("POSITIVE CONTROL (round 7): the parser reads the round 7 candidate's added folder fields and the section update set", () => {
    assert.deepEqual([...r7AddedFolderFields].sort(), ["bold", "color", "sectionId"], `parsed ${[...r7AddedFolderFields]}`);
    const sections = authorisedUpdate(r7, "noteSections/", "sectionIdentityUnchanged");
    assert.equal(sections.updateAllowed, true);
    assert.deepEqual([...sections.mutable].sort(), ["bold", "color", "name", "order", "status"], `parsed ${[...sections.mutable]}`);
  });
  check("POSITIVE CONTROL (round 7): the parser reads the data layer's section and folder-look writes", () => {
    assert.ok(wrote("NOTE_SECTIONS").hits >= 4, `section writes found: ${wrote("NOTE_SECTIONS").hits}`);
    assert.ok(wrote("NOTE_SECTIONS").fields.has("name") && wrote("NOTE_SECTIONS").fields.has("status"), `parsed ${[...wrote("NOTE_SECTIONS").fields]}`);
    assert.ok(wrote("NOTE_FOLDERS").fields.has("color") && wrote("NOTE_FOLDERS").fields.has("sectionId"));
  });

  for (const [name, matchPath, identity, tenantKey] of [
    ["noteFolders", "noteFolders/", "folderIdentityUnchanged", "NOTE_FOLDERS"],
    ["noteSections", "noteSections/", "sectionIdentityUnchanged", "NOTE_SECTIONS"],
  ]) {
    const mutable = name === "noteFolders" ? r7FolderUpdate.mutable : authorisedUpdate(r7, matchPath, identity).mutable;
    const { fields: written } = wrote(tenantKey);
    check(`ROUND 7 FORWARD: every field the candidate lets ${name} update is written by some writer`, () => {
      const unexecutable = [...mutable].filter((f) => !written.has(f));
      assert.deepEqual(unexecutable, [], `the round 7 candidate authorises changing ${unexecutable.join(", ")} on ${name}, and no writer writes it`);
    });
    check(`ROUND 7 BACKWARD: every field a writer writes to ${name} is one the candidate allows`, () => {
      const unauthorised = [...written].filter((f) => !mutable.has(f));
      assert.deepEqual(unauthorised, [], `a writer sends ${unauthorised.join(", ")} to ${name}, which the round 7 candidate refuses -- denied in production once published`);
    });
  }

  check("POSITIVE CONTROL (round 7b): the parser reads the tag and tag-link update sets and the data layer's tag writes", () => {
    assert.deepEqual([...authorisedUpdate(r7, "noteTags/", "tagIdentityUnchanged").mutable].sort(), ["color", "name", "status"]);
    assert.deepEqual([...authorisedUpdate(r7, "noteTagLinks/", "tagLinkIdentityUnchanged").mutable].sort(), ["status"]);
    assert.ok(wrote("NOTE_TAGS").hits >= 3 && wrote("NOTE_TAGS").fields.has("name") && wrote("NOTE_TAGS").fields.has("color") && wrote("NOTE_TAGS").fields.has("status"), `parsed ${[...wrote("NOTE_TAGS").fields]}`);
    assert.ok(wrote("NOTE_TAG_LINKS").hits >= 2 && wrote("NOTE_TAG_LINKS").fields.has("status"), `parsed ${[...wrote("NOTE_TAG_LINKS").fields]}`);
  });
  for (const [name, matchPath, identity, tenantKey] of [
    ["noteTags", "noteTags/", "tagIdentityUnchanged", "NOTE_TAGS"],
    ["noteTagLinks", "noteTagLinks/", "tagLinkIdentityUnchanged", "NOTE_TAG_LINKS"],
  ]) {
    const mutable = authorisedUpdate(r7, matchPath, identity).mutable;
    const { fields: written } = wrote(tenantKey);
    check(`ROUND 7b FORWARD: every field the candidate lets ${name} update is written by some writer`, () => {
      const unexecutable = [...mutable].filter((f) => !written.has(f));
      assert.deepEqual(unexecutable, [], `the round 7 candidate authorises changing ${unexecutable.join(", ")} on ${name}, and no writer writes it`);
    });
    check(`ROUND 7b BACKWARD: every field a writer writes to ${name} is one the candidate allows`, () => {
      const unauthorised = [...written].filter((f) => !mutable.has(f));
      assert.deepEqual(unauthorised, [], `a writer sends ${unauthorised.join(", ")} to ${name}, which the round 7 candidate refuses`);
    });
    check(`ROUND 7b CREATE ${name}: carries every required field and nothing forbidden`, () => {
      const helpers = spreadHelpers(dataLayer);
      const { permitted, required } = authorisedCreate(r7, matchPath);
      const payloads = dataLayerCreates(dataLayer, tenantKey, helpers);
      assert.equal(payloads.length, 1, `expected one ${name} create, found ${payloads.length}`);
      const withEnvelope = new Set([...payloads[0], ...ENVELOPE]);
      // `color` is optional in the candidate (hasAll omits it) and the writer adds it conditionally.
      assert.deepEqual([...required].filter((f) => !withEnvelope.has(f)), [], `the ${name} create omits a required field`);
      assert.deepEqual([...payloads[0]].filter((f) => !permitted.has(f)), [], `the ${name} create sends a forbidden field`);
    });
  }

  check("ROUND 7 CREATE noteSections: carries every required field and nothing forbidden", () => {
    const helpers = spreadHelpers(dataLayer);
    const { permitted, required } = authorisedCreate(r7, "noteSections/");
    const payloads = dataLayerCreates(dataLayer, "NOTE_SECTIONS", helpers);
    assert.equal(payloads.length, 1, `expected one noteSections create, found ${payloads.length}`);
    const withEnvelope = new Set([...payloads[0], ...ENVELOPE]);
    assert.deepEqual([...required].filter((f) => !withEnvelope.has(f)), [], "the section create omits a required field");
    assert.deepEqual([...payloads[0]].filter((f) => !permitted.has(f)), [], "the section create sends a forbidden field");
  });
}

// --- ROUND 14 (Siyagah, issue #566, decision 66): note flags and noteLinks ----
// The Phase 5 notes loop above judges the content path (title/body/status/
// revision pointer). The four flags are authorised by the round 14 candidate's
// SECOND notes update rule, judged here, both directions. The flag writer builds
// its payload from NOTE_FLAG_KEYS (a loop, not a literal), so this block reads
// that list and the loop rather than a `{ ... }` payload.
{
  const r14 = read("docs/governance/2026-10-04-siyagah-round14-DEPLOYMENT-candidate.rules");
  const FLAGS = ["favourite", "finalised", "archived", "pinned"].sort();
  const notesR14 = authorisedUpdate(r14, "notes/", "noteIdentityUnchanged");
  const flagKeysDecl = dataLayer.match(/export const NOTE_FLAG_KEYS = Object\.freeze\(\[([^\]]*)\]\)/);
  const writerKeys = new Set(flagKeysDecl ? idsIn(flagKeysDecl[1].replace(/"/g, "'")) : []);
  const writerFn = dataLayer.slice(dataLayer.indexOf("export async function setNoteFlags"));
  const writerBody = writerFn.slice(0, writerFn.indexOf("\n}\n"));
  const linkWrites = dataLayerUpdates(dataLayer, "NOTE_LINKS");

  check("POSITIVE CONTROL (round 14): the parser reads the four flags out of the candidate and out of the flag writer", () => {
    assert.deepEqual([...notesR14.mutable].sort(), FLAGS, `candidate notes mutable set parsed as ${[...notesR14.mutable]}`);
    assert.deepEqual([...writerKeys].sort(), FLAGS, `NOTE_FLAG_KEYS parsed as ${[...writerKeys]}`);
    assert.ok(/for \(const key of NOTE_FLAG_KEYS\)/.test(writerBody) && /fields\[key\] = flags\[key\]/.test(writerBody)
      && /transaction\.update\(TENANT\.NOTES, docId, fields\)/.test(writerBody),
      "setNoteFlags no longer builds its update from NOTE_FLAG_KEYS -- this check can no longer see what it writes");
    assert.deepEqual([...authorisedUpdate(r14, "noteLinks/", "noteLinkIdentityUnchanged").mutable], ["status"]);
    assert.ok(linkWrites.hits >= 1 && linkWrites.fields.has("status"), `noteLinks writes parsed as ${[...linkWrites.fields]}`);
  });
  check("ROUND 14 FORWARD notes: every flag the candidate lets a Note update is written by the flag writer", () => {
    const unexecutable = [...notesR14.mutable].filter((f) => !writerKeys.has(f));
    assert.deepEqual(unexecutable, [], `the round 14 candidate authorises changing ${unexecutable.join(", ")} on notes and no writer writes it`);
  });
  check("ROUND 14 BACKWARD notes: every key the flag writer can send is one the candidate allows", () => {
    const unauthorised = [...writerKeys].filter((f) => !notesR14.mutable.has(f));
    assert.deepEqual(unauthorised, [], `the flag writer sends ${unauthorised.join(", ")} to notes, which the round 14 candidate refuses`);
    assert.ok(!/fields\.\w+\s*=/.test(writerBody), "the flag writer assigns a key other than through NOTE_FLAG_KEYS");
  });
  check("ROUND 14: the content writers never send a flag (flags move only on the flag path)", () => {
    const { fields } = dataLayerUpdates(dataLayer, "NOTES");
    assert.deepEqual(FLAGS.filter((f) => fields.has(f)), [], "a content write sends a flag -- the candidate's content path requires the flags unchanged");
  });
  const linksMutable = authorisedUpdate(r14, "noteLinks/", "noteLinkIdentityUnchanged").mutable;
  check("ROUND 14 FORWARD noteLinks: every field the candidate lets a link update is written by some writer", () => {
    assert.deepEqual([...linksMutable].filter((f) => !linkWrites.fields.has(f)), [], "a noteLinks field is authorised and nothing writes it");
  });
  check("ROUND 14 BACKWARD noteLinks: every field a writer updates on a link is one the candidate allows", () => {
    assert.deepEqual([...linkWrites.fields].filter((f) => !linksMutable.has(f)), [], "a writer updates a frozen noteLinks field -- denied in production once published");
  });
  check("ROUND 14 CREATE noteLinks: carries every required field and nothing forbidden", () => {
    const helpers = spreadHelpers(dataLayer);
    const { permitted, required } = authorisedCreate(r14, "noteLinks/");
    const payloads = dataLayerCreates(dataLayer, "NOTE_LINKS", helpers);
    assert.equal(payloads.length, 1, `expected one noteLinks create, found ${payloads.length}`);
    const withEnvelope = new Set([...payloads[0], ...ENVELOPE]);
    assert.deepEqual([...required].filter((f) => !withEnvelope.has(f)), [], "the noteLinks create omits a required field");
    assert.deepEqual([...payloads[0]].filter((f) => !permitted.has(f)), [], "the noteLinks create sends a forbidden field");
    assert.ok(payloads[0].has("fromNoteId") && payloads[0].has("toNoteId") && payloads[0].has("ownerPersonId"), `payload parsed as ${[...payloads[0]]}`);
  });
}

// --- Phase 4 evidence: create-only BY DESIGN, and it must stay so ----------
check("Phase 4 evidence is frozen after create, in the Rules and in the writer", () => {
  const { updateAllowed } = authorisedUpdate(p4, "activity/{activityKey}/evidence/", null);
  assert.equal(updateAllowed, false,
    "ADR-008's deduplication IS the document id -- an updatable evidence row would let a retry rewrite an accepted event");
  const store = read("app/js/study-activity-evidence-store.js");
  assert.ok(!/\bupdateDoc\b|transaction\.update\(/.test(store),
    "the evidence writer must only ever create -- I4, and I6 in spirit");
});

// --- ZAB (PCF J25, round Z1): the family Zab candidate vs app/js/zab-data.js -------------
// The data layer DECLARES every field it can write (ZAB_*_WRITES; zab-data.mjs proves that the declaration is
// complete by running every writer). Judged here against the candidate, both directions.
{
  const zabRules = read("docs/governance/2026-10-14-zab-candidate.rules");
  const zabSrc = read("app/js/zab-data.js");
  const declared = (name) => {
    const m = zabSrc.match(new RegExp(`export const ${name} = Object\\.freeze\\(\\[([\\s\\S]*?)\\]\\)`));
    assert.ok(m, `${name} not found in zab-data.js`);
    return new Set(idsIn(m[1].replace(/"/g, "'")));
  };
  for (const [coll, writesName] of [["zabPockets/", "ZAB_POCKET_WRITES"], ["zabItems/", "ZAB_ITEM_WRITES"]]) {
    const writes = declared(writesName);
    const { permitted, required } = authorisedCreate(zabRules, coll);
    const own = (set) => [...set].filter((f) => !ENVELOPE.has(f));
    check(`ZAB POSITIVE CONTROL (${coll}): the parsers read the candidate and the declared writes`, () => {
      assert.ok(writes.size >= 12 && permitted.has("tenantId") && required.has("tenantId") && writes.has("tenantId"),
        `parsed writes=${[...writes]} permitted=${[...permitted]}`);
    });
    check(`ZAB BACKWARD (${coll}): every field the data layer can write is one the candidate allows`, () => {
      assert.deepEqual([...writes].filter((f) => !permitted.has(f)), [], "denied in production once published");
    });
    check(`ZAB FORWARD (${coll}): every field the candidate allows is written by the data layer`, () => {
      assert.deepEqual(own(permitted).filter((f) => !writes.has(f)), [], "an authorised field no code can perform");
    });
    check(`ZAB REQUIRED (${coll}): every required field is one the data layer writes (or the envelope stamps)`, () => {
      assert.deepEqual(own(required).filter((f) => !writes.has(f)), []);
    });
    check(`ZAB UPDATE (${coll}): the candidate has no delete and the data layer has no delete`, () => {
      assert.match(matchBlock(zabRules, coll), /allow delete: if false;/);
      assert.ok(!/\bdeleteDoc\b|\.delete\(/.test(zabSrc), "zab-data.js must never delete");
    });
  }
}

// --- KEYS TO UNDERSTANDING (PCF J03, round K2): the ayahKeyMarks candidate vs app/js/ayah-keys-data.js ----
// Same shape as the Zab block: the data layer DECLARES every field it writes (AYAH_KEY_WRITES; ayah-keys.mjs
// proves the declaration), and the candidate's create lists are DERIVED from the Rules text.
{
  const akRules = read("docs/governance/2026-10-15-ayah-keys-candidate.rules");
  const akSrc = read("app/js/ayah-keys-data.js");
  const m = akSrc.match(/export const AYAH_KEY_WRITES = Object\.freeze\(\[([\s\S]*?)\]\)/);
  assert.ok(m, "AYAH_KEY_WRITES not found in ayah-keys-data.js");
  const writes = new Set(idsIn(m[1].replace(/"/g, "'")));
  const { permitted, required } = authorisedCreate(akRules, "ayahKeyMarks/");
  const own = (set) => [...set].filter((f) => !ENVELOPE.has(f));
  check("AYAH KEYS POSITIVE CONTROL: the parsers read the candidate and the declared writes", () => {
    assert.ok(writes.size === 4 && permitted.has("tenantId") && required.has("entries") && writes.has("entries"),
      `parsed writes=${[...writes]} permitted=${[...permitted]}`);
  });
  check("AYAH KEYS BACKWARD: every field the data layer can write is one the candidate allows", () => {
    assert.deepEqual([...writes].filter((f) => !permitted.has(f)), [], "denied in production once published");
  });
  check("AYAH KEYS FORWARD: every field the candidate allows is written by the data layer", () => {
    assert.deepEqual(own(permitted).filter((f) => !writes.has(f)), [], "an authorised field no code can perform");
  });
  check("AYAH KEYS REQUIRED: every required field is one the data layer writes (or the envelope stamps)", () => {
    assert.deepEqual(own(required).filter((f) => !writes.has(f)), []);
  });
  check("AYAH KEYS UPDATE: the data layer updates only `entries.<unit key>` paths, and the candidate lets `entries` and the envelope move", () => {
    // UPDATED IN PLACE (MSA · QR J136, 10 Nov 2026): there are now TWO update calls. toggleKey()'s is unchanged (one entries path). The new
    // setWordMarks()'s writes the word's entries path and, ONLY when WORD_EFFORT_RULES_PUBLISHED is true, an `effort.<unit key>` path; that
    // field is allowed by docs/proposals/word-effort.candidate.rules, not by the published Rules, and the next check holds the flag to that.
    const calls = akSrc.match(/updateDocument\(/g) || [];
    assert.equal(calls.length, 2, `expected two updateDocument calls (toggleKey, setWordMarks), found ${calls.length}`);
    assert.ok(akSrc.includes("{ [`entries.${unitKey}`]: keys }"), "toggleKey writes something other than one entries path");
    assert.ok(akSrc.includes("const fields = { [`entries.${unitKey}`]: next };"), "setWordMarks writes something other than the entries path first");
    assert.ok(akSrc.includes("const writeEffort = WORD_EFFORT_RULES_PUBLISHED &&"), "the effort write is no longer gated by WORD_EFFORT_RULES_PUBLISHED");
    assert.equal((akSrc.match(/`effort\.\$\{unitKey\}`/g) || []).length, 1, "the effort path must be written in exactly one place");
    const block = matchBlock(akRules, "ayahKeyMarks/");
    for (const frozen of ["tenantId", "scope", "surah", "createdBy"]) {
      assert.match(block, new RegExp(`d\\(\\)\\.${frozen} == resource\\.data\\.${frozen}`), `${frozen} is not frozen on update`);
    }
  });
  // MSA · QR J136: the flag and the published Rules must agree. The data layer may send `effort` only if production allows it.
  check("AYAH KEYS EFFORT: WORD_EFFORT_RULES_PUBLISHED is true ONLY if the published ayahKeyMarks block allows `effort` (the Owner publishes; the flag follows)", () => {
    const flag = /export const WORD_EFFORT_RULES_PUBLISHED = true;/.test(read("app/js/word-effort.js"));
    const publishedHasEffort = /'effort'/.test(matchBlock(read("firestore.rules"), "ayahKeyMarks/"));
    assert.ok(!flag || publishedHasEffort, "the flag says the Rules are published, but firestore.rules' ayahKeyMarks block does not allow `effort`: every Already Known / Very Hard save would be DENIED in production");
    assert.ok(/CANDIDATE, NOT PUBLISHED/.test(read("docs/proposals/word-effort.candidate.rules")) || publishedHasEffort, "the candidate no longer says it is unpublished");
  });
  check("AYAH KEYS DELETE: the candidate has no delete and the data layer has no delete", () => {
    assert.match(matchBlock(akRules, "ayahKeyMarks/"), /allow delete: if false;/);
    assert.ok(!/\bdeleteDoc\b|\.delete\(|deleteField/.test(akSrc), "ayah-keys-data.js must never delete");
  });
  // UPDATED IN PLACE 5 Nov 2026: the Owner PUBLISHED this candidate in study-monitoring (~6:20 am Sydney, PCF MSA J03
  // k4rules1104), so the repository's firestore.rules was made the same file. This check used to assert the opposite
  // ("the candidate is NOT published"); it now asserts what production carries, byte for byte.
  // UPDATED IN PLACE again 8 Nov 2026: the Owner then published the Dua saving Rules (PCF MSA J104 line 20), whose
  // deployment file is the Keys file plus three Dua blocks, so firestore.rules is no longer the Keys file byte for byte.
  // What production carries of the Keys rules is now asserted block by block: both Keys blocks are the published ones.
  check("AYAH KEYS: firestore.rules carries the published ayahKeyMarks block, unchanged (the Owner published it 5 Nov 2026)", () => {
    const live = read("firestore.rules");
    assert.ok(/match \/ayahKeyMarks\//.test(live), "firestore.rules does not carry ayahKeyMarks");
    // 11 Nov 2026: the published block is the Keys block plus the effort edits, so compare it with the effort edits taken out.
    assert.equal(matchBlock(stripEffort(live), "ayahKeyMarks/"), matchBlock(akRules, "ayahKeyMarks/"), "firestore.rules' ayahKeyMarks block differs (beyond the effort edits) from docs/governance/2026-10-15-ayah-keys-candidate.rules, which is what production carries");
  });

  // K0 (4 Nov 2026): the same marks on a hadith and its words, hadithKeyMarks, in the SAME candidate file.
  const hm = akSrc.match(/export const HADITH_KEY_WRITES = Object\.freeze\(\[([\s\S]*?)\]\)/);
  assert.ok(hm, "HADITH_KEY_WRITES not found in ayah-keys-data.js");
  const hwrites = new Set(idsIn(hm[1].replace(/"/g, "'")));
  const h = authorisedCreate(akRules, "hadithKeyMarks/");
  check("HADITH KEYS POSITIVE CONTROL: the parsers read the hadith block and the declared writes", () => {
    assert.ok(hwrites.size === 4 && h.permitted.has("collection") && h.required.has("entries") && !h.permitted.has("surah"),
      `parsed writes=${[...hwrites]} permitted=${[...h.permitted]}`);
  });
  check("HADITH KEYS BACKWARD: every field the data layer can write is one the candidate allows", () => {
    assert.deepEqual([...hwrites].filter((f) => !h.permitted.has(f)), [], "denied in production once published");
  });
  check("HADITH KEYS FORWARD: every field the candidate allows is written by the data layer", () => {
    assert.deepEqual(own(h.permitted).filter((f) => !hwrites.has(f)), [], "an authorised field no code can perform");
  });
  check("HADITH KEYS REQUIRED: every required field is one the data layer writes (or the envelope stamps)", () => {
    assert.deepEqual(own(h.required).filter((f) => !hwrites.has(f)), []);
  });
  check("AYAH KEYS + HADITH KEYS REQUIRED BOTH WAYS: every field the data layer creates with is one the candidate REQUIRES (a create never omits an identity field)", () => {
    assert.deepEqual([...writes].filter((f) => !required.has(f)), [], "ayahKeyMarks");
    assert.deepEqual([...hwrites].filter((f) => !h.required.has(f)), [], "hadithKeyMarks");
  });
  check("HADITH KEYS UPDATE: the identity fields are frozen on update, and there is no delete", () => {
    const block = matchBlock(akRules, "hadithKeyMarks/");
    for (const frozen of ["tenantId", "scope", "collection", "createdBy"]) {
      assert.match(block, new RegExp(`d\\(\\)\\.${frozen} == resource\\.data\\.${frozen}`), `${frozen} is not frozen on update`);
    }
    assert.match(block, /allow delete: if false;/);
  });
  check("HADITH KEYS: firestore.rules carries the published hadithKeyMarks block (the Owner published it 5 Nov 2026)", () => {
    assert.equal(matchBlock(read("firestore.rules"), "hadithKeyMarks/"), matchBlock(akRules, "hadithKeyMarks/"), "firestore.rules' hadithKeyMarks block differs from the published candidate");
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// DUA SAVING (PCF MSA J104 tick 9 = A, 8 Nov 2026): docs/proposals/dua-saving.candidate.rules -- duaPlans (D10), duaEdits
// (D03/D05), duaShares (D15). A CANDIDATE with NO WRITER yet: the Dua Lead's round R6 builds the writers after the Owner
// publishes. So the forward/backward comparison cannot run yet, and these checks pin that state instead. The day a writer
// or a published block appears, the PENDING check below fails by name, and the forward/backward checks must be added here
// (as for ayahKeyMarks / hadithKeyMarks above) before that round is accepted.
{
  const dua = read("docs/proposals/dua-saving.candidate.rules");
  const DUA = ["duaPlans", "duaEdits", "duaShares"];
  check("DUA SAVING: the candidate governs exactly duaPlans, duaEdits and duaShares, each with no delete and pinned identity on update", () => {
    const blocks = [...new Set([...dua.matchAll(/match \/(\w+)\//g)].map((m) => m[1]))].filter((n) => n !== "databases");
    assert.deepEqual(blocks, DUA);
    for (const c of DUA) assert.match(matchBlock(dua, `${c}/`), /allow delete: if false;/, `${c} may delete`);
    assert.match(matchBlock(dua, "duaPlans/"), /d\(\)\.personId == resource\.data\.personId/);
    assert.match(matchBlock(dua, "duaEdits/"), /d\(\)\.duaKey == resource\.data\.duaKey/);
    assert.match(matchBlock(dua, "duaShares/"), /allow update: if false;/);
  });
  // UPDATED IN PLACE 8 Nov 2026 (Architect 88L): the Owner PUBLISHED the deployment file in study-monitoring (PCF MSA
  // J104 line 20, n104pub) and firestore.rules was made that file byte for byte, as 25b30cdc did for the Keys rules.
  // These two checks used to assert "the deployment file is firestore.rules + three blocks" and "DUA SAVING PENDING:
  // not published"; they now assert what production carries. The no-writer half stays until the Dua Lead's round R6.
  // UPDATED IN PLACE again 9 Nov 2026 (Architect 89L): the Owner then PUBLISHED the Hisn/Qur'anic dua-key change (PCF MSA
  // J104 line 24, n104pub2, "Rule Published.", 22:05Z), so production now carries the dua-keys file, which is the 8 Nov
  // file with the duaKey pattern widened in duaEdits and duaShares. The DUA KEYS checks below pin that difference exactly.
  check("INVITE ONLY PUBLISHED: firestore.rules IS the 2 Jan 2027 file, and it changes only the blocks it says it changes", () => {
    const now = read("firestore.rules"), before = TRANSLATIONS_DEPLOYMENT();
    assert.equal(now, INVITE_DEPLOYMENT(), "firestore.rules is not the published invite-only file");
    const names = (t) => [...new Set([...t.matchAll(/^    match \/([A-Za-z0-9]+\/)/gm)].map((m) => m[1]))];
    // Each top-level block from its match line to its closing brace, comments aside (some are too small for matchBlock()).
    const block = (t, n) => (t.match(new RegExp(`^    match \\/${n.slice(0, -1)}\\/[^\\n]*\\{[\\s\\S]*?^    \\}`, "m"))?.[0] || "").replace(/^\s*\/\/.*$/gm, "").replace(/\s+/g, " ");
    const added = names(now).filter((n) => !names(before).includes(n));
    assert.deepEqual(added.sort(), ["stumblePrompts/", "stumbleTerms/"]);
    assert.deepEqual(names(before).filter((n) => !names(now).includes(n)), []);
    for (const n of names(before)) assert.ok(block(before, n).length > 20, `${n}: block not found`);
    const changed = names(before).filter((n) => block(now, n) !== block(before, n));
    assert.deepEqual(changed.sort(), ["appSettings/", "tenantMemberUids/", "tenantPeople/", "tenants/"]);
    assert.ok(/allow create: if isPlatformAdmin\(\) && request\.resource\.data\.createdByUid == myUid\(\);/.test(block(now, "tenants/")), "anyone can open an account again");
  });
  check("DUA SAVING: firestore.rules IS the published deployment file (now the dua-keys file), and carries the candidate's three blocks, the duaKey pattern widened", () => {
    const dep = read("docs/proposals/dua-keys-hisn-quran.DEPLOYMENT-candidate.rules");
    assert.equal(PUBLISHED_RULES(), TRANSLATIONS_DEPLOYMENT(), "firestore.rules differs from docs/proposals/hadith-translations.DEPLOYMENT-candidate.rules, which production carries since 26 Dec 2026");
    assert.equal(FR(), STUDY_DEPLOYMENT(), "firestore.rules, with the hadithTranslations block taken out, differs from docs/proposals/study-time.DEPLOYMENT-candidate.rules");
    assert.equal(stripStudy(FR()), BANGLA_DEPLOYMENT(), "firestore.rules, with the study time block taken out, differs from docs/proposals/bangla-words.DEPLOYMENT-candidate.rules, which is what production carries since 16 Nov 2026");
    assert.equal(stripBangla(stripStudy(FR())), NAMES_DEPLOYMENT(), "firestore.rules, with the banglaWords block taken out, differs from docs/proposals/hadith-names.DEPLOYMENT-candidate.rules");
    const live = stripNames(stripBangla(stripStudy(FR())));
    assert.equal(live, GROUPS_DEPLOYMENT(), "firestore.rules, with the hadithNames block taken out, differs from docs/proposals/dua-groups.DEPLOYMENT-candidate.rules");
    assert.equal(stripGroups(live), EFFORT_DEPLOYMENT(), "firestore.rules, with the duaGroups block taken out, differs from docs/proposals/word-effort.DEPLOYMENT-candidate.rules");
    assert.equal(stripEffort(stripGroups(live)), dep, "firestore.rules, with the duaGroups block and the three effort edits taken out, differs from docs/proposals/dua-keys-hisn-quran.DEPLOYMENT-candidate.rules");
    const OLDP = "d().duaKey.matches('^([0-9]{1,6}|new-[A-Za-z0-9_-]{6,40})$')";
    const NEWP = "d().duaKey.matches('^([0-9]{1,6}|new-[A-Za-z0-9_-]{6,40}|hisn-[0-9]{1,3}-[0-9]{1,3}|quran-[0-9]{1,3}-[0-9]{1,3}(-[0-9]{1,3})?)$')";
    for (const c of DUA) assert.equal(matchBlock(live, `${c}/`).replaceAll(NEWP, () => OLDP), matchBlock(dua, `${c}/`), `firestore.rules' ${c} block differs from the candidate beyond the widened duaKey pattern`);
    assert.ok(live.includes("    // PCF MSA J104 (Dua module)"), "the Dua section header is missing");
  });
  // UPDATED IN PLACE 9 Nov 2026 (Dua Lead, round R6): the writers exist now (app/js/dua-saving-data.js), so "NO WRITER YET"
  // is replaced by the forward/backward comparison, as for ayahKeyMarks / hadithKeyMarks above. The data layer DECLARES
  // every field it writes (DUA_*_WRITES; dua-saving-data.mjs proves the declaration by running every writer); the
  // published block's create lists are DERIVED from the Rules text in firestore.rules.
  const duaSrc = read("app/js/dua-saving-data.js");
  const live = read("firestore.rules");
  const declared = (name) => {
    const m = duaSrc.match(new RegExp(`export const ${name} = Object\\.freeze\\(\\[([\\s\\S]*?)\\]\\)`));
    assert.ok(m, `${name} not found in dua-saving-data.js`);
    return new Set(idsIn(m[1].replace(/"/g, "'")));
  };
  const ownOf = (set) => [...set].filter((f) => !ENVELOPE.has(f));
  for (const [coll, writesName, optional] of [["duaPlans/", "DUA_PLAN_WRITES", []], ["duaEdits/", "DUA_EDIT_WRITES", ["added"]], ["duaShares/", "DUA_SHARE_WRITES", []]]) {
    const writes = declared(writesName);
    const { permitted, required } = authorisedCreate(live, coll);
    check(`DUA SAVING POSITIVE CONTROL (${coll}): the parsers read the published block and the declared writes`, () => {
      assert.ok(writes.size >= 4 && permitted.has("tenantId") && required.has("tenantId") && writes.has("tenantId"),
        `parsed writes=${[...writes]} permitted=${[...permitted]} required=${[...required]}`);
    });
    check(`DUA SAVING BACKWARD (${coll}): every field the data layer can write is one the published Rules allow`, () => {
      assert.deepEqual([...writes].filter((f) => !permitted.has(f)), [], "denied in production");
    });
    check(`DUA SAVING FORWARD (${coll}): every field the published Rules allow is written by the data layer`, () => {
      assert.deepEqual(ownOf(permitted).filter((f) => !writes.has(f)), [], "an authorised field no code can perform");
    });
    check(`DUA SAVING REQUIRED (${coll}): every required field is one the data layer writes (or the envelope stamps)`, () => {
      assert.deepEqual(ownOf(required).filter((f) => !writes.has(f)), []);
    });
    check(`DUA SAVING REQUIRED BOTH WAYS (${coll}): every field the data layer creates with is REQUIRED, bar the optional ${optional.join(", ") || "(none)"}`, () => {
      assert.deepEqual([...writes].filter((f) => !required.has(f) && !optional.includes(f)), [], "a create could omit an identity field");
    });
  }
  check("DUA SAVING UPDATE/DELETE: the data layer never deletes, and the published blocks have no delete", () => {
    assert.ok(!/\bdeleteDoc\b|\.delete\(|deleteField/.test(duaSrc), "dua-saving-data.js must never delete");
    for (const c of DUA) assert.match(matchBlock(live, `${c}/`), /allow delete: if false;/, `${c} may delete`);
    assert.match(matchBlock(live, "duaShares/"), /allow update: if false;/, "a share record must not be editable");
    assert.ok(/updateDocument\(db, TENANT\.DUA_PLANS/.test(duaSrc) && /updateDocument\(db, TENANT\.DUA_EDITS/.test(duaSrc), "expected updates of plans and edits");
    assert.ok(!/updateDocument\(db, TENANT\.DUA_SHARES/.test(duaSrc), "a share must never be updated");
  });
  check("DUA SAVING PLAN KEYS: the duaKey pattern the data layer enforces for edits and shares is EXACTLY the one the published Rules pin (so a key the layer accepts is never denied)", () => {
    const ruleP = (blk) => { const x = blk.match(/d\(\)\.duaKey\.matches\('([^']+)'\)/); assert.ok(x, "no duaKey pattern in the block"); return x[1]; };
    const src = (duaSrc.match(/const DUA_KEY = \/(.+)\/;/) || [])[1];
    assert.ok(src, "DUA_KEY not found in dua-saving-data.js");
    assert.equal(src, ruleP(matchBlock(live, "duaEdits/")), "the data layer's duaKey pattern differs from duaEdits'");
    assert.equal(src, ruleP(matchBlock(live, "duaShares/")), "the data layer's duaKey pattern differs from duaShares'");
  });
  check("DUA SAVING PLAN KEYS: the key vocabulary the data layer declares is the one the Owner's tick (J104 line 23) records, and the duaPlans block does NOT inspect plan keys", () => {
    const forms = (duaSrc.match(/DUA_PLAN_KEY_FORMS = Object\.freeze\(\[([\s\S]*?)\]\);/) || [])[1];
    assert.ok(forms, "DUA_PLAN_KEY_FORMS not found");
    assert.deepEqual([...forms.matchAll(/"([^"]+)"/g)].map((x) => x[1]), ["<number>", "new-<id>", "hisn-<chapter>-<entry>", "quran-<surah>-<ayah>[-<ayah>]"]);
    assert.ok(!/hisn|quran/i.test(matchBlock(live, "duaPlans/").replace(/\/\/.*$/gm, "")), "the published duaPlans block now names a Hisn or Qur'an key: update this check");
  });
  check("DUA SAVING: the only app code naming a Dua collection is the data layer and collections.js", () => {
    const names = [];
    const walk = (dir) => { for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const p = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(p);
      else if (/\.(js|html)$/.test(e.name) && DUA.some((c) => new RegExp(`["'\`]${c}["'\`]`).test(read(p)))) names.push(p);
    } };
    walk("app");
    assert.deepEqual(names.sort(), ["app/js/collections.js"], `unexpected files name a Dua collection: ${names.join(", ")}`);
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// DUA KEYS FOR HISN AL-MUSLIM AND QUR'ANIC DUAS (PCF MSA J104 line 23, the Owner 9 Nov 2026: Part 1 = A, Part 2 = D, option
// B): docs/proposals/dua-keys-hisn-quran.DEPLOYMENT-candidate.rules is today's firestore.rules with the duaKey pattern
// widened in duaEdits and duaShares ONLY (plus one comment line). A CANDIDATE, NOT PUBLISHED. These checks pin that it is
// exactly that and nothing more. UPDATED IN PLACE 9 Nov 2026 (Architect 89L): the Owner PUBLISHED it (J104 line 24,
// "Rule Published.", 22:05Z) and firestore.rules was made that file byte for byte; the "candidate vs firestore.rules"
// comparisons now compare it with the 8 Nov published file, and PENDING became PUBLISHED.
{
  const KEYS = "docs/proposals/dua-keys-hisn-quran.DEPLOYMENT-candidate.rules";
  const OLD = "d().duaKey.matches('^([0-9]{1,6}|new-[A-Za-z0-9_-]{6,40})$')";
  const NEW = "d().duaKey.matches('^([0-9]{1,6}|new-[A-Za-z0-9_-]{6,40}|hisn-[0-9]{1,3}-[0-9]{1,3}|quran-[0-9]{1,3}-[0-9]{1,3}(-[0-9]{1,3})?)$')";
  const live = read("docs/proposals/dua-saving.DEPLOYMENT-candidate.rules");   // the 8 Nov published file it was built on
  const cand = read(KEYS);
  check("DUA KEYS: the candidate is the 8 Nov published file with exactly the two duaKey pattern lines changed and one comment line added", () => {
    const a = live.split("\n"), b = cand.split("\n");
    assert.equal(b.length, a.length + 1, `line count: 8 Nov file ${a.length}, candidate ${b.length}`);
    const added = b.findIndex((l, i) => l !== a[i]);
    assert.ok(added > 0 && b[added].startsWith("    //") && /hisn-<chapter>-<entry>/.test(b[added]), `the first differing line is not the added comment: ${b[added]}`);
    const rest = b.slice(0, added).concat(b.slice(added + 1));
    const changed = rest.map((l, i) => [i, a[i], l]).filter(([, x, y]) => x !== y);
    assert.equal(changed.length, 2, `expected 2 changed lines, saw ${changed.length}`);
    for (const [, x, y] of changed) {
      assert.equal(x.trim(), `&& d().duaKey is string && ${OLD}`);
      assert.equal(y.trim(), `&& d().duaKey is string && ${NEW}`);
    }
  });
  check("DUA KEYS: the widened pattern sits in duaEdits and duaShares and nowhere else; duaPlans and every other block are unchanged", () => {
    assert.equal(cand.split(NEW).length - 1, 2, "the widened pattern must occur exactly twice");
    assert.equal(cand.split(OLD).length - 1, 0, "the old pattern survives somewhere in the candidate");
    assert.equal(live.split(OLD).length - 1, 2, "POSITIVE CONTROL: the 8 Nov published file carries the old pattern twice");
    assert.ok(matchBlock(cand, "duaEdits/").includes(NEW) && matchBlock(cand, "duaShares/").includes(NEW));
    assert.equal(matchBlock(cand, "duaPlans/"), matchBlock(live, "duaPlans/"));
  });
  check("DUA KEYS: a hisn- / quran- dua is not \"added\" -- the `added` rule is the published one, unchanged", () => {
    const rule = "&& (('added' in d()) == d().duaKey.matches('^new-.*$'))";
    assert.ok(matchBlock(cand, "duaEdits/").includes(rule) && matchBlock(live, "duaEdits/").includes(rule));
  });
  // UPDATED IN PLACE 9 Nov 2026 (Dua Lead, with the follow-up on the Owner's line 24): the data layer no longer keeps the two new forms
  // in a separate PLAN_KEY_EXTRA; the one DUA_KEY carries them (Rules and marks share one vocabulary), so this asserts the SAME forms
  // inside DUA_KEY. It is stricter than before: it fails if the forms are missing, not only if a constant is absent.
  check("DUA KEYS: the candidate's new forms are inside the app's DUA_KEY, which declares DUA_PLAN_KEY_FORMS", () => {
    const src = read("app/js/dua-saving-data.js");
    assert.ok(/DUA_PLAN_KEY_FORMS/.test(src), "dua-saving-data.js does not declare DUA_PLAN_KEY_FORMS");
    const m = src.match(/const DUA_KEY = \/\^\((.*)\)\$\/;/);
    assert.ok(m, "dua-saving-data.js: DUA_KEY not found");
    assert.ok(m[1].endsWith("|hisn-[0-9]{1,3}-[0-9]{1,3}|quran-[0-9]{1,3}-[0-9]{1,3}(-[0-9]{1,3})?"), "the app's DUA_KEY lacks the candidate's new forms: " + m[1]);
  });
  check("DUA KEYS PUBLISHED: firestore.rules IS the dua-keys file, byte for byte (the Owner published it, 9 Nov 2026)", () => {
    const fr = stripNames(stripBangla(stripStudy(FR())));
    assert.equal(stripEffort(stripGroups(fr)), cand, "firestore.rules, with the duaGroups block and the effort edits taken out, differs from the published dua-keys file");
    assert.equal(fr.split(NEW).length - 1, 2, "firestore.rules does not carry the widened pattern twice");
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// DUA GROUPS (PCF MSA J104 line 25, the Owner's tick 13 Nov 2026; prepared by the Architect 102L): docs/proposals/
// dua-groups.candidate.rules -- duaGroups/{tenantId}__{ownerKey}, ownerKey "admin" or a personId. A CANDIDATE with NO
// WRITER yet at first; since 13 Nov 2026 the Owner has published it and the Dua Lead's writer exists, so the checks below are the
// forward/backward ones (see the UPDATED IN PLACE note).
{
  const cand = read("docs/proposals/dua-groups.candidate.rules");
  const dep = read("docs/proposals/dua-groups.DEPLOYMENT-candidate.rules");
  const live = stripBangla(stripStudy(FR())); // 16 Nov 2026 (Architect 114L): the banglaWords block, published after this one, taken out
  const blockOf = (src) => src.slice(src.indexOf("    // ====="), src.lastIndexOf("  }\n}")); // the candidate holds one block, opened by its header rule
  check("DUA GROUPS: the candidate governs exactly duaGroups, with no delete, no list, and tenantId/ownerKey/createdBy pinned on update", () => {
    const blocks = [...new Set([...cand.matchAll(/match \/(\w+)\//g)].map((m) => m[1]))].filter((n) => n !== "databases");
    assert.deepEqual(blocks, ["duaGroups"]);
    const b = matchBlock(cand, "duaGroups/");
    assert.match(b, /allow delete: if false;/);
    assert.ok(!b.split("\n").filter((l) => !/^\s*\/\//.test(l)).some((l) => /^\s*allow [^:]*\blist\b/.test(l)), "duaGroups must be read by id only");
    for (const f of ["tenantId", "ownerKey", "createdBy"]) assert.match(b, new RegExp(`d\\(\\)\\.${f} == resource\\.data\\.${f}`), `${f} not pinned`);
  });
  // UPDATED IN PLACE 13 Nov 2026 (Dua Lead; the Owner published the duaGroups Rules the same day, "Rules published"): the writer exists
  // now (app/js/dua-saving-data.js, saveDuaGroups), so "PENDING" is replaced by the forward/backward comparison, as for DUA SAVING
  // above. Until the repository's firestore.rules is synced to the text the Owner pasted, the block is read from the deployment file
  // (docs/proposals/dua-groups.DEPLOYMENT-candidate.rules); the day firestore.rules carries it, the same checks read firestore.rules.
  check("DUA GROUPS: the deployment file is the published text: firestore.rules unchanged + exactly the candidate's block, OR (once synced) firestore.rules itself", () => {
    const i = live.lastIndexOf("  }\n}");
    const block = blockOf(cand);
    assert.ok(block.length > 1000 && block.includes("match /duaGroups/"), "POSITIVE CONTROL: the candidate's block was not found");
    // Architect 103L, 14 Nov 2026: once synced, the construction is still proved (stripGroups gives the effort file back).
    if (live.includes("match /duaGroups/")) { assert.equal(live.includes("match /hadithNames/") ? stripNames(live) : live, dep, "firestore.rules carries duaGroups but is not the published deployment file"); assert.equal(stripGroups(dep), EFFORT_DEPLOYMENT(), "the deployment file is not the effort file plus exactly the candidate's block"); }
    else assert.equal(dep, live.slice(0, i).replace(/\n+$/, "") + "\n\n" + block + live.slice(i));
  });
  const published = live.includes("match /duaGroups/") ? live : dep;
  const gSrc = read("app/js/dua-saving-data.js");
  const gDeclared = (() => {
    const m = gSrc.match(/export const DUA_GROUP_WRITES = Object\.freeze\(\[([\s\S]*?)\]\)/);
    assert.ok(m, "DUA_GROUP_WRITES not found in dua-saving-data.js");
    return new Set(idsIn(m[1].replace(/"/g, "'")));
  })();
  const gOwn = (set) => [...set].filter((f) => !ENVELOPE.has(f));
  const gAuth = authorisedCreate(published, "duaGroups/");
  check("DUA GROUPS POSITIVE CONTROL: the parsers read the published block and the declared writes", () => {
    assert.ok(gDeclared.size >= 3 && gAuth.permitted.has("tenantId") && gAuth.required.has("tenantId") && gDeclared.has("tenantId"), `writes=${[...gDeclared]} permitted=${[...gAuth.permitted]} required=${[...gAuth.required]}`);
  });
  check("DUA GROUPS BACKWARD: every field the data layer can write is one the published Rules allow", () => {
    assert.deepEqual([...gDeclared].filter((f) => !gAuth.permitted.has(f)), [], "denied in production");
  });
  check("DUA GROUPS FORWARD: every field the published Rules allow is written by the data layer", () => {
    assert.deepEqual(gOwn(gAuth.permitted).filter((f) => !gDeclared.has(f)), [], "an authorised field no code can perform");
  });
  check("DUA GROUPS REQUIRED: every required field is one the data layer writes (or the envelope stamps)", () => {
    assert.deepEqual(gOwn(gAuth.required).filter((f) => !gDeclared.has(f)), []);
  });
  check("DUA GROUPS REQUIRED BOTH WAYS: every field the data layer creates with is REQUIRED", () => {
    assert.deepEqual([...gDeclared].filter((f) => !gAuth.required.has(f)), [], "a create could omit an identity field");
  });
  check("DUA GROUPS UPDATE/DELETE: the data layer never deletes; the only field it updates is `nodes`, which the Rules do NOT pin; tenantId, ownerKey and createdBy are pinned and never written on update", () => {
    assert.ok(!/\bdeleteDoc\b|\.delete\(|deleteField/.test(gSrc), "dua-saving-data.js must never delete");
    const b = matchBlock(published, "duaGroups/");
    assert.match(b, /allow delete: if false;/, "duaGroups may be deleted");
    const upd = [...gSrc.matchAll(/updateDocument\(db, TENANT\.DUA_GROUPS, id, (\{[^}]*\})\)/g)].map((m) => m[1]);
    assert.deepEqual(upd, ["{ nodes: clean }"], `the data layer's updates of duaGroups: ${upd.join(" | ")}`);
    for (const f of ["tenantId", "ownerKey", "createdBy"]) assert.match(b, new RegExp(`d\\(\\)\\.${f} == resource\\.data\\.${f}`), `${f} not pinned on update`);
    assert.ok(!/d\(\)\.nodes == resource\.data\.nodes/.test(b), "nodes must be free to change (a real delete writes it without the group)");
  });
  check("DUA GROUPS ID + CAPS: the document id the writer builds is the Rules' {tenantId}__{ownerKey}; the Rules' top-level cap equals the model's 200 groups; ownerKey 'admin' is the madrasah's", () => {
    const b = matchBlock(published, "duaGroups/");
    assert.match(b, /groupKey == d\(\)\.tenantId \+ '__' \+ d\(\)\.ownerKey/);
    assert.match(gSrc, /const groupDocId = \(ctx, ownerKey\) => `\$\{ctx\.tenantId\}__\$\{ownerKey\}`;/);
    const cap = Number((b.match(/d\(\)\.nodes\.size\(\) <= (\d+)/) || [])[1]);
    const treeSrc = read("app/js/dua-group-tree.js");
    assert.equal(cap, Number((treeSrc.match(/export const MAX_NODES = (\d+);/) || [])[1]), "the Rules' cap and dua-group-tree.js MAX_NODES differ");
    assert.match(b, /ownerKey == 'admin'/); assert.match(gSrc, /export const ADMIN_GROUP_KEY = "admin";/);
  });
  check("DUA GROUPS: the only app code naming the collection is collections.js and the data layer (nothing else writes or reads it)", () => {
    const hits = [];
    const walk = (d) => { for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (/\.(js|html)$/.test(e.name) && /duaGroups|DUA_GROUPS/.test(read(p))) hits.push(p); } };
    walk("app");
    assert.deepEqual(hits.sort(), ["app/js/collections.js", "app/js/dua-saving-data.js"], `unexpected files name the collection: ${hits.join(", ")}`);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// J106 S3 (14 Nov 2026, Hadith Lead): hadithSubjects -- the Subjects' names, order, added and retired Subjects live in a
// `subjectMeta` map on the SAME document, under the published rule, with no Rules change. This pins that claim both ways:
//   FORWARD   the published rule lets owner/prime change `subjects` and `subjectMeta` (no field allow-list narrows it);
//   BACKWARD  every field the writer sends is allowed, and none of the write-once identity fields is ever sent on an update.
// ---------------------------------------------------------------------------------------------------------------
{
  const published = read("firestore.rules");
  const block = matchBlock(published, "hadithSubjects/");
  const writer = read("app/js/hadith-study-actions.js");
  check("HADITH SUBJECTS: POSITIVE CONTROL: the parser really reads the hadithSubjects block and its pins", () => {
    assert.match(block, /allow update: if resource != null/);
    for (const f of ["tenantId", "createdBy", "createdAt", "schemaVersion"]) assert.match(block, new RegExp(`'?${f}'?[^\\n]*==[^\\n]*(resource\\.data|tenantId)`), `${f} is not pinned on update`);
  });
  check("HADITH SUBJECTS FORWARD: the update rule names no field list, so `subjectMeta` (and `subjects`) are authorised for owner/prime; delete is refused", () => {
    const upd = block.slice(block.indexOf("allow update:"), block.indexOf("// No delete"));
    assert.ok(!/hasOnly|hasAny|affectedKeys/.test(upd), "the update rule now narrows the fields: the S3 subjectMeta writes would need re-checking");
    assert.match(upd, /canAdminCatalogue\(tenantId\)/);
    assert.ok(!/allow delete: if (?!false)/.test(block) , "the hadithSubjects block allows delete");
  });
  check("HADITH SUBJECTS BACKWARD: the writer's update sends only `subjects`, `subjectMeta.<id>` and the envelope's updatedAt, never an identity field", () => {
    const fn = writer.slice(writer.indexOf("export async function saveHadithSubjects"));
    const body = fn.slice(0, fn.indexOf("\n}\n"));
    assert.match(body, /const data = \{ subjects \};/);
    assert.match(body, /data\[`subjectMeta\.\$\{id\}`\] = subjectMeta\[id\];/);
    const updCall = body.match(/updateDocument\(db, HADITH_SUBJECTS_COLLECTION, tenantId, data\)/);
    assert.ok(updCall, "the update no longer goes through updateDocument (which stamps updatedAt, I17)");
    for (const f of ["tenantId", "createdBy", "createdAt", "schemaVersion"]) assert.ok(!new RegExp(`data\\[?[.'\"\`]?${f}`).test(body), `the update path writes ${f}`);
  });
  check("HADITH SUBJECTS: nothing is ever deleted -- the writer has no delete, and the pure edit functions keep every key", () => {
    assert.ok(!/deleteDoc|deleteField/.test(writer.slice(writer.indexOf("HADITH_SUBJECTS_COLLECTION =")).slice(0, 3000)), "the hadithSubjects writer deletes");
    const meta = read("app/js/hadith-subject-meta.js");
    assert.ok(!/\bdelete\b/.test(meta.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")), "hadith-subject-meta.js deletes a key");
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// HADITH NAMES (PCF MSA J106 S3 part 2; Architect 108L, 14 Nov 2026): tests/firestore/hadith-names-v1.proposed.rules is the
// Hadith Lead's tested extract; docs/proposals/hadith-names.DEPLOYMENT-candidate.rules is the file the Owner pastes (today's
// firestore.rules + exactly the extract's hadithNames block). PENDING: until the Owner publishes, firestore.rules must NOT carry
// the block, and the app's one switch (app/js/hadith-names-switch.js) must stay false, so no page can attempt a write production
// would deny. The day the Owner publishes: firestore.rules becomes the deployment file byte for byte, the switch goes true in the
// same release, and the "PENDING" checks below are updated in place to forward/backward ones (as DUA GROUPS above).
{
  const cand = read("tests/firestore/hadith-names-v1.proposed.rules");
  const dep = read("docs/proposals/hadith-names.DEPLOYMENT-candidate.rules");
  const live = stripBangla(stripStudy(FR())); // 16 Nov 2026 (Architect 114L): the banglaWords block, published after this one, taken out
  const block = cand.slice(cand.indexOf("    // hadithNames/{tenantId} -- NEW."), cand.lastIndexOf("  }\n}"));
  const sw = read("app/js/hadith-names-switch.js");
  const swVal = (sw.match(/export const HADITH_NAMES_PUBLISHED = (true|false);/) || [])[1];
  check("HADITH NAMES POSITIVE CONTROL: the extract's block and the app's switch are both found", () => {
    assert.ok(block.length > 1000 && block.includes("match /hadithNames/{tenantId}") && block.trimEnd().endsWith("}"), "the extract's hadithNames block was not found");
    assert.ok(swVal === "true" || swVal === "false", "HADITH_NAMES_PUBLISHED not found in hadith-names-switch.js");
  });
  check("HADITH NAMES: the block has no delete and no list, any member reads, only owner/prime (canAdminCatalogue) creates or updates, the update may change only names/updatedAt", () => {
    const b = matchBlock(cand, "hadithNames/");
    const code = b.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
    assert.ok(!/allow [^:]*\b(delete|list|write)\b/.test(code), "hadithNames may only be read, created and updated");
    assert.match(code, /allow read: if anyMemberOf\(tenantId\);/);
    assert.match(code, /allow create: if canAdminCatalogue\(tenantId\)/);
    assert.match(code, /allow update: if resource != null\s*&& canAdminCatalogue\(tenantId\)\s*&& request\.resource\.data\.diff\(resource\.data\)\.affectedKeys\(\)\.hasOnly\(\['names', 'updatedAt'\]\)/);
    assert.match(code, /request\.resource\.data\.tenantId == tenantId/);
  });
  check("HADITH NAMES: the deployment file is today's firestore.rules + exactly the extract's block, OR (once published and synced) firestore.rules itself", () => {
    if (live.includes("match /hadithNames/")) { assert.equal(live, dep, "firestore.rules carries hadithNames but is not the deployment file"); return; }
    const i = live.lastIndexOf("  }\n}");
    assert.equal(dep, live.slice(0, i).replace(/\n+$/, "") + "\n\n" + block + live.slice(i), "the deployment file is not firestore.rules + exactly the block (rebuild it after any Rules change)");
  });
  // UPDATED IN PLACE 14 Nov 2026 (Architect 109L): the Owner PUBLISHED the hadithNames Rules, so "PENDING" is replaced by the
  // published state and the forward/backward comparison of the Rules against the one data layer (hadith-names-model.js writePlan,
  // through envelope.js createDocument/updateDocument), as for DUA GROUPS above.
  check("HADITH NAMES PUBLISHED: firestore.rules carries the block and the app's switch is true (and never true without the block)", () => {
    assert.ok(live.includes("match /hadithNames/"), "firestore.rules does not carry the hadithNames block");
    assert.equal(swVal, "true", "the Rules are published but HADITH_NAMES_PUBLISHED is still false");
  });
  const nb = live.includes("match /hadithNames/") ? matchBlock(live, "hadithNames/") : ""; // absent: every check below fails by name
  const listOf = (re) => { const m = nb.match(re); return new Set(m ? idsIn(m[1]) : []); };
  const nCreate = listOf(/allow create:[\s\S]*?keys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
  const nUpdate = listOf(/allow update:[\s\S]*?affectedKeys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
  const createStamps = ["schemaVersion", "createdAt", "updatedAt", "createdBy"], updateStamps = ["updatedAt"];
  const pc = writePlan({ tenantId: "t1", names: { b1: { bn: "x" } }, docExists: false });
  const pu = writePlan({ tenantId: "t1", names: { b1: { bn: "x" }, b2: { bn: "y" } }, keys: ["b1", "b2"], docExists: true });
  const cWritten = new Set([...Object.keys(pc.data), ...createStamps]);
  const uWritten = new Set([...Object.keys(pu.data).map((k) => k.split(".")[0]), ...updateStamps]);
  check("HADITH NAMES POSITIVE CONTROL (published): the parsers read the create and update lists and the data layer's two plans", () => {
    assert.ok(nCreate.has("tenantId") && nCreate.has("names") && nUpdate.has("names") && pc.kind === "create" && pu.kind === "update" && Object.keys(pu.data).length === 2, `create=${[...nCreate]} update=${[...nUpdate]} plans=${pc.kind}/${pu.kind}`);
  });
  check("HADITH NAMES BACKWARD (create): every field the data layer creates with (plus the envelope's stamps) is one the Rules allow", () => {
    assert.deepEqual([...cWritten].filter((f) => !nCreate.has(f)), [], "denied in production");
  });
  check("HADITH NAMES FORWARD (create): every field the Rules allow on create is written by the data layer or the envelope", () => {
    assert.deepEqual([...nCreate].filter((f) => !cWritten.has(f)), [], "an authorised field no code can perform");
  });
  check("HADITH NAMES BACKWARD (update): every top-level field the data layer updates (plus updatedAt) is one the Rules let change", () => {
    assert.deepEqual([...uWritten].filter((f) => !nUpdate.has(f)), [], "denied in production");
  });
  check("HADITH NAMES FORWARD (update): every field the Rules let change is changed by the data layer or the envelope", () => {
    assert.deepEqual([...nUpdate].filter((f) => !uWritten.has(f)), [], "an authorised field no code can perform");
  });
  check("HADITH NAMES: the only app code naming the collection is hadith-study-actions.js", () => {
    const hits = [];
    const walk = (d) => { for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (/\.(js|html)$/.test(e.name) && /["']hadithNames["']/.test(read(p))) hits.push(p); } };
    walk("app");
    assert.deepEqual(hits.sort(), ["app/js/hadith-study-actions.js"], `unexpected files name the collection: ${hits.join(", ")}`);
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// BANGLA WORDS (PCF MSA J143, the Owner ticked B; Architect 114L, 16 Nov 2026): docs/proposals/bangla-words.candidate.rules is the
// QR Lead's tested extract; docs/proposals/bangla-words.DEPLOYMENT-candidate.rules is the file the Owner pasted (the Hadith names
// file + exactly the extract's banglaWords block, at the end).
// UPDATED IN PLACE 16 Nov 2026 (Architect 114L): the Owner PUBLISHED it ("J143 Rules published.", PCF MSA J143), firestore.rules was
// made that file byte for byte, and the gate opened in the same release. The two checks that used to say "the deployment file is
// firestore.rules + the block" and "BANGLA WORDS PENDING: not published, gate NOT ready" now assert what production carries, and that
// the gate is open ONLY because the block is live (it is never ready without it).
{
  const cand = read("docs/proposals/bangla-words.candidate.rules");
  const dep = read("docs/proposals/bangla-words.DEPLOYMENT-candidate.rules");
  const live = stripStudy(FR()); // 15 Dec 2026: the study time block, added after this one, taken out
  const block = cand.slice(cand.indexOf("    // ====="), cand.lastIndexOf("  }\n}"));
  const gate = read("app/js/bangla-words-readiness.js");
  const readyVal = (gate.match(/BANGLA_WORDS_PERSISTENCE_DECLARATION = Object\.freeze\(\{\s*ready: (true|false),/) || [])[1];
  check("BANGLA WORDS POSITIVE CONTROL: the extract's block and the readiness declaration are both found", () => {
    assert.ok(block.length > 1000 && block.includes("match /banglaWords/{listKey}") && block.trimEnd().endsWith("}"), "the extract's banglaWords block was not found");
    assert.ok(readyVal === "true" || readyVal === "false", "BANGLA_WORDS_PERSISTENCE_DECLARATION.ready not found in bangla-words-readiness.js");
  });
  check("BANGLA WORDS: the block has no delete and no list; reads are by document id; createdBy is the writer and write-once", () => {
    const b = matchBlock(cand, "banglaWords/");
    const code = b.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
    assert.ok(!/allow [^:]*\b(list|write|read)\b/.test(code), "banglaWords may only be got, created and updated");
    assert.match(code, /allow delete: if false;/);
    assert.match(code, /allow create: if banglaShapeOk\(\)\s*&& banglaMayWrite\(d\(\)\.tenantId, d\(\)\.scope\)\s*&& d\(\)\.createdBy == myUid\(\);/);
    assert.match(code, /d\(\)\.createdBy == resource\.data\.createdBy;/);
  });
  check("BANGLA WORDS PUBLISHED: firestore.rules IS the deployment file, byte for byte, and is the Hadith names file + exactly the extract's block", () => {
    assert.equal(live, dep, "firestore.rules is not docs/proposals/bangla-words.DEPLOYMENT-candidate.rules, which production carries since 16 Nov 2026");
    assert.equal(stripBangla(live), NAMES_DEPLOYMENT(), "taking the banglaWords block out of firestore.rules does not give the Hadith names file back");
    const names = NAMES_DEPLOYMENT(), i = names.lastIndexOf("  }\n}");
    assert.equal(dep, names.slice(0, i).replace(/\n+$/, "") + "\n\n" + block + names.slice(i), "the deployment file is not the names file + exactly the block");
  });
  check("BANGLA WORDS GATE: the readiness gate is open with a governed decision, and only because firestore.rules carries the block", () => {
    assert.ok(live.includes("match /banglaWords/{listKey}"), "firestore.rules lacks banglaWords: the gate must not be open");
    assert.equal(readyVal, "true", "the banglaWords Rules are published but bangla-words-readiness.js is still NOT ready");
    assert.match(gate, /decision: Object\.freeze\(\{\s*by: "master-architect",\s*on: "\d{4}-\d{2}-\d{2}",\s*reference:\s*"[^"]{20,}"/, "the gate's decision { by, on, reference } is missing or malformed");
  });
}

console.log(`\n==== Rules authorisation executable: ${passed} passed, ${failed} failed ====`);
process.exit(failed === 0 ? 0 : 1);
