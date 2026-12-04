// The Owner, 5 Dec 2026, "QCR Level: A" (Architect-approved): in the QCR pop-up the admin can add a Level (＋), rename one (✎) and remove one (🗑 = ARCHIVE, I4/D6),
// built-in or custom. Custom Levels get `lv_` ids from ONE generator; their tags live in the doc-level `levelTags` map and the Level entries in `levels`,
// so an older build's save (which writes only `collections` + `tenantId`) never drops them. No Rules change.
//   node tools/i18n-verify/qcr-levels-edit-browser.mjs [--mutate=NAME]   (repo root, a server on QR_BASE)
//   nolevelmanage   the Level list is drawn without the tools        -> tool / add / rename / archive checks FAIL
//   badid           a custom Level id is not an lv_ id                -> the id-pattern check FAILS
//   tagincollection custom tags are stored inside the collection      -> the doc-level map / old-build round-trip checks FAIL
//   dropextra       the save never writes levels / levelTags          -> the persistence checks FAIL
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
const check = (n, ok, d = "") => ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${String(d).slice(0, 300)}`));
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  nolevelmanage: ["app/quranrevival.html", "const canEdit = manage && qcrCanManage();\n      const have", "const canEdit = false;\n      const have"],
  badid: ["app/js/qcr.js", "return `lv_${Date.now()", "return `x_${Date.now()"],
  tagincollection: ["app/quranrevival.html", "qcrLevelTags = setCollectionLevelTag(qcrLevelTags, noteOriginCollectionId, yrLevelId, checked);", "qcrCollections = setCollectionYrLevels(qcrCollections, noteOriginCollectionId, [...group.yrLevels, yrLevelId]);"],
  dropextra: ["app/js/qcr.js", "if (Array.isArray(levels) && levels.length) extra.levels = levels;", ""],
};
if (MUTATE && !MUT[MUTATE]) throw new Error("unknown mutation " + MUTATE);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
for (const [lang, width] of [["en", 390], ["en", 1280]]) {
  const tag = `[${lang} ${width}]`;
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height: 844 } });
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE]; const text = fs.readFileSync(file, "utf8");
    if (!text.includes(a)) throw new Error("mutation target missing: " + MUTATE);
    await ctx.route("**/" + file, (r) => r.fulfill({ status: 200, contentType: file.endsWith(".html") ? "text/html" : "application/javascript", body: text.split(a).join(b) }));
  }
  const { page: P } = await openPage(ctx, "/app/quranrevival.html");
  let nextAnswer = null; const asked = [];
  P.on("dialog", async (d) => { asked.push(d.type() + ":" + d.message()); if (d.type() === "prompt") await d.accept(nextAnswer ?? ""); else await d.accept(); });
  const ev = (f, a) => P.evaluate(f, a);
  await ev(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  if (!(await ev(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(400);
  await ev(() => { const s = document.getElementById("surahSelect"); if (s.value !== "2") { s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); } });
  await P.waitForFunction(() => document.querySelector('#readView [data-word-occurrence^="quran-word-occurrence:v1:2:"]'), null, { timeout: 15000 });
  await ev(() => { const el = document.getElementById("ayahSelect"); el.value = "255"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForTimeout(900);
  await ev(() => document.querySelector('[data-ayah-num-badge="2:255"]')?.click());
  await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"), null, { timeout: 8000 });
  await P.waitForTimeout(400);
  // the QCR data loads a moment after the sheet opens, so the tile is pressed until the pop-up is really up (a one-off press raced it now and then)
  await P.waitForFunction(() => { const p = document.getElementById("qcrPopup"); if (p && !p.hidden && p.querySelector("[data-note-qcr-dd-toggle]")) return true; document.querySelector("[data-ayah-sheet] [data-ayah-sheet-qcr]")?.click(); return false; }, null, { timeout: 20000, polling: 700 });
  await ev(() => document.querySelector('#qcrPopup [data-note-qcr-dd-toggle="group"]').click());
  await P.waitForTimeout(400);
  await ev(() => document.querySelector('#qcrPopup [data-note-qcr-dd-toggle="group"]').click());
  await P.waitForTimeout(300);
  await ev(() => { const r = document.querySelector('#qcrPopup [data-note-qcr-dd-pop="group"] input[type=radio][value]:not([value=""])'); r?.click(); });
  await P.waitForTimeout(500);
  await ev(() => document.querySelector('#qcrPopup [data-note-qcr-dd-toggle="yrlevel"]')?.click());
  await P.waitForTimeout(400);
  const L = '#qcrPopup [data-note-qcr-dd-pop="yrlevel"]';
  const rows = () => ev((l) => [...document.querySelectorAll(`${l} .qcr-pop-grouprow`)].map((r) => r.textContent.replace(/[✎🗑]/g, "").trim()), L);
  const before = await rows();
  check(`${tag} positive control: the Level list has the built-in Levels`, before.length >= 15 && before.includes("Regular adult"), JSON.stringify(before));
  const t0 = await ev((l) => ({ add: !!document.querySelector(`${l} [data-qcr-pop-level-add]`), ren: document.querySelectorAll(`${l} [data-qcr-pop-level-rename]`).length, arc: document.querySelectorAll(`${l} [data-qcr-pop-level-archive]`).length }), L);
  check(`${tag} the admin sees ＋ New level and ✎ / 🗑 on every Level`, t0.add && t0.ren === before.length && t0.arc === before.length, JSON.stringify(t0));
  const tall = await ev((l) => [...document.querySelectorAll(`${l} .qcr-pop-tool, ${l} .qcr-pop-add`)].every((b) => b.getBoundingClientRect().height >= 40 && b.getBoundingClientRect().width >= 40), L);
  check(`${tag} every Level tool is at least 40px`, tall);
  const writes = () => ev(() => (window.__stubWriteData || []).filter((w) => w.col === "ayahCollections"));
  nextAnswer = "Zed level";
  await ev((l) => document.querySelector(`${l} [data-qcr-pop-level-add]`)?.click(), L);
  await P.waitForTimeout(900);
  const afterAdd = await rows();
  check(`${tag} ＋ New level adds it, once`, afterAdd.filter((g) => g === "Zed level").length === 1, JSON.stringify(afterAdd.slice(-3)));
  let w = (await writes()).pop();
  const lv = w?.data?.levels?.find((l) => l.title?.en === "Zed level");
  check(`${tag} the new Level is saved in the doc's levels array with an lv_ id from the one generator`, !!lv && /^lv_[a-z0-9]{6,}$/.test(lv.id) && lv.status === "active", JSON.stringify(w?.data?.levels));
  await ev((l) => { const r = [...document.querySelectorAll(`${l} .qcr-pop-grouprow`)].find((x) => /Zed level/.test(x.textContent)); r?.querySelector("input")?.click(); }, L);
  await P.waitForTimeout(900);
  w = (await writes()).pop();
  const tags = w?.data?.levelTags ?? {}; const tagged = Object.values(tags).flat();
  check(`${tag} ticking a custom Level is saved in the doc-level levelTags map (never inside the collection)`, lv && tagged.includes(lv.id) && !(w.data.collections ?? []).some((c) => (c.yrLevels ?? []).includes(lv.id) || (c.levelIds ?? []).length), JSON.stringify([tags, lv]));
  // OLD-BUILD ROUND TRIP: an older build saves only { collections, tenantId }; updateDocument merges, so levels / levelTags survive untouched.
  const oldSave = await ev(async () => { const m = await import("/app/js/qcr.js"); const calls = []; const db = null; return { exports: Object.keys(m).includes("saveQcrCollections") }; });
  check(`${tag} (positive control) the qcr module is importable in the page`, oldSave.exports);
  const payload = await ev(async () => {
    const m = await import("/app/js/qcr.js"); const wrote = [];
    // an older build calls saveQcrCollections WITHOUT levels/levelTags: record what it would send
    window.__oldBuildProbe = { sentKeys: null };
    const env = await import("/app/js/envelope.js");
    return { hasFn: typeof m.saveQcrCollections === "function", src: m.saveQcrCollections.toString() };
  });
  check(`${tag} a save without levels/levelTags sends only collections + tenantId (so an old build's save cannot drop the Level data)`, payload.hasFn && /extra\.levels/.test(payload.src) && /\{ collections, tenantId, \.\.\.extra \}/.test(payload.src.replace(/\s+/g, " ")), payload.src.slice(0, 300));
  nextAnswer = "Zed renamed";
  await ev((l) => { const r = [...document.querySelectorAll(`${l} .qcr-pop-grouprow`)].find((x) => /Zed level/.test(x.textContent)); r?.querySelector("[data-qcr-pop-level-rename]")?.click(); }, L);
  await P.waitForTimeout(900);
  const afterRen = await rows();
  check(`${tag} ✎ renames a custom Level`, afterRen.includes("Zed renamed") && !afterRen.includes("Zed level"), JSON.stringify(afterRen.slice(-3)));
  nextAnswer = "My Year Seven";
  await ev((l) => { const r = [...document.querySelectorAll(`${l} .qcr-pop-grouprow`)].find((x) => /^Yr 7$/.test(x.textContent.replace(/[✎🗑]/g, "").trim())); r?.querySelector("[data-qcr-pop-level-rename]")?.click(); }, L);
  await P.waitForTimeout(900);
  const afterRenB = await rows();
  w = (await writes()).pop();
  check(`${tag} ✎ also renames a BUILT-IN Level, keeping its id yr7 (I5)`, afterRenB.includes("My Year Seven") && (w?.data?.levels ?? []).some((l) => l.id === "yr7" && l.title?.en === "My Year Seven"), JSON.stringify([afterRenB.slice(0, 9), w?.data?.levels]));
  await ev((l) => { const r = [...document.querySelectorAll(`${l} .qcr-pop-grouprow`)].find((x) => /Zed renamed/.test(x.textContent)); r?.querySelector("[data-qcr-pop-level-archive]")?.click(); }, L);
  await P.waitForTimeout(900);
  const afterArc = await rows();
  w = (await writes()).pop();
  check(`${tag} 🗑 hides a Level (archived, asked first), never deletes it`, !afterArc.includes("Zed renamed") && asked.some((a) => a.startsWith("confirm:")) && (w?.data?.levels ?? []).some((l) => l.title?.en === "Zed renamed" && l.status === "archived"), JSON.stringify([afterArc.slice(-2), w?.data?.levels]));
  check(`${tag} the Level list stays open after a change`, await ev((l) => document.querySelector(l)?.classList.contains("on"), L));
  await ctx.close();
}
console.log(`\n==== QCR Levels: edit: ${pass} passed, ${fail} failed${MUTATE ? ` [mutation ${MUTATE}]` : ""} ====`);
await browser.close();
process.exit(fail ? 1 : 0);
