// MSA · QR J151 point 6 (the Owner, 20 Dec 2026: "What 'Connected Ayat' doing?"; the Āyah card sat on "Finding connected āyāt…").
// Connected āyāt lists other āyāt joined to this one through the reader's OWN Notes (a Note anchored to both) or a Mapping folder.
// Measured cause of the wait: every card read up to 2,000 of the reader's Note links (20 reads, one after another) even for an āyah
// with NO Note, where nothing can be connected: 6.2s at 300ms a read. Fix: read the Notes on THIS āyah first; read the links only if
// there is one. Fixture: 2,500 Note links, 300ms per read; a Note on 3:2 also anchored to 2:255; no Note on 3:3.
//   (a) 3:3 (no Note, the denial of the scan): the block answers "No connected āyāt found." within 2.5s and reads noteSources at most twice;
//   (b) 3:2 (a Note, ONE fact changed, the allow): the links ARE read (over 20 pages) and 2:255 is listed, so the feature still works.
// Run from the repo root, serve.js on :8080. --mutate=noskip (the links read for every āyah again) must FAIL (a) by name.
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${String(detail).slice(0, 300)}`); }
};
const HTML = "app/quranrevival.html";
const MUT = { noskip: ["const allLinks = homeRows.length ? await loadOwnerNoteSourceLinksBounded(tenantId, ownerPersonId) : [];", "const allLinks = await loadOwnerNoteSourceLinksBounded(tenantId, ownerPersonId);"] };
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

const TS = "2026-01-01T00:00:00.000Z";
const common = `tenantId: "t1", ownerPersonId: "p1", ownerUid: "test-uid", status: "active", schemaVersion: 1, createdAt: "${TS}", updatedAt: "${TS}", createdBy: "test-uid"`;
const src = (id, noteId, key) => `{ _id: "t1__${id}", sourceLinkId: "${id}", noteId: "${noteId}", sourceKey: "${key}", sourceKind: "quran-unit", relationshipKind: "origin", approachId: null, provenanceKind: "study-note", ${common} }`;
const SEED = `
DATA.notes = [{ _id: "t1__n-home", noteId: "n-home", title: "My reflection", bodyHtml: "<p>x</p>", visibility: "private", currentRevisionId: "r1", ${common} }];
DATA.noteSources = [${src("a-home-302", "n-home", "ayah:3:2")}, ${src("a-home-255", "n-home", "ayah:2:255")}].concat(Array.from({ length: 2500 }, (_, i) => ({ _id: "t1__s" + String(i).padStart(5, "0"), sourceLinkId: "s" + i, noteId: "x" + i, sourceKey: "ayah:" + (5 + i % 100) + ":1", sourceKind: "quran-unit", relationshipKind: "origin", approachId: null, provenanceKind: "study-note", ${common} })));
`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const ctx = await newContext(browser, { viewport: { width: 390, height: 844 }, latencyMs: 300, extraSeedJs: SEED });
await ctx.route("**/archive.org/**", (r) => r.abort());
if (MUTATE) {
  const [a, b] = MUT[MUTATE];
  await ctx.route(`**/${HTML}*`, async (r) => { const s = fs.readFileSync(HTML, "utf8"); if (!s.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: s.split(a).join(b) }); });
}
const { page } = await openPage(ctx, "/app/quranrevival.html");
const ev = (f, a) => page.evaluate(f, a);
async function openCard(ayah) {
  await ev(() => document.querySelector("[data-ayah-sheet-close]")?.click());
  await page.waitForTimeout(300);
  await ev((a) => { const u = document.getElementById("unitTypeSelect"); u.value = "ayah"; u.dispatchEvent(new Event("change", { bubbles: true })); const s = document.getElementById("ayahSelect"); s.value = String(a); s.dispatchEvent(new Event("change", { bubbles: true })); }, ayah);
  await page.waitForSelector(`#readView [data-ayah-num-badge="3:${ayah}"]`, { timeout: 10000 });
  await page.waitForTimeout(1500);
  const n0 = await ev(() => (window.__fsLog || []).length);
  const t0 = Date.now();
  await page.click(`#readView [data-ayah-num-badge="3:${ayah}"]`);
  let txt = "";
  for (let i = 0; i < 160; i++) {
    txt = await ev(() => document.querySelector("[data-ayah-sheet-connected]")?.textContent.replace(/\s+/g, " ").trim() ?? "");
    if (txt && !/Finding/.test(txt)) break;
    await page.waitForTimeout(100);
  }
  const secs = (Date.now() - t0) / 1000;
  const reads = await ev((n) => (window.__fsLog || []).slice(n).filter((r) => r.col === "noteSources").length, n0);
  return { txt, secs, reads, jumps: await ev(() => [...document.querySelectorAll("[data-ayah-sheet-connected] [data-ayah-related-jump]")].map((b) => b.dataset.ayahRelatedJump)) };
}
try {
  await ev(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((el) => el.remove()));
  await page.waitForTimeout(2500);
  if (!(await ev(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(200); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(2500);
  await ev(() => { const s = document.getElementById("surahSelect"); s.value = "3"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(3500);
  const none = await openCard(3);
  check("(a) 3:3 has no Note: the block answers within 2.5s", none.secs < 2.5 && /No connected/.test(none.txt), `${none.secs}s "${none.txt}"`);
  check("(a) 3:3 has no Note: the 2,000 Note links are not read (at most 2 noteSources reads)", none.reads <= 2, `${none.reads} reads`);
  const withNote = await openCard(2);
  check("(b) 3:2 has a Note: the Note links are read (more than 20 reads)", withNote.reads > 20, `${withNote.reads} reads`);
  check("(b) 3:2 has a Note: 2:255, joined by that Note, is listed", withNote.jumps.includes("2:255"), `${JSON.stringify(withNote.jumps)} "${withNote.txt.slice(0, 120)}"`);
} catch (e) { check("the run finished", false, e.message); }
await browser.close();
console.log(`\nayah-connected-fast-browser${MUTATE ? ` --mutate=${MUTATE}` : ""}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
