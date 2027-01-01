// Way-back sweep (decision 86, "always enable coming back to a view where it came from"): the three links that left
// for another page with no way back now carry back=1, and ← Back lands exactly where the reader was.
//   1. the Note view's ⋯ menu "📔 My Notes for this unit"  -> notes.html  -> ← Back: the SAME āyah, Note view open
//   2. the Āyah card's "Make a poster"                    -> ayah-poster.html -> ← Back: the SAME āyah, Read view
//      (UPDATED IN PLACE for PCF MSA J52, 20 Oct 2026: 🖨 Poster now opens the Āyah posters page, not the Notes
//      page's printable Note; the Note is printed from the Note itself. The way back is the same law.)
//   3. Mapping My Journey's "Import Notes…"               -> import-notes.html -> ← Back: Mapping My Journey
// Link 2 needs "this āyah has an active Note"; the stub holds none, so that one lookup is pinned true by a route
// override (the only fixture override; it is named in the check text).
// Run from the repository root, serve.js on :8080.
//   --mutate=noback1 / noback2 / noback3   the link loses back=1               -> that link's Back checks fail
//   --mutate=noplace1                      the Note-menu link forgets the place -> its "lands on" check fails
//   --mutate=noplace2                      the poster forgets the place         -> its "lands on" check fails
import fs from "node:fs";
import { chromium, newContext, openPage } from "./harness.mjs";
import { clickAyahTile } from "./harness.mjs"; // phone layout part 2: the tiles sit behind ⋮

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  noback1: ["quranrevival.html", "&label=${encodeURIComponent(ref)}&back=1`,\n      });", "&label=${encodeURIComponent(ref)}`,\n      });"],
  noback2: ["quranrevival.html", "&ayah=${encodeURIComponent(ayahNum)}&back=1`", "&ayah=${encodeURIComponent(ayahNum)}`"],
  noback3: ["journey-map.html", 'href="import-notes.html?back=1"', 'href="import-notes.html"'],
  noplace1: ["quranrevival.html", "      if (a) rememberQuranPlace(", "      if (false) rememberQuranPlace("],
  noplace2: ["quranrevival.html", "      rememberQuranPlace(unitKey);\n      location.href", "      location.href"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
// The anchor moved in v10.23 (#758), where the poster-note flag is set from the live (non-retired) notes.
const FIXTURE = ["quranrevival.html", "ayahSheetHasPosterNote = live.length > 0;", "ayahSheetHasPosterNote = true;"];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function context(lang, width, look) {
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height: 860 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  await ctx.addInitScript((l) => { try { localStorage.setItem("mm_card_look", l); } catch {} }, look);
  const byFile = {};
  for (const [file, a, b] of [FIXTURE, MUTATE && MUT[MUTATE]].filter(Boolean)) (byFile[file] ??= []).push([a, b]);
  for (const [file, subs] of Object.entries(byFile)) {
    await ctx.route(`**/app/${file}*`, async (r) => {
      let src = fs.readFileSync(`app/${file}`, "utf8");
      for (const [a, b] of subs) {
        if (!src.includes(a)) { if (a === FIXTURE[1] || MUTATE) throw new Error(`mutation anchor missing in ${file}: ${a.slice(0, 40)}`); continue; }
        src = src.split(a).join(b);
      }
      await r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: src });
    });
  }
  return ctx;
}
const BACK = (bn) => (bn ? "← পেছনে" : "← Back");
const backState = (P) => P.evaluate(() => { const b = document.getElementById("notesBackBtn"); return b && !b.hidden && getComputedStyle(b).display !== "none" ? { text: b.textContent, h: b.getBoundingClientRect().height } : null; });

async function toAyah255(P) {
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(400);
  await P.evaluate(() => { const s = document.getElementById("surahSelect"); if (s.value !== "2") { s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); } });
  await P.waitForFunction(() => document.querySelector('#readView [data-word-occurrence^="quran-word-occurrence:v1:2:"]'), null, { timeout: 15000 });
  await P.waitForFunction(() => document.querySelector('#ayahSelect option[value="255"]'), null, { timeout: 15000 }); // 1 Jan 2027: on a busy machine 255 was chosen while Sūrah 1's list still stood, and the late load put āyah 1 back
  await P.evaluate(() => { const el = document.getElementById("ayahSelect"); el.value = "255"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForTimeout(900);
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
}
const place = (P) => P.evaluate(() => ({ surah: document.getElementById("surahSelect")?.value, ayah: document.getElementById("ayahSelect")?.value,
  noteOpen: !!document.getElementById("noteView"),
  noteText: document.getElementById("noteView")?.textContent ?? "",
  readOpen: !!document.getElementById("readView") && getComputedStyle(document.getElementById("readView")).display !== "none" && document.getElementById("readView").getBoundingClientRect().height > 0 }));

for (const [lang, width, look] of [["en", 390, "light"], ["bn", 390, "night"], ["en", 1280, "night"]]) {
  const bn = lang === "bn";
  const tag = `[${lang} ${width} ${look}]`;
  const ctx = await context(lang, width, look);

  // ---- 1. UPDATED IN PLACE (Note view retirement, step b): the Note view and its ⋯ menu's "My Notes for this unit" link are
  // deleted. The surface that now does the job is the Read view's Notes pane on the same āyah; the link no longer exists.
  {
    const { page: P, errors } = await openPage(ctx, "/app/quranrevival.html");
    await toAyah255(P);
    const gone = await P.evaluate(() => ({ noteView: document.getElementById("noteView"), seam: typeof window.__dormantOpenNoteView, link: !!document.querySelector('a[href^="notes.html?"][data-note-menu], [data-note-menu="more"]') }));
    check(`${tag} (1) #noteView and __dormantOpenNoteView are absent, so no Note view ⋯ menu link exists`, gone.noteView === null && gone.seam === "undefined" && !gone.link, JSON.stringify(gone));
    await P.evaluate(() => { document.getElementById("tabStudyBtn")?.click(); });
    await P.waitForTimeout(200);
    await P.evaluate(() => document.getElementById("tabNoteBtn")?.click());
    // UPDATED IN PLACE 1 Jan 2027 (red on main, traced): since J108 (v13.01) Study ▸ Notes opens a NEW Note over the page; its own ← Back
    // returns to the same āyah. The Notes pane itself is covered by notes-pane-loading-browser.
    await P.waitForFunction(() => { const o = document.getElementById("noteOpener"); return o && !o.hidden && /new=1/.test(o.querySelector("iframe")?.contentWindow.location.href ?? ""); }, null, { timeout: 15000 }).catch(() => {});
    const opened = await P.evaluate(() => document.getElementById("noteOpener")?.hidden === false);
    const nf = P.frames().find((f) => /journey-map\.html\?.*new=1/.test(f.url()));
    await nf?.waitForSelector('[data-nn-tool="back"]', { state: "visible", timeout: 20000 }).catch(() => {});
    await nf?.click('[data-nn-tool="back"]').catch(() => {});
    await P.waitForFunction(() => document.getElementById("noteOpener")?.hidden, null, { timeout: 8000 }).catch(() => {});
    const after = await place(P);
    const shut = await P.evaluate(() => document.getElementById("noteOpener")?.hidden === true);
    check(`${tag} (1) the Study menu's Notes opens a new Note over the page (no Note view)`, opened && !after.noteOpen, JSON.stringify({ opened }));
    check(`${tag} (1) ...and its ← Back returns to 2:255 in the Read view`, shut && after.surah === "2" && after.ayah === "255" && after.readOpen, JSON.stringify({ shut, ...after, noteText: "" }));
    // The stub never stores the new Note, so its filing logs "Note and Folder must exist", which real Firestore never does.
    check(`${tag} (1) no page errors`, errors.filter((e) => !/ERR_CERT|net::|archive\.org|api\.quran|Failed to load resource|createNotePlacement.*Note and Folder must exist/i.test(e)).length === 0, errors.slice(0, 2).join(" | "));
    await P.close();
  }

  // ---- 2. the Āyah card's Make a poster
  {
    const { page: P } = await openPage(ctx, "/app/quranrevival.html");
    await toAyah255(P);
    await P.evaluate(() => document.querySelector('[data-ayah-num-badge="2:255"]')?.click());
    await P.waitForSelector("[data-ayah-sheet] [data-ayah-sheet-poster]", { timeout: 8000, state: "attached" });
    await P.waitForTimeout(500);
    let went = true;
    await Promise.all([P.waitForURL(/ayah-poster\.html\?/, { timeout: 15000 }), clickAyahTile(P, "[data-ayah-sheet] [data-ayah-sheet-poster]")]).catch(() => { went = false; });
    const pu = new URL(P.url());
    check(`${tag} (2) Make a poster opens the Āyah posters page for 2:255 with back=1`, went && pu.searchParams.get("surah") === "2" && pu.searchParams.get("ayah") === "255" && /[?&]back=1\b/.test(P.url()), P.url());
    if (went) {
      await P.waitForFunction(() => document.body.dataset.apReady, null, { timeout: 15000 }).catch(() => {});
      const b = await P.evaluate(() => { const e = document.getElementById("apBack"); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return { text: e.textContent.trim(), h: r.height }; });
      check(`${tag} (2) the posters page shows ${BACK(bn)}, 40px tall`, b?.text === BACK(bn) && b.h >= 40, JSON.stringify(b));
      if (b) {
        let back = true;
        await Promise.all([P.waitForURL(/quranrevival\.html/, { timeout: 15000 }), P.click("#apBack")]).catch(() => { back = false; });
        await P.waitForFunction(() => document.getElementById("readView")?.getBoundingClientRect().height > 0 && document.getElementById("ayahSelect")?.value === "255", null, { timeout: 25000 }).catch(() => {});
        const after = await place(P);
        check(`${tag} (2) ← Back lands on the Qur'an page at 2:255 in the Read view (no Note view forced open)`, back && after.surah === "2" && after.ayah === "255" && after.readOpen && !after.noteOpen, JSON.stringify({ ...after, noteText: "" }));
      }
    }
    await P.close();
  }

  // ---- 3. Mapping My Journey -> Import Notes…
  {
    const { page: P, errors } = await openPage(ctx, "/app/journey-map.html#folders");
    await P.waitForSelector('[data-bar-palette-toggle="pageMenu"]', { timeout: 15000 });
    await P.click('[data-bar-palette-toggle="pageMenu"]');
    const href = await P.evaluate(() => document.querySelector('a[href^="import-notes.html"]')?.getAttribute("href"));
    check(`${tag} (3) Import Notes…: the href carries back=1`, new URLSearchParams((href ?? "").split("?")[1] ?? "").get("back") === "1", String(href));
    let went = true;
    await Promise.all([P.waitForURL(/import-notes\.html/, { timeout: 15000 }), P.click('a[href^="import-notes.html"]')]).catch(() => { went = false; });
    check(`${tag} (3) it opens Import Notes`, went);
    if (went) {
      await P.waitForTimeout(500);
      // UPDATED IN PLACE (Architect review of #672): Import Notes already had a ← back link in its title; the round's
      // second Back button beside it was folded into that one link, which with back=1 goes back by history. One
      // back control on the page, 40px, on screen.
      const b = await P.evaluate(() => { const a = document.getElementById("backLink"); const r = a?.getBoundingClientRect(); return a && r.width > 0 ? { h: r.height, w: r.width, top: r.top, buttons: document.querySelectorAll("#notesBackBtn").length } : null; });
      check(`${tag} (3) Import Notes shows its one ← back link, 40px, on screen`, !!b && b.h >= 40 && b.top >= 0 && b.buttons === 0, JSON.stringify(b));
      if (b) {
        let back = true;
        await Promise.all([P.waitForURL(/journey-map\.html/, { timeout: 15000 }), P.click("#backLink")]).catch(() => { back = false; });
        await P.waitForSelector("#viewToggle", { timeout: 15000 }).catch(() => {});
        check(`${tag} (3) ← Back lands on Mapping My Journey`, back && (await P.evaluate(() => !!document.getElementById("viewToggle") && document.getElementById("viewToggle").getBoundingClientRect().height > 0)));
      }
    }
    check(`${tag} (3) no page errors`, errors.filter((e) => !/ERR_CERT|net::|archive\.org|api\.quran|Failed to load resource/i.test(e)).length === 0, errors.slice(0, 2).join(" | "));
    await P.close();
  }
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
