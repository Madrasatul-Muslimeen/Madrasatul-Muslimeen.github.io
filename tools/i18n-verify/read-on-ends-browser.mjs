// The Owner's two Read on changes (answered "1.yes. 2.Yes" to the MMSA Architect, 29 Dec 2026), app/quranrevival.html:
//   A. Read on carries the ONE Ayah view's end buttons ("Ruku' 1 ends", "Page 2 ends"): after the unit's real last āyah, once
//      each (also when a page joins), opening the same Unit Card; where the "How did it go?" prompt names the same unit, the
//      prompt takes that button's place (not the same thing twice).
//   B. In the ONE Ayah view, the READER's own pick of a longer Study Unit turns Read on on and opens the flow at the unit's start.
//      A change the app makes by itself (restore, bookmark, preset) keeps the lock; Read on off goes back to the one āyah.
// Sūrah 2 by hand: Ruku' 1 is 2:1-7, Ruku' 2 is 2:8-20; Madani page 2 is 2:1-5, page 3 is 2:6-16.
// A reader's pick is sent as the pickers send it (a change event marked byReader, as a trusted pick on a mirror is forwarded).
// en and bn; 390, 800, 1280 (and 390 at 200% text). Run from the repository root with serve.js on :8080 (or QR_BASE=...).
//   --mutate=noends  Read on draws no end buttons        -> the A checks FAIL
//   --mutate=nopick  a reader's pick keeps the lock       -> "B: the reader's pick" FAILS
import { chromium, newContext, openPage } from "./harness.mjs";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error("promise"); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const MUT = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const MUTS = {
  noends: ["${unitMarkerRowHtml(endMarkersFor(g.surah, a.ayah)", "${\"\" && unitMarkerRowHtml(endMarkersFor(g.surah, a.ayah)"],
  nopick: ["const picked = (e.isTrusted || e.byReader) && unitTypeSelect.value !== \"ayah\" && oneAyahLocked();", "const picked = false;"],
};
if (MUT && !MUTS[MUT]) throw new Error(`unknown mutation ${MUT}`);
const setSel = (page, id, v, byReader = false) => page.evaluate(([i, val, br]) => {
  const s = document.getElementById(i); s.value = val; const ev = new Event("change", { bubbles: true }); if (br) ev.byReader = true; s.dispatchEvent(ev);
}, [id, v, byReader]);
const state = (page) => page.evaluate(() => {
  const flow = document.querySelector("#pageViewContainer [data-meaning-flow]");
  const keys = [...document.querySelectorAll("#pageViewContainer .meaning-ayah:not(.out)")];
  const top = keys.find((el) => { const r = el.getBoundingClientRect(); return r.bottom > 80 && r.top < innerHeight; });
  return { unit: document.getElementById("unitTypeSelect").value, readOn: !!document.getElementById("readOnCheck")?.checked, flow: !!flow && flow.getClientRects().length > 0, /* the hidden container keeps its last flow in the page: count one only when it shows */
    ayah: document.getElementById("ayahSelect").value, first: keys[0]?.dataset.meaningKey ?? null, top: top?.dataset.meaningKey ?? null };
});
const ends = (page) => page.evaluate(() => {
  const at = (k) => [...document.querySelectorAll(`#pageViewContainer [data-meaning-key="${k}"] [data-meaning-unit-ends] [data-unit-marker]`)].map((b) => ({ key: b.dataset.unitMarker, text: b.textContent.trim() }));
  const all = [...document.querySelectorAll("#pageViewContainer [data-meaning-unit-ends] [data-unit-marker]")];
  const counts = {}; for (const b of all) counts[b.dataset.unitMarker] = (counts[b.dataset.unitMarker] ?? 0) + 1;
  const a20 = document.querySelector('#pageViewContainer [data-meaning-key="2:20"]');
  const rects = all.map((b) => b.getBoundingClientRect()).filter((r) => r.width > 0);
  return { a7: at("2:7"), a5: at("2:5"), a16: at("2:16"), a20: at("2:20"), prompt20: !!a20?.querySelector("[data-end-of-unit-prompt]"), dup: Object.values(counts).some((n) => n > 1),
    n: all.length, inside: rects.every((r) => r.left >= -1 && r.right <= innerWidth + 1), h: rects.every((r) => r.height >= 39.5), over: document.documentElement.scrollWidth - innerWidth };
});
const browser = await chromium.launch();
const cases = [];
for (const lang of ["en", "bn"]) for (const width of [390, 800, 1280]) cases.push([lang, width, 100]);
cases.push(["en", 390, 200], ["bn", 390, 200]);
for (const [lang, width, pct] of cases) {
  const tag = `[${lang} ${width}${pct === 100 ? "" : ` ${pct}%`}]`;
  console.log(`\n=== Read on ends ${tag} ===`);
  const ctx = await newContext(browser, { appLang: lang === "bn" ? "bn" : null, banner: false, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUT) await ctx.route("**/app/quranrevival.html*", async (r) => { const res = await r.fetch(); const b = await res.text(); const [x, y] = MUTS[MUT]; if (b.split(x).length !== 2) throw new Error(`mutation anchor ${MUT}`); r.fulfill({ response: res, body: b.replace(x, y) }); });
  try {
    const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
    if (pct !== 100) await page.evaluate((p) => { document.documentElement.style.fontSize = p + "%"; }, pct);
    if (!(await page.evaluate(() => (document.getElementById("tabReadBtn")?.getBoundingClientRect().width ?? 0) > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
    await page.click("#tabReadBtn"); await page.waitForTimeout(600);
    // the ONE Ayah view: out of the Mushaf, Read on off, Sūrah 2, one āyah, 2:9
    await page.evaluate(() => { if (document.getElementById("mushafToggle")?.checked) document.getElementById("readMeaningBtn").click(); });
    await page.waitForTimeout(800);
    await page.evaluate(() => { const c = document.getElementById("readOnCheck"); if (c?.checked) c.click(); });
    await page.waitForTimeout(800);
    await setSel(page, "unitTypeSelect", "ayah"); await setSel(page, "surahSelect", "2"); await page.waitForTimeout(1800);
    await setSel(page, "ayahSelect", "9"); await page.waitForTimeout(800);
    let s = await state(page);
    check(`${tag} start: the ONE Ayah view on 2:9, Read on off`, s.unit === "ayah" && !s.readOn && !s.flow && s.ayah === "9", JSON.stringify(s));

    // B. the app's own change keeps the lock
    await setSel(page, "unitTypeSelect", "ruku"); await page.waitForTimeout(1200);
    s = await state(page);
    check(`${tag} B: a change the app makes by itself (a restore, a bookmark) keeps the lock: one āyah, Read on off`, s.unit === "ayah" && !s.readOn && !s.flow, JSON.stringify(s));

    // B. the reader's own pick of Ruku' turns Read on on, at the unit's start (Ruku' 2 starts at 2:8)
    await setSel(page, "unitTypeSelect", "ruku", true);
    await page.waitForSelector('#pageViewContainer [data-meaning-key="2:8"]', { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1200);
    s = await state(page);
    check(`${tag} B: the reader's pick of Ruku' keeps Ruku', turns Read on on and opens at its start (2:8)`, s.unit === "ruku" && s.readOn && s.flow && s.top === "2:8", JSON.stringify(s));

    // A. the end buttons in that flow (pages 2 and 3 are drawn for Ruku' 2)
    const e = await ends(page);
    check(`${tag} A: "Ruku' 1 ends" after 2:7, one button, the same Unit Card key`, e.a7.length === 1 && e.a7[0].key === "ruku:2:1" && (lang === "bn" || /^Ruku' 1 ends/.test(e.a7[0].text)), JSON.stringify(e.a7));
    check(`${tag} A: "Page 3 ends" after 2:16 (a page end inside the unit)`, e.a16.some((m) => m.key === "page:madani:3"), JSON.stringify(e.a16));
    check(`${tag} A: not the same thing twice at 2:20, the unit's end: the "How did it go?" prompt or "Ruku' 2 ends", never both`, e.prompt20 ? !e.a20.some((m) => m.key === "ruku:2:2") : e.a20.some((m) => m.key === "ruku:2:2"), JSON.stringify({ prompt: e.prompt20, a20: e.a20 }));
    check(`${tag} A: each end is drawn once; 40px, inside the screen, no sideways scroll`, !e.dup && e.n > 0 && e.inside && e.h && e.over <= 0, JSON.stringify(e));
    // one more page joins: still once each
    await page.evaluate(() => document.querySelector("#pageViewContainer [data-meaning-prev]")?.click());
    await page.waitForSelector('#pageViewContainer [data-meaning-key="2:5"]', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(800);
    const e2 = await ends(page);
    check(`${tag} A: page 2 joins above: "Page 2 ends" after 2:5, and still each end once`, e2.a5.some((m) => m.key === "page:madani:2") && !e2.dup && e2.a7.length === 1, JSON.stringify({ a5: e2.a5, dup: e2.dup, a7: e2.a7 }));
    // the button opens the Unit Card for its unit
    await page.evaluate(() => document.querySelector('#pageViewContainer [data-meaning-key="2:7"] [data-meaning-unit-ends] [data-unit-marker]')?.click());
    await page.waitForTimeout(800);
    const card = await page.evaluate(() => ({ open: document.getElementById("ayahActionSheetOverlay")?.classList.contains("open") ?? false }));
    check(`${tag} A: "Ruku' 1 ends" opens the Unit Card`, card.open, JSON.stringify(card));
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
    await page.evaluate(() => document.querySelector("#ayahActionSheetOverlay.open [data-close], #ayahActionSheetOverlay.open .close-btn")?.click());
    await page.waitForTimeout(300);

    // The unit chip holds a range's words (v18.19: on a phone they ran past its edge on one line). The real text goes back after.
    const chip = await page.evaluate(() => { const c = document.getElementById("readUnitChip"), x = c.querySelector(".read-unit-chip-text"), was = x.textContent; x.textContent = "Ayahs 101–110";
      const r = document.createRange(); r.selectNodeContents(x); const b = r.getBoundingClientRect(), o = c.getBoundingClientRect(); x.textContent = was;
      return { shown: o.width > 0, over: Math.round(Math.max(b.right - o.right, o.left - b.left, b.bottom - o.bottom)) }; });
    check(`${tag} the unit chip holds "Ayahs 101–110" inside its edges`, chip.shown && chip.over <= 0, JSON.stringify(chip));

    // B. Read on off still goes back to the one āyah reached
    await page.evaluate(() => document.querySelector('#pageViewContainer [data-meaning-key="2:8"]')?.scrollIntoView({ block: "start", behavior: "instant" }));
    await page.waitForTimeout(400);
    await page.evaluate(() => { const c = document.getElementById("readOnCheck"); if (c?.checked) c.click(); });
    await page.waitForTimeout(1500);
    s = await state(page);
    check(`${tag} B: Read on off goes back to one āyah, the one reached (the lock stays)`, s.unit === "ayah" && !s.readOn && !s.flow && Number(s.ayah) >= 8 && Number(s.ayah) <= 20, JSON.stringify(s));
    const thrown = errors.filter((x) => !x.startsWith("console:")); // a sandbox's network errors are not the page's
    check(`${tag} no page errors`, thrown.length === 0, thrown.slice(0, 3).join(" | "));
  } catch (err) {
    check(`${tag} ran`, false, err.message);
  } finally { await ctx.close(); }
}
await browser.close();
console.log(`\n==== Read on ends and the reader's pick: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
