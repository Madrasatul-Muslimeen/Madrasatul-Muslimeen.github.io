// J196: "Related and Connected" on the Unit card (rukuʿ, page, sūrah, range: a list; juz, ḥizb: counts per sūrah). Real hadith index
// (tools/hadith-data-pull/output/ayah-hadith/), seeded Notes. Run from the repository root with `node serve.js` on :8080.
import { chromium, newContext, openPage } from "./harness.mjs";
let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name}${detail ? `\n        ${detail}` : ""}`); }
}
const SHOT = process.env.SHOTS || "";
const TS = "2026-01-01T00:00:00.000Z";
const common = `tenantId: "t1", ownerPersonId: "p1", ownerUid: "test-uid", status: "active", schemaVersion: 1, createdAt: "${TS}", updatedAt: "${TS}", createdBy: "test-uid"`;
const src = (id, noteId, key) => `{ _id: "t1__${id}", sourceLinkId: "${id}", noteId: "${noteId}", sourceKey: "${key}", sourceKind: "quran-unit", relationshipKind: "origin", approachId: null, provenanceKind: "study-note", ${common} }`;
// A Note on 36:5 (inside rukuʿ 36:1) that is also tied to 2:255 -- so 2:255 is "connected" to the rukuʿ; 36:7 is inside and must not be listed.
const SEED = `
DATA.notes = [{ _id: "t1__n-home", noteId: "n-home", title: "My reflection", bodyHtml: "<p>x</p>", visibility: "private", currentRevisionId: "r1", ${common} }];
DATA.noteSources = [${src("a1", "n-home", "ayah:36:5")}, ${src("a2", "n-home", "ayah:2:255")}, ${src("a3", "n-home", "ayah:36:7")}];
`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const lang of ["en", "bn"]) for (const [width, height] of [[320, 700], [390, 844], [1280, 900]]) {
  const tag = `${lang}/${width}`;
  const only = (process.argv.find((a) => a.startsWith("--only=")) || "").slice(7);
  if (only && tag !== only) continue;
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height }, extraSeedJs: SEED });
  const fetched = [];
  ctx.on("request", (r) => { if (/ayah-hadith\/\d+\.json/.test(r.url())) fetched.push(r.url()); });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  const { page: P, errors } = await openPage(ctx, "/app/quranrevival.html");
  await P.waitForTimeout(1200);
  const clear = () => P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  let before = null;
  const noteReads = () => P.evaluate(() => (window.__fsLog || []).filter((r) => r.col === "noteSources").length);
  const openRung = async (key) => {
    await clear();
    if (!(await P.evaluate(() => document.getElementById("tabReadBtn")?.getBoundingClientRect().width > 0))) { await P.click("#tabStudyBtn"); await P.waitForTimeout(150); }
    await P.click("#tabReadBtn"); await P.waitForTimeout(400);
    await P.evaluate(() => { const s = document.getElementById("surahSelect"); s.value = "36"; s.dispatchEvent(new Event("change", { bubbles: true })); });
    await P.waitForFunction(() => document.querySelector('#readView [data-word-occurrence^="quran-word-occurrence:v1:36:"]'), null, { timeout: 15000 });
    await P.evaluate(() => { const el = document.getElementById("ayahSelect"); el.value = "5"; el.dispatchEvent(new Event("change", { bubbles: true })); });
    await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="36:5"]'), null, { timeout: 8000 });
    await P.waitForTimeout(300); await clear();
    await P.evaluate(() => document.querySelector('[data-ayah-num-badge="36:5"]')?.click());
    await P.waitForFunction((k) => document.querySelector(`[data-unit-ladder-rung^='${k}']`), key, { timeout: 8000 });
    await P.waitForTimeout(1500); // the Āyah card's own loads finish first, so what follows is the Unit card's alone
    before = { fetched: fetched.length, notes: await noteReads() };
    await P.evaluate((k) => document.querySelector(`[data-unit-ladder-rung^='${k}']`).click(), key);
    await P.waitForFunction(() => document.querySelector("[data-unit-card] [data-ayah-sec='related']"), null, { timeout: 8000 }).catch(() => {});
    await P.waitForTimeout(400);
  };
  const settled = () => P.waitForFunction(() => { const b = document.querySelector("[data-unit-card-related-body]"); return b && !/Finding|খোঁজা/.test(b.textContent); }, null, { timeout: 20000 }).catch(() => {});
  await openRung("ruku:36:1");
  const secs = await P.evaluate(() => [...document.querySelectorAll("[data-unit-card] [data-ayah-sec]")].map((s) => s.dataset.ayahSec).join());
  check(`${tag}: Related sits after Inside, closed`, /inside,related/.test(secs) && await P.evaluate(() => document.querySelector("[data-unit-card] [data-ayah-sec='related'] [data-ayah-sec-body]").hidden), secs);
  check(`${tag}: I9: opening the card reads no Note link`, (await noteReads()) === before.notes, `${before.notes} -> ${await noteReads()}`);
  await P.click('[data-unit-card] [data-ayah-sec-toggle="related"]');
  await settled();
  const r = await P.evaluate(() => ({
    hadith: [...document.querySelectorAll("[data-unit-rel-hadith]")].map((b) => b.textContent.replace(/\s+/g, " ").trim()),
    jumps: [...document.querySelectorAll("[data-unit-rel-jump]")].map((b) => b.dataset.unitRelJump),
    jumpText: document.querySelector("[data-unit-rel-jump]")?.textContent.replace(/\s+/g, " ").trim() ?? "",
    credit: document.querySelector("[data-unit-rel-credit]")?.textContent ?? "",
    small: Math.min(...[...document.querySelectorAll("[data-unit-card-related-body] button")].map((b) => b.getBoundingClientRect().height), 999),
    side: (() => { const c = document.querySelector("[data-unit-card]"); return c.scrollWidth - c.clientWidth; })(),
  }));
  check(`${tag}: hadith quoting the rukuʿ are listed with their āyah`, r.hadith.length > 0 && r.hadith.length <= 12 && r.hadith.some((x) => /36[:]|৩৬[:]/.test(x)), JSON.stringify(r.hadith.slice(0, 3)));
  check(`${tag}: 2:255 is connected by the Note (and 36:7, inside the rukuʿ, is not listed)`, JSON.stringify(r.jumps) === '["2:255"]' && /My reflection/.test(r.jumpText), JSON.stringify([r.jumps, r.jumpText]));
  check(`${tag}: the source is credited`, /OpenITI/.test(r.credit), r.credit);
  check(`${tag}: each row is at least 40px and nothing runs sideways`, r.small >= 39.5 && r.side <= 1, JSON.stringify([r.small, r.side]));
  if (SHOT && (width === 390 || width === 1280)) await P.screenshot({ path: `${SHOT}/rel-${lang}-${width}.png` });

  // the way back (decision 86): jump to the connected āyah, then the pill brings the card back
  await P.click("[data-unit-rel-jump='2:255']");
  await P.waitForFunction(() => document.querySelector('[data-ayah-num-badge="2:255"]'), null, { timeout: 15000 }).catch(() => {});
  await P.waitForTimeout(600); await clear();
  const pill = await P.evaluate(() => [...document.querySelectorAll("button,a")].filter((b) => b.offsetParent !== null && /Back to the card|কার্ডে ফিরুন/.test(b.textContent)).length);
  check(`${tag}: after the jump a "Back to the card" button shows`, pill >= 1, String(pill));
  await P.evaluate(() => [...document.querySelectorAll("button,a")].find((b) => b.offsetParent !== null && /Back to the card|কার্ডে ফিরুন/.test(b.textContent)).click());
  await P.waitForFunction(() => document.querySelector("[data-unit-card][data-unit-key='ruku:36:1']"), null, { timeout: 8000 }).catch(() => {});
  check(`${tag}: it reopens the rukuʿ card`, await P.evaluate(() => !!document.querySelector("[data-unit-card][data-unit-key='ruku:36:1']")));

  // juz: counts per sūrah, open the sūrah
  await P.evaluate(() => document.querySelector("[data-unit-card-close]")?.click());
  await openRung("juz:");
  check(`${tag}: I9: opening the Juz card fetches no further hadith index`, fetched.length === before.fetched, fetched.slice(before.fetched).join(" "));
  await P.evaluate(() => { const b = document.querySelector('[data-unit-card] [data-ayah-sec-toggle="related"]'); if (b && b.getAttribute("aria-expanded") !== "true") b.click(); });
  await settled();
  check(`${tag}: …and opening the section does fetch them (the check above can fail)`, fetched.length > before.fetched, String(fetched.length));
  const j = await P.evaluate(() => ({ surahs: [...document.querySelectorAll("[data-unit-rel-surah]")].map((b) => b.textContent.replace(/\s+/g, " ").trim()), list: document.querySelectorAll("[data-unit-rel-hadith]").length }));
  check(`${tag}: a Juz card gives counts per sūrah, not a hadith list`, j.surahs.length >= 2 && j.list === 0 && j.surahs.every((x) => /hadith|হাদিস|connected|সংযুক্ত/.test(x)), JSON.stringify(j.surahs.slice(0, 3)));
  if (await P.$("[data-unit-rel-surah='36']")) {
    await P.click("[data-unit-rel-surah='36']");
    await P.waitForFunction(() => document.querySelector("[data-unit-card][data-unit-key='surah:36']"), null, { timeout: 8000 }).catch(() => {});
    check(`${tag}: "Open the sūrah" opens the sūrah card`, await P.evaluate(() => !!document.querySelector("[data-unit-card][data-unit-key='surah:36']")));
  } else check(`${tag}: the Juz lists sūrah 36`, false, JSON.stringify(j.surahs));

  // the Hadith library: ← Back reopens the card
  await P.evaluate(() => document.querySelector("[data-unit-card-close]")?.click());
  await openRung("ruku:36:1");
  await P.click('[data-unit-card] [data-ayah-sec-toggle="related"]');
  await settled();
  await P.click("[data-unit-rel-hadith='0']");
  await P.waitForURL(/hadith-collections\.html/, { timeout: 15000 });
  check(`${tag}: a hadith opens in the library, with a way back`, /back=1/.test(P.url()) && !/backTo=ayah/.test(P.url()), P.url());
  await P.goBack({ waitUntil: "load" });
  await P.waitForFunction(() => document.querySelector("[data-unit-card][data-unit-key='ruku:36:1']"), null, { timeout: 25000 }).catch(() => {});
  check(`${tag}: Back reopens the rukuʿ card`, await P.evaluate(() => !!document.querySelector("[data-unit-card][data-unit-key='ruku:36:1']")), P.url());
  check(`${tag}: no page errors`, errors.filter((e) => !/net::|archive\.org|ERR_CERT/i.test(e)).length === 0, errors.slice(0, 2).join(" | "));
  await ctx.close();
}
await browser.close();
console.log(`\n==== Unit card Related and Connected (J196): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
