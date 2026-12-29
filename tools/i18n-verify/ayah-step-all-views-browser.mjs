// PCF MSA J114 (the Owner, 6 Nov 2026): "Place these three buttons under one, and place nav buttons for next / prev Ayah in all 3 views."
//   1. English / Bangla / WbW sit behind ONE "Show ▾" button below 900px (a 600px tablet included); open bar from 900px.
//   2. ◂ ▸ (#prevAyahBtn / #nextAyahBtn) are on the bar in the Reading View and the Mushaf, and move along the page:
//      Reading View -> the next / previous āyah row comes to the top; Mushaf -> the next / previous end marker is brought into view.
// At 360, 600, 768, 1280. --mutate=hidden keeps the old "hidden in a flow" rule -> FAIL.   Run from the repository root, serve.js on :8080.
import { chromium, newContext, openPage, goReadOn } from "./harness.mjs";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error("promise"); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const MUT = process.argv.includes("--mutate=hidden");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const setSel = (page, id, v) => page.evaluate(([i, val]) => { const s = document.getElementById(i); s.value = val; s.dispatchEvent(new Event("change", { bubbles: true })); }, [id, v]);
const box = (page, id) => page.evaluate((i) => { const e = document.getElementById(i); if (!e) return null; const r = e.getBoundingClientRect(); const hit = r.width ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null; return { w: Math.round(r.width), h: Math.round(r.height), hidden: e.hidden, disabled: e.disabled, inView: r.left >= 0 && r.right <= innerWidth, hit: !!hit && e.contains(hit) }; }, id);
for (const width of [360, 600, 768, 1280]) {
  const tag = `[${width}]`;
  const ctx = await newContext(browser, { banner: false, viewport: { width, height: 900 } });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUT) await ctx.route("**/app/quranrevival.html*", async (r) => { const res = await r.fetch(); const b = await res.text(); const from = "prevAyahBtn.hidden = usesFlow ? false : duplicatesUnitNav;"; if (b.split(from).length !== 2) throw new Error("anchor"); r.fulfill({ response: res, body: b.replace(from, "prevAyahBtn.hidden = duplicatesUnitNav || usesFlow;") }); });
  const { page } = await openPage(ctx, "/app/quranrevival.html");
  if (!(await page.evaluate(() => (document.getElementById("tabReadBtn")?.getBoundingClientRect().width ?? 0) > 0))) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(500);
  await setSel(page, "unitTypeSelect", "surah"); await page.waitForTimeout(600);
  await setSel(page, "surahSelect", "2"); await page.waitForTimeout(1500);
  // ---- Reading View
  for (let i = 0; i < 3; i++) { if (await page.evaluate(() => document.querySelectorAll("#pageViewContainer [data-meaning-key]").length > 0)) break; await goReadOn(page); await page.waitForTimeout(1300); }
  await page.waitForSelector(".meaning-ayah", { timeout: 15000 }).catch(() => {});
  const slot = await page.evaluate(() => { const s = document.getElementById("readMeaningLayersSlot"); const mb = s?.querySelector("[data-ml-menu]"); const lab = [...(s?.querySelectorAll("label") ?? [])].map((l) => l.getBoundingClientRect().width); return { btn: !!mb && mb.getBoundingClientRect().width > 0, labelsShown: lab.filter((w) => w > 0).length }; });
  // UPDATED IN PLACE (17 Nov 2026, Read bar tidy, the Owner: "Show items should be inside the 3 dots"): below 900px the three switches are in the ⋮ sheet, not on the bar.
  if (width < 900) check(`${tag} below 900px the three layer switches are not on the bar (no "Show ▾" there; they are in the ⋮ sheet)`, !slot.btn && slot.labelsShown === 0, JSON.stringify(slot));
  else check(`${tag} from 900px the three stand open on the bar, no "Show" button`, !slot.btn && slot.labelsShown === 3, JSON.stringify(slot));
  // UPDATED IN PLACE (13 Nov 2026, the Owner: "Read on: 2 lines"): below 600px in Read on the bar's four step buttons are in the bar's ⋮ menu (body.read-bar-steps-in-menu), so
  // there ◂ ▸ are two tiles of that menu; from 600px, and in the Mushaf, they stay on the bar.
  const inMenu = width < 600;
  const stepReading = async (act, id) => {
    // UPDATED IN PLACE (17 Nov 2026): this helper opened the ⋮ for ◂ ▸ below 600px, but since 15 Nov they stay on the bar in the Reading View at every width
    // (the check below asserts it), so the click timed out on a tile that is no longer there (the same crash was on main before this round). Always press the bar's own button.
    if (true) { await page.click(`#${id}`); return; }
    await page.click("#readBar .ayah-quick-btn"); await page.waitForTimeout(300);
    await page.click(`#readBar [data-qm-act="${act}"]`);
  };
  const nb = await box(page, "nextAyahBtn"), pb = await box(page, "prevAyahBtn");
  if (inMenu) {
    await page.click("#readBar .ayah-quick-btn"); await page.waitForTimeout(300);
    const tl = await page.evaluate(() => ["stepprevayah", "stepnextayah"].map((a) => { const e = document.querySelector(`#readBar [data-qm-act="${a}"]`); const r = e?.getBoundingClientRect(); return e && r.width > 0 ? { w: Math.round(r.width), h: Math.round(r.height) } : null; }));
    // UPDATED IN PLACE, 15 Nov 2026 (the Owner: "Add nav buttons"): on a phone in the Reading View ◂ ▸ STAY on the bar (36px+ wide, 40px tall) and are no longer tiles of the ⋮ menu (only ⏮ ⏭ are).
    check(`${tag} Reading View: ◂ ▸ are on the bar (36px+ x 40px, reachable) and are not tiles of the ⋮ menu`, !!nb && !!pb && nb.w >= 35.5 && pb.w >= 35.5 && nb.h >= 39.5 && nb.hit && pb.hit && tl.every((x) => x === null), JSON.stringify({ nb, pb, tl }));
    await page.click("#readBar .ayah-quick-btn"); await page.waitForTimeout(300);
  } else check(`${tag} Reading View: ◂ ▸ are on the bar, ≥ 36px, on screen and really under the finger`, !!nb && !!pb && !nb.hidden && !pb.hidden && nb.w >= 36 && pb.w >= 36 && nb.inView && pb.inView && nb.hit && pb.hit, JSON.stringify({ nb, pb }));
  const topKey = () => page.evaluate(() => { const items = [...document.querySelectorAll("#pageViewContainer .meaning-ayah")]; const root = document.getElementById("readScroll"); const t = root.getBoundingClientRect().top; return ([...items].reverse().find((e) => e.getBoundingClientRect().top <= t + 120) ?? items[0])?.dataset.meaningKey; });
  const k0 = await topKey();
  await stepReading("stepnextayah", "nextAyahBtn"); await page.waitForTimeout(1500);
  const k1 = await topKey();
  await stepReading("stepnextayah", "nextAyahBtn"); await page.waitForTimeout(1500);
  const k2 = await topKey();
  await stepReading("stepprevayah", "prevAyahBtn"); await page.waitForTimeout(1500);
  const k3 = await topKey();
  const n = (k) => Number(String(k).split(":")[1]);
  check(`${tag} Reading View: ▸ brings the next āyah to the top (twice), ◂ goes back one`, n(k1) === n(k0) + 1 && n(k2) === n(k0) + 2 && n(k3) === n(k0) + 1, JSON.stringify({ k0, k1, k2, k3 }));
  // ---- Mushaf
  await page.click("#readMeaningBtn"); await page.waitForTimeout(1300);
  for (let i = 0; i < 3 && !(await page.evaluate(() => document.getElementById("mushafToggle")?.checked)); i++) { await page.click("#readMeaningBtn"); await page.waitForTimeout(1300); }
  const isM = await page.evaluate(() => !!document.getElementById("mushafToggle")?.checked);
  check(`${tag} reached the Mushaf`, isM);
  if (isM) {
    await page.waitForSelector("#pageViewContainer [data-ayah-marker]", { timeout: 15000 }).catch(() => {});
    const mb2 = await box(page, "nextAyahBtn");
    check(`${tag} Mushaf: ◂ ▸ are on the bar and under the finger`, !!mb2 && !mb2.hidden && mb2.hit && mb2.inView, JSON.stringify(mb2));
    await page.evaluate(() => document.getElementById("readScroll")?.scrollTo(0, 0));
    await page.click("#nextAyahBtn"); await page.waitForTimeout(250);
    const hit = await page.evaluate(() => { const m = document.querySelector("#pageViewContainer .mushaf-step-hit"); if (!m) return null; const r = m.getBoundingClientRect(); return { key: m.dataset.ayahMarker, inView: r.bottom > 0 && r.top < innerHeight }; });
    check(`${tag} Mushaf: ▸ lights an āyah-end marker and brings it into view`, !!hit && hit.inView, JSON.stringify(hit));
    await page.waitForTimeout(1800);
    await page.click("#nextAyahBtn"); await page.waitForTimeout(250);
    const hit2 = await page.evaluate(() => document.querySelector("#pageViewContainer .mushaf-step-hit")?.dataset.ayahMarker ?? null);
    // 29 Dec 2026: slow taps (more than the 1.2 s a chain lasts) skipped an āyah and then stuck on one. Six more, one āyah each, over the page turn.
    const seen = [hit?.key, hit2];
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(1500); await page.click("#nextAyahBtn");
      await page.waitForFunction(() => !!document.querySelector("#pageViewContainer .mushaf-step-hit"), null, { timeout: 5000 }).catch(() => {});
      seen.push(await page.evaluate(() => document.querySelector("#pageViewContainer .mushaf-step-hit")?.dataset.ayahMarker ?? null));
    }
    check(`${tag} Mushaf: slow ▸ taps go on one āyah at a time, over the end of the page too`, seen.every((k, i) => i === 0 || n(k) === n(seen[i - 1]) + 1), seen.join(" "));
    check(`${tag} Mushaf: a second ▸ moves to a different marker`, !!hit2 && hit2 !== hit?.key, JSON.stringify({ hit, hit2 }));
  }
  check(`${tag} no sideways page scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await ctx.close();
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
