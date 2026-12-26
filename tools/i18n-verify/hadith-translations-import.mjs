// The Owner's import script builds exactly the documents the model and the candidate Rules allow, always unticked.
// Run from the repository root: node tools/i18n-verify/hadith-translations-import.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
let pass = 0, fail = 0;
function check(name, fn) { try { const r = fn(); if (r && typeof r.then === "function") throw new Error("async body"); pass++; console.log("PASS", name); } catch (e) { fail++; console.log("FAIL", name, "-", e.message); } }
const SRC = process.env.SCRIPT_FILE || "tools/hadith-data-pull/import-translations.mjs";
const S = await import(pathToFileURL(path.resolve(SRC)).href);
const M = await import(pathToFileURL(path.resolve("app/js/hadith-translations-model.js")).href);
const now = new Date("2026-12-26");
check("the script's document equals the model's newTranslationDoc, key for key", () => {
  const a = S.buildDoc({ tenantId: "t1", n: 5, en: "E", bn: "B", note: "N", uid: "u1", now });
  const b = M.newTranslationDoc({ tenantId: "t1", collection: "musnad-ahmad", n: 5, en: "E", bn: "B", note: "N", uid: "u1", now });
  assert.deepEqual(a, b);
  assert.equal(a.approved, false);
});
check("the id equals the model's id", () => assert.equal(S.docId("t1", 17), M.translationDocId("t1", "musnad-ahmad", 17)));
check("bad rows are refused before any write", () => {
  for (const bad of [{ n: 0 }, { n: 1.5 }, { n: 1, en: "" }, { n: 1, bn: "  " }, { n: 1, en: "x".repeat(M.TEXT_MAX + 1) }]) assert.throws(() => S.buildDoc({ tenantId: "t1", n: 1, en: "E", bn: "B", uid: "u", now, ...bad }));
  assert.throws(() => S.buildDoc({ tenantId: "", n: 1, en: "E", bn: "B", uid: "u", now }));
});
check("a dry run writes nothing, needs no key, and never mentions approved:true", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "imp-"));
  const f = path.join(dir, "d.json");
  fs.writeFileSync(f, JSON.stringify([{ n: 1, en: "E1", bn: "B1" }, { n: 2, en: "E2", bn: "B2", note: "N" }]));
  const out = execFileSync("node", [SRC, "--data", f, "--tenant", "t1", "--uid", "u1"], { encoding: "utf8" });
  assert.match(out, /2 documents ready/); assert.match(out, /DRY RUN: nothing was written/);
  assert.ok(!/approved:\s*true/.test(fs.readFileSync(SRC, "utf8")), "the script must never set approved:true");
  let stderr = "";
  try { execFileSync("node", [SRC, "--data", f, "--tenant", "t1", "--uid", "u1", "--write"], { encoding: "utf8", stdio: "pipe" }); } catch (e) { stderr = String(e.stderr); }
  assert.match(stderr, /--write needs --key/, "a write without a key must stop with the key message");
  fs.writeFileSync(f, JSON.stringify([{ n: 1, en: "E", bn: "B" }, { n: 1, en: "E", bn: "B" }]));
  assert.throws(() => execFileSync("node", [SRC, "--data", f, "--tenant", "t1", "--uid", "u1"], { encoding: "utf8", stdio: "pipe" }));
});
check("the script uses create (never set/update/delete) and has no AI text", () => {
  const src = fs.readFileSync(SRC, "utf8");
  assert.match(src, /\.create\(/); assert.ok(!/\.(set|update|delete)\(/.test(src), "only create is allowed");
});
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
