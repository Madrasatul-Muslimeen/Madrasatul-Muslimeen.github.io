// INVITE ONLY (the Owner, 2 Jan 2027): nobody opens or joins an account without an invite.
// Every refusal is paired with an allow that differs in one fact. RULES_FILE runs it against another file.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, writeBatch } from "firebase/firestore";

const here = path.dirname(fileURLToPath(import.meta.url));
const FILE = process.env.RULES_FILE || "docs/proposals/2027-01-03-invite-only.DEPLOYMENT-candidate.rules";
const rules = fs.readFileSync(path.resolve(here, "../..", FILE), "utf8");
const PROJECT = "demo-quranrevival-invite-only";
assert.match(PROJECT, /^demo-/);

const env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { rules, host: "127.0.0.1", port: 8088 } });
const as = (uid, email) => env.authenticatedContext(uid, { email }).firestore();
const admin = () => as("admin", "admin@x.org");
const stranger = () => as("stranger", "stranger@x.org");
const guest = () => as("guest", "guest@x.org");

async function seed() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, "userIndex/admin"), { platformAdmin: true });
    await setDoc(doc(db, "tenants/fam"), { createdByUid: "admin" });
    await setDoc(doc(db, "tenantPeople/9000001"), { tenantId: "fam", authUid: "admin" });
    await setDoc(doc(db, "tenantMemberUids/fam__admin"), { tenantId: "fam", uid: "admin", personId: "9000001", roles: ["owner"] });
    await setDoc(doc(db, "tenantInvites/fam__guest@x.org"), { tenantId: "fam", email: "guest@x.org", role: "student", status: "pending" });
  });
}
const person = (uid) => ({ tenantId: "fam", authUid: uid, isMinor: false });
const member = (uid, personId, roles, tenantId = "fam") => ({ tenantId, uid, personId, roles });

test("only the platform admin opens a new account", async () => {
  await seed();
  await assertFails(setDoc(doc(stranger(), "tenants/new1"), { createdByUid: "stranger" }));
  await assertFails(setDoc(doc(guest(), "tenants/new2"), { createdByUid: "guest" }));
  await assertSucceeds(setDoc(doc(admin(), "tenants/new3"), { createdByUid: "admin" }));
});

test("a stranger cannot put themself into someone else's account", async () => {
  await seed();
  await assertFails(setDoc(doc(stranger(), "tenantMemberUids/fam__stranger"), member("stranger", "9000001", ["owner"])));
  await assertFails(setDoc(doc(stranger(), "tenantPeople/9000002"), person("stranger")));
  await assertFails(getDoc(doc(stranger(), "tenants/fam")));
  await assertSucceeds(getDoc(doc(admin(), "tenants/fam")));
});

test("an invited person joins with exactly the invited role", async () => {
  await seed();
  const db = guest();
  await assertSucceeds(setDoc(doc(db, "tenantPeople/9000003"), person("guest")));
  await assertFails(setDoc(doc(db, "tenantMemberUids/fam__guest"), member("guest", "9000003", ["owner"])));
  await assertFails(setDoc(doc(db, "tenantMemberUids/fam__guest"), member("guest", "9000001", ["student"])));
  // The app's own second step: one batch that also marks the invite used (invites.js acceptInvite).
  const batch = writeBatch(db);
  batch.set(doc(db, "memberships/fam__9000003__student"), { tenantId: "fam", personId: "9000003", role: "student" });
  batch.set(doc(db, "tenantMemberUids/fam__guest"), member("guest", "9000003", ["student"]));
  batch.update(doc(db, "tenantInvites/fam__guest@x.org"), { status: "consumed", consumedAt: 1, consumedByUid: "guest", updatedAt: 1 });
  await assertSucceeds(batch.commit());
  await assertSucceeds(getDoc(doc(db, "tenants/fam")));
});

test.after(() => env.cleanup());
