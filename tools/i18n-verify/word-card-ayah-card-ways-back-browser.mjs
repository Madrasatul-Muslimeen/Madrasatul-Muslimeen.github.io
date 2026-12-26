// The Owner's four Word card / Āyah card requests of 7 Oct 2026, checked together:
//   1. "Why are these unusual letters? Fix."  -- 2عَاد, عَا^ئِدُون on the derived-form cards (Basic and Depth).
//   2. "the occurances, the color setting, not readable. Fix."  -- Depth's occurrence rows were green on navy.
//   3. "Enable the word cards here to popup the occurrences, links. on click on the card. The Ayah Should then be
//      showing highlighted in the read view ... while there should a back button to the word card."
//   4. "Ayah card: enable Nav buttons to next/ prev Ayah ... and the Popup note view button ... (Enable back button
//      always to come back to the view/ location where it came from). May be you can organise the Ayah card button
//      more elegantly."
// Run from the repository root with serve.js on :8080:
//   node tools/i18n-verify/word-card-ayah-card-ways-back-browser.mjs [--mutate=<name>]
// Expected values are written BY HAND (the fixture word is 14:13:9, لَتَعُودُنَّ, root ع و د). Mutations break one thing each:
//   nolemmatext  the display fix is undone (lemmaText returns its input)  -> the stray-mark checks fail
//   darkbg       Depth's sections keep the Night card's dark surface       -> the contrast checks fail
//   nopop        Basic's cards open no pop-up                              -> the pop-up checks fail
//   nohighlight  the opened āyah is not marked                              -> the highlight checks fail
//   nostep       the Āyah card's ‹ › do nothing                             -> the step checks fail
//   nopill       nothing remembers the way back to the Āyah card            -> the "back to the card" checks fail
//   nvcentre     the Note view pop-up centred at 100vh again                -> the "browser bar showing" check fails
//   nonoteback   the Āyah card's new Note has no way back                    -> the "Note & more…" checks fail
//   nonotereopen its ← keeps the label but reopens no card                   -> the "…brings back" checks fail
import { chromium, newContext, openPage, BASE } from "./harness.mjs";

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name} ${detail}`); }
};
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUTATIONS = {
  // The Owner, 13 Nov 2026 (a word tapped in the Āyah card: "no back button to come back here"): the way back is carried INSIDE the
  // Word Card too, because on a phone the card covers the page where the pill docks -> the "← inside the Word Card" check fails.
  nowcback: ["quranrevival.html", "rememberAyahCardReturn(sheetKeyAtRender, { inWordCard: true }); openWordCardForOccurrenceId(occurrenceId);", "rememberAyahCardReturn(sheetKeyAtRender); openWordCardForOccurrenceId(occurrenceId);"],
  nolemmatext: ["js/lemma-text.js", 'return String(lemma ?? "").replace(', 'return String(lemma ?? ""); void ('],
  darkbg: ["quranrevival.html", "    --card-bg: #fff; }\n  .word-card-acc .word-card-occurrence-link:hover", "    }\n  .word-card-acc .word-card-occurrence-link:hover"],
  nopop: ["js/quran-word-card.js", "    ${pop}\n  </section>", "\n  </section>"],
  nohighlight: ["quranrevival.html", "      paintWordCardTarget(origin ? quranWordCardTarget : null);", "      paintWordCardTarget(null);"],
  // The pop-up centred and sized to 100vh again, as before 9 Oct 2026 -> the "browser bar showing" check fails.
  // Re-anchored 10 Oct 2026 (Full text is full screen now): the pop-up back to a centred box sized to 100vh, as before
  // 9 Oct 2026 -> the "browser bar showing" and the new "fills the screen" checks fail.
  nvcentre: ["quranrevival.html", "display: flex; align-items: stretch; justify-content: stretch; padding: 0; }\n  .ayah-nv-pop[hidden] { display: none; }", "display: flex; align-items: center; justify-content: center; padding: 16px; }\n  .ayah-nv-pop[hidden] { display: none; }\n  #ayahNoteViewPopup .ayah-nv-box { width: min(46rem, 100%); height: auto; max-height: calc(100vh - 32px); }"],
  // ‹ › inside Full text do nothing -> the step checks fail.
  nonvstep: ["quranrevival.html", "if (b.dataset.ayahNvStep) openAyahNoteViewPopup(b.dataset.ayahNvStep, { keepReturn: true });", "void 0;"],
  nostep: ["js/ayah-action-sheet.js", "callbacks.onStep?.(unitKey, Number(btn.dataset.ayahSheetStep))", "void 0"],
  // v13.10: the Āyah card's new Note loses its way back (no "Back to Āyah card" label, nothing reopens the card) -> the
  // Note & more… checks fail.
  nonoteback: ["quranrevival.html", 'title: noteTitleFor(surah, label), backLabel: t("Back to Āyah card"), onClosed: reopen,', 'title: noteTitleFor(surah, label), backLabel: "", onClosed: () => {},'],
  // v13.10: the label stays but closing the Note reopens nothing -> "…brings back the same view … Āyah card" fails.
  nonotereopen: ["quranrevival.html", 'title: noteTitleFor(surah, label), backLabel: t("Back to Āyah card"), onClosed: reopen,', 'title: noteTitleFor(surah, label), backLabel: t("Back to Āyah card"), onClosed: () => {},'],
  nopill: ["quranrevival.html", "    function setAppReturn(title, label, back) { ayahCardReturn = { title, label, back }; renderAyahCardBackPill(); }", "    function setAppReturn() {}"],
};
if (MUTATE && !MUTATIONS[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

// ---- 1. The display fix, against every packaged lemma ----------------------------------------------------
import fs from "node:fs";
const { lemmaText } = await import("../../app/js/lemma-text.js");
const lemmas = Object.keys(JSON.parse(fs.readFileSync("tools/quran-data-pull/output/lemmas-index.json", "utf8")).values);
const stray = /[\^#@\[,.\d]/;
check("POSITIVE CONTROL: the packaged lemmas really carry the source's Latin marks (280 of 4,832)", lemmas.length === 4832 && lemmas.filter((l) => /[^؀-ۿ\s]/.test(l)).length === 280, String(lemmas.filter((l) => /[^؀-ۿ\s]/.test(l)).length));
check("lemmaText leaves no Latin mark or number in any of the 4,832 lemmas", lemmas.every((l) => !stray.test(lemmaText(l))), JSON.stringify(lemmas.filter((l) => stray.test(lemmaText(l))).slice(0, 5)));
check("lemmaText: عَاد2 → عَاد, عَا^ئِدُون → عَآئِدُون (madda), أَن[بَأَ → أَنۢبَأَ (small meem), وُ,رِىَ → وُۥرِىَ (small waw)",
  lemmaText("عَاد2") === "عَاد" && lemmaText("عَا^ئِدُون") === "عَا\u0653ئِدُون" && lemmaText("أَن[بَأَ") === "أَن\u06E2بَأَ" && lemmaText("وُ,رِىَ") === "وُ\u06E5رِىَ",
  [lemmaText("عَاد2"), lemmaText("عَا^ئِدُون"), lemmaText("أَن[بَأَ"), lemmaText("وُ,رِىَ")].join(" "));
check("lemmaText changes nothing in a lemma that has no mark (the key stays the key)", lemmas.filter((l) => !/[^؀-ۿ\s]/.test(l)).every((l) => lemmaText(l) === l));

// ---- 2. In the browser --------------------------------------------------------------------------------------
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function start(lang, width, height) {
  // UPDATED IN PLACE (v13.10, reason recorded): since J108 (v13.01) the Āyah card's 📝 Note makes a NEW Note at once and
  // files it in a system folder it may first have to create (setDoc). The stub applies a setDoc to its own DATA only under
  // __stubApplyBatches, so without it the next transaction could not see the new folder and the filing failed ("Note and
  // Folder must exist") -- in the harness only; real Firestore reads its own writes. Same seed as ayah-card-takenote-family.
  const ctx = await newContext(browser, { appLang: lang, viewport: { width, height }, extraSeedJs: "window.__stubApplyBatches = true; window.__stubRecordTxData = true;" });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [file, a, b] = MUTATIONS[MUTATE];
    await ctx.route(`**/app/${file}`, async (r) => {
      const res = await r.fetch(); const src = await res.text();
      if (!src.includes(a)) throw new Error(`mutation target not found: ${MUTATE}`);
      await r.fulfill({ response: res, body: src.split(a).join(b) });
    });
  }
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  return { ctx, page, errors };
}
const clean = (page) => page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((el) => el.remove()));
async function goToAyah(page, surah, ayah) {
  await clean(page);
  if (!(await page.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(400);
  await page.evaluate((s) => { const el = document.getElementById("surahSelect"); if (el.value !== String(s)) { el.value = String(s); el.dispatchEvent(new Event("change", { bubbles: true })); } }, surah);
  await page.waitForFunction((s) => document.querySelector(`#readView [data-word-occurrence^="quran-word-occurrence:v1:${s}:"]`), surah, { timeout: 10000 });
  await page.evaluate((a) => { const el = document.getElementById("ayahSelect"); el.value = String(a); el.dispatchEvent(new Event("change", { bubbles: true })); }, ayah);
  await page.waitForTimeout(900);
  await clean(page);
}
/** WCAG contrast of two rgb() strings. */
const contrast = (a, b) => {
  const lum = (c) => { const [r, g, bl] = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05);
};

for (const [lang, width, height] of [["en", 390, 844], ["bn", 390, 844], ["en", 1280, 900]]) {
  const tag = `[${lang} ${width}]`;
  const { ctx, page, errors } = await start(lang, width, height);
  await goToAyah(page, 14, 13);
  await page.evaluate(() => document.querySelector('#readView [data-word-occurrence="quran-word-occurrence:v1:14:13:9"]')?.click());
  await page.waitForFunction(() => document.querySelector(".quran-word-card"), null, { timeout: 8000 });
  await clean(page);

  // Basic: the derived-form cards, with clean Arabic, as buttons.
  await page.click('#quranWordCardMount [data-word-card-level="basic"]');
  await page.waitForFunction(() => document.querySelectorAll("[data-word-card-dcard]").length >= 6, null, { timeout: 10000 }).catch(() => {});
  const cards = await page.evaluate(() => [...document.querySelectorAll("[data-word-card-dcard]")].map((b) => ({ tag: b.tagName, lemma: b.getAttribute("data-word-form-toggle"), ar: b.querySelector(".word-card-dcard-ar")?.textContent })));
  check(`${tag} Basic: root ع و د shows its six derived forms, each a button`, cards.length === 6 && cards.every((c) => c.tag === "BUTTON" && c.lemma), JSON.stringify(cards));
  check(`${tag} Basic: no card shows a stray "2" or "^" (عَاد, عَآئِدُون)`, cards.every((c) => !stray.test(c.ar ?? "")) && cards.some((c) => c.ar === "عَاد") && cards.some((c) => c.ar === "عَا\u0653ئِدُون"), cards.map((c) => c.ar).join(" "));

  // 3. A card opens its places in a pop-up.
  await page.evaluate(() => document.querySelector('[data-word-card-dcard][data-word-form-toggle="أُعِيدُ"]')?.scrollIntoView({ block: "center" }));
  await page.click('[data-word-card-dcard][data-word-form-toggle="أُعِيدُ"]');
  await page.waitForFunction(() => document.querySelectorAll(".word-card-dpop [data-word-occurrence-goto]").length > 0, null, { timeout: 8000 }).catch(() => {});
  const pop = await page.evaluate(() => {
    const box = document.querySelector(".word-card-dpop-box"); if (!box) return null;
    const r = box.getBoundingClientRect(); const rows = [...box.querySelectorAll("[data-word-occurrence-goto]")];
    const first = rows[0]?.getBoundingClientRect();
    const hit = first ? document.elementFromPoint(first.left + first.width / 2, first.top + first.height / 2) : null;
    return { inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, rows: rows.length, ar: box.querySelector(".word-card-dpop-ar")?.textContent, title: box.querySelector(".word-card-dpop-title")?.textContent, firstTappable: !!hit && rows[0].contains(hit) };
  });
  check(`${tag} tapping أُعِيدُ opens a pop-up on screen with its 18 places, the first one tappable`, !!pop && pop.inView && pop.rows === 18 && pop.ar === "أُعِيدُ" && pop.firstTappable, JSON.stringify(pop));
  const target = await page.evaluate(() => document.querySelectorAll(".word-card-dpop [data-word-occurrence-goto]")[2]?.getAttribute("data-word-occurrence-goto"));
  if (target) {
    await page.click(`.word-card-dpop [data-word-occurrence-goto="${target}"]`);
    await page.waitForFunction(() => document.querySelector("[data-word-card-origin-back]"), null, { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(400);
    const [s, a, p] = target.split(":");
    const there = await page.evaluate(({ s, a, p }) => {
      const w = [...document.querySelectorAll(`#readView [data-word-occurrence="quran-word-occurrence:v1:${s}:${a}:${p}"]`)].find((el) => el.getClientRects().length);
      const other = [...document.querySelectorAll(`#readView [data-word-occurrence^="quran-word-occurrence:v1:${s}:${a}:"]`)].find((el) => el !== w && el.getClientRects().length);
      const cs = w ? getComputedStyle(w) : null, os = other ? getComputedStyle(other) : null;
      const r = w?.getBoundingClientRect();
      return { surah: document.getElementById("surahSelect").value, ayah: document.getElementById("ayahSelect").value, back: !!document.querySelector("[data-word-card-origin-back]"),
        wordOutline: cs?.outlineStyle, wordBg: cs?.backgroundColor, ayahBg: os?.backgroundColor, inView: !!r && r.top >= 0 && r.bottom <= innerHeight };
    }, { s, a, p });
    check(`${tag} a place opens its āyah (${s}:${a}) in the Read view with "Back to Word Card"`, there.surah === s && there.ayah === a && there.back, JSON.stringify(there));
    check(`${tag} the āyah is tinted and its word ringed in gold, on screen`, there.wordOutline === "solid" && there.wordBg !== "rgba(0, 0, 0, 0)" && there.ayahBg !== "rgba(0, 0, 0, 0)" && there.inView, JSON.stringify(there));
    await page.click("[data-word-card-origin-back]");
    await page.waitForFunction(() => document.querySelectorAll(".word-card-dpop [data-word-occurrence-goto]").length > 0, null, { timeout: 10000 }).catch(() => {});
    const back = await page.evaluate(() => ({ level: document.querySelector('.quran-word-card [role="tab"][aria-selected="true"]')?.getAttribute("data-word-card-level"), pop: !!document.querySelector(".word-card-dpop-box"), mark: !!document.getElementById("wordCardTargetStyle") }));
    check(`${tag} Back returns to the Word card on Basic with the pop-up open again, and the highlight is gone`, back.level === "basic" && back.pop && !back.mark, JSON.stringify(back));
    await page.click("[data-word-card-dpop-close]");
    check(`${tag} the pop-up's ✕ closes it`, await page.evaluate(() => !document.querySelector(".word-card-dpop")));
  } else check(`${tag} a place opens its āyah`, false, "no occurrence rows");

  // 1 + 2. Depth: the same clean Arabic, and readable occurrence rows.
  await page.click('#quranWordCardMount [data-word-card-level="depth"]');
  await page.waitForFunction(() => document.querySelectorAll("[data-word-form-toggle]").length >= 6, null, { timeout: 10000 }).catch(() => {});
  const depthAr = await page.evaluate(() => [...document.querySelectorAll(".word-card-form-arabic, .word-card-fam-w")].map((e) => e.textContent));
  check(`${tag} Depth: no derived form shows a stray "2" or "^"`, depthAr.length >= 6 && depthAr.every((t) => !stray.test(t)), depthAr.join(" "));
  await page.evaluate(() => document.querySelector('[data-word-form-toggle="أُعِيدُ"]:not([data-word-card-dcard])')?.click());
  await page.waitForFunction(() => document.querySelector(".word-card-form-occurrences .word-card-occurrence-link"), null, { timeout: 8000 }).catch(() => {});
  const rows = await page.evaluate(() => {
    const b = document.querySelector(".word-card-form-occurrences .word-card-occurrence-link"); if (!b) return null;
    const cs = getComputedStyle(b);
    return { bg: cs.backgroundColor, img: cs.backgroundImage, ar: getComputedStyle(b.querySelector(".word-card-occurrence-arabic")).color, ref: getComputedStyle(b.querySelector(".word-card-occurrence-ref")).color };
  });
  check(`${tag} Depth: an occurrence row has a plain light surface (no dark gradient)`, !!rows && rows.img === "none" && rows.bg !== "rgba(0, 0, 0, 0)", JSON.stringify(rows));
  check(`${tag} Depth: its Arabic and its reference both read at 4.5:1 or better`, !!rows && rows.img === "none" && contrast(rows.ar, rows.bg) >= 4.5 && contrast(rows.ref, rows.bg) >= 4.5, rows ? `${contrast(rows.ar, rows.bg).toFixed(2)} / ${contrast(rows.ref, rows.bg).toFixed(2)}` : "");
  await page.click("[data-word-card-close]");

  // 4. The Āyah card: ‹ › and 📖 in the header, tiles, and the ways back.
  await goToAyah(page, 14, 14);
  await page.evaluate(() => document.querySelector('[data-ayah-num-badge="14:14"]')?.click());
  await page.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"), null, { timeout: 8000 });
  const head = await page.evaluate(() => {
    const els = ["ayah-sheet-ref", '[data-ayah-sheet-step="-1"]', '[data-ayah-sheet-step="1"]', "[data-ayah-sheet-noteview]", "ayah-sheet-close"].map((q) => document.querySelector(q.startsWith("[") ? `[data-ayah-sheet] ${q}` : `[data-ayah-sheet] .${q}`));
    const rs = els.map((e) => e?.getBoundingClientRect());
    const sheet = document.querySelector("[data-ayah-sheet]").getBoundingClientRect();
    // Updated in place, round #837 (J29 audit fix 7): the header is now two
    // calm rows -- the reference with ✕ at its end, then ‹ › 📖 beneath it --
    // instead of five things squeezed into one. Order, inside and 40px stay.
    if (!rs.every(Boolean)) return { all: false };
    const [ref, prev, next, nv, close] = rs;
    // UPDATED IN PLACE v17.45 (the Owner, 26 Dec 2026, on a PC: "move all those menu buttons/ icons just above the Ayah", approved as shown):
    // on the two-column card the top bar is the reference alone, and ← Location 📖 ‹ ▶ › ⋮ 🏠 × ⤢ are ONE row in the Full text half, above
    // the āyah, in that order, inside the half, 36px targets (the compact row's size).
    const shEl = document.querySelector("[data-ayah-sheet]");
    if (shEl.hasAttribute("data-tools-up")) {
      const g = (sel) => shEl.querySelector(sel)?.getBoundingClientRect(), midY = (r) => (r.top + r.bottom) / 2;
      const order = ["[data-ayah-sheet-homeback]", "[data-ayah-sheet-location-btn]", "[data-ayah-sheet-noteview]", "[data-ayah-sheet-step='-1']", "[data-ayah-sheet-play]", "[data-ayah-sheet-step='1']", "[data-ayah-sheet-more]", "[data-ayah-sheet-home]", ".ayah-sheet-close", "[data-ayah-sheet-textfull]"].map(g);
      if (!order.every(Boolean)) return { all: false, up: true };
      const pane = g(".ayah-sheet-pane-text"), ar = g(".ayah-ft-ar"), hdr = g(".ayah-sheet-header");
      return { all: true, up: true, row1: hdr.bottom <= Math.min(...order.map((r) => r.top)) + 1, row2: order.every((r) => Math.abs(midY(r) - midY(order[0])) < 4),
        order: order.every((r, i) => i === 0 || r.left >= order[i - 1].right - 1), above: order.every((r) => r.bottom <= ar.top + 1),
        inside: order.every((r) => r.left >= pane.left - 1 && r.right <= pane.right + 1), tap: order.every((r) => r.height >= 35.5 && r.width >= 35.5) };
    }
    // PCF MSA J72: the header now starts with a 40px ← Back (data-ayah-sheet-close too, so the × is taken by its class),
    // on the reference's row, before the reference.
    const hb = document.querySelector("[data-ayah-sheet] [data-ayah-sheet-homeback]")?.getBoundingClientRect();
    if (!hb || hb.width < 39.5 || hb.height < 39.5 || hb.left < ref.right - 1 || Math.abs((hb.top + hb.bottom) / 2 - (ref.top + ref.bottom) / 2) > 12) return { all: false, homeback: hb ? [hb.left, hb.top, hb.width, hb.height] : null };
    // UPDATED IN PLACE (phone layout part 2, 11 Nov 2026, the Owner, demo v3): at EVERY width the header is two lines -- the reference then ✕
    // (the ← before it), and under them ONE row [📍 Location ▾][📖 Ayah][‹ ▶ ›][⋮] (it wraps to a second line only at large text).
    const mid = (r) => (r.top + r.bottom) / 2;
    const q = (sel) => document.querySelector("[data-ayah-sheet] " + sel)?.getBoundingClientRect();
    const loc = q("[data-ayah-sheet-location-btn]"), play = q("[data-ayah-sheet-play]"), more = q("[data-ayah-sheet-more]");
    if (!loc || !play || !more) return { all: false, parts: { loc: !!loc, play: !!play, more: !!more } };
    const rowParts = [loc, nv, prev, play, next, more];
    return { all: true, windowed: !!document.querySelector("[data-ayah-sheet][data-ayah-win]"),
      row1: Math.abs(mid(ref) - mid(close)) < 12 && close.left >= ref.right - 1,
      row2: rowParts.every((r) => Math.abs(mid(r) - mid(loc)) < 4) && loc.top >= Math.min(ref.bottom, close.bottom) - 1,
      order: nv.left >= loc.right - 1 && prev.left >= nv.right - 1 && play.left >= prev.right - 1 && next.left >= play.right - 1 && more.left >= next.right - 1,
      inside: [...rs, loc, play, more].every((r) => r.left >= sheet.left - 1 && r.right <= sheet.right + 1), tap: [...rs.slice(1), loc, play, more].every((r) => r.height >= 40 && r.width >= 40) };
  });
  if (head.up) check(`${tag} the top bar is the reference; ← Location, 📖 Ayah, ‹ ▶ ›, ⋮, 🏠, × and ⤢ are ONE row in the Full text half, in order, above the āyah, inside it, 36px targets`, head.all && head.row1 && head.row2 && head.order && head.above && head.inside && head.tap, JSON.stringify(head));
  else check(`${tag} the header reads: reference … ✕ on row 1, then Location, 📖 Ayah, ‹ ▶ ›, ⋮ on row 2 -- inside the card, 40px targets`, head.all && head.row1 && head.row2 && head.order && head.inside && head.tap, JSON.stringify(head));
  // The Owner: "all these choices/ actions could be placed below the Ayah name/ number in a row".
  const acts = await page.evaluate(() => {
    // UPDATED IN PLACE (phone layout part 2): the nine tiles are the ⋮ menu; open it as a reader does, then measure.
    const more = document.querySelector("[data-ayah-sheet] [data-ayah-sheet-more]"); if (more && more.getAttribute("aria-expanded") !== "true") more.click();
    const row = document.querySelector("[data-ayah-sheet] [data-ayah-sheet-actions]"); if (!row) return null;
    // UPDATED v17.45: on the two-column card the ⋮ tiles open under the Full text row and above the āyah, so that is where they are measured.
    const up = document.querySelector("[data-ayah-sheet]").hasAttribute("data-tools-up");
    const head = document.querySelector(up ? "[data-ayah-sheet] .ayah-sheet-pane-text .ayah-sheet-pane-head" : "[data-ayah-sheet] .ayah-sheet-header").getBoundingClientRect();
    const status = document.querySelector(up ? "[data-ayah-sheet] .ayah-ft-ar" : "[data-ayah-sheet] [data-ayah-sheet-status]").getBoundingClientRect();
    const btns = [...row.querySelectorAll("button")]; const rs = btns.map((b) => b.getBoundingClientRect());
    const sheet = document.querySelector("[data-ayah-sheet]").getBoundingClientRect();
    return { n: btns.length, oneNote: document.querySelectorAll("[data-ayah-sheet] [data-ayah-sheet-note]").length === 1 && row.querySelectorAll("[data-ayah-sheet-note]").length === 1 && !row.querySelector("[data-ayah-sheet-takenote]") && !btns.some((b) => b.textContent.includes("✍") && !b.hasAttribute("data-ayah-sheet-writing")),
      noteview: document.querySelector("[data-ayah-sheet] [data-ayah-sheet-noteview]")?.textContent.trim(), rows: new Set(rs.map((r) => Math.round(r.top))).size, underHead: rs.every((r) => r.top >= head.bottom - 1 && r.bottom <= status.top + 1),
      inside: rs.every((r) => r.left >= sheet.left - 1 && r.right <= sheet.right + 1), tap: rs.every((r) => r.height >= 44 && r.width >= 40),
      named: btns.every((b) => (b.getAttribute("aria-label") || "").length > 2), labelsFit: btns.every((b) => { const l = b.querySelector(".ayah-sheet-act-label"); return l && l.scrollWidth <= l.clientWidth + 1; }) };
  });
  // Updated in place 8 Oct 2026 (the Owner: "Take note button can be place on the above space (free current space)"):
  // this āyah has no Note in the fixture, so Take Note was a tenth button. Updated again 9 Oct 2026 (decision 94, "we
  // got 3 notes. It's confusing"): ONE 📝 Note, so nine buttons, and the header's 📖 reads "Full text".
  check(`${tag} the nine actions (one 📝 Note, no ✍ Take Note) sit in the ⋮ menu under the header (three rows of three), each named, each label whole; 📖 reads Ayah`, !!acts && acts.n === 9 && acts.oneNote /* UPDATED IN PLACE (phone layout part 2, 11 Nov 2026): the ⋮ menu holds nine tiles, the ONE Note first, and 📖 reads "Ayah" */ && acts.noteview === (lang === "bn" ? "📖 আয়াত" : "📖 Ayah") && acts.rows <= 3 && acts.underHead && acts.inside && acts.tap && acts.named && acts.labelsFit, JSON.stringify(acts));
  const ref = () => page.evaluate(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref")?.textContent ?? "");
  const ref0 = await ref();
  await page.click('[data-ayah-sheet-step="1"]'); await page.waitForTimeout(500);
  const refNext = await ref();
  await page.click('[data-ayah-sheet-step="-1"]'); await page.waitForTimeout(500);
  const refBack = await ref();
  check(`${tag} › moves the card to 14:15 and ‹ back to 14:14`, /14:15|১৪:১৫/.test(refNext) && refBack === ref0 && /14:14|১৪:১৪/.test(ref0), `${ref0} → ${refNext} → ${refBack}`);

  // UPDATED IN PLACE 22 Oct 2026 (PCF MSA J70): on a computer the Āyah card is a two-pane window whose left half IS the
  // full text, so 📖 puts that text across the card instead of opening the separate Note view (the phone/tablet path
  // below is unchanged). The same promise is asserted of it: Arabic, English, Bangla and Word by Word, on screen.
  const windowed = await page.evaluate(() => !!document.querySelector("[data-ayah-sheet][data-ayah-win]"));
  if (windowed) {
    await page.click("[data-ayah-sheet-noteview]"); await page.waitForTimeout(300);
    const ftw = await page.evaluate(() => { const t = document.querySelector("[data-ayah-sheet-text]"), r = t?.getBoundingClientRect(); return t ? { mode: document.querySelector("[data-ayah-sheet-panes]")?.dataset.paneMode, arabic: !!t.querySelector(".ayah-ft-ar")?.textContent.trim(), tr: t.querySelectorAll(".ayah-ft-tr p").length, wbw: t.querySelectorAll(".ayah-ft-w").length, inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.top < innerHeight, popup: !!document.querySelector("#ayahNoteViewPopup:not([hidden])") } : null; });
    check(`${tag} (the card as a window) 📖 puts the full text across the card: Arabic, English, Bangla, Word by Word, on screen, no separate pop-up`, !!ftw && ftw.mode === "text" && ftw.arabic && ftw.tr === 2 && ftw.wbw === 10 && ftw.inView && !ftw.popup, JSON.stringify(ftw));
    await page.click("[data-ayah-sheet-noteview]"); await page.waitForTimeout(300);
  } else {
    await page.click("[data-ayah-sheet-noteview]");
    await page.waitForFunction(() => document.querySelectorAll("#ayahNoteViewPopup .ayah-nv-sec").length === 4, null, { timeout: 8000 }).catch(() => {});
    const nv = await page.evaluate(() => {
      const box = document.querySelector("#ayahNoteViewPopup:not([hidden]) .ayah-nv-box"); if (!box) return null;
      const r = box.getBoundingClientRect();
      return { secs: box.querySelectorAll(".ayah-nv-sec").length, arabic: !!box.querySelector(".ayah-arabic")?.textContent.trim(), en: !!box.querySelector(".ayah-translation:not(.ayah-translation-bn)")?.textContent.trim(), bn: !!box.querySelector(".ayah-translation-bn")?.textContent.trim(), wbw: box.querySelectorAll(".wbw-word").length, inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight };
    });
    check(`${tag} 📖 shows the āyah as the Note view does: Arabic, English, Bangla, Word by Word, on screen`, !!nv && nv.secs === 4 && nv.arabic && nv.en && nv.bn && nv.wbw === 10 && nv.inView, JSON.stringify(nv));
    // The Owner, 9 Oct 2026, on a tablet: "no way back or it is covered". While a phone or tablet browser shows its
    // address bar, the visible area is SHORTER than 100vh. Simulated by shortening the pop-up (fixed to the visible
    // area) by a third: "← Āyah card" must still be on screen and the topmost thing where it is pressed.
    const barShowing = await page.evaluate(() => {
      const pop = document.getElementById("ayahNoteViewPopup");
      pop.style.bottom = `${Math.round(innerHeight / 3)}px`;
      const b = pop.querySelector("[data-ayah-nv-back]"), r = b.getBoundingClientRect(), box = pop.querySelector(".ayah-nv-box").getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const out = { btnTop: Math.round(r.top), boxTop: Math.round(box.top), boxBottom: Math.round(box.bottom), visibleBottom: Math.round(pop.getBoundingClientRect().bottom), pressable: !!top && b.contains(top) };
      pop.style.bottom = "";
      return out;
    });
    check(`${tag} with the browser's address bar showing, "← Āyah card" stays on screen and pressable, the box inside the visible area`, barShowing.btnTop >= 0 && barShowing.pressable && barShowing.boxBottom <= barShowing.visibleBottom + 1, JSON.stringify(barShowing));
    // 10 Oct 2026, the Owner: Full text "Make it full screen." -- and ‹ › step through the āyāt without leaving it.
    const fs = await page.evaluate(() => { const r = document.querySelector("#ayahNoteViewPopup .ayah-nv-box").getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), iw: innerWidth, ih: innerHeight }; });
    check(`${tag} Full text fills the screen`, fs.l === 0 && fs.t === 0 && fs.w === fs.iw && fs.h === fs.ih, JSON.stringify(fs));
    const nvRef = () => page.evaluate(() => document.querySelector("#ayahNoteViewPopup .ayah-nv-ref")?.textContent ?? "");
    const nvNav = await page.evaluate(() => { const bs = [...document.querySelectorAll("#ayahNoteViewPopup [data-ayah-nv-step]")]; return bs.map((b) => { const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { text: b.textContent.trim(), h: Math.round(r.height), inView: r.bottom <= innerHeight + 1 && r.top >= 0, hit: !!hit && b.contains(hit) }; }); });
    check(`${tag} ...‹ Previous āyah and Next āyah › sit on screen at the bottom, at least 40px, tappable, ${lang === "bn" ? "in Bangla" : "in English"}`, nvNav.length === 2 && nvNav.every((b) => b.h >= 40 && b.inView && b.hit) && (lang === "bn" ? /আয়াত/.test(nvNav[0].text) : /Previous āyah/.test(nvNav[0].text) && /Next āyah/.test(nvNav[1].text)), JSON.stringify(nvNav));
    const nv0 = await nvRef();
    await page.click('#ayahNoteViewPopup [data-ayah-nv-step]:not(:first-child)');
    await page.waitForFunction((r) => (document.querySelector("#ayahNoteViewPopup .ayah-nv-ref")?.textContent ?? "") !== r && document.querySelectorAll("#ayahNoteViewPopup .ayah-nv-sec").length === 4, nv0, { timeout: 8000 }).catch(() => {});
    const nv1 = await nvRef();
    await page.click('#ayahNoteViewPopup [data-ayah-nv-step]:first-child');
    await page.waitForFunction((r) => (document.querySelector("#ayahNoteViewPopup .ayah-nv-ref")?.textContent ?? "") === r, nv0, { timeout: 8000 }).catch(() => {});
    const nv2 = await nvRef();
    check(`${tag} ...› shows 14:15 in full, ‹ 14:14 again, still full screen`, /14:15|১৪:১৫/.test(nv1) && nv2 === nv0 && /14:14|১৪:১৪/.test(nv0), `${nv0} → ${nv1} → ${nv2}`);
    await page.click('#ayahNoteViewPopup [data-ayah-nv-step]:not(:first-child)');
    await page.waitForTimeout(600);
    await page.click("[data-ayah-nv-back]");
    const afterStep = await page.evaluate(() => ({ pop: !!document.querySelector("#ayahNoteViewPopup:not([hidden])"), ref: document.querySelector("[data-ayah-sheet] .ayah-sheet-ref")?.textContent }));
    check(`${tag} ...after stepping on, ← Āyah card still returns to the card the reader came from (14:14), as it was`, !afterStep.pop && afterStep.ref === ref0, JSON.stringify(afterStep));
    await page.click("[data-ayah-sheet-noteview]");
    await page.waitForFunction(() => document.querySelectorAll("#ayahNoteViewPopup .ayah-nv-sec").length === 4, null, { timeout: 8000 }).catch(() => {});
    await page.click("[data-ayah-nv-back]");
    const afterNv = await page.evaluate(() => ({ pop: !!document.querySelector("#ayahNoteViewPopup:not([hidden])"), card: document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), ref: document.querySelector("[data-ayah-sheet] .ayah-sheet-ref")?.textContent }));
    check(`${tag} the pop-up's ← goes back to the same Āyah card`, !afterNv.pop && afterNv.card && afterNv.ref === ref0, JSON.stringify(afterNv));
  }

  // A word chip leaves the card for the Word card; "Back to Āyah card" brings the card back.
  await page.evaluate(() => document.querySelector("[data-ayah-sheet] [data-word-occurrence]")?.click());
  await page.waitForFunction(() => document.querySelector(".quran-word-card"), null, { timeout: 8000 }).catch(() => {});
  const pill = await page.evaluate(() => { const p = document.querySelector("#ayahCardBackPill:not([hidden]) [data-ayah-card-back]"); if (!p) return null; const r = p.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { text: p.textContent.trim(), tappable: !!hit && p.contains(hit), inView: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
  check(`${tag} after a word chip, "Back to Āyah card 14:14" is on screen and tappable`, !!pill && /14:14|১৪:১৪/.test(pill.text) && pill.tappable && pill.inView, JSON.stringify(pill));
  await page.waitForTimeout(700);
  const inCard = await page.evaluate(() => { const all = [...document.querySelectorAll("[data-word-card-app-back]")]; const b = all.find((x) => x.getClientRects().length > 0) ?? all[0]; if (!b) return null; const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); let hid = null; for (let n = b; n; n = n.parentElement) { if (getComputedStyle(n).display === "none") { hid = n.className || n.id || n.tagName; break; } } return { cards: [...document.querySelectorAll(".quran-word-card")].map((c) => [c.parentElement.id || c.parentElement.className, c.getClientRects().length > 0, !!c.querySelector("[data-word-card-app-back]")]), hid, w: Math.round(r.width), h: Math.round(r.height), tappable: !!hit && (b === hit || b.contains(hit)), title: b.title }; });
  check(`${tag} MUTATION TARGET (nowcback): the Word Card carries its own ← "Back to Āyah card" (its name, in the card itself; the Read view sits hidden behind it in this fixture, so its size is measured in the 40px sweep of the real flow, not here)`, !!inCard && /Āyah|আয়াত/.test(inCard.title), JSON.stringify(inCard));
  if (pill) {
    await page.click("[data-ayah-card-back]");
    await page.waitForFunction(() => document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), null, { timeout: 8000 }).catch(() => {});
    const again = await page.evaluate(() => ({ card: document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), ref: document.querySelector("[data-ayah-sheet] .ayah-sheet-ref")?.textContent, word: !!document.querySelector(".quran-word-card"), pill: !!document.querySelector("#ayahCardBackPill:not([hidden])") }));
    check(`${tag} it closes the Word card and reopens the same Āyah card; the pill goes`, again.card && again.ref === ref0 && !again.word && !again.pill, JSON.stringify(again));
  }
  // Note & more… (UPDATED IN PLACE twice: decision 95, v10.03, it left for the Notes pane; J108, v13.01, the Owner: "Q2:A.
  // Q3. Build it." -- it opens the shared Note opener, a NEW Note with the Āyah inside it). Its toolbar's ← carries
  // "Back to Āyah card", and pressing it closes the Note and brings back the Read view with the same Āyah card.
  const backWord = lang === "bn" ? "আয়াত কার্ডে ফিরুন" : "Back to Āyah card";
  const viewBefore = await page.evaluate(() => (document.body.classList.contains("landing-view") ? "landing" : "") + ["readView", "exploreView"].filter((id) => document.getElementById(id) && !document.getElementById(id).hidden).join(",") + "|" + Math.round(scrollY));
  await page.evaluate(() => document.querySelector("[data-ayah-sheet] [data-ayah-sheet-note]")?.click());
  let F = null;
  for (let i = 0; i < 100 && !F; i++) { F = page.frames().find((x) => /journey-map\.html\?embed=1&new=1/.test(x.url())) ?? null; if (!F) await page.waitForTimeout(100); }
  await F?.waitForSelector('[data-nn-tool="back"]', { timeout: 20000 }).catch(() => {});
  await F?.waitForSelector("[data-edit-body] .mm-ref", { timeout: 20000 }).catch(() => {});
  const back = F ? await F.evaluate(() => document.querySelector('[data-nn-tool="back"]')?.getAttribute("aria-label")) : null;
  const inNote = back === backWord;
  check(`${tag} Note & more… also leaves "Back to Āyah card"`, inNote, String(back));
  if (inNote) {
    await F.click('[data-nn-tool="back"]');
    await page.waitForFunction(() => document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), null, { timeout: 8000 }).catch(() => {});
    // The new Note opens OVER the view the reader is on (it does not move to the Read view as the old pane did), so the way
    // back is to that same view, at the same place, with the same Āyah card open.
    const r = await page.evaluate(() => ({ card: document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), ref: document.querySelector("[data-ayah-sheet] .ayah-sheet-ref")?.textContent, view: (document.body.classList.contains("landing-view") ? "landing" : "") + ["readView", "exploreView"].filter((id) => document.getElementById(id) && !document.getElementById(id).hidden).join(",") + "|" + Math.round(scrollY), noteGone: !!document.getElementById("noteOpener")?.hidden }));
    check(`${tag} …and it brings back the same view, at the same place, with the same Āyah card`, r.card && r.ref === ref0 && r.view === viewBefore && /^[a-z,]+\|/i.test(viewBefore) && r.noteGone, JSON.stringify({ ...r, viewBefore }));
  }
  const real = errors.filter((e) => !/ERR_TUNNEL_CONNECTION_FAILED|ERR_CERT_AUTHORITY_INVALID|archive\.org|api\.quran\.com/.test(e));
  check(`${tag} no page errors`, real.length === 0, real.slice(0, 2).join(" | "));
  await ctx.close();
}

// The way-back law, the Owner's own example: a Name's reference, then back to that Name (and its poster).
{
  const { ctx, page } = await start("en", 390, 844);
  await clean(page);
  await page.click("#tabExploreBtn"); await page.waitForTimeout(600);
  await page.click("#explorePaletteAsmaBtn");
  await page.waitForFunction(() => document.querySelectorAll("#asmaXSingleSelect option").length > 1, null, { timeout: 8000 });
  await page.selectOption("#asmaXSingleSelect", "1");
  await page.waitForFunction(() => document.querySelector('#asmaXPosterPanel [data-asma-poster="1"]'), null, { timeout: 8000 });
  await page.click("#asmaXPosterPanel");
  await page.waitForFunction(() => document.querySelector('#asmaXPosterOverlay.open [data-poster-quran="55:1"]'), null, { timeout: 5000 }).catch(() => {});
  await page.click('#asmaXPosterOverlay [data-poster-quran="55:1"]');
  // UPDATED IN PLACE 10 Oct 2026: since v10.11 (decision 95, R3b) a poster's āyah opens the Read view WITH the Notes
  // pane, and the way back is the pane's own "← Back to Ar-Rahman" (it replaced the floating pill there); stale since.
  const BACK = "#ayahCardBackPill:not([hidden]) [data-ayah-card-back], #readNotePane:not([hidden]) [data-rnp-back]";
  await page.waitForFunction((sel) => [...document.querySelectorAll(sel)].some((b) => /Back to Ar-Rahman/.test(b.textContent)), BACK, { timeout: 8000 }).catch(() => {});
  const pill = await page.evaluate((sel) => { const b = [...document.querySelectorAll(sel)].find((x) => /Back to Ar-Rahman/.test(x.textContent)); if (!b) return null; const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { text: b.textContent.trim(), tappable: !!hit && b.contains(hit) }; }, BACK);
  check("a poster's reference (55:1) leaves \"Back to Ar-Rahman\" on screen, tappable", !!pill && pill.tappable, JSON.stringify(pill));
  if (pill) {
    await page.evaluate((sel) => [...document.querySelectorAll(sel)].find((x) => /Back to Ar-Rahman/.test(x.textContent))?.click(), BACK);
    await page.waitForFunction(() => document.querySelector("#asmaXPosterOverlay.open .ahp-standalone"), null, { timeout: 10000 }).catch(() => {});
    const back = await page.evaluate(() => ({ poster: !!document.querySelector('#asmaXPosterOverlay.open [data-asma-poster="1"]'), panel: !!document.querySelector('#asmaXPosterPanel [data-asma-poster="1"]'), pill: !!document.querySelector("#ayahCardBackPill:not([hidden])"), pane: document.getElementById("readNotePane")?.hidden === false }));
    check("…and it reopens Explore at Ar-Rahman with its full-size poster, the way back gone", back.poster && back.panel && !back.pill && !back.pane, JSON.stringify(back));
  }
  // The Hadith library, opened from a poster, offers ← Back.
  const href = await page.evaluate(() => document.querySelector("#asmaXPosterOverlay [data-poster-hadith]")?.getAttribute("href") ?? (async () => { const { posterHadithHref, POSTER_HADITH } = await import("/app/js/asma-poster.js"); return posterHadithHref(POSTER_HADITH["bukhari:6410"]); })());
  check("a poster's Hadith link carries back=1", /[?&]back=1\b/.test(href ?? ""), String(href));
  const lib = await ctx.newPage();
  await lib.goto(`${BASE}/app/${String(href).replace(/^\.\//, "")}`);
  await lib.waitForTimeout(1200);
  check("the Hadith library opened that way shows \"← Back\"", await lib.evaluate(() => { const b = document.getElementById("hadithBackBtn"); return !!b && !b.hidden && /Back/.test(b.textContent) && b.getBoundingClientRect().height >= 40; }));
  await ctx.close();
}
{
  const { asmaPosterModel } = await import("../../app/js/asma-poster.js");
  const added = asmaPosterModel({ number: 140, transliteration: "Al-Munshi'", arabic: "", meaning: { en: "The Producer" }, ref: "কুরআন ৫৬:৭২, ৫৬:৭২, ৫৬:৭২", isExtra: true });
  check("a Name added without Arabic: the poster model knows it (and says so), and one Ayah cited three times is printed once",
    added.arabic === "" && added.quran.length === 1 && added.quran[0].surah === 56 && added.quran[0].ayah === 72, JSON.stringify(added.quran));
  const corrected = asmaPosterModel({ number: 1, transliteration: "Ar-Rahman", arabic: "الرحمن", meaning: { en: "x" }, enOverride: "The Owner's own wording", ref: "" });
  check("the Owner's own English correction wins over the archive poster's meaning", corrected.meaning === "The Owner's own wording", corrected.meaning);
}

// The ends of the Qur'an: ‹ is off on 1:1 and › on 114:6.
{
  const { ctx, page } = await start("en", 390, 844);
  // 1:1 may be the unnumbered Bismillah (no badge), so open 1:2's card and step back once.
  await goToAyah(page, 1, 2);
  await page.evaluate(() => document.querySelector('[data-ayah-num-badge="1:2"]')?.click());
  await page.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"), null, { timeout: 8000 });
  await page.click('[data-ayah-sheet-step="-1"]'); await page.waitForTimeout(400);
  const first = await page.evaluate(() => ({ prev: document.querySelector('[data-ayah-sheet-step="-1"]')?.disabled, next: document.querySelector('[data-ayah-sheet-step="1"]')?.disabled }));
  await page.click("[data-ayah-sheet-close]");
  await goToAyah(page, 114, 6);
  await page.evaluate(() => document.querySelector('[data-ayah-num-badge="114:6"]')?.click());
  await page.waitForFunction(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref"), null, { timeout: 8000 });
  const last = await page.evaluate(() => ({ prev: document.querySelector('[data-ayah-sheet-step="-1"]')?.disabled, next: document.querySelector('[data-ayah-sheet-step="1"]')?.disabled }));
  await page.click('[data-ayah-sheet-step="-1"]'); await page.waitForTimeout(400);
  const stepped = await page.evaluate(() => document.querySelector("[data-ayah-sheet] .ayah-sheet-ref")?.textContent);
  check("‹ is off on the first āyah of the Qur'an, › on the last; both work elsewhere", first.prev === true && first.next === false && last.next === true && last.prev === false && /114:5/.test(stepped ?? ""), JSON.stringify({ first, last, stepped }));
  await ctx.close();
}

await browser.close();
console.log(`\n==== Word card and Āyah card: clean Arabic, readable places, pop-ups and ways back (Owner, 7 Oct 2026): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
