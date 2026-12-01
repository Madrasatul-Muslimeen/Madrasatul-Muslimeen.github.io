// The Owner, 5 Oct 2026: "Put a distinctive mark on each bookmark. Also put the date and time of the last act after
// each bookmark. Keep an option to show/hide timing." and "Place a back button to go where bookmark is clicked from".
// The Bookmark menu: 🔖 on every bookmark, the last-act time after its name, 🕘 shows / hides the times (per device).
// Opening a bookmark stamps usedAt.<id> on the bookmarks document and the page it opens shows "← Back to <page>" once.
// The Manage bookmarks page does the same for its rows and its Open buttons. en/bn at 390 and 1280.
// Run from the repository root with `node serve.js` running.
//   --mutate=no-mark    the 🔖 is not drawn                 -> the mark checks fail
//   --mutate=no-times   the 🕘 button does nothing          -> the hide checks fail
//   --mutate=no-stamp   opening does not stamp usedAt        -> the stamp checks fail
//   --mutate=no-back    the Back row is never mounted        -> the Back checks fail
//   --mutate=no-aside   the chip no longer steps aside       -> (floating path only; this suite now meets the chip docked)
//   --mutate=no-dock    the chip never docks beside ✓        -> the dock checks fail (8 Oct 2026)
//   --mutate=slot-rule|slot-min|slot-basis|slot-max   #readBackSlot's v10.20 width rule (whole / min-width / flex / max-width)
//                       removed from the SERVED page, routed; app/ is untouched -> the slot checks (issue #760)
//   --mutate=narrow-basis  the 6.5rem / 5.5rem basis rules for narrow phones (issue #891) removed -> the 320 and 390 en line-sharing checks fail
//   --mutate=one-row    the one-row rules (25 Oct 2026: Meaning as its icon while a way-back is docked) removed -> the 390 line-sharing checks fail
//   --mutate=narrow-transport  the 28 Oct 2026 320px rule (⏮ ⏭ ▶ ■ 36px wide, 4px gaps, while a way-back is docked)
//                       removed -> the 320 line-sharing checks fail (■ wraps, and 🔖 📖 ⤢ ⋯ ⋮ fall to a third line)
//   --mutate=list-icon  the 28 Oct 2026 rule (☰ its icon alone while a way-back is docked below 380px) removed
//                       -> the en 360 line-sharing checks fail (360 is in the default widths since 28 Oct 2026)
//   --mutate=raw-label  the page name is the heading's whole text -> the name check fails
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name}${detail ? `\n        ${detail}` : ""}`); }
}
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const SHOTS = (process.argv.find((a) => a.startsWith("--shots=")) || "").slice(8);
function swap(src, from, to) { if (!src.includes(from)) throw new Error(`mutation anchor missing: ${from.slice(0, 60)}`); return src.split(from).join(to); }
const SLOT = "#readBackSlot { display: inline-flex; align-items: center; gap: 0.4rem; min-width: 0; flex: 1 1 7rem; max-width: 100%; }";
const SLOT_MUTANTS = {
  "slot-rule": "#readBackSlot { display: inline-flex; align-items: center; gap: 0.4rem; }",
  "slot-min": SLOT.replace(" min-width: 0;", ""),
  "slot-basis": SLOT.replace(" flex: 1 1 7rem;", ""),
  "slot-max": SLOT.replace(" max-width: 100%;", ""),
};
async function routeMutation(ctx) {
  if (!MUTATE) return;
  if (MUTATE === "one-row") {
    // the 25 Oct 2026 one-row rules (Meaning as its icon, the tools closed up, while a way-back is docked) removed
    let html = fs.readFileSync("app/quranrevival.html", "utf8");
    html = swap(html, "#readBar:has(#readBackSlot:not(:empty)) #readMeaningBtn .read-meaning-word { display: none; }", "");
    html = swap(html, "#readBar:has(#readBackSlot:not(:empty)) #readMeaningBtn { padding: 0; width: 40px; }", "");
    await ctx.route(/\/app\/quranrevival\.html(\?.*)?$/, (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }));
    return;
  }
  if (MUTATE === "list-icon") {
    let html = fs.readFileSync("app/quranrevival.html", "utf8");
    html = swap(html, "body.read-from-contents #readBar:has(#readBackSlot:not(:empty)) #readListBtn { padding: 0; width: 40px; }", "");
    html = swap(html, "#readBar:has(#readBackSlot:not(:empty)) #readListBtn .read-list-word { display: none; }", "");
    await ctx.route(/\/app\/quranrevival\.html(\?.*)?$/, (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }));
    return;
  }
  if (MUTATE === "narrow-transport") {
    let html = fs.readFileSync("app/quranrevival.html", "utf8");
    html = swap(html, "#readBar:has(#readBackSlot:not(:empty)) { gap: 0.25rem; }", "");
    html = swap(html, "#readBar:has(#readBackSlot:not(:empty)) :is(#prevUnitBtn, #nextUnitBtn, #readPlayBtn, #readStopBtn) { width: 36px; min-width: 36px; padding-left: 0; padding-right: 0; }", "");
    await ctx.route(/\/app\/quranrevival\.html(\?.*)?$/, (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }));
    return;
  }
  if (MUTATE === "narrow-basis") {
    let html = fs.readFileSync("app/quranrevival.html", "utf8");
    html = swap(html, "#readBackSlot { flex-basis: 6.5rem; }", "#readBackSlot { }");
    html = swap(html, "#readBackSlot { flex-basis: 5.5rem; }", "#readBackSlot { }");
    await ctx.route(/\/app\/quranrevival\.html(\?.*)?$/, (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }));
    return;
  }
  if (SLOT_MUTANTS[MUTATE]) {
    const html = swap(fs.readFileSync("app/quranrevival.html", "utf8"), SLOT, SLOT_MUTANTS[MUTATE]);
    await ctx.route(/\/app\/quranrevival\.html(\?.*)?$/, (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }));
    return;
  }
  const js = "text/javascript; charset=utf-8";
  const f = "app/js/bookmark-nav.js";
  let body = fs.readFileSync(f, "utf8");
  if (MUTATE === "no-mark") body = swap(body, '<span class="nav-bm-mark" aria-hidden="true">🔖</span><span class="nav-bm-name">', '<span class="nav-bm-name">');
  else if (MUTATE === "no-times") body = swap(body, "      setBookmarkTimesShown(!getBookmarkTimesShown());\n", "");
  else if (MUTATE === "no-stamp") body = swap(body, "const write = markBookmarkUsed(db, tenantId, personId, bookmarkId)", "const write = Promise.resolve()");
  else if (MUTATE === "no-back") body = swap(body, "  mountBookmarkBack(navBarEl);\n", "");
  else if (MUTATE === "no-aside") body = swap(body, "    row.style.display = covered ? \"none\" : \"\";\n", "");
  else if (MUTATE === "no-dock") body = swap(body, 'if (placeInDock(row, "bm-back-docked")) {', "if (false) {");
  else if (MUTATE === "raw-label") body = swap(body, "  return (copy.textContent || \"\")", "  return (h1.textContent || \"\")");
  else throw new Error(`unknown mutation ${MUTATE}`);
  await ctx.route("**/js/bookmark-nav.js", (r) => r.fulfill({ status: 200, contentType: js, body }));
}

const SEED = `DATA.bookmarks[0].usedAt = { bm1: "2026-10-04T09:30:00.000Z" };`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
for (const lang of ["en", "bn"]) for (const width of (process.env.WIDTHS ? process.env.WIDTHS.split(",").map(Number) : [320, 360, 390, 768, 1280])) {
  const tag = `${lang}/${width}`;
  console.log(`\n=== ${tag} ===`);
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height: 900 }, extraSeedJs: SEED });
  await routeMutation(ctx);
  const { page: P, errors } = await openPage(ctx, "/app/about.html");
  P.on("dialog", (d) => d.dismiss().catch(() => {}));
  const openSheet = async () => {
    await P.evaluate(() => { const d = document.querySelector(".nav-cat-bookmark"); if (d.open) d.open = false; });
    await P.evaluate(() => document.querySelector(".nav-cat-bookmark > summary").click());
    await P.waitForFunction(() => !!document.querySelector("#navBookmarkList [data-bm-nav-times]"), null, { timeout: 10000 }).catch(() => {});
    await P.waitForTimeout(150);
  };
  const row = "#navBookmarkList a[data-bm-open-id='bm1']";
  await openSheet();
  check(`${tag}: the bookmark carries the 🔖 mark`, await P.evaluate((s) => document.querySelector(s)?.querySelector(".nav-bm-mark")?.textContent === "🔖", row));
  const when = await P.evaluate((s) => document.querySelector(s)?.querySelector("[data-bm-when]")?.textContent ?? "", row);
  check(`${tag}: after its name, the date and time it was last opened`, lang === "bn" ? /২০২৬/.test(when) && /[০-৯]{2}:[০-৯]{2}/.test(when) : /2026/.test(when) && /Oct/.test(when) && /\d:\d\d/.test(when), when);
  check(`${tag}: the time sits after the name, on the row`, await P.evaluate((s) => { const a = document.querySelector(s); const n = a.querySelector(".nav-bm-name").getBoundingClientRect(), w = a.querySelector("[data-bm-when]").getBoundingClientRect(), r = a.getBoundingClientRect(); return (w.left >= n.right - 1 || w.top >= n.bottom - 1) && w.right <= r.right + 1; }, row));
  const ctl = await P.evaluate(() => { const b = document.querySelector("[data-bm-nav-times]"), l = document.getElementById("navBookmarkList").getBoundingClientRect(), r = b.getBoundingClientRect(); return { text: b.textContent.trim(), pressed: b.getAttribute("aria-pressed"), inside: r.left >= l.left - 1 && r.right <= l.right + 1, h: r.height, overflow: [...document.querySelectorAll(".nav-bm-controls > *")].some((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== "hidden") }; });
  check(`${tag}: the 🕘 button says what it does, inside the menu`, ctl.text.startsWith("🕘") && ctl.pressed === "true" && ctl.inside, JSON.stringify(ctl));
  if (SHOTS) await P.screenshot({ path: `${SHOTS}/bm-${tag.replace("/", "-")}-menu.png` });
  await P.click("[data-bm-nav-times]");
  await P.waitForTimeout(150);
  check(`${tag}: 🕘 hides the times`, (await P.$$("#navBookmarkList [data-bm-when]")).length === 0 && (await P.getAttribute("[data-bm-nav-times]", "aria-pressed")) === "false");
  check(`${tag}: ...and the menu stayed open`, await P.evaluate(() => document.querySelector(".nav-cat-bookmark").open));
  await openSheet();
  check(`${tag}: hidden times stay hidden when the menu opens again`, (await P.$$("#navBookmarkList [data-bm-when]")).length === 0);
  await P.click("[data-bm-nav-times]");
  await P.waitForTimeout(150);
  check(`${tag}: 🕘 shows them again`, (await P.$$("#navBookmarkList [data-bm-when]")).length >= 1);

  // ---- open it: stamp + Back ----
  await P.evaluate(() => sessionStorage.removeItem("__stubWrites"));
  await Promise.all([P.waitForURL(/quranrevival\.html\?bookmark=bm1/, { timeout: 15000 }).catch(() => {}), P.click(row)]);
  await P.waitForSelector("#navBar, .nav-cat-bookmark", { timeout: 15000 }).catch(() => {});
  await P.waitForTimeout(1200);
  const writes = await P.evaluate(() => JSON.parse(sessionStorage.getItem("__stubWrites") || "[]"));
  check(`${tag}: opening the bookmark stamps usedAt.bm1, and only that`, writes.some((w) => w.col === "bookmarks" && w.data.includes("usedAt.bm1") && w.data.every((k) => k === "usedAt.bm1" || k === "updatedAt")), JSON.stringify(writes));
  // UPDATED IN PLACE 10 Oct 2026: since v10.11 this Note-view bookmark opens the Read view WITH the Notes pane, and on a
  // phone the pane fills the screen (decision 99 made it so on a tablet too). The chip, docked on the Read bar, is then
  // under the pane -- the Owner's own rule of 6 Oct (a sheet that fills the screen: the chip steps aside and comes back
  // when it closes). So the way back is two steps: the pane's own "← Back" (on screen, tappable), then the chip.
  // Stale on main since v10.11; measured failing there too.
  const paneFull = await P.evaluate(() => { const p = document.getElementById("readNotePane"); if (!p || p.hidden) return null; const r = p.getBoundingClientRect(); const b = p.querySelector("[data-rnp-back]")?.getBoundingClientRect(); const h = b && document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { full: r.width >= innerWidth - 1 && r.height >= innerHeight * 0.9, backTappable: !!h && !!p.querySelector("[data-rnp-back]")?.contains(h) }; });
  if (paneFull?.full) check(`${tag}: the Notes pane it opened fills the screen with its own ← Back on top`, paneFull.backTappable, JSON.stringify(paneFull));
  // Close the pane at EVERY width (issue #750): at 1280 it is a side pane, not a full sheet, and left open it sits over the
  // Word Card's × (measured: the Notes iframe intercepts the click on `[data-word-card-close]`), so the card never closed.
  if (paneFull) {
    check(`${tag}: the Notes pane it opened has its own ← Back, tappable`, paneFull.backTappable, JSON.stringify(paneFull));
    await P.click("#readNotePane [data-rnp-back]");
    await P.waitForTimeout(700);
  }
  const back = await P.evaluate(() => { const r = document.querySelector("[data-bm-back]"); const a = r?.querySelector("[data-bm-back-link]"); const b = a?.getBoundingClientRect(); return r ? { text: a.textContent, href: a.getAttribute("href"), visible: !!b && b.width > 0 && b.height >= 40, inside: !!b && b.left >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight, top: document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest("[data-bm-back-link]") === a } : null; });
  check(`${tag}: the page it opened shows "← Back to <page>"`, !!back && back.text.startsWith("←") && back.visible && back.inside, JSON.stringify(back));
  check(`${tag}: ...on top of everything (nothing covers it)`, !!back?.top, JSON.stringify(back));
  check(`${tag}: ...and it does not cover the Study / Explore tab bar`, await P.evaluate(() => { const r = document.querySelector("[data-bm-back]")?.getBoundingClientRect(), tb = document.getElementById("tabStudyBtn")?.getBoundingClientRect(); return !!r && (!tb || tb.height === 0 || r.bottom <= tb.top + 1); }));
  check(`${tag}: ...pointing at the page it was opened from`, !!back && /about\.html$/.test(back.href), JSON.stringify(back));
  // The Owner, 6 Oct 2026 (a screenshot: the bubble over the Word Card, reading "← Back to QuranRevival v09.98Search
  // Previewing as:…"): (1) a page's name is its heading's own words, never its version, buttons or preview note; (2) a
  // sheet that fills the screen (the Word Card) is not a bottom bar -- the chip steps aside and comes back when it closes.
  const label = await P.evaluate(async () => (await import("/app/js/bookmark-nav.js")).pageLabelOf(document));
  // Updated 17 Oct 2026: the Owner renamed the page "Madrasah Study App (MSA)" (PCF inbox 9bnl4tkit8wmvk). On a phone the
  // heading shows "MSA", drawn by CSS, so the label stays the full name at every width.
  // Updated 16 Nov 2026 (J118): the name is now "Madrasatul Muslimeen's Study App (MMSA)" (the label the page prints).
  const wantName = tag.startsWith("bn") ? "মাদ্রাসাতুল মুসলিমীন স্টাডি অ্যাপ (MMSA)" : "Madrasatul Muslimeen's Study App (MMSA)";
  check(`${tag}: the Qur'an page's name is just its heading's words ("${wantName}")`, label === wantName, JSON.stringify(label));
  // UPDATED IN PLACE 10 Oct 2026 (issue #750): the bookmark now opens the Read view itself (with the Notes pane), and the
  // Read tab is a TOGGLE -- the old unconditional click sent the reader back to the landing view (measured: body gains
  // "landing-view", the chip leaves the dock for <body>, and the floating chip then covered "Options" in the Study menu).
  // That one stale click caused the Word Card, the dock and the Study-menu failures; the app was right. So: be on the
  // Read view, pressing the tab only when the landing view is showing.
  const onLanding = await P.evaluate(() => document.body.classList.contains("landing-view"));
  check(`${tag}: the bookmark opened the Read view itself (not the landing view)`, !onLanding, `landing-view=${onLanding}`);
  if (onLanding) {
    const readReach = await P.evaluate(() => (document.getElementById("tabReadBtn")?.getBoundingClientRect().width ?? 0) > 0);
    if (!readReach) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
    await P.click("#tabReadBtn"); await P.waitForTimeout(500);
  }
  await P.evaluate(() => { const t = document.getElementById("wbwShowToggle"); if (t && !t.checked) { t.checked = true; t.dispatchEvent(new Event("change", { bubbles: true })); } });
  await P.waitForSelector("[data-word-occurrence]", { timeout: 10000 }).catch(() => {});
  await P.locator("[data-word-occurrence]").first().click().catch(() => {});
  await P.waitForSelector(".quran-word-card", { timeout: 8000 }).catch(() => {});
  await P.waitForTimeout(300);
  const overCard = await P.evaluate(() => {
    const card = document.querySelector(".quran-word-card"), row = document.querySelector("[data-bm-back]");
    if (!card || !row) return { card: !!card, row: !!row };
    const r = row.getBoundingClientRect(), shown = getComputedStyle(row).display !== "none" && r.width > 0;
    // The whole card, not just its header: where the card does not fill the screen (a PC), the chip may stay at the
    // bottom, as long as it covers no part of the card.
    const c = card.getBoundingClientRect();
    const overlaps = shown && !(r.bottom <= c.top || r.top >= c.bottom || r.right <= c.left || r.left >= c.right);
    return { card: true, row: true, shown, overlaps, rowTop: Math.round(r.top) };
  });
  // Updated in place 8 Oct 2026 (the Owner: "Not a proper place for back button ... May be beside the tick button"):
  // in the Read view the chip is part of the Read bar, beside ✓, so the Word Card opening over that bar covers it;
  // what must hold is that the chip never draws OVER the card -- the card is what is on top at the chip's spot.
  const overCard2 = await P.evaluate(() => {
    const card = document.querySelector(".quran-word-card"), row = document.querySelector("[data-bm-back]");
    if (!card || !row) return { card: !!card, row: !!row };
    const r = row.getBoundingClientRect(), c = card.getBoundingClientRect();
    const overlaps = r.width > 0 && !(r.bottom <= c.top || r.top >= c.bottom || r.right <= c.left || r.left >= c.right);
    const x = Math.min(Math.max(r.left + r.width / 2, c.left + 1), c.right - 1), y = Math.min(Math.max(r.top + r.height / 2, c.top + 1), c.bottom - 1);
    const atSpot = document.elementFromPoint(x, y);
    return { overlaps, cardOnTop: !overlaps || (!!atSpot && card.contains(atSpot)), docked: row.classList.contains("bm-back-docked") };
  });
  check(`${tag}: with the Word Card open, the Back chip never sits over the card (the card is on top)`, overCard.card && overCard.row && overCard2.cardOnTop, JSON.stringify({ overCard, overCard2 }));
  if (SHOTS) await P.screenshot({ path: `${SHOTS}/bm-${tag.replace("/", "-")}-wordcard.png` });
  await P.click(".quran-word-card [data-word-card-close]").catch(() => {});
  await P.waitForTimeout(400);
  check(`${tag}: the Word Card really closed`, await P.evaluate(() => document.querySelectorAll(".quran-word-card").length === 0));
  // Updated in place 8 Oct 2026: when the card closes the chip is where the Owner asked for it -- in the Read bar,
  // right before ✓, on the same line, at least 40px tall, nothing covering it.
  // Updated in place again, v10.21 (the Owner, 10 Oct 2026: the Read bar's tools "under one button"): ✓ moved into the
  // ⋯ More tools group (#readToolsMenu, folded behind ⋯ below 900px), so the bar's last visible group is #readBarEnd
  // (📖 ⤢ 🗗 ⋯ and, from 900px, the tools in a line). The chip's place is right before that group. "On the same line"
  // was the way of saying "it costs the bar no extra line": measured at 390px, 📖 ⤢ ⋯ is on the bar's second line
  // with or without the chip, and the chip fills the room left on the first. So what is asserted is the Owner's
  // intent, measured: the chip sits on a line the bar already has -- the transport's (▶ ■) or 📖 ⤢ ⋯'s. Proven: a slot
  // that does not grow (flex: 0 0 auto) puts the chip on a third line of its own at 360-600px, and this fails.
  const after = await P.evaluate(() => {
    const row = document.querySelector("[data-bm-back]"), r = row?.getBoundingClientRect(), tick = document.getElementById("readBarEnd").getBoundingClientRect();
    const a = row?.querySelector("[data-bm-back-link]"), b = a?.getBoundingClientRect();
    return { shown: !!row && getComputedStyle(row).display !== "none" && r.width > 0, inBar: !!row && row.parentElement?.id === "readBackSlot" && !!row.closest("#readBar"),
      beforeTick: !!row && row.parentElement?.nextElementSibling?.id === "readBarEnd", sameLine: !!r && Math.abs((r.top + r.bottom) / 2 - (tick.top + tick.bottom) / 2) < 6,
      h: b ? Math.round(b.height) : 0, top: !!b && document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest("[data-bm-back-link]") === a,
      inside: !!r && r.left >= 0 && r.right <= innerWidth + 1, noExtraLine: (() => { if (!r) return false; const mid = (r.top + r.bottom) / 2; return ["readPlayBtn", "readBarEnd"].some((id) => { const e = document.getElementById(id)?.getBoundingClientRect(); return !!e && e.width > 0 && mid >= e.top - 6 && mid <= e.bottom + 6; }); })() };
  });
  check(`${tag}: ...and when the card closes it is in the Read bar, right before 📖 ⤢ ⋯ (✓ is among the tools), adding no line to the bar`, after.shown && after.inBar && after.beforeTick && after.noExtraLine && after.inside, JSON.stringify(after));
  check(`${tag}: ...at least 40px tall, with nothing covering it`, after.h >= 40 && after.top, JSON.stringify(after));
  // The Study menu (Read / Note / Writing sheet) opens without the chip lying over it (the Owner's screenshot).
  await P.click("#tabStudyBtn"); await P.waitForTimeout(250);
  const menu = await P.evaluate(() => {
    const items = [...document.querySelectorAll("#studyPillarMenu button")].filter((b) => b.getBoundingClientRect().width > 0);
    return { n: items.length, clear: items.every((b) => { const q = b.getBoundingClientRect(); const at = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!at && b.contains(at); }) };
  });
  check(`${tag}: with the Study menu open, every one of its items is clear (no Back chip over it)`, menu.n >= 2 && menu.clear, JSON.stringify(menu));
  await P.click("#tabStudyBtn"); await P.waitForTimeout(200);
  // Off the Read view (the Approach view has no Read bar) the chip floats again, so the way back is never lost.
  await P.click("#tabApproachBtn").catch(() => {}); await P.waitForTimeout(400);
  // UPDATED IN PLACE 29 Oct 2026 (audit part 127, QR Lead): off the Read view the landing now has its own place for the way
  // back (#landingBackSlot, above the tabs), so the chip docks there -- covering no tab -- instead of floating, unless a window
  // covers that row. The checks below accept either, and require a finger to reach a docked chip.
  const off = await P.evaluate(() => { const row = document.querySelector("[data-bm-back]"), r = row?.getBoundingClientRect(); const e = r ? document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2) : null; return { docked: row?.classList.contains("bm-back-docked"), parent: row?.parentElement?.tagName, slot: row?.parentElement?.id, shown: !!row && getComputedStyle(row).display !== "none" && r.width > 0, reach: !!e && row.contains(e) }; });
  const inLanding = off.slot === "landingBackSlot" && off.shown && off.reach;
  // On a phone the Approach view is the page itself, so the chip floats there. On a PC that view is a window laid over
  // the page, and the floating chip's own rule (6 Oct 2026) steps aside under a window until it goes -- so there the
  // check is that it has left the dock, and that it comes back beside ✓ on the Read view (below).
  if (width < 900) check(`${tag}: off the Read view the chip leaves the Read bar for the landing's row (reachable), or floats, and is still there`, inLanding || (off.docked === false && off.parent === "BODY" && off.shown), JSON.stringify(off));
  else check(`${tag}: off the Read view the chip leaves the Read bar (for the landing's row, reachable, or floating)`, off.slot !== "readBackSlot" && (inLanding || (off.docked === false && off.parent === "BODY")), JSON.stringify(off));
  await P.click("#tabStudyBtn").catch(() => {}); await P.waitForTimeout(150);
  await P.click("#tabReadBtn").catch(() => {}); await P.waitForTimeout(400);
  const again = await P.evaluate(() => { const row = document.querySelector("[data-bm-back]"), r = row?.getBoundingClientRect(); return { docked: row?.classList.contains("bm-back-docked"), slot: row?.parentElement?.id, shown: !!row && r.width > 0 && getComputedStyle(row).display !== "none" }; });
  check(`${tag}: back on the Read view it is beside ✓ again`, again.docked && again.slot === "readBackSlot" && again.shown, JSON.stringify(again));
  // ---- #readBackSlot's width rule (v10.20, issue #750; guarded by issue #760) ----
  // `#readBackSlot { min-width: 0; flex: 1 1 7rem; max-width: 100% }` lets a long way-back share the Read bar's line and
  // ellipsise inside it. Measured on rendered boxes with a real-length label (the page's own, then a longer one, in the
  // reader's language): the chip is inside the bar and the screen, the bar keeps its lines, the ✕ keeps its 40px tile,
  // and the label is cut only by the chip's own ellipsis (never clipped by an ancestor or pushed past the slot).
  for (const label of [null, lang === "bn" ? "← ফিরে যান: আমার যাত্রার মানচিত্র (ম্যাপিং মাই জার্নি)" : "← Back to Mapping My Journey"]) {
    const lt = label ? "a long label" : "the page's own label";
    // 25 Oct 2026: the chip is an arrow span and a words span (bookmark-nav.js), so a long label goes into the words span
    // and the spoken name, the arrow staying; an older chip without the spans still gets its whole text replaced.
    if (label) await P.evaluate((t) => { const a = document.querySelector("[data-bm-back-link]"); const w = a?.querySelector(".bm-back-text"); if (w) { const words = t.replace(/^←\s*/, ""); w.textContent = ` ${words}`; a.setAttribute("aria-label", words); a.title = words; } else if (a) a.textContent = t; }, label);
    await P.waitForTimeout(150);
    const m = await P.evaluate(() => {
      const bar = document.getElementById("readBar"), slot = document.getElementById("readBackSlot"), row = document.querySelector("[data-bm-back]");
      const a = row?.querySelector("[data-bm-back-link]"), x = row?.querySelector("[data-bm-back-close]");
      if (!bar || !slot || !row || !a) return null;
      const B = bar.getBoundingClientRect(), S = slot.getBoundingClientRect(), R = row.getBoundingClientRect(), A = a.getBoundingClientRect(), X = x?.getBoundingClientRect();
      const mid = (r) => (r.top + r.bottom) / 2;
      const lineOf = (id) => { const e = document.getElementById(id)?.getBoundingClientRect(); return e && e.width > 0 ? mid(e) : null; };
      const tops = new Set(); for (const e of bar.children) { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) tops.add(Math.round(r.top / 10)); }
      const cs = getComputedStyle(a);
      const ends = [...document.querySelectorAll("#readBarEnd > *")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => Math.round(mid(e.getBoundingClientRect())));
      return {
        inBar: R.left >= B.left - 1 && R.right <= B.right + 1 && R.top >= B.top - 1 && R.bottom <= B.bottom + 1 && B.left >= -1 && B.right <= innerWidth + 1,
        slotInBar: S.left >= B.left - 1 && S.right <= B.right + 1, rowInSlot: R.left >= S.left - 1 && R.right <= S.right + 1,
        slotW: Math.round(S.width), barW: Math.round(B.width), rowW: Math.round(R.width),
        xTile: !!X && X.width >= 39 && X.height >= 39 && X.left >= R.left - 1 && X.right <= R.right + 1 && X.right <= innerWidth + 1,
        linkH: Math.round(A.height), linkInRow: A.left >= R.left - 1 && A.right <= R.right + 1,
        cut: a.scrollWidth > a.clientWidth + 1, ellipsis: cs.textOverflow === "ellipsis" && cs.overflow === "hidden",
        // Updated in place 25 Oct 2026 (the Owner: "For back button show only the back arrow"): below 600px the chip is its
        // ← alone, so "room to read" there means the arrow is a whole 40px target and the words are its spoken name and
        // tooltip, hidden on screen; from 600px the words show and keep the old 60px rule.
        // Updated in place 1 Dec 2026 (the Owner: "Back button always indicates by arrow, no text is needed"): the arrow alone at
        // EVERY width, so the old "from 600px the words show and keep the 60px rule" branch is gone.
        visibleChars: A.width >= 40 && !!row.querySelector(".bm-back-arrow") && getComputedStyle(row.querySelector(".bm-back-text") ?? a).display === "none" && (a.getAttribute("aria-label") || "").length > 3 && a.title === a.getAttribute("aria-label"),
        lines: tops.size, backMid: Math.round(mid(R)), endMids: ends, playMid: lineOf("readPlayBtn") === null ? null : Math.round(lineOf("readPlayBtn")),
        endOneLine: ends.length > 0 && ends.every((t) => Math.abs(t - ends[0]) <= 4),
        sharesLine: [lineOf("readPlayBtn"), lineOf("readBarEnd") ?? ends[0]].some((l) => l !== null && Math.abs(l - mid(R)) < 30),
        sideways: document.documentElement.scrollWidth > innerWidth + 1,
        kids: [...document.getElementById("readBar").children].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(); return `${e.id || e.className}@${Math.round(r.left)},${Math.round(r.top)}w${Math.round(r.width)}`; }).join(" "), // PROBE only
        endW: [...document.querySelectorAll("#readBarEnd > *")].map((e) => `${e.id || e.className}:${Math.round(e.getBoundingClientRect().width)}`).join(" "), // PROBE only
      };
    });
    if (process.env.PROBE) console.log(`  PROBE ${tag} ${lt}`, JSON.stringify(m));
    check(`${tag}: ${lt}: the chip is inside the Read bar and the screen (no overflow, no clipping)`, !!m && m.inBar && m.slotInBar && m.rowInSlot && !m.sideways, JSON.stringify(m));
    check(`${tag}: ${lt}: the slot is no wider than the bar, and the chip no wider than its slot`, !!m && m.slotW <= m.barW + 1 && m.rowW <= m.slotW + 1, JSON.stringify(m));
    check(`${tag}: ${lt}: it shares a line the bar already has (▶ ■ or 📖 ⤢ ⋯), and 📖 ⤢ ⋯ stay on one line`, !!m && m.sharesLine && m.endOneLine, JSON.stringify(m));
    check(`${tag}: ${lt}: the ✕ keeps its 40px tile and the button its 40px height, inside the chip`, !!m && m.xTile && m.linkH >= 40 && m.linkInRow, JSON.stringify(m));
    check(`${tag}: ${lt}: the label is whole, or cut only by the chip's own ellipsis with room to read`, !!m && (!m.cut || m.ellipsis) && m.visibleChars, JSON.stringify(m));
    if (width >= 768) check(`${tag}: ${lt}: with room to spare, the chip shares the bar's first line with ▶ ■`, !!m && m.playMid !== null && Math.abs(m.playMid - m.backMid) < 30, JSON.stringify(m));
  }
  if (SHOTS) await P.screenshot({ path: `${SHOTS}/bm-${tag.replace("/", "-")}-back.png` });
  if (back) { await Promise.all([P.waitForURL(/about\.html$/, { timeout: 15000 }).catch(() => {}), P.click("[data-bm-back-link]")]); }
  check(`${tag}: Back goes there`, /about\.html$/.test(P.url()), P.url());
  check(`${tag}: no Back row on the page it came back to`, !(await P.$("[data-bm-back]")));

  // ---- the Manage bookmarks page ----
  await P.goto(`${new URL(P.url()).origin}/app/bookmarks.html`);
  await P.waitForSelector(".bm-row[data-bm-id='bm1']", { timeout: 15000 }).catch(() => {});
  const mrow = await P.evaluate(() => { const r = document.querySelector(".bm-row[data-bm-id='bm1']"); return r ? { mark: r.querySelector(".nav-bm-mark")?.textContent, when: r.querySelector("[data-bm-when]")?.textContent ?? "" } : null; });
  check(`${tag}: Manage bookmarks: 🔖 and the time on the row`, mrow?.mark === "🔖" && mrow.when.length > 5, JSON.stringify(mrow));
  await P.evaluate(() => sessionStorage.removeItem("__stubWrites"));
  await Promise.all([P.waitForURL(/quranrevival\.html\?bookmark=bm1/, { timeout: 15000 }).catch(() => {}), P.click(".bm-row[data-bm-id='bm1'] a[data-bm-open-id] button")]);
  await P.waitForTimeout(1500);
  const w2 = await P.evaluate(() => JSON.parse(sessionStorage.getItem("__stubWrites") || "[]"));
  check(`${tag}: Manage bookmarks: Open stamps it too`, w2.some((w) => w.col === "bookmarks" && w.data.includes("usedAt.bm1")), JSON.stringify(w2));
  const back2 = await P.evaluate(() => document.querySelector("[data-bm-back-link]")?.getAttribute("href") ?? "");
  check(`${tag}: ...and the Back button leads to Manage bookmarks`, /bookmarks\.html$/.test(back2), back2);
  await P.reload();
  await P.waitForTimeout(1500);
  check(`${tag}: the Back button shows once (not again after a reload)`, !(await P.$("[data-bm-back]")));
  check(`${tag}: no sideways scroll`, await P.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  check(`${tag}: no page errors`, errors.filter((e) => !/ERR_CERT|net::|archive\.org|api\.quran|Failed to load resource/i.test(e)).length === 0, errors.slice(0, 3).join(" | "));
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
