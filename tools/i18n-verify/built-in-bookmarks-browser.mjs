// Built-in bookmark folders and bookmarks in the Bookmarks sheet (the Owner, 30 Nov 2026). Run from the repo root with serve.js on :8080:
//   node tools/i18n-verify/built-in-bookmarks-browser.mjs [--mutate=NAME]
//   --mutate=norootattr the Bookmark Set for You folder is drawn as a plain built-in folder -> "every built-in sits under Bookmark Set for You" FAILS
//   --mutate=oldescape  a quote in a built-in name is not escaped               -> "a quote in a built-in name cannot break out of its attribute" FAILS
//   --mutate=emptyhide  built-in folders with no bookmarks are not drawn        -> "built-in folders show even when the person has no bookmarks" FAILS
//   --mutate=noqropen   a Quran built-in is looked up only in the person's list -> "a Quran built-in opens" FAILS
//   --mutate=noretry    a failed tenant read is never tried again                   -> "after a failed read the built-ins appear when the menu is opened again" FAILS
//   --mutate=noeditor   everyone sees the 🏷 make-built-in toggle              -> "a student sees built-ins but no 🏷" FAILS
//   --mutate=nohidew    removing a built-in writes nothing                      -> "removing a built-in is stored on the person's own document" FAILS
//   --mutate=norestore  the Removed built-in block is never drawn               -> "a removed built-in can be restored" FAILS
//   --mutate=notenant   making built-in writes nothing                          -> "making a bookmark built-in is stored on the tenant document" FAILS
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const NAV = "app/js/bookmark-nav.js", QR = "app/quranrevival.html";
const MUT = {
  norootattr: [NAV, '${folder.setForYou ? " data-bm-set-for-you" : ""}', ""],
  oldescape: [NAV, 'import { escapeHtml } from "./html-escape.js";', 'const escapeHtml = (s) => (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");'],
  emptyhide: [NAV, ' && (bookmarksDoc?.folders ?? []).filter((f) => !f.removed).length === 0) {', ') {'],
  noqropen: [QR, "if (!bookmark && /^bi-[A-Za-z0-9_-]+$/.test(bookmarkId)) {", "if (false) {"],
  noretry: [NAV, "} catch { builtInSettings = { folders: [], items: [] }; builtInTenantId = null; } // no built-ins", "} catch { builtInSettings = { folders: [], items: [] }; builtInTenantId = tenantId; } // no built-ins"],
  noeditor: [NAV, "const editor = canMakeBuiltIn();", "const editor = true;"],
  nohidew: [NAV, "const next = await setBuiltInHidden(db, {", "const next = await (async () => [])({"],
  norestore: [NAV, "data-bm-builtin-removed>", "data-bm-builtin-removed-x hidden>"],
  notenant: [NAV, "builtInSettings = await saveBuiltInSettings(db, tenantId, next, updateDocument);", "builtInSettings = next;"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
if (MUTATE) { const [f, a] = MUT[MUTATE]; if (fs.readFileSync(f, "utf8").split(a).length !== 2) { console.log(`  FAIL  mutation anchor missing or not unique: ${MUTATE}`); process.exit(1); } }
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`promise: ${n}`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
async function scenario(name, fn) { try { await fn(); } catch (e) { fail++; console.log(`  FAIL  [${name}] stopped: ${String(e?.message ?? e).split("\n")[0].slice(0, 160)}`); } }
const SEED = `window.__tenantDoc = () => DATA.tenants[0];
const bm = DATA.bookmarks[0];
bm.folders = [{ id: "f1", name: "My own folder", parentId: null, removed: false }];
bm.saved = [{ id: "b1", name: "My own bookmark", moduleId: "deen", subjectId: "t42", position: "t42", programId: "none", folderId: "f1", removed: false }, { id: "b2", name: "Loose one", moduleId: "arabic", subjectId: "x", position: "x", programId: "none", folderId: null, removed: false }];
DATA.tenants[0].builtInBookmarks = { folders: [{ id: "bi-f9", name: "Start here", parentId: null }], items: [{ id: "bi-b9", name: "Why learn Arabic", moduleId: "arabic", subjectId: "als", position: "als", programId: "none", folderId: "bi-f9", settings: null }, { id: "bi-b8", name: "Single built-in", moduleId: "deen", subjectId: "t42", position: "t42", programId: "none", folderId: null }] };`;
const AS_STUDENT = `try { localStorage.setItem("qr.sessionContext", JSON.stringify({ tenantId: "t1", personId: "p1", roles: ["owner", "prime"], viewAsRole: "student", selectedPersonId: "p1" })); } catch (e) {}`;
async function open(browser, { width = 1280, seed = SEED } = {}) {
  const ctx = await newContext(browser, { banner: false, viewport: { width, height: 900 }, extraSeedJs: seed });
  ctx.setDefaultTimeout(4000);
  if (MUTATE) { const [f, a, b] = MUT[MUTATE]; await ctx.route(`**/${f.replace(/^app\//, "")}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: fs.readFileSync(f, "utf8").split(a).join(b) })); }
  const { page, errors } = await openPage(ctx, "/app/arabic-study.html");
  await page.waitForSelector(".nav-cat-bookmark > summary", { timeout: 8000 });
  await page.click(".nav-cat-bookmark > summary");
  await page.waitForSelector("#navBookmarkList .nav-bm-row, #navBookmarkList .nav-bm-folder", { timeout: 5000 });
  await page.evaluate(() => document.querySelectorAll("#navBookmarkList details").forEach((d) => (d.open = true)));
  return { ctx, page, errors };
}
const txt = (page) => page.evaluate(() => document.querySelector("#navBookmarkList")?.innerText ?? "");
const wr = (page, col, field) => page.evaluate(([c, f]) => (window.__stubWriteData || []).filter((w) => w.col === c && w.data && w.data[f] !== undefined).map((w) => w.data[f]), [col, field]);
const browser = await chromium.launch();
try {
  await scenario("owner", async () => {
    const { ctx, page, errors } = await open(browser);
    const t = await txt(page);
    check("the built-in folder and bookmark are listed beside the owner's own", /Start here/.test(t) && /Why learn Arabic/.test(t) && /Single built-in/.test(t) && /My own folder/.test(t));
    check("built-in rows carry a Built-in badge", (await page.locator("[data-bm-builtin-badge]").count()) >= 3);
    check("an owner sees 🏷 on their own folder and bookmarks", (await page.locator('[data-bm-builtin-toggle="f1"]').count()) === 1 && (await page.locator('[data-bm-builtin-toggle="b2"]').count()) === 1);
    check("a built-in folder has no rename or drag handle (read-only)", (await page.locator("details[data-bm-builtin] [data-bm-folder-rename], details[data-bm-builtin] [data-bm-folder-handle]").count()) === 0);
    await page.click('[data-bm-builtin-toggle="b2"]');
    await page.waitForTimeout(500);
    const tw = await wr(page, "tenants", "builtInBookmarks");
    check("making a bookmark built-in is stored on the tenant document", tw.length === 1 && tw[0].items.some((i) => i.id === "bi-b2"), JSON.stringify(tw).slice(0, 200));
    check("making it built-in does not make a second copy appear for the owner", (await page.locator("#navBookmarkList .nav-bm-row", { hasText: "Loose one" }).count()) === 1);
    await page.click('[data-bm-builtin-hide="bi-b8"]');
    await page.waitForTimeout(500);
    const hw = await wr(page, "bookmarks", "hiddenBuiltIn");
    check("removing a built-in is stored on the person's own document", hw.length === 1 && hw[0].includes("bi-b8"), JSON.stringify(hw));
    check("the removed built-in leaves the list, an own entry stays", !/Single built-in/.test((await page.evaluate(() => [...document.querySelectorAll("#navBookmarkList .nav-bm-row")].map((r) => r.innerText).join("|")))) && /My own bookmark/.test(await txt(page)));
    await page.evaluate(() => document.querySelector("#navBookmarkList [data-bm-builtin-removed]")?.setAttribute("open", ""));
    check("a removed built-in can be restored", (await page.locator("[data-bm-builtin-restore]").count()) >= 1);
    await page.click("[data-bm-builtin-restore]");
    await page.waitForTimeout(400);
    check("restoring brings it back", /Single built-in/.test(await txt(page)));
    check("no page errors", errors.filter((e) => !/ERR_CERT|archive\.org|api\.quran/.test(e)).length === 0, errors.slice(0, 2).join("|"));
    await ctx.close();
  });
  await scenario("student", async () => {
    const { ctx, page } = await open(browser, { seed: SEED + AS_STUDENT });
    check("a student sees the built-ins", /Start here/.test(await txt(page)));
    check("a student sees built-ins but no 🏷", (await page.locator("[data-bm-builtin-toggle]").count()) === 0);
    check("a student can still remove a built-in from their own list", (await page.locator("[data-bm-builtin-hide]").count()) >= 2);
    await ctx.close();
  });
  await scenario("built-in folders only, no own bookmarks, a quote in a name", async () => {
    const seed = `window.__tenantDoc = () => DATA.tenants[0]; const bm = DATA.bookmarks[0]; bm.folders = []; bm.saved = [];
DATA.tenants[0].builtInBookmarks = { folders: [{ id: "bi-f1", name: 'Say "hi" x" onfocus="window.__pwn=1', parentId: null }], items: [] };`;
    const { ctx, page } = await open(browser, { seed: seed + AS_STUDENT });
    check("built-in folders show even when the person has no bookmarks", (await page.locator("details[data-bm-builtin]:not([data-bm-set-for-you])").count()) === 1 && !/No bookmarks yet/.test(await txt(page)));
    const attrs = await page.evaluate(() => { const b = document.querySelector("[data-bm-builtin-hide]"); return b ? [...b.attributes].map((a) => a.name) : null; });
    check("a quote in a built-in name cannot break out of its attribute", !!attrs && !attrs.includes("onfocus"), JSON.stringify(attrs));
    await ctx.close();
  });
  await scenario("the Bookmark Set for You folder", async () => {
    const ctx = await newContext(browser, { banner: false, viewport: { width: 1280, height: 900 }, extraSeedJs: SEED + AS_STUDENT });
    ctx.setDefaultTimeout(4000);
    if (MUTATE) { const [f, a, b] = MUT[MUTATE]; await ctx.route(`**/${f.replace(/^app\//, "")}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: fs.readFileSync(f, "utf8").split(a).join(b) })); }
    const { page } = await openPage(ctx, "/app/arabic-study.html");
    await page.waitForSelector("#navBar details.nav-cat", { state: "attached" });
    await page.evaluate(() => { document.querySelector(".nav-cat-bookmark").open = true; });
    await page.waitForFunction(() => document.querySelector("#navBookmarkList details[data-bm-builtin]"), null, { timeout: 5000 }).catch(() => {});
    const r = await page.evaluate(() => {
      document.querySelectorAll("#navBookmarkList details").forEach((d) => { d.open = true; });
      const root = document.querySelector("#navBookmarkList details[data-bm-set-for-you]");
      const builtInRows = [...document.querySelectorAll("#navBookmarkList [data-bm-builtin-badge]")].map((b) => b.closest("details, .nav-bm-row"));
      const outside = [...document.querySelectorAll("#navBookmarkList details[data-bm-builtin], #navBookmarkList .nav-bm-row")].filter((e) => !e.closest("[data-bm-set-for-you]") && e.querySelector("[data-bm-builtin-badge]") && !e.hasAttribute("data-bm-set-for-you")).length;
      return { label: root?.querySelector("[data-bm-folder-label]")?.textContent?.trim() ?? null, inside: root ? root.querySelectorAll("[data-bm-builtin-badge]").length : 0, outside, hasHide: !!root?.querySelector(":scope > summary [data-bm-builtin-hide]") };
    });
    check("every built-in sits under Bookmark Set for You", r.label === "Bookmark Set for You" && r.inside >= 2 && r.outside === 0 && !r.hasHide, JSON.stringify(r));
    await ctx.close();
  });
  await scenario("a failed read is tried again", async () => {
    const ctx = await newContext(browser, { banner: false, viewport: { width: 1280, height: 900 }, extraSeedJs: SEED });
    ctx.setDefaultTimeout(5000);
    if (MUTATE) { const [f, a, b] = MUT[MUTATE]; await ctx.route(`**/${f.replace(/^app\//, "")}*`, (r) => r.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: fs.readFileSync(f, "utf8").split(a).join(b) })); }
    const { page } = await openPage(ctx, "/app/arabic-study.html");
    await page.waitForSelector(".nav-cat-bookmark > summary", { timeout: 8000 });
    await page.evaluate(() => { window.__stubFailReads = ["tenants"]; });
    await page.click(".nav-cat-bookmark > summary");
    await page.waitForSelector("#navBookmarkList .nav-bm-row, #navBookmarkList .nav-bm-folder", { timeout: 5000 });
    const first = await txt(page);
    check("with the read failing, the person's own bookmarks still show and no built-ins do", /My own bookmark|My own folder/.test(first) && !/Start here/.test(first));
    await page.evaluate(() => { window.__stubFailReads = []; });
    await page.evaluate(() => { document.querySelector(".nav-cat-bookmark").open = false; }); await page.waitForTimeout(300);
    await page.evaluate(() => { document.querySelector(".nav-cat-bookmark").open = true; });
    await page.waitForFunction(() => (document.querySelectorAll("#navBookmarkList details").forEach((d) => { d.open = true; }), /Start here/.test(document.querySelector("#navBookmarkList")?.innerText ?? "")), null, { timeout: 5000 }).catch(() => {});
    await page.evaluate(() => document.querySelectorAll("#navBookmarkList details").forEach((d) => { d.open = true; })); // the built-ins sit inside the closed "Bookmark Set for You" folder (2 Dec 2026)
    check("after a failed read the built-ins appear when the menu is opened again", /Start here/.test(await txt(page)));
    await ctx.close();
  });
  await scenario("a Quran built-in opens", async () => {
    const seed = `window.__tenantDoc = () => DATA.tenants[0]; DATA.bookmarks[0].saved = []; DATA.bookmarks[0].folders = [];
DATA.tenants[0].builtInBookmarks = { folders: [], items: [{ id: "bi-q1", name: "Quran built-in", moduleId: "quranrevival", subjectId: "quran", position: "ayah:2:255", programId: "none", folderId: null, settings: null }] };`;
    const ctx = await newContext(browser, { banner: false, viewport: { width: 1280, height: 900 }, extraSeedJs: seed });
    ctx.setDefaultTimeout(6000);
    if (MUTATE) { const [f, a, b] = MUT[MUTATE]; await ctx.route(`**/${f.replace(/^app\//, "")}*`, (r) => r.fulfill({ status: 200, contentType: f.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8", body: fs.readFileSync(f, "utf8").split(a).join(b) })); }
    const { page } = await openPage(ctx, "/app/quranrevival.html?bookmark=bi-q1");
    await page.waitForTimeout(3500);
    const body = await page.evaluate(() => document.body.innerText);
    check("a Quran built-in opens", !/could not be found/i.test(body), body.slice(0, 120));
    await ctx.close();
  });
  for (const w of [390, 320]) await scenario(`width ${w}`, async () => {
    const { ctx, page } = await open(browser, { width: w });
    const over = await page.evaluate(() => { const l = document.querySelector("#navBookmarkList"); const r = l.getBoundingClientRect(); return [...l.querySelectorAll("button,a,.nav-bm-folder-head")].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length + (document.documentElement.scrollWidth > innerWidth + 1 ? 1 : 0); });
    check(`at ${w}px nothing runs off the screen`, over === 0, `over=${over}`);
    await ctx.close();
  });
} finally { await browser.close(); }
console.log(`\n==== Built-in bookmarks (browser): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
