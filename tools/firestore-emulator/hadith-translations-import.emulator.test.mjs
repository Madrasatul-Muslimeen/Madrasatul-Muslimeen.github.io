// A REAL write of the Owner's import script against the Firestore emulator, with the real firebase-admin package, from a
// folder whose path has a space. Proves: the API calls exist, a create lands, every document is unticked, a second run
// leaves existing documents alone and says so.
//
// Setup (once): in tools/firestore-emulator run `npm install --no-save firebase-admin@14.7.0` (or set FIREBASE_ADMIN_DIR to a
// folder that has node_modules/firebase-admin). Run from the repository root:
//   firebase emulators:exec --only firestore --project demo-imp --config tools/firestore-emulator/hadith-translations-import.firebase.json \
//     "node tools/firestore-emulator/hadith-translations-import.emulator.test.mjs"
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";

const HOST = process.env.FIRESTORE_EMULATOR_HOST;
assert.ok(HOST && /^127\.0\.0\.1:/.test(HOST), "run this under `firebase emulators:exec` (FIRESTORE_EMULATOR_HOST must be a local emulator)");
const SRC = process.env.SCRIPT_FILE || "tools/hadith-data-pull/import-translations.mjs";
const adminDir = path.resolve(process.env.FIREBASE_ADMIN_DIR || "tools/firestore-emulator");
assert.ok(fs.existsSync(path.join(adminDir, "node_modules/firebase-admin")), `firebase-admin is not installed under ${adminDir}`);
const req = createRequire(path.join(adminDir, "x.js"));
const { initializeApp, cert } = req("firebase-admin/app");
const { getFirestore } = req("firebase-admin/firestore");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "imp em-"));
const folder = path.join(dir, "my folder");
fs.mkdirSync(folder);
fs.copyFileSync(SRC, path.join(folder, "import-translations.mjs"));
fs.symlinkSync(path.join(adminDir, "node_modules"), path.join(folder, "node_modules"));
const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
fs.writeFileSync(path.join(folder, "key.json"), JSON.stringify({ type: "service_account", project_id: "demo-imp", private_key_id: "x", private_key: privateKey, client_email: "fake@demo-imp.iam.gserviceaccount.com", client_id: "1" }));
fs.writeFileSync(path.join(folder, "d.json"), JSON.stringify([{ n: 3, en: "English 3", bn: "বাংলা ৩", note: "scholar" }, { n: 4, en: "English 4", bn: "বাংলা ৪" }]));
const run = () => execFileSync("node", ["import-translations.mjs", "--data", "d.json", "--tenant", "t1", "--uid", "u1", "--key", "key.json", "--write"], { cwd: folder, encoding: "utf8", env: process.env });

let pass = 0;
const ok = (name) => { pass++; console.log("PASS", name); };

const out1 = run();
assert.match(out1, /done: 2 created, 0 already existed/); ok("first run creates 2 documents");

initializeApp({ projectId: "demo-imp" });
const db = getFirestore();
const a = (await db.doc("hadithTranslations/t1__musnad-ahmad__3").get()).data();
const b = (await db.doc("hadithTranslations/t1__musnad-ahmad__4").get()).data();
assert.equal(a.approved, false); assert.equal(b.approved, false); ok("every document is UNTICKED");
assert.equal(a.en, "English 3"); assert.equal(a.bn, "বাংলা ৩"); assert.equal(a.note, "scholar"); assert.equal(b.note, undefined); ok("text and note landed intact");
assert.equal(a.createdBy, "u1"); assert.equal(a.tenantId, "t1"); assert.equal(a.collection, "musnad-ahmad"); assert.equal(a.n, 3); assert.equal(a.schemaVersion, 1); ok("identity fields are right");
assert.ok(typeof a.createdAt.toDate === "function" && typeof a.updatedAt.toDate === "function"); ok("createdAt and updatedAt are real Timestamps (the Rules need is timestamp)");

// the Owner ticks one, then re-runs the import: the tick must survive
await db.doc("hadithTranslations/t1__musnad-ahmad__3").update({ approved: true });
const out2 = run();
assert.match(out2, /done: 0 created, 2 already existed/); ok("second run: 0 created, 2 already existed");
assert.match(out2, /already exists, left alone: t1__musnad-ahmad__3/);
const a2 = (await db.doc("hadithTranslations/t1__musnad-ahmad__3").get()).data();
assert.equal(a2.approved, true, "a re-run must never undo the Owner's tick"); ok("a re-run leaves an Owner's tick alone");
console.log(`${pass} passed, 0 failed`);
