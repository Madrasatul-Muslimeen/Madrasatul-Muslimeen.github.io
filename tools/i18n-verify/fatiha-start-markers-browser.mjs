// QR A5 (the Owner, 5 Dec 2026; the Architect OKed it 11 Dec 2026): Al-Fātiḥah's opening in the flowing Read view (Whole Surah, the
// phone view the Owner sent) and in the Single Ayah view.
//   1. NO "Juz 1 begins" and NO "Hizb 1 begins" box above Al-Fātiḥah's band (they only repeated what the first page says);
//      paired allow, ONE fact different (the sūrah): Whole Surah 78 still shows "Juz 30 begins" above 78:1;
//      and Al-Fātiḥah keeps its other markers ("Page 1 ends", "Ruku' 1 ends").
//   2. The "Before Al-Fātiḥah" band keeps its title and shows the Bismillah on the LEFT of Aʿūdhu billāh, with "Bismillah
//      unnumbered" ON and OFF (paired: the same check, one setting different); the Bismillah opens the ayah:1:1 card.
//   3. Layout: both band buttons >= 40px tall, side by side in one row inside the band, the band inside the flow; no sideways scroll.
// Widths 390, 800, 1280; en and bn. Run from the repository root with serve.js on :8080.
//
// Mutations (each makes named checks FAIL):
//   --mutate=nofilter   the Juz/Hizb filter keeps everything (the boxes come back)
//   --mutate=allsurahs  the filter forgets the sūrah (Juz 30 above 78:1 disappears too)
//   --mutate=nochip     the Bismillah chip shows only with "Bismillah unnumbered" ON (as before)
//   --mutate=notitle    the band loses its title
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "fs";
const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const SHOT = process.env.SHOT_DIR || "";
let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name}${detail ? `\n        ${detail}` : ""}`); }
}
const MUTATIONS = {
  nofilter: ["function withoutFatihaStartMarkers(surahNum, markers) {", "function withoutFatihaStartMarkers(surahNum, markers) { return markers;"],
  allsurahs: ["      if (surahNum !== 1) return markers;\n      return markers.filter((m) => !(m.ayahNum === 1 &&", "      return markers.filter((m) => !(m.ayahNum === 1 &&"],
  nochip: ["      items.push({ key: buildUnitKey.ayah(1, 1), opening: false", "      if (fatihaCountApplies(1, fatihaOn())) items.push({ key: buildUnitKey.ayah(1, 1), opening: false"],
  notitle: ['<span class="opening-band-title">${escapeHtml(t("Before Al-Fātiḥah"))}</span>', ""],
};
if (MUTATE && !MUTATIONS[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function start({ lang, width, countOn }) {
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height: width >= 768 ? 1000 : 844 } });
  await ctx.addInitScript((on) => { try { localStorage.setItem("mm_fatiha_bismillah_unnumbered", on ? "1" : "0"); } catch (e) {} }, countOn);
  await ctx.route("**/gtaf_bangla_timestamps.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await ctx.route("**/archive.org/**", (r) => r.abort());
  if (MUTATE) {
    const [a, b] = MUTATIONS[MUTATE];
    const body = fs.readFileSync("app/quranrevival.html", "utf8");
    const n = body.split(a).length - 1;
    if (n !== 1) throw new Error(`mutation anchor found ${n} times (want 1): ${a}`);
    await ctx.route("**/app/quranrevival.html*", (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: body.replace(a, b) }));
  }
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  return { ctx, page, errors };
}
const setSelect = (page, id, v) => page.evaluate(([i, val]) => { const s = document.getElementById(i); s.value = String(val); s.dispatchEvent(new Event("change", { bubbles: true })); }, [id, v]);
async function enterRead(page) {
  const reading = await page.evaluate(() => getComputedStyle(document.getElementById("readView")).display !== "none" && !document.getElementById("readView").hidden);
  if (reading) return;
  const reachable = await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); return !!b && b.getBoundingClientRect().width > 0; });
  if (!reachable) { await page.click("#tabStudyBtn"); await page.waitForTimeout(150); }
  await page.click("#tabReadBtn"); await page.waitForTimeout(500);
}
async function openWholeSurah(page, surah) {
  await enterRead(page);
  await setSelect(page, "surahSelect", surah); await page.waitForTimeout(1500);
  await setSelect(page, "unitTypeSelect", "surah");
  // the flow's markers come from the boundary tables, loaded on first use (I9): wait for the flow's first āyah, then for the markers' row to settle
  await page.waitForFunction(() => document.querySelector("#pageViewContainer .page-flow-ayah[data-ayah='1']"), null, { timeout: 20000 }).catch(() => {});
  await page.waitForFunction(() => document.querySelector("#pageViewContainer .unit-flow-marker"), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(600);
}
const flowFacts = (page) => page.evaluate(() => {
  const first = document.querySelector("#pageViewContainer .page-flow-ayah[data-ayah='1']");
  const r = (el) => { const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, right: b.right, bottom: b.bottom }; };
  const band = first?.querySelector("[data-opening-band]");
  return {
    firstBefore: first ? [...first.querySelectorAll(".unit-marker-row .unit-flow-marker")].map((m) => m.dataset.unitMarker) : null,
    allKeys: [...document.querySelectorAll("#pageViewContainer [data-unit-marker]")].map((m) => m.dataset.unitMarker),
    band: band ? r(band) : null,
    title: band?.querySelector(".opening-band-title")?.textContent.trim() ?? "",
    chips: band ? [...band.querySelectorAll("[data-opening-open]")].map((c) => ({ key: c.dataset.openingOpen, ...r(c), name: c.querySelector(".opening-chip-name")?.textContent.trim() })) : [],
    flow: first ? r(first) : null,
    sw: document.documentElement.scrollWidth, iw: window.innerWidth,
  };
});

for (const width of [390, 800, 1280]) {
  for (const lang of ["en", "bn"]) {
    for (const countOn of [true, false]) {
      const tag = `[${lang} ${width} unnumbered ${countOn ? "on" : "off"}]`;
      const { ctx, page, errors } = await start({ lang, width, countOn });
      await openWholeSurah(page, 1);
      const f = await flowFacts(page);
      check(`${tag} precondition: Al-Fātiḥah's flow drew its markers`, f.allKeys.length > 0, JSON.stringify(f.allKeys));
      check(`${tag} no "Juz 1 begins" box above Al-Fātiḥah`, !!f.firstBefore && !f.firstBefore.includes("juz:1"), JSON.stringify(f.firstBefore));
      check(`${tag} no "Hizb 1 begins" box above Al-Fātiḥah`, !!f.firstBefore && !f.firstBefore.includes("hizb:1"), JSON.stringify(f.firstBefore));
      check(`${tag} Al-Fātiḥah keeps its other markers (Page 1 ends, Ruku' 1 ends)`, f.allKeys.includes("page:madani:1") && f.allKeys.includes("ruku:1:1"), JSON.stringify(f.allKeys));
      const ta = f.chips.find((c) => c.key === "opening:taawwudh"), bi = f.chips.find((c) => c.key === "ayah:1:1");
      check(`${tag} the band keeps its title`, f.title.length > 3, JSON.stringify(f.title));
      check(`${tag} the band shows the Bismillah AND Aʿūdhu billāh`, f.chips.length === 2 && !!ta && !!bi, JSON.stringify(f.chips));
      check(`${tag} the Bismillah sits LEFT of Aʿūdhu billāh, on the same row`, !!ta && !!bi && bi.right <= ta.x + 1 && Math.abs(bi.y - ta.y) < 2, JSON.stringify(f.chips));
      check(`${tag} both band buttons are >= 40px tall`, f.chips.length === 2 && f.chips.every((c) => c.h >= 40), JSON.stringify(f.chips.map((c) => c.h)));
      check(`${tag} the buttons sit inside the band, the band inside the flow`, !!f.band && !!f.flow && f.chips.every((c) => c.x >= f.band.x - 0.5 && c.right <= f.band.right + 0.5) && f.band.x >= f.flow.x - 0.5 && f.band.right <= f.flow.right + 0.5, JSON.stringify({ band: f.band, flow: f.flow }));
      check(`${tag} no sideways scroll`, f.sw <= f.iw + 1, `${f.sw} > ${f.iw}`);
      if (SHOT) {
        const first = await page.$("#pageViewContainer .page-flow-ayah[data-ayah='1']");
        if (first) await first.screenshot({ path: `${SHOT}/a5-${lang}-${width}-${countOn ? "on" : "off"}.png` });
      }
      if (width === 390) {
        await page.evaluate(() => document.querySelector('#pageViewContainer [data-opening-open="ayah:1:1"]')?.click());
        await page.waitForFunction(() => document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), null, { timeout: 5000 }).catch(() => {});
        const key = await page.evaluate(() => document.getElementById("ayahActionSheetOverlay")?.classList.contains("open") ? document.querySelector("[data-ayah-sheet]")?.dataset.unitKey : "");
        check(`${tag} the band's Bismillah opens the ayah:1:1 card`, key === "ayah:1:1", String(key));
        await page.evaluate(() => document.querySelector("[data-ayah-sheet-back]")?.click());
        await page.waitForTimeout(400);
        // paired allow (the sūrah is the one fact different): a Juz that begins at another sūrah's first āyah keeps its box
        await openWholeSurah(page, 78);
        const g = await flowFacts(page);
        check(`${tag} paired allow: Whole Surah 78 still shows "Juz 30 begins" above 78:1`, !!g.firstBefore && g.firstBefore.includes("juz:30"), JSON.stringify(g.firstBefore));
      }
      const real = errors.filter((e) => !/Failed to load resource|ERR_(TUNNEL_CONNECTION_FAILED|CERT_AUTHORITY_INVALID|FAILED)/.test(e));
      check(`${tag} no page errors`, real.length === 0, real.join("; "));
      await ctx.close();
    }
  }
}
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
