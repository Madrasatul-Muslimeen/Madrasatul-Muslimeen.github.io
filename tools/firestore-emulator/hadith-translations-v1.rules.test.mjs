// Musnad AI translations -- the CANDIDATE hadithTranslations Rules against the Firestore emulator. Isolated: never loads
// firestore.rules. Every denial is paired with an ALLOW differing in exactly ONE fact.
// Run: firebase emulators:exec --config tools/firestore-emulator/hadith-translations-v1.firebase.json "node --test tools/firestore-emulator/hadith-translations-v1.rules.test.mjs"
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where } from "firebase/firestore";

const PROJECT = "demo-hadith-translations-v1";
assert.match(PROJECT, /^demo-/);
const here = path.dirname(fileURLToPath(import.meta.url));
const FULL = process.env.FULL_RULES_FILE; // repo-relative whole rules file, e.g. docs/proposals/hadith-translations.DEPLOYMENT-candidate.rules
const candidate = FULL
  ? fs.readFileSync(path.resolve(here, "../..", FULL), "utf8")
  : process.env.MUTANT_FILE
  ? fs.readFileSync(process.env.MUTANT_FILE, "utf8")
  : fs.readFileSync(path.resolve(here, "../..", "tests/firestore/hadith-translations-v1.proposed.rules"), "utf8");
const blocks = [...new Set([...candidate.matchAll(/match \/(\w+)\//g)].map((m) => m[1]))].filter((n) => n !== "databases");
if (FULL) assert.ok(blocks.includes("hadithTranslations") && blocks.length > 20, `the full file must carry hadithTranslations among the rest, saw ${blocks.length} blocks`);
else assert.deepEqual(blocks, ["hadithTranslations"]);
const T = "t1", T2 = "t2", C = "musnad-ahmad";
const id = (n, t = T) => `${t}__${C}__${n}`;
const body = (n, over = {}) => ({ tenantId: T, collection: C, n, schemaVersion: 1, createdBy: "uid-owner", createdAt: new Date("2026-12-25"), updatedAt: new Date("2026-12-25"), en: "English", bn: "বাংলা", approved: false, ...over });

test("hadithTranslations candidate Rules: owner-only, hidden until ticked", async () => {
  const env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host: "127.0.0.1", port: 8089, rules: candidate } });
  try {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const d = ctx.firestore();
      const member = (uid, roles, t = T) => setDoc(doc(d, "tenantMemberUids", `${t}__${uid}`), { tenantId: t, uid, personId: "p" + uid, roles });
      await member("uid-owner", ["owner"]); await member("uid-prime", ["prime"]); await member("uid-student", ["student"]);
      await member("uid-other-owner", ["owner"], T2);
      await setDoc(doc(d, "userIndex", "uid-admin"), { platformAdmin: true });
      await setDoc(doc(d, "hadithTranslations", id(1)), body(1));                                              // unticked
      await setDoc(doc(d, "hadithTranslations", id(2)), body(2, { approved: true, approvedBy: "uid-owner", approvedAt: new Date("2026-12-25") })); // ticked
    });
    const db = (u) => env.authenticatedContext(u).firestore();
    const owner = db("uid-owner"), prime = db("uid-prime"), student = db("uid-student"), otherOwner = db("uid-other-owner"), admin = db("uid-admin");
    const anon = env.unauthenticatedContext().firestore();

    // READ: unticked hidden from every non-owner; ticked readable by members of THIS madrasah only
    await assertFails(getDoc(doc(student, "hadithTranslations", id(1))));
    await assertFails(getDoc(doc(prime, "hadithTranslations", id(1))));          // a prime is not the owner
    await assertFails(getDoc(doc(anon, "hadithTranslations", id(1))));
    await assertSucceeds(getDoc(doc(owner, "hadithTranslations", id(1))));       // PAIRED: only the actor differs
    await assertSucceeds(getDoc(doc(admin, "hadithTranslations", id(1))));
    await assertSucceeds(getDoc(doc(student, "hadithTranslations", id(2))));     // PAIRED: only approved differs
    await assertFails(getDoc(doc(otherOwner, "hadithTranslations", id(2))));     // another madrasah
    await assertFails(getDoc(doc(anon, "hadithTranslations", id(2))));
    // a student's list query is allowed ONLY when it asks for approved == true
    await assertSucceeds(getDocs(query(collection(student, "hadithTranslations"), where("tenantId", "==", T), where("approved", "==", true))));
    await assertFails(getDocs(query(collection(student, "hadithTranslations"), where("tenantId", "==", T))));

    // CREATE: owner only, unticked, exact shape
    await assertFails(setDoc(doc(prime, "hadithTranslations", id(3)), body(3, { createdBy: "uid-prime" })));
    await assertFails(setDoc(doc(student, "hadithTranslations", id(3)), body(3, { createdBy: "uid-student" })));
    await assertFails(setDoc(doc(owner, "hadithTranslations", id(3)), body(3, { approved: true })));         // cannot be born ticked
    await assertFails(setDoc(doc(owner, "hadithTranslations", id(4)), body(3)));                             // id does not match n
    await assertFails(setDoc(doc(owner, "hadithTranslations", id(3)), body(3, { stray: 1 })));
    await assertFails(setDoc(doc(owner, "hadithTranslations", id(3)), body(3, { createdBy: "uid-prime" })));
    await assertFails(setDoc(doc(owner, "hadithTranslations", id(3)), body(3, { en: "x".repeat(20001) })));
    await assertFails(setDoc(doc(otherOwner, "hadithTranslations", id(3)), body(3, { createdBy: "uid-other-owner" }))); // owner of t2, writing t1
    await assertSucceeds(setDoc(doc(owner, "hadithTranslations", id(3)), body(3)));                          // PAIRED: right in every fact

    // UPDATE IS OWNER-ONLY, proved by the ACTOR alone (each uses the actor's OWN uid, so the approvedBy==me check cannot be what refuses it).
    // id(1) is unticked, id(2) is ticked. Each denial is paired below by the owner's success on the same shape.
    const ownTick = (uid) => ({ approved: true, approvedBy: uid, approvedAt: new Date("2026-12-26"), updatedAt: new Date("2026-12-26") });
    await assertFails(updateDoc(doc(prime, "hadithTranslations", id(1)), ownTick("uid-prime")));            // prime ticks as itself
    await assertFails(updateDoc(doc(student, "hadithTranslations", id(1)), ownTick("uid-student")));        // student ticks as itself
    await assertFails(updateDoc(doc(prime, "hadithTranslations", id(2)), { approved: false, updatedAt: new Date("2026-12-26") }));   // prime un-ticks
    await assertFails(updateDoc(doc(student, "hadithTranslations", id(2)), { approved: false, updatedAt: new Date("2026-12-26") })); // student un-ticks
    await assertFails(updateDoc(doc(prime, "hadithTranslations", id(1)), { en: "prime edit", updatedAt: new Date("2026-12-26") }));    // prime corrects text
    await assertFails(updateDoc(doc(student, "hadithTranslations", id(1)), { en: "student edit", updatedAt: new Date("2026-12-26") }));// student corrects text
    // CORRECTION IS EXACT: on an unticked doc the owner may change only en/bn/note/updatedAt -- a stray field is refused.
    await assertFails(updateDoc(doc(owner, "hadithTranslations", id(1)), { en: "x", approvedBy: "uid-owner", updatedAt: new Date("2026-12-26") }));
    await assertFails(updateDoc(doc(owner, "hadithTranslations", id(1)), { en: "x", createdBy: "uid-prime", updatedAt: new Date("2026-12-26") }));
    await assertFails(updateDoc(doc(owner, "hadithTranslations", id(1)), { en: "x", approvedAt: new Date("2026-12-26"), updatedAt: new Date("2026-12-26") }));
    await assertSucceeds(updateDoc(doc(owner, "hadithTranslations", id(1)), { en: "owner edit", note: "for a scholar", updatedAt: new Date("2026-12-26") })); // PAIRED: the same shape, right in every fact

    // TICK: owner only; must stamp approvedBy = me and a timestamp
    const tick = { approved: true, approvedBy: "uid-owner", approvedAt: new Date("2026-12-26"), updatedAt: new Date("2026-12-26") };
    await assertFails(updateDoc(doc(prime, "hadithTranslations", id(1)), tick));
    await assertFails(updateDoc(doc(student, "hadithTranslations", id(1)), tick));
    await assertFails(updateDoc(doc(owner, "hadithTranslations", id(1)), { ...tick, approvedBy: "uid-prime" }));
    await assertFails(updateDoc(doc(owner, "hadithTranslations", id(1)), { ...tick, approvedAt: "x" }));
    await assertFails(updateDoc(doc(owner, "hadithTranslations", id(1)), { ...tick, en: "sneaky" }));        // tick may not carry a text change
    await assertSucceeds(updateDoc(doc(owner, "hadithTranslations", id(1)), tick));                          // PAIRED
    await assertSucceeds(getDoc(doc(student, "hadithTranslations", id(1))));                                 // now visible
    // TEXT CORRECTION refused while ticked, allowed once un-ticked
    await assertFails(updateDoc(doc(owner, "hadithTranslations", id(1)), { en: "changed", updatedAt: new Date("2026-12-27") }));
    await assertSucceeds(updateDoc(doc(owner, "hadithTranslations", id(1)), { approved: false, updatedAt: new Date("2026-12-27") })); // un-tick
    await assertFails(getDoc(doc(student, "hadithTranslations", id(1))));                                    // hidden again
    await assertSucceeds(updateDoc(doc(owner, "hadithTranslations", id(1)), { en: "changed", updatedAt: new Date("2026-12-27") }));
    // identity frozen
    await assertFails(updateDoc(doc(owner, "hadithTranslations", id(1)), { n: 9, updatedAt: new Date("2026-12-27") }));
    await assertFails(updateDoc(doc(owner, "hadithTranslations", id(1)), { tenantId: T2, updatedAt: new Date("2026-12-27") }));

    // NO DELETE, not even the owner
    await assertFails(deleteDoc(doc(owner, "hadithTranslations", id(1))));
    await assertFails(deleteDoc(doc(admin, "hadithTranslations", id(1))));
  } finally { await env.cleanup(); }
});
