// PCF MSA J05 j05n6 (the Owner, 11 Dec 2026, answer A): an older Note that kept no Approach gets a small "Approach…" choice in the
// Note's own ⋯ menu (no new bar). The Owner picks once; from then on that Approach's question card shows while the Note is written.
// Only that Note changes, and only when picked: the choice is kept in the person's note settings (userPrefs/{uid}.mmsaNotes,
// noteApproaches.<noteId>), never in the Note or its noteSources link.
// Proven at 390 and 1280, en and bn, on journey-map.html with two Notes that kept no Approach (n1, n2):
//   A. before any pick the question table (critical-reasoning-guides.js) is not fetched (I9); ⋯ offers 🧭 Approach…;
//   B. the sheet lists the 6 Approaches that have a question card, in the app's language, rows >= 40px, inside the screen;
//   C. picking Approach 14 writes ONLY userPrefs (merge) with noteApproaches.{n1} = approach_14, and says so;
//   D. editing n1 shows Approach 14's questions; the ⋯ item is gone for n1; n2 shows no card and still offers the choice;
//   E. after a reload n1 still shows its card (from then on);
//   F. a refused save says so (I15).
// Run from the repository root, serve.js on :8080. Every mutation (--mutate=NAME) must make the suite exit 1:
//   nomap    the page ignores the picked Approach            -> D and E
//   nowrite  the store keeps the pick on the device only     -> C
//   eager    the page loads the question table at once       -> A
import { chromium, newContext, openPage } from "./harness.mjs";
import { QUESTIONS } from "../../app/js/critical-reasoning-guides.js";
import { APPROACH_TEMPLATES } from "../../app/js/catalogue-data.js";

let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was given a promise`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  nomap: ["/app/journey-map.html", "return noteSettingsStore?.approachFor(note.noteId) ?? null;", "return null;"],
  nowrite: ["/app/js/note-user-settings.js", "await writeRemote({ noteApproaches: { [noteId]: approachId } });", ""],
  eager: ["/app/journey-map.html", "    let currentView = unitMode", "    loadQuestionGuides();\n    let currentView = unitMode"],
};
if (MUTATE && !MUT[MUTATE]) { console.error(`unknown mutation ${MUTATE}`); process.exit(2); }
const ev = (page, f, a) => page.evaluate(f, a);
const hx = (id) => id.slice(1).repeat(32);
const SEED = `
(function () {
  window.__stubApplyBatches = true; window.__DATA = DATA;
  var own = { tenantId: "t1", ownerPersonId: "p1", ownerUid: "test-uid", schemaVersion: 1, createdBy: "test-uid" };
  function ts() { return { toDate: function () { return new Date("2026-09-01T10:00:00Z"); }, toMillis: function () { return new Date("2026-09-01T10:00:00Z").getTime(); } }; }
  DATA.noteFolders = []; DATA.notes = []; DATA.notePlacements = []; DATA.noteRevisions = []; DATA.noteSections = []; DATA.noteTags = []; DATA.noteTagLinks = []; DATA.noteSources = [];
  DATA.noteFolders.push(Object.assign({ _id: "t1__fA", folderId: "fA", name: "Alpha", parentFolderId: null, semanticRole: "user", order: 0, status: "active", updatedAt: ts() }, own));
  [["n1", "Note One"], ["n2", "Note Two"]].forEach(function (x, i) {
    var id = x[0].slice(1).repeat(32);
    DATA.notes.push(Object.assign({ _id: "t1__" + id, noteId: id, title: x[1], bodyHtml: "<p>" + x[1] + " body</p>", currentRevisionId: "rev-" + id, status: "active", visibility: "private", createdAt: ts(), updatedAt: ts() }, own));
    DATA.noteSources.push(Object.assign({ _id: "t1__s-" + id, sourceLinkId: "s-" + id, noteId: id, sourceKey: "ayah:2:255", sourceKind: "quran-unit", relationshipKind: "origin", approachId: null, provenanceKind: "study-note", status: "active", createdAt: ts(), updatedAt: ts() }, own));
    DATA.notePlacements.push(Object.assign({ _id: "t1__p" + i, placementId: "p" + i, noteId: id, folderId: "fA", order: i, status: "active" }, own));
  });
})();`;
const WITH_CARD = Object.keys(QUESTIONS).map((n) => `approach_${String(n).padStart(2, "0")}`);
const q14 = QUESTIONS[14];

const browser = await chromium.launch();
try {
  for (const lang of ["en", "bn"]) for (const width of [390, 1280]) {
    const tag = `[${lang} ${width}]`;
    const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width, height: 860 }, extraSeedJs: SEED });
    await ctx.addInitScript(() => { try { localStorage.setItem("qr.journeyMapExpanded", JSON.stringify(["fA"])); } catch {} });
    let guidesFetched = 0;
    ctx.on("request", (r) => { if (/critical-reasoning-guides\.js/.test(r.url())) guidesFetched++; });
    if (MUTATE) {
      const [path, from, to] = MUT[MUTATE];
      await ctx.route(`**${path}*`, async (r) => {
        const res = await r.fetch(); const body = await res.text();
        const n = body.split(from).length - 1;
        if (n !== 1) throw new Error(`mutation ${MUTATE}: expected 1 occurrence, found ${n}`);
        r.fulfill({ response: res, body: body.replace(from, to) });
      });
    }
    const { page } = await openPage(ctx, "/app/journey-map.html");
    const openNote = async (l) => {
      await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
      // on a phone the open Note covers the list: ← Back first
      if (!(await page.isVisible(`#folderNotes [data-note-leaf][data-note-id="${hx(l)}"]`)) && await page.isVisible("#notePane [data-pane-back]")) { await page.click("#notePane [data-pane-back]"); await page.waitForTimeout(300); }
      if (!(await page.isVisible(`#folderNotes [data-note-leaf][data-note-id="${hx(l)}"]`))) {
        await page.click('.folder-row[data-folder-id="fA"] [data-folder-name]');
        await page.waitForSelector("#folderNotes [data-note-leaf]", { state: "visible" });
      }
      await page.click(`#folderNotes [data-note-leaf][data-note-id="${hx(l)}"] [data-note-open]`);
      await page.waitForFunction((id) => { const p = document.querySelector("#notePane"); return p && !p.hidden && document.querySelector("#notePane [data-pane-body]")?.textContent.includes(id); }, l === "n1" ? "Note One" : "Note Two");
    };
    const openMenu = async () => { await page.click("#notePane [data-pane-menu-btn]"); await page.waitForSelector("#notePane [data-pane-menu]", { state: "visible" }); };
    const closeMenu = async () => { await page.keyboard.press("Escape"); await page.waitForTimeout(150); };
    const menuHasApproach = () => ev(page, () => { const b = document.querySelector("#notePane [data-pane-menu] [data-pane-approach]"); return !!b && b.getBoundingClientRect().height > 0; });
    const startEdit = async () => {
      const direct = "#notePane [data-pane-bar] > [data-pane-edit-toggle]";
      if (await ev(page, (s) => { const e = document.querySelector(s); return !!e && e.getBoundingClientRect().width > 0; }, direct)) await page.click(direct);
      else { await openMenu(); await page.click("#notePane [data-pane-menu] [data-pane-edit-toggle]"); }
      await page.waitForSelector("#notePane [data-edit-body]", { state: "visible" });
    };
    const endEdit = async () => {
      const direct = "#notePane [data-pane-bar] > [data-pane-edit-toggle]";
      if (await ev(page, (s) => { const e = document.querySelector(s); return !!e && e.getBoundingClientRect().width > 0; }, direct)) await page.click(direct);
      else { await openMenu(); await page.click("#notePane [data-pane-menu] [data-pane-edit-toggle]"); }
      await page.waitForSelector("#notePane [data-edit-body]", { state: "hidden" }).catch(() => {});
    };
    const card = () => ev(page, () => { const c = document.querySelector("#notePane [data-question-card-host]"); if (!c) return { shown: false, ids: [] }; const r = c.getBoundingClientRect(); return { shown: getComputedStyle(c).display !== "none" && r.height > 0, ids: [...c.querySelectorAll("[data-question-id]")].map((b) => b.dataset.questionId) }; });

    // A
    await openNote("n1");
    await page.waitForTimeout(400);
    check(`${tag} A: before any pick the question table is not fetched (I9)`, guidesFetched === 0, `fetched ${guidesFetched}`);
    await openMenu();
    check(`${tag} A: the Note's ⋯ menu offers 🧭 Approach…`, await menuHasApproach());
    // B
    await page.click("#notePane [data-pane-menu] [data-pane-approach]");
    await page.waitForSelector("#approachPicker [data-approach-pick]", { state: "visible" });
    const sheet = await ev(page, () => [...document.querySelectorAll("#approachPicker [data-approach-pick]")].map((b) => { const r = b.getBoundingClientRect(); return { id: b.dataset.approachPick, text: b.textContent.trim(), h: r.height, inside: r.left >= 0 && r.right <= innerWidth + 0.5 }; }));
    const names = WITH_CARD.map((id) => APPROACH_TEMPLATES.find((x) => x.id === id).name[lang]);
    check(`${tag} B: the sheet lists the ${WITH_CARD.length} Approaches that have a question card, in this language`, JSON.stringify(sheet.map((s) => s.id)) === JSON.stringify(WITH_CARD) && sheet.every((s, i) => s.text === names[i]), JSON.stringify(sheet.map((s) => s.text)));
    check(`${tag} B: every row is at least 40px tall and inside the screen`, sheet.length > 0 && sheet.every((s) => s.h >= 39.5 && s.inside), JSON.stringify(sheet.map((s) => [s.h, s.inside])));
    check(`${tag} B: no sideways scroll`, await ev(page, () => document.documentElement.scrollWidth <= innerWidth + 1));
    if (process.env.APICK_SHOTS) await page.screenshot({ path: `${process.env.APICK_SHOTS}/approach-pick-${lang}-${width}.png` });
    // C
    await ev(page, () => { window.__stubWriteData = []; });
    await page.click('#approachPicker [data-approach-pick="approach_14"]');
    await page.waitForSelector("#approachPicker", { state: "detached" });
    await page.waitForTimeout(400);
    const writes = await ev(page, () => window.__stubWriteData || []);
    const w = writes.find((x) => x.col === "userPrefs");
    check(`${tag} C: the pick is written to the account: userPrefs (merge) mmsaNotes.noteApproaches.{n1} = approach_14, and nothing else`,
      !!w && w.merge && JSON.stringify(w.data) === JSON.stringify({ mmsaNotes: { noteApproaches: { [hx("n1")]: "approach_14" } } }) && writes.length === 1, JSON.stringify(writes));
    const status = await ev(page, () => document.body.innerText);
    check(`${tag} C: the page says which Approach this Note now has`, status.includes(names[WITH_CARD.indexOf("approach_14")]));
    // D
    await startEdit();
    const c1 = await card();
    check(`${tag} D: editing n1 shows Approach 14's ${q14.length} questions`, c1.shown && JSON.stringify(c1.ids) === JSON.stringify(q14.map((q) => q.id)), JSON.stringify(c1));
    await endEdit();
    await openMenu();
    check(`${tag} D: n1's ⋯ no longer offers the choice (picked once)`, !(await menuHasApproach()));
    await closeMenu();
    await openNote("n2");
    await startEdit();
    const c2 = await card();
    check(`${tag} D: n2 (not picked) shows no card`, !c2.shown && c2.ids.length === 0, JSON.stringify(c2));
    await endEdit();
    await openMenu();
    check(`${tag} D: n2 still offers 🧭 Approach…`, await menuHasApproach());
    await closeMenu();
    // E
    await page.reload();
    await openNote("n1");
    await startEdit();
    await page.waitForTimeout(600);
    const c3 = await card();
    check(`${tag} E: after a reload n1 still shows its card`, c3.shown && c3.ids.length === q14.length, JSON.stringify(c3));
    await endEdit();
    // F
    await openNote("n2");
    await openMenu();
    await page.click("#notePane [data-pane-menu] [data-pane-approach]");
    await page.waitForSelector("#approachPicker [data-approach-pick]", { state: "visible" });
    await ev(page, () => { window.__stubFailWrites = true; });
    await page.click('#approachPicker [data-approach-pick="approach_20"]');
    await page.waitForTimeout(500);
    const said = await ev(page, () => document.body.innerText);
    check(`${tag} F: a refused save is said in words (I15)`, lang === "en" ? said.includes("could not be saved to your account") : said.includes("অ্যাকাউন্টে রাখা গেল না"), said.slice(-300));
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(`\n==== J05 j05n6 Approach choice on older Notes${MUTATE ? ` (mutation ${MUTATE})` : ""}: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
