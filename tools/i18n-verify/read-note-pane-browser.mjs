// Decision 95 (the Owner, 9 Oct 2026: "NotePane: Build the demo. no old notes copy needed"), round 1, v10.01:
// the Read bar's 📝 Notes opens Mapping My Journey's own Note pane on the āyah being read
// (docs/reference/2026-10-09-read-note-pane-demo.html). Checked at a phone (390), a tablet (820) and a computer (1280),
// in English and Bangla, against a seeded āyah 2:256 holding one Note started on it, one Note that mentions it, and
// the āyah's old Note-view note (ayahNotes). Expected values are written by hand from that seed.
// Run from the repository root, serve.js on :8080.
//   --mutate=reload     ‹ › reloads the page inside instead of telling it the new āyah -> "no reload" fails
//   --mutate=noback     the pane's ← Back does nothing                                  -> the way-back checks fail
//   --mutate=cardnote    the Āyah card's 📝 Note opens the Note view again        -> the "opens the Notes pane" checks fail
//   --mutate=notrackback a Track action leaves no way back to the pane          -> the Track way-back checks fail
//   --mutate=nosource   ✚ New note makes a Note with no link to the āyah                 -> the noteSources check fails
import { chromium, newContext, openPage, clickReadTool } from "./harness.mjs";
import { clickAyahTile } from "./harness.mjs"; // phone layout part 2: the tiles sit behind ⋮
import fs from "node:fs";

let pass = 0, fail = 0;
// Updated in place for PCF MSA J71: a Note bound to the āyah as a `reference` is labelled "📎 attached here" (the pane's
// search attaches Notes that way; nothing else in the app writes a reference), no longer "mentions it".
const check = (name, ok, detail = "") => {
  if (typeof ok?.then === "function") throw new Error(`check "${name}" was given a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUT = {
  reload: ["js/read-note-pane.js", "  if (!pane || pane.hidden || !u || u.unitKey === unit?.unitKey) return;\n  toFrame(", "  if (!pane || pane.hidden || !u || u.unitKey === unit?.unitKey) return;\n  frame.setAttribute(\"src\", srcFor(u)); (0, void "],
  noback: ["js/read-note-pane.js", "  back.addEventListener(\"click\", closeReadNotePane);\n", "\n"],
  cardnote: ["quranrevival.html", "        onNote: (unitKey) => { openNotesPaneFromAyahCard(unitKey); },", "        onNote: (unitKey) => { rememberAyahCardReturn(unitKey); openNoteView(unitKey); },"],
  notrackback: ["quranrevival.html", "      setAppReturn(t(\"Back to Notes on {unit}\", { unit: u.label }), \"\", async () => {", "      (() => {})(t(\"Back to Notes on {unit}\", { unit: u.label }), \"\", async () => {"],
  nosource: ["journey-map.html", "const { note } = await createStudyNote(db, { ...ownerArgs, unitKey: unitKeyParam, title: label });", "const note = await createPermanentNote(db, { ...ownerArgs, title: label, bodyHtml: \"\" });"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

const TS = "2026-01-01T00:00:00.000Z";
const own = { tenantId: "t1", ownerPersonId: "p1", ownerUid: "test-uid", schemaVersion: 1, createdAt: TS, updatedAt: TS, createdBy: "test-uid" };
const NOTES = [
  { _id: "t1__n256", noteId: "n256", ...own, title: "Started on 2:256", bodyHtml: "<p>No compulsion in religion.</p>", status: "active", visibility: "private", currentRevisionId: "n256-r1" },
  { _id: "t1__n7", noteId: "n7", ...own, title: "Mentions 2:256", bodyHtml: "<p>See also 2:256.</p>", status: "active", visibility: "private", currentRevisionId: "n7-r1" },
];
const SOURCES = [
  { _id: "t1__s256", sourceLinkId: "s256", ...own, noteId: "n256", sourceKey: "ayah:2:256", sourceKind: "quran-unit", relationshipKind: "origin", approachId: null, provenanceKind: "study-note", status: "active" },
  { _id: "t1__s7", sourceLinkId: "s7", ...own, noteId: "n7", sourceKey: "ayah:2:256", sourceKind: "quran-unit", relationshipKind: "reference", approachId: null, provenanceKind: "study-note", status: "active" },
];
// The stub applies what the app writes (opt-in, as journey-sections-browser.mjs does), so ✚'s filing can find its Note.
const SEED = `
window.__stubApplyBatches = true; window.__stubRecordTxData = true;
DATA.notes = [...(DATA.notes ?? []), ...${JSON.stringify(NOTES)}];
DATA.noteSources = [...(DATA.noteSources ?? []), ...${JSON.stringify(SOURCES)}];
(DATA.ayahNotes.find((d) => d._id === "t1__p1") || {}).notes = { "ayah:2:256": { html: "<p>My old quick note on 2:256</p>" } };`;

const L = {
  en: { backUnit: "← Back to the unit card", backNotes: "Back to Notes on 2:257", backCard: "← Back to Āyah card", title258: "Notes on 2:258", title256: "Notes on 2:256", title257: "Notes on 2:257", back: "← Back to 2:256", started: "started here", mentions: "📎 attached here", old: "Your note from the Note view", empty257: "No notes on 2:257 yet", newBtn: "New note on 2:257" },
  bn: { backUnit: "← ইউনিট কার্ডে ফিরে যান", backNotes: "২:২৫৭-এর নোটে ফিরে যান", backCard: "← আয়াত কার্ডে ফিরুন", title258: "২:২৫৮-এর নোট", title256: "২:২৫৬-এর নোট", title257: "২:২৫৭-এর নোট", back: "← ২:২৫৬-এ ফিরে যান", started: "এখানে শুরু", mentions: "📎 এখানে যুক্ত", old: "নোট ভিউ থেকে আপনার নোট", empty257: "২:২৫৭-এ এখনো কোনো নোট নেই", newBtn: "২:২৫৭-এ নতুন নোট" },
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
// UPDATED IN PLACE (the Owner, 11 Oct 2026, a tablet screenshot: "Still note is showing half screen"): a tablet (820px)
// no longer docks the pane under the reading at about half the height; it fills the screen, as on a phone.
for (const lang of ["en", "bn"]) for (const [width, height, mode] of [[390, 844, "phone"], [820, 1100, "phone"], [1280, 800, "side"]]) {
  const tag = `[${lang} ${width}]`, W = L[lang];
  // legacyTools: drives the retired ⋯ path (PCF MSA J114 ONE menu)
  const ctx = await newContext(browser, { legacyTools: true, appLang: lang, banner: false, viewport: { width, height }, extraSeedJs: SEED });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b] = MUT[MUTATE];
    await ctx.route(`**/app/${file}*`, async (r) => { const src = fs.readFileSync(`app/${file}`, "utf8"); if (!src.includes(a)) throw new Error(`mutation anchor missing: ${MUTATE}`); await r.fulfill({ status: 200, contentType: file.endsWith(".js") ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8", body: src.split(a).join(b) }); });
  }
  const { page: P, errors } = await openPage(ctx, "/app/quranrevival.html");
  const ev = (f, a) => P.evaluate(f, a);
  await ev(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  if (!(await ev(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
  await P.click("#tabReadBtn"); await P.waitForTimeout(400);
  await ev(() => { const s = document.getElementById("surahSelect"); if (s.value !== "2") { s.value = "2"; s.dispatchEvent(new Event("change", { bubbles: true })); } });
  await P.waitForFunction(() => document.querySelector('#readView [data-word-occurrence^="quran-word-occurrence:v1:2:"]'), null, { timeout: 15000 });
  await P.waitForFunction(() => [...document.getElementById("ayahSelect").options].some((o) => o.value === "256"), null, { timeout: 15000 }); // the picker must hold 256 before it is chosen
  await ev(() => { const el = document.getElementById("ayahSelect"); el.value = "256"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForTimeout(900);
  await ev(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));

  // UPDATED IN PLACE for PCF MSA J114 (the Owner, 6 Nov 2026, option B: ONE ⋮ beside the āyah): the bar's 📝 and 🔖 are retired from
  // sight (display: none !important), because the Notes pane behind the bar's 📝 was "the wrong place". The pane's own code is
  // kept, so this suite still tests it: it asserts the retirement first, then puts the two buttons back with a style rule.
  check(`${tag} J114: the bar's 📝 and 🔖 are retired from sight (the ⋮ carries Notes and Bookmark)`, await ev(() => ["readNotesBtn", "readBarBookmarkBtn"].every((id) => getComputedStyle(document.getElementById(id)).display === "none")));
  await P.addStyleTag({ content: "#readBar #readNotesBtn, #readBar #readBarBookmarkBtn { display: inline-flex !important; }" });

  // 1. The button: on the Read bar, the same size as its neighbours, nothing read for it before it is pressed (I9).
  const btn = await ev(() => {
    // UPDATED IN PLACE for PCF MSA J63 (v12.16, the Owner: no Bookmark tile in the tools card): #readBookmarkBtn is hidden
    // there now, and the bar's own 🔖 (#readBarBookmarkBtn) is the one beside 📝, so 📝 is measured against that.
    const b = document.getElementById("readNotesBtn"), bm = document.getElementById("readBarBookmarkBtn"), r = b?.getBoundingClientRect();
    return { shown: !!r && r.width > 0, h: r?.height ?? 0, bmH: bm?.getBoundingClientRect().height ?? 0, label: b?.getAttribute("aria-label"), inside: !!r && r.left >= 0 && r.right <= innerWidth + 0.5,
      loaded: !!document.getElementById("readNotePane"), badge: !b?.querySelector(".read-notes-count")?.hidden };
  });
  // UPDATED IN PLACE 10 Oct 2026 (the Owner: the bar's tools "under one button"): below 900px 📝 and 🔖 sit behind ⋯,
  // so there the bar's own control is ⋯, and 📝 is a tile in ⋯'s panel; from 900px 📝 is on the bar beside 🔖, as before.
  const narrowBar = await ev(() => (document.getElementById("readToolsBtn")?.getBoundingClientRect().width ?? 0) > 0);
  if (narrowBar) {
    const tb = await ev(() => { const r = document.getElementById("readToolsBtn").getBoundingClientRect(); return { h: Math.round(r.height), inside: r.left >= 0 && r.right <= innerWidth + 0.5 }; });
    await P.click("#readToolsBtn"); await P.waitForTimeout(200);
    const tile = await ev(() => { const r = document.getElementById("readNotesBtn").getBoundingClientRect(); return { shown: r.width > 0, h: Math.round(r.height), inMenu: !!document.getElementById("readNotesBtn").closest("#readToolsMenu.open") }; });
    await P.keyboard.press("Escape"); await P.waitForTimeout(150);
    check(`${tag} 📝 is in ⋯ on the Read bar (⋯ inside the screen, 36px), a tile in its panel`, tb.inside && tb.h >= 36 && tile.shown && tile.inMenu && tile.h >= 40, JSON.stringify({ tb, tile }));
  } else {
    check(`${tag} 📝 is on the Read bar, inside the screen, as tall as 🔖 beside it`, btn.shown && btn.inside && Math.abs(btn.h - btn.bmH) <= 1, JSON.stringify(btn));
  }
  check(`${tag} ...named for the āyah ("${W.title256}") and nothing loaded or counted before it is pressed`, btn.label === W.title256 && !btn.loaded && !btn.badge, JSON.stringify(btn));

  // 2. Open it: where it sits, and the reading underneath does not move.
  const before = await ev(() => ({ top: document.getElementById("readScroll")?.scrollTop ?? 0, y: scrollY, ayah: document.getElementById("ayahSelect").value }));
  await clickReadTool(P, "#readNotesBtn");
  await P.waitForFunction(() => document.querySelector("#readNotePane:not([hidden]) iframe"), null, { timeout: 8000 }).catch(() => {});
  const F = await (async () => { for (let i = 0; i < 60; i++) { const f = P.frames().find((x) => /journey-map\.html\?embed=1&unit=ayah%3A2%3A256/.test(x.url())); if (f) return f; await P.waitForTimeout(100); } return null; })();
  check(`${tag} pressing 📝 opens the pane on the page inside (journey-map.html?embed=1&unit=ayah:2:256)`, !!F, P.frames().map((f) => f.url()).join(" "));
  if (!F) { await ctx.close(); continue; }
  await F.waitForSelector("[data-unit-body] [data-note-id], [data-unit-empty]", { timeout: 15000 }).catch(() => {});
  await F.waitForTimeout(500);
  const where = await ev((m) => {
    const p = document.getElementById("readNotePane"), r = p.getBoundingClientRect(), rs = document.getElementById("readScroll").getBoundingClientRect();
    const home = JSON.parse(localStorage.getItem("mmsa-home-window-v1") || "null");
    return { home, cls: [...p.classList].join(" "), l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, iw: innerWidth, ih: innerHeight, readRight: rs.right, side: document.body.classList.contains("rnp-open-side"), dock: document.body.classList.contains("rnp-open-dock"), sideways: document.documentElement.scrollWidth > innerWidth + 1 };
  }, mode);
  const placed = mode === "phone" ? where.l <= 0.5 && where.t <= 0.5 && Math.abs(where.r - where.iw) <= 1 && Math.abs(where.b - where.ih) <= 1
    : mode === "dock" ? Math.abs(where.b - where.ih) <= 1 && where.l <= 0.5 && Math.abs(where.r - where.iw) <= 1 && where.h < where.ih * 0.7 && where.dock
    // UPDATED IN PLACE for PCF MSA J72 (the Owner: "Enable this size globally for all pop-ups"): on a computer the pane is
    // a pop-up at the home window's size and place (over the reading), no longer the right-hand column beside it.
    : !!where.home && Math.abs(where.l - where.home.x) <= 2 && Math.abs(where.t - where.home.y) <= 2 && Math.abs(where.w - where.home.w) <= 2 && Math.abs(where.h - where.home.h) <= 2;
  check(`${tag} the pane sits ${mode === "phone" ? "over the whole screen" : mode === "dock" ? "docked under the reading, about half the height" : "at the home window's size and place (a pop-up, J72)"}`, placed && where.cls.includes(`rnp-${mode}`), JSON.stringify(where));
  check(`${tag} ...no sideways scroll`, !where.sideways, JSON.stringify(where));
  const list = await F.evaluate(() => ({
    title: document.querySelector("[data-unit-title]")?.textContent ?? "",
    cards: [...document.querySelectorAll("[data-unit-body] [data-note-id]")].map((c) => ({ id: c.dataset.noteId, kind: c.querySelector("[data-unit-kind]")?.textContent ?? "" })),
    old: document.querySelector("[data-unit-old-note]")?.textContent ?? "",
    toggle: getComputedStyle(document.getElementById("viewToggle")).display, ctx: getComputedStyle(document.getElementById("contextBar")).display,
    newBtn: !!document.querySelector("[data-unit-new]"), journey: !!document.querySelector("[data-unit-journey]"),
  }));
  check(`${tag} the pane is titled "${W.title256}"`, list.title === W.title256, list.title);
  check(`${tag} ...it lists both Notes on 2:256: one "${W.started}", one "${W.mentions}"`, list.cards.length === 2 && list.cards.find((c) => c.id === "n256")?.kind === W.started && list.cards.find((c) => c.id === "n7")?.kind === W.mentions, JSON.stringify(list.cards));
  check(`${tag} ...the old Note-view note is shown, read only, as it was (nothing copied)`, list.old.includes(W.old) && list.old.includes("My old quick note on 2:256"), list.old);
  check(`${tag} ...with ✚ New note and Open in Mapping My Journey, and without the page's own view toggle and person row`, list.newBtn && list.journey && list.toggle === "none" && list.ctx === "none", JSON.stringify(list));
  // 3. A Note opens in Mapping My Journey's own Note window.
  // UPDATED IN PLACE for PCF MSA J81 part 3 (the Owner: a note tapped anywhere opens in the Mapping My Journey note
  // window): tapping a Note in the pane's list opens the Journey TRAY on it, no longer the pane's small Note view.
  await F.click('[data-unit-body] [data-note-id="n256"] [data-note-open]');
  const inTray = () => ev(() => !document.getElementById("journeyTray")?.hidden && /No compulsion in religion/.test(document.querySelector("#journeyTray iframe")?.contentDocument?.getElementById("notePane")?.textContent ?? ""));
  for (let i = 0; i < 120 && !(await inTray()); i++) await P.waitForTimeout(100);
  check(`${tag} tapping "Started on 2:256" opens it in the Mapping My Journey tray`, await inTray());
  await P.click("#journeyTray .jt-close"); await P.waitForTimeout(300);

  // 4. The way back: ← Back closes the pane, the reading is where it was, and the badge now says 2.
  const backText = await ev(() => document.querySelector("#readNotePane [data-rnp-back]")?.textContent ?? "");
  check(`${tag} the pane's bar says "${W.back}"`, backText === W.back, backText);
  await P.click("#readNotePane [data-rnp-back]");
  await P.waitForTimeout(400);
  const after = await ev(() => ({ hidden: document.getElementById("readNotePane").hidden, top: document.getElementById("readScroll")?.scrollTop ?? 0, y: scrollY, ayah: document.getElementById("ayahSelect").value, focus: document.activeElement?.id, badge: document.querySelector("#readNotesBtn .read-notes-count")?.textContent, badgeShown: !document.querySelector("#readNotesBtn .read-notes-count")?.hidden, body: document.body.className }));
  check(`${tag} ← Back closes the pane and the reading is exactly where it was (same āyah, same scroll)`, after.hidden && after.ayah === before.ayah && Math.abs(after.top - before.top) <= 2 && Math.abs(after.y - before.y) <= 2 && !/rnp-open/.test(after.body), JSON.stringify({ before, after }));
  // UPDATED IN PLACE 10 Oct 2026: below 900px the focus returns to ⋯ (📝 is behind it), and ⋯ carries the same count.
  const toolsCount = await ev(() => { const c = document.querySelector("#readToolsBtn .read-tools-count"); return c && !c.hidden ? c.textContent : null; });
  const focusOk = narrowBar ? after.focus === "readToolsBtn" && toolsCount === (lang === "bn" ? "২" : "2") : after.focus === "readNotesBtn";
  check(`${tag} ...the focus is back on ${narrowBar ? "⋯ (📝 is behind it)" : "📝"}, which now shows 2 Notes`, focusOk && after.badgeShown && after.badge === (lang === "bn" ? "২" : "2"), JSON.stringify({ ...after, toolsCount }));

  // 5. ‹ › with the pane open: it follows to 2:257 WITHOUT reloading the page inside.
  await clickReadTool(P, "#readNotesBtn");
  await P.waitForTimeout(300);
  await F.evaluate(() => { window.__notReloaded = true; });
  // The āyah changes through the reading screen's own picker (▸ shows only in single-āyah view; on a phone the pane covers the bar).
  await ev(() => { const el = document.getElementById("ayahSelect"); el.value = "257"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await F.waitForFunction((t) => document.querySelector("[data-unit-title]")?.textContent === t, W.title257, { timeout: 8000 }).catch(() => {});
  await F.waitForTimeout(400);
  const moved = await F.evaluate(() => ({ kept: window.__notReloaded === true, title: document.querySelector("[data-unit-title]")?.textContent, empty: document.querySelector("[data-unit-empty]")?.textContent ?? "", cards: document.querySelectorAll("[data-unit-body] [data-note-id]").length, old: !!document.querySelector("[data-unit-old-note]") })).catch(() => ({ kept: false }));
  check(`${tag} moving to the next āyah moves the open pane to "${W.title257}" without reloading it`, moved.kept && moved.title === W.title257, JSON.stringify(moved));
  check(`${tag} ...2:257 has no Notes and no old note`, moved.cards === 0 && moved.empty.includes(W.empty257) && !moved.old, JSON.stringify(moved));
  const paneTitle = await ev(() => document.querySelector("#readNotePane .rnp-title")?.textContent);
  check(`${tag} ...and the pane's bar names 2:257 too`, paneTitle === W.title257, paneTitle);

  // 6. ✚ New note on 2:257: a Note started on the āyah, filed in a folder, opened in the Note view.
  const newLabel = await F.evaluate(() => document.querySelector("[data-unit-new]")?.textContent ?? "");
  check(`${tag} the button reads "✚ ${W.newBtn}"`, newLabel.includes(W.newBtn), newLabel);
  await F.waitForFunction(() => document.querySelector("[data-unit-new]") && !document.querySelector("[data-unit-new]").hasAttribute("aria-disabled"), null, { timeout: 15000 }).catch(() => {});
  await F.click("[data-unit-new]");
  // UPDATED IN PLACE for PCF MSA J81 part 3: a Note just made opens in the Mapping My Journey tray (not the pane's own
  // small Note view); the pane keeps listing it. Typing into it happens in the tray (journey-note-windows-browser).
  await P.waitForFunction(() => document.querySelector("#journeyTray:not([hidden]) iframe")?.getAttribute("src")?.includes("note="), null, { timeout: 12000 }).catch(() => {});
  await F.waitForTimeout(500);
  const made = await F.evaluate(() => {
    const w = window.__stubWriteData || [], log = window.__fsLog || [];
    const src = w.find((x) => x.col === "noteSources") || null;
    return { notes: log.some((r) => r.col === "notes" || r.col === "noteRevisions") || w.some((x) => x.col === "notes"), source: src?.data?.sourceKey ?? null, kind: src?.data?.relationshipKind ?? null,
      placement: w.some((x) => x.col === "notePlacements") || log.some((r) => r.col === "notePlacements"), paneOpen: !document.getElementById("notePane").hidden,
      listed: [...document.querySelectorAll("[data-unit-body] [data-note-id]")].map((c) => c.querySelector("[data-unit-kind]")?.textContent) };
  });
  check(`${tag} ✚ writes a Note, linked to ayah:2:257 as its origin, and files it in a folder`, made.notes && made.source === "ayah:2:257" && made.kind === "origin" && made.placement, JSON.stringify(made));
  check(`${tag} ...the new Note is listed ("${W.started}") and the pane's own Note view stays shut`, !made.paneOpen && made.listed.length === 1 && made.listed[0] === W.started, JSON.stringify(made));
  const tray = await ev(() => ({ shown: !!document.querySelector("#journeyTray:not([hidden])"), src: document.querySelector("#journeyTray iframe")?.getAttribute("src") ?? "" }));
  check(`${tag} ...and the Mapping My Journey tray opens on the new Note`, tray.shown && /embed=1&note=/.test(tray.src), JSON.stringify(tray));

  // 7. Closing the tray comes back to the reading and the pane; the pane's ↗ opens the tray again.
  await P.click("#journeyTray .jt-close");
  await P.waitForTimeout(300);
  check(`${tag} ...closing the tray leaves the Notes pane and the reading as they were`, await ev(() => document.getElementById("journeyTray").hidden && !document.getElementById("readNotePane").hidden && document.getElementById("ayahSelect").value === "257"));
  await P.click("#readNotePane [data-rnp-journey]");
  await P.waitForFunction(() => document.querySelector("#journeyTray:not([hidden]) iframe"), null, { timeout: 8000 }).catch(() => {});
  check(`${tag} the pane's ↗ opens the Mapping My Journey tray`, await ev(() => !!document.querySelector("#journeyTray:not([hidden])")));
  await P.click("#journeyTray .jt-close");
  await P.waitForTimeout(300);
  // 8. Round 2a: "Track this āyah" is a tab of the pane; Record Your Progress opens the Āyah card (its 👥 included) and
  // leaves "Back to Notes on 2:257", which brings the pane back on its Track tab.
  // J71: on a computer the tabs are drawn by the page inside, on its tools row; the Track tab is pressed there
  if (await ev(() => !!document.querySelector("#readNotePane.rnp-tabs-in-frame"))) await F.click('.jm-host-tab[data-jm-host-tab="track"]'); else await P.click('#readNotePane [data-rnp-tab="track"]');
  await P.waitForTimeout(300);
  const tr = await ev(() => ({ frame: document.querySelector("#readNotePane .rnp-frame").hidden, track: document.querySelector("#readNotePane .rnp-track").hidden,
    btns: [...document.querySelectorAll("#readNotePane [data-rnp-track]")].map((b) => b.dataset.rnpTrack), sel: document.querySelector('#readNotePane [data-rnp-tab="track"]').getAttribute("aria-selected"),
    hs: [...document.querySelectorAll("#readNotePane [data-rnp-track]")].map((b) => b.getBoundingClientRect().height) }));
  check(`${tag} the Track tab shows Take an Approach, Record Your Progress and Know Your Status, each >= 40px`, tr.frame && !tr.track && tr.sel === "true" && tr.btns.join() === "take,record,status" && tr.hs.every((h) => h >= 40), JSON.stringify(tr));
  await P.click('#readNotePane [data-rnp-track="record"]');
  await P.waitForFunction(() => document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), null, { timeout: 8000 }).catch(() => {});
  await P.waitForTimeout(400);
  const rec = await ev(() => ({ paneHidden: document.getElementById("readNotePane").hidden, ref: document.querySelector("[data-ayah-sheet] .ayah-sheet-ref")?.textContent ?? "", pill: document.querySelector("#ayahCardBackPill:not([hidden]) [data-ayah-card-back]")?.textContent ?? "" }));
  check(`${tag} Record Your Progress closes the pane and opens 2:257's Āyah card, with "${W.backNotes}"`, rec.paneHidden && /2:257|২:২৫৭/.test(rec.ref) && rec.pill.includes(W.backNotes), JSON.stringify(rec));
  await ev(() => document.querySelector("#ayahCardBackPill [data-ayah-card-back]")?.click());
  await P.waitForTimeout(600);
  const backT = await ev(() => ({ shown: !document.getElementById("readNotePane").hidden, sel: document.querySelector('#readNotePane [data-rnp-tab="track"]')?.getAttribute("aria-selected"), title: document.querySelector("#readNotePane .rnp-title")?.textContent }));
  check(`${tag} ...and that way back reopens the pane on its Track tab, on 2:257`, backT.shown && backT.sel === "true" && backT.title === W.title257, JSON.stringify(backT));
  await P.click('#readNotePane [data-rnp-back]');
  await P.waitForTimeout(300);

  // 9. The Āyah card's 📝 Note opens the pane on that āyah, with "← Back to Āyah card" (decisions 94, 95).
  const openCard = async (a) => {
    await ev((x) => { const el = document.getElementById("ayahSelect"); el.value = String(x); el.dispatchEvent(new Event("change", { bubbles: true })); }, a);
    await P.waitForTimeout(600);
    await ev((x) => document.querySelector(`[data-ayah-num-badge="2:${x}"]`)?.click(), a);
    await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"), null, { timeout: 8000 }).catch(() => {});
    await P.waitForTimeout(500);
  };
  await openCard(256);
  await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] [data-ayah-sheet-note]") && !document.querySelector("[data-ayah-sheet] [data-ayah-sheet-note-new]"), null, { timeout: 8000 }).catch(() => {});
  await clickAyahTile(P, "[data-ayah-sheet] [data-ayah-sheet-note]");
  // UPDATED IN PLACE (J108, v13.01, the Owner: "Q2:A. Q3. Build it."): the card's 📝 Note opens the shared Note opener -- a
  // NEW Note -- and its line "You have N Notes on this āyah — open" opens THIS pane on the āyah, "← Back to Āyah card" as before.
  await P.waitForSelector("#noteOpener:not([hidden]) [data-no-count-open]", { timeout: 20000 }).catch(() => {});
  await P.click("#noteOpener [data-no-count-open]").catch(() => {});
  await P.waitForFunction(() => !document.getElementById("readNotePane")?.hidden, null, { timeout: 8000 }).catch(() => {});
  await P.waitForTimeout(600);
  const fromCard = await ev(() => ({ pane: !document.getElementById("readNotePane").hidden, card: document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), title: document.querySelector("#readNotePane .rnp-title")?.textContent,
    back: document.querySelector("#readNotePane [data-rnp-back]")?.textContent, noteView: !document.getElementById("noteView")?.hidden && document.getElementById("noteView")?.getBoundingClientRect().height > 0 }));
  check(`${tag} the Āyah card's 📝 Note → "You have N Notes — open" opens the Notes pane on 2:256 (not the Note view), the card closed`, fromCard.pane && !fromCard.card && fromCard.title === W.title256 && !fromCard.noteView, JSON.stringify(fromCard));
  check(`${tag} ...with "${W.backCard}" on its bar`, fromCard.back === W.backCard, fromCard.back);
  await P.click('#readNotePane [data-rnp-back]');
  await P.waitForFunction(() => document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), null, { timeout: 8000 }).catch(() => {});
  await P.waitForTimeout(300);
  const reCard = await ev(() => ({ open: document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), ref: document.querySelector("[data-ayah-sheet] .ayah-sheet-ref")?.textContent ?? "", pane: document.getElementById("readNotePane").hidden }));
  check(`${tag} ...which closes the pane and reopens 2:256's Āyah card`, reCard.open && reCard.pane && /2:256|২:২৫৬/.test(reCard.ref), JSON.stringify(reCard));
  await ev(() => document.querySelector("[data-ayah-sheet] [data-ayah-sheet-close], [data-ayah-sheet-close]")?.click());
  await P.keyboard.press("Escape");
  await P.waitForTimeout(300);
  // 10. UPDATED IN PLACE (J108, v13.01, Q2 = A): on an āyah with no Note yet, the card's 📝 Note opens a NEW Note on it at
  // once, the Āyah inside it, with no "You have N Notes" line (there are none). (It opened the pane with ✚ New note in focus.)
  await openCard(258);
  await P.waitForFunction(() => document.querySelector("[data-ayah-sheet] [data-ayah-sheet-note-new]"), null, { timeout: 8000 }).catch(() => {});
  await clickAyahTile(P, "[data-ayah-sheet] [data-ayah-sheet-note]");
  const F2 = await (async () => { for (let i = 0; i < 80; i++) { const f = P.frames().find((x) => /journey-map\.html\?embed=1&new=1&unit=ayah%3A2%3A258/.test(x.url())); if (f) return f; await P.waitForTimeout(100); } return null; })();
  await F2?.waitForSelector("[data-edit-body] .mm-ref", { timeout: 20000 }).catch(() => {});
  await P.waitForTimeout(800);
  const ready = F2 ? await F2.evaluate(() => ({ id: JSON.parse(document.querySelector("[data-edit-body] .mm-ref")?.getAttribute("data-mmsa-ref") || "{}").id, src: (window.__stubWriteData || []).filter((x) => x.col === "noteSources" && x.data?.sourceKey === "ayah:2:258").length })) : null;
  const countLine = await ev(() => !document.querySelector("#noteOpener [data-no-count]")?.hidden);
  check(`${tag} on 2:258 (no Note yet) the card's 📝 Note opens a NEW Note on it with the Āyah inside, and no "You have N Notes" line`, ready?.id === "ayah:2:258" && !countLine, JSON.stringify({ ready, countLine }));
  check(`${tag} ...started on 2:258: one noteSources link written`, ready?.src === 1, JSON.stringify(ready));
  await F2?.click('[data-nn-tool="back"]').catch(() => {});
  await P.waitForFunction(() => document.getElementById("noteOpener")?.hidden, null, { timeout: 8000 }).catch(() => {});
  // 11. Round 2b (decision 95): the Note view's other doors for notes open the pane instead.
  await ev(() => { if (!document.getElementById("readNotePane").hidden) document.querySelector("#readNotePane [data-rnp-back]").click(); });
  await ev(() => document.getElementById("ayahActionSheetOverlay")?.classList.remove("open"));
  //   ⋮ Note & more (single-āyah view) opens the pane on that āyah, not the Note view.
  await ev(() => { const s = document.getElementById("unitTypeSelect"); s.value = "ayah"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await ev(() => { const el = document.getElementById("ayahSelect"); el.value = "256"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForTimeout(600);
  await ev(() => document.querySelector("#readQuickMenuSlot [data-qm-toggle]")?.click());
  await P.waitForTimeout(200);
  await ev(() => document.querySelector("#readQuickMenuSlot [data-qm-note]")?.click());
  // UPDATED IN PLACE for PCF MSA J114 follow-up (the Owner, 7 Nov 2026, "2.F"): on an āyah WITH Notes the ⋮ Notes tile opens the latest Note in the
  // Journey tray (the Mapping My Journey Note), no longer the Notes pane, which the Owner called the wrong place.
  await P.waitForFunction(() => { const t = document.getElementById("journeyTray"); return t && !t.hidden && (t.querySelector("iframe")?.getAttribute("src") ?? "").includes("note="); }, null, { timeout: 8000 }).catch(() => {});
  const qm = await ev(() => ({ pane: !!document.getElementById("readNotePane") && !document.getElementById("readNotePane").hidden, tray: !!document.getElementById("journeyTray") && !document.getElementById("journeyTray").hidden, src: document.querySelector("#journeyTray iframe")?.getAttribute("src") ?? "", note: !!document.getElementById("noteView") }));
  check(`${tag} ⋮ Notes tile (2:256 has Notes) opens the latest Note in the Journey tray, not the Notes pane and not the Note view`, qm.tray && /note=/.test(qm.src) && !qm.pane && !qm.note, JSON.stringify(qm));
  await ev(() => { const t = document.getElementById("journeyTray"); if (t) t.hidden = true; });
  //   ADDED (the Owner, 3 Nov 2026: "A click on note from here was supposed to bring to the plain note page"): on an āyah with
  //   NO Note yet (2:258) the ⋮ menu's item is "Take Note" and opens a NEW Note at once (the shared Note window, the Āyah
  //   inside it), not the empty Notes pane. With Notes (2:256, above) it stays "Note & more…" and opens the pane.
  await ev(() => { const el = document.getElementById("ayahSelect"); el.value = "258"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForTimeout(600);
  await ev(() => document.querySelector("#readQuickMenuSlot [data-qm-toggle]")?.click());
  await P.waitForTimeout(200);
  const qmNew = await ev(() => { const b = document.querySelector("#readQuickMenuSlot [data-qm-note]"); return { label: b?.textContent.trim(), isNew: b?.hasAttribute("data-qm-note-new") }; });
  check(`${tag} on 2:258 (no Note yet) the ⋮ menu's Note item is the take-a-note door, not "Note & more…"`, qmNew.isNew === true && !/Note & more|আরও/.test(qmNew.label ?? "") , JSON.stringify(qmNew));
  await ev(() => document.querySelector("#readQuickMenuSlot [data-qm-note]")?.click());
  const F3 = await (async () => { for (let i = 0; i < 80; i++) { const f = P.frames().find((x) => /journey-map\.html\?embed=1&new=1&unit=ayah%3A2%3A258/.test(x.url())); if (f) return f; await P.waitForTimeout(100); } return null; })();
  const qmOpen = await ev(() => ({ opener: !document.getElementById("noteOpener")?.hidden, pane: !document.getElementById("readNotePane")?.hidden }));
  check(`${tag} ...it opens a NEW Note on 2:258 (the shared Note window), and the Notes pane stays closed`, !!F3 && qmOpen.opener && !qmOpen.pane, JSON.stringify({ frame: !!F3, ...qmOpen }));
  await F3?.click('[data-nn-tool="back"]').catch(() => {});
  await P.waitForFunction(() => document.getElementById("noteOpener")?.hidden, null, { timeout: 8000 }).catch(() => {});
  //   ADDED (the Architect's follow-up, 3 Nov 2026): right after that Note is made, the same āyah's ⋮ shows the has-note mark and
  //   its Note item reads "Note & more…", with no wait for a recount.
  await P.waitForFunction(() => /Notes|Note & more|নোট|আরও/.test(document.querySelector("#readQuickMenuSlot [data-qm-note]")?.textContent ?? ""), null, { timeout: 8000 }).catch(() => {});
  const afterMake = await ev(() => { const b = document.querySelector("#readQuickMenuSlot [data-qm-note]"); return { label: b?.textContent.trim(), isNew: b?.hasAttribute("data-qm-note-new"), mark: document.querySelector("#readQuickMenuSlot .ayah-quick-btn")?.classList.contains("has-note") }; });
  check(`${tag} right after a Note is made from ⋮ on 2:258 the item reads "Note & more…" and the ⋮ shows the has-note mark`, afterMake.isNew === false && afterMake.mark === true && /Notes|Note & more|নোট|আরও/.test(afterMake.label ?? ""), JSON.stringify(afterMake));
  await ev(() => { const el = document.getElementById("ayahSelect"); el.value = "256"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForTimeout(400);
  await ev(() => document.querySelector("#readQuickMenuSlot [data-qm-toggle]")?.click());
  await ev(() => document.querySelector("#readQuickMenuSlot [data-qm-note]")?.click());
  // UPDATED IN PLACE for PCF MSA J114 follow-up (7 Nov 2026): the ⋮ Notes tile on 2:256 (has Notes) opens the Journey tray now, not the pane.
  await P.waitForFunction(() => { const t = document.getElementById("journeyTray"); return t && !t.hidden; }, null, { timeout: 8000 }).catch(() => {});
  await ev(() => { const t = document.getElementById("journeyTray"); if (t) t.hidden = true; });
  //   a Unit card's 📝 Note on this Surah: the pane on surah:2, "← Back to the unit card" reopens the card.
  // UPDATED IN PLACE 28 Dec 2026: the unit chip of the ONE Ayah view opens the āyah's card, so the whole Surah's card is reached
  // the way a reader reaches it, from the unit ladder on the Āyah card.
  await ev(() => document.querySelector('[data-ayah-num-badge="2:256"]')?.click());
  await P.waitForFunction(() => document.querySelector("[data-unit-ladder-rung='surah:2']"), null, { timeout: 8000 }).catch(() => {});
  await ev(() => document.querySelector("[data-unit-ladder-rung='surah:2']")?.click());
  await P.waitForFunction(() => document.querySelector("[data-unit-card-note]"), null, { timeout: 8000 }).catch(() => {});
  await ev(() => document.querySelector("[data-unit-card-note]")?.click());
  // UPDATED IN PLACE (J108): a Unit card's 📝 Note opens a NEW Note on the unit in the shared Note opener; ← Back reopens the card.
  const Fn = await (async () => { for (let i = 0; i < 80; i++) { const f = P.frames().find((x) => /journey-map\.html\?embed=1&new=1&unit=surah%3A2/.test(x.url())); if (f) return f; await P.waitForTimeout(100); } return null; })();
  await Fn?.waitForSelector('[data-nn-tool="back"]', { timeout: 20000 }).catch(() => {});
  await Fn?.waitForSelector("[data-edit-body]", { timeout: 20000 }).catch(() => {});
  const unitNew = Fn ? await Fn.evaluate(() => ({ back: document.querySelector('[data-nn-tool="back"]')?.getAttribute("aria-label"), title: document.querySelector("[data-edit-title]")?.value })) : null;
  check(`${tag} a Unit card's 📝 Note opens a NEW Note on the whole Surah, "${W.backUnit}"`, !!Fn && unitNew?.back === W.backUnit.replace(/^← /, "") && /:$/.test(unitNew?.title || ""), JSON.stringify(unitNew));
  await Fn?.click('[data-nn-tool="back"]').catch(() => {});
  await P.waitForFunction(() => document.querySelector("[data-unit-card-note]"), null, { timeout: 8000 }).catch(() => {});
  check(`${tag} ...and ← Back reopens the unit card`, await ev(() => !!document.querySelector("[data-unit-card-note]") && document.getElementById("noteOpener").hidden));
  // (The two checks that read the Notes pane on the unit from here were replaced by the two above: the card no longer opens it.)
  await P.keyboard.press("Escape");
  await ev(() => { const s = document.getElementById("unitTypeSelect"); s.value = "ayah"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await P.waitForTimeout(500);
  const errs = errors.filter((e) => !/ERR_CERT|archive\.org|net::ERR/.test(e));
  check(`${tag} no page errors`, errs.length === 0, errs.join(" | ").slice(0, 400));
  if (width === 390 && lang === "bn" || width === 1280 && lang === "en") {
    if (await ev(() => document.getElementById("readNotePane").hidden)) await clickReadTool(P, "#readNotesBtn");
    await P.waitForTimeout(400);
    await P.screenshot({ path: `${process.env.SHOTS || "/tmp"}/read-note-pane-${lang}-${width}.png` });
  }
  await ctx.close();
}
await browser.close();
console.log(`\n==== Read view Notes pane (decision 95): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
