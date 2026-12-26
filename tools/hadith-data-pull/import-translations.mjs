#!/usr/bin/env node
// Loads AI translations of Musnad Ahmad into Firestore (hadithTranslations/{tenantId}__musnad-ahmad__{n}), ALWAYS UNTICKED.
// Run by the OWNER on their own machine with their own service-account key. The translation text is NOT in this repository:
// the data file is a private JSON the Owner is given in chat and keeps on their machine.
//
//   node import-translations.mjs --data data.json --tenant <tenantId> --uid <ownerUid>                (DRY RUN: reads the file, prints what it WOULD create, writes nothing, needs no key)
//   node import-translations.mjs --data data.json --tenant <tenantId> --uid <ownerUid> --key key.json --write
//
// Safety, by construction: documents are CREATED (never overwritten: an existing id is skipped and reported); approved is
// always false; nothing is deleted; at most 500 documents per run; a bad row stops the run before any write.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const arg = (name) => { const i = process.argv.indexOf("--" + name); return i < 0 ? null : (process.argv[i + 1] ?? true); };
const WRITE = process.argv.includes("--write");
const COLLECTION = "musnad-ahmad";
const TEXT_MAX = 20000; // the Rules' cap
const LIMIT = 500;

export function buildDoc({ tenantId, n, en, bn, note, uid, now }) {
  if (!tenantId || !uid) throw new Error("tenant and uid are required");
  if (!Number.isInteger(n) || n < 1) throw new Error(`bad passage number: ${n}`);
  if (typeof en !== "string" || !en.trim() || en.length > TEXT_MAX) throw new Error(`n=${n}: bad English`);
  if (typeof bn !== "string" || !bn.trim() || bn.length > TEXT_MAX) throw new Error(`n=${n}: bad Bangla`);
  const d = { tenantId, collection: COLLECTION, n, schemaVersion: 1, createdBy: uid, createdAt: now, updatedAt: now, en, bn, approved: false };
  if (note) d.note = String(note);
  return d;
}
export const docId = (tenantId, n) => `${tenantId}__${COLLECTION}__${n}`;

async function main() {
  const dataPath = arg("data"), tenantId = arg("tenant"), uid = arg("uid");
  if (!dataPath || !tenantId || !uid) { console.error("Usage: --data data.json --tenant <tenantId> --uid <ownerUid> [--key key.json --write]"); process.exit(2); }
  const rows = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > LIMIT) throw new Error(`the data file must hold 1 to ${LIMIT} rows`);
  const seen = new Set();
  const now = new Date();
  const docs = rows.map((r) => {
    if (seen.has(r.n)) throw new Error(`duplicate passage number ${r.n}`);
    seen.add(r.n);
    return { id: docId(tenantId, r.n), data: buildDoc({ tenantId, n: r.n, en: r.en, bn: r.bn, note: r.note, uid, now }) };
  });
  console.log(`${docs.length} documents ready (all unticked). First: ${docs[0].id}  Last: ${docs[docs.length - 1].id}`);
  if (!WRITE) { console.log("DRY RUN: nothing was written. Add --key key.json --write to write."); return; }
  const keyPath = arg("key");
  if (!keyPath) throw new Error("--write needs --key key.json (your service-account key, kept on your machine)");
  const require = createRequire(import.meta.url);
  // firebase-admin 14 exposes its API through sub-paths ("firebase-admin/app", "firebase-admin/firestore"); the old
  // the old top-level credential helper is gone. Install exactly: npm install firebase-admin@14.7.0
  const { initializeApp, cert } = require("firebase-admin/app");
  const { getFirestore, Timestamp } = require("firebase-admin/firestore");
  initializeApp({ credential: cert(JSON.parse(fs.readFileSync(keyPath, "utf8"))) });
  const db = getFirestore();
  let created = 0, skipped = 0;
  for (const { id, data } of docs) {
    try { await db.collection("hadithTranslations").doc(id).create({ ...data, createdAt: Timestamp.fromDate(data.createdAt), updatedAt: Timestamp.fromDate(data.updatedAt) }); created++; }
    catch (e) { if (e.code === 6 || /ALREADY_EXISTS/.test(String(e))) { skipped++; console.log("already exists, left alone:", id); } else throw e; }
  }
  console.log(`done: ${created} created, ${skipped} already existed and were left alone. Every one is unticked.`);
}
// Run only when started directly. pathToFileURL encodes spaces and Windows drive letters; a hand-built file:// string does not.
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main().catch((e) => { console.error("STOPPED:", e.message); process.exit(1); });
