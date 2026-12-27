// PCF MSA J196 stage 2 -- the Āyah card's numbered squares counting attempts, in a real browser. Needs `node serve.js`.
import { chromium, newContext, openPage } from "./harness.mjs";

let pass = 0, fail = 0;
const check = (n, ok, d = "") => ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });

// memorise: tried, two attempts long ago. recite: an "again" a minute ago (so a second "again" must be refused).
const SEED = `
const __ago = (min) => new Date(Date.now() - min * 60000).toISOString();
DATA.records = [{
  _id: TENANT_ID + "__p1__surah_1", tenantId: TENANT_ID, personId: "p1",
  entries: { "ayah:1:1::memorise": { unitType: "ayah", subjectId: "quran", trackableId: "memorise", claimedStatus: "achieved", confirmState: "confirmed" } },
  attempts: {
    "ayah:1:1::memorise": [{ at: __ago(3000), how: "learning" }, { at: __ago(2000), how: "again" }],
    "ayah:1:1::recite": [{ at: __ago(1), how: "again" }],
  },
}];
`;
const writes = (page) => page.evaluate(() => (window.__stubWriteData ?? []).filter((w) => w.col === "records"));
const squares = (page) => page.evaluate(() => [...document.querySelectorAll("[data-approach-sq]")].map((s) => ({
  id: s.dataset.approachSq, hidden: s.hidden, count: s.querySelector(".ayah-approach-count")?.textContent ?? "", pressed: s.getAttribute("aria-pressed"),
})));
const click = (page, sel) => page.evaluate((s) => document.querySelector(s).click(), sel);

for (const [w, h] of [[360, 740], [1280, 800]]) {
  const ctx = await newContext(browser, { appLang: "en", viewport: { width: w, height: h }, extraSeedJs: SEED });
  await ctx.addInitScript(() => localStorage.setItem("mm_fatiha_bismillah_unnumbered", "0"));
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await page.evaluate(() => { const b = document.getElementById("tabReadBtn"); if (!b.getBoundingClientRect().width) document.getElementById("tabStudyBtn").click(); });
  await page.waitForTimeout(150);
  await click(page, "#tabReadBtn");
  await page.waitForSelector('#readView [data-ayah-num-badge="1:1"]', { timeout: 8000 });
  await click(page, '#readView [data-ayah-num-badge="1:1"]');
  await page.waitForSelector("[data-approach-sq]", { state: "attached", timeout: 8000 });
  await page.waitForFunction(() => document.querySelector('[data-approach-sq="memorise"] .ayah-approach-count'), null, { timeout: 8000 }).catch(() => {});

  let sq = await squares(page);
  const mem = sq.find((s) => s.id === "memorise"), rd = sq.find((s) => s.id === "recite");
  check(`${w}: the tried Approach shows with 2 above it`, mem && !mem.hidden && mem.count === "2", JSON.stringify(mem));
  check(`${w}: an Approach with attempts but no status counts as tried`, rd && !rd.hidden && rd.count === "1", JSON.stringify(rd));

  await click(page, '[data-ayah-sec-toggle="status"]');
  await click(page, '[data-approach-sq="memorise"]');
  const line = await page.evaluate(() => document.querySelector("[data-approach-sq-line]").textContent);
  check(`${w}: the picked square's line gives the count and the last date`, /Attempts: 2 · last \d/.test(line), line);
  const again = await page.evaluate(() => { const b = document.querySelector("[data-approach-again]"); const r = b.getBoundingClientRect(); return { hidden: b.hidden, h: r.height, text: b.textContent.trim() }; });
  check(`${w}: "+1 I did it again" shows, at least 40px tall`, !again.hidden && again.h >= 40 && /I did it again/.test(again.text), JSON.stringify(again));

  const before = (await writes(page)).length;
  await click(page, "[data-approach-again]");
  await page.waitForFunction(() => document.querySelector('[data-approach-sq="memorise"] .ayah-approach-count')?.textContent === "3", null, { timeout: 8000 }).catch(() => {});
  const added = (await writes(page)).slice(before);
  const key = "attempts.ayah:1:1::memorise";
  check(`${w}: one write, to the attempts list only, no status change`, added.length === 1 && key in added[0].data && !Object.keys(added[0].data).some((k) => k.startsWith("entries.")), JSON.stringify(added));
  check(`${w}: the attempt carries its date and act`, /^\d{4}-\d\d-\d\dT/.test(added[0]?.data?.[key]?.[0]?.at ?? "") && added[0]?.data?.[key]?.[0]?.how === "again", JSON.stringify(added[0]?.data?.[key]));
  sq = await squares(page);
  check(`${w}: the count is now 3 and the square stays picked`, sq.find((s) => s.id === "memorise")?.count === "3" && sq.find((s) => s.id === "memorise")?.pressed === "true", JSON.stringify(sq.find((s) => s.id === "memorise")));

  await click(page, '[data-approach-sq="recite"]');
  const before2 = (await writes(page)).length;
  await click(page, "[data-approach-again]");
  await page.waitForTimeout(800);
  check(`${w}: the same act within 10 minutes is not written`, (await writes(page)).length === before2, String((await writes(page)).length - before2));

  // a stage pressed is an attempt too: Take an Approach, then Learning
  await page.evaluate(() => { const s = document.querySelector("#ayahSheetApproachSelect"); s.value = "recite"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(500);
  await click(page, '[data-ayah-sec-toggle="record"]');
  const before3 = (await writes(page)).length;
  await click(page, '[data-ayah-sec="record"] [data-approach-stage-btn="learning"]');
  await page.waitForTimeout(1200);
  const stage = (await writes(page)).slice(before3).find((x) => x.data["entries.ayah:1:1::recite"]);
  check(`${w}: pressing Learning writes the claim and one attempt together`, !!stage && stage.data["attempts.ayah:1:1::recite"]?.[0]?.how === "learning", JSON.stringify(stage?.data));
  sq = await squares(page);
  check(`${w}: the count above reads 2 after the stage press`, sq.find((s) => s.id === "recite")?.count === "2", JSON.stringify(sq.find((s) => s.id === "recite")));

  const real = errors.filter((e) => !/ERR_(TUNNEL_CONNECTION_FAILED|CERT_AUTHORITY_INVALID|FAILED)/.test(e));
  check(`${w}: no page errors`, !real.length, real.join("; "));
  await ctx.close();
}
await browser.close();
console.log(`\n==== attempts browser (J196): ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
