// The landing wheel sits evenly between the bar above it and the dock below (the Owner, 1 Jan 2027, a screenshot at 600px:
// "Fix the alignment of this view": the space above was large, and the marked blocks' name touched the dock). What is measured
// is what is DRAWN: slices, numbers, and the two blocks' bands, brackets and names. Run with `node serve.js` on :8080.
//   --mutate   takes the evening-out away: the "even" checks must fail
//   --measure  prints the gaps only
import { chromium, newContext, openPage } from "./harness.mjs";
let pass = 0, fail = 0;
const check = (n, ok, d = "") => (ok ? (pass++, console.log(`  PASS  ${n}`)) : (fail++, console.log(`  FAIL  ${n} ${d}`)));
const MUTATE = process.argv.includes("--mutate"), MEASURE = process.argv.includes("--measure");
const NAMES = ["Reading Tajweed", "Reading Meaning", "Word by Word", "Hifz", "Grammar", "Arabic Writing", "Listen Arabic", "Listening Meaning", "Ruqyah", "Dua Memorising", "Stories", "Calligraphy", "Numbers in the Quran", "Journaling", "Observation", "Common Sense", "Deriving Dua", "Names of Allah", "Miracles", "Knowing Prophets", "Blending Quran", "Tafakkur", "Tadabbur", "Tafaqquh", "Dhikr", "Fiqh to Ruling", "Judgment", "Authority", "Rasulullah S.", "Khalifaer Rasul", "Gen1-SAHABA", "Gen2-Tabee'n", "Gen3-Tabe'i T", "Maliqi Madhab", "Hanbali Madhab", "Hanafi Madhab", "Shafe'i Madhab", "Gen4", "Gen5", "Gen6", "Gen7", "Gen8", "Gen9", "Gen10", "Modern AI Gen", "MISC. Groups", "Discussion", "Living by it", "Da'wah", "Teaching"];
const SEED = `
DATA.trackables = DATA.trackables.filter((t) => t.subjectId !== "quran");
${JSON.stringify(NAMES)}.forEach((n, i) => DATA.trackables.push({ _id: TENANT_ID + "__a" + (i + 1), tenantId: TENANT_ID, moduleId: "quranrevival", subjectId: "quran", order: i + 1, status: "active",
  group: 1, groupName: { en: "One", bn: "এক" }, name: { en: n, bn: n }, shortName: { en: n, bn: n }, guide: { what: {}, how: {}, measure: {} }, panels: ["text"] }));
`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const gaps = (p) => p.evaluate(() => {
  const R = (e) => e.getBoundingClientRect(), wc = document.getElementById("wheelContainer"), sec = R(document.getElementById("wheelSection")), dock = R(document.getElementById("dock")).top;
  let top = 1e9, bottom = -1e9;
  for (const e of wc.querySelectorAll("svg text, svg .wheel-seg, svg .wheel-block-band, svg .wheel-block-bracket")) { const q = R(e); if (!q.width) continue; top = Math.min(top, q.top); bottom = Math.max(bottom, q.bottom); }
  const row = R(document.getElementById("wheelDrawerRow")), floor = row.height ? row.top : Math.min(dock, sec.bottom);
  return { above: Math.round(top - sec.top), below: Math.round(floor - bottom), rowGap: row.height ? Math.round(dock - row.bottom) : null, wheel: Math.round(R(wc.querySelector("svg")).width), overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});
const V = [[360, 740], [390, 844], [600, 866], [768, 1024], [820, 1180], [1024, 768], [1366, 768]], jobs = [];
for (const lang of ["en", "bn"]) for (const v of V) jobs.push([lang, v]);
async function worker() {
  for (let j; (j = jobs.shift());) {
    const [lang, [width, height]] = j, ctx = await newContext(b, { appLang: lang, banner: false, viewport: { width, height }, extraSeedJs: SEED });
    if (MUTATE) await ctx.route("**/app/quranrevival.html*", async (r) => {
      const res = await r.fetch(), was = await res.text(), now = was.replace("top: var(--wheel-even, 0px);", "");
      if (now === was) throw new Error("the mutation found nothing to change");
      await r.fulfill({ response: res, body: now });
    });
    const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
    await page.waitForFunction(() => document.querySelectorAll("#wheelContainer .wheel-seg").length >= 50, null, { timeout: 25000 });
    for (const style of ["tint", "band", "bracket", "ring"]) {
      await page.evaluate((s) => document.querySelector(`[data-wheel-blocks="${s}"]`).click(), style);
      await page.waitForTimeout(700);
      const g = await gaps(page), tag = `${lang}/${width} ${style}`;
      if (MEASURE) { console.log(tag, JSON.stringify(g)); if (process.env.SHOTS && style === "band") await page.screenshot({ path: `${process.env.SHOTS}/even-${lang}-${width}.png` }); continue; }
      check(`${tag}: even space above and below`, Math.abs(g.above - g.below) <= 8, JSON.stringify(g));
      check(`${tag}: nothing drawn touches the edge`, g.above >= 4 && g.below >= 4, JSON.stringify(g));
      check(`${tag}: no sideways scroll`, g.overflow <= 0, JSON.stringify(g));
    }
    if (!MEASURE && width >= 900) { // v18.25: the PC's fit is taken with the wheel where the layout puts it, so fitting again never shrinks it
      const w = () => page.evaluate(() => Math.round(document.querySelector("#wheelContainer svg").getBoundingClientRect().width)), w0 = await w();
      for (const h of [height - 120, height]) { await page.setViewportSize({ width, height: h }); await page.waitForTimeout(600); }
      const w1 = await w(); check(`${lang}/${width}: the wheel comes back to its size after the window changes`, Math.abs(w1 - w0) <= 2, `${w0} ${w1}`);
    }
    if (!MEASURE) check(`${lang}/${width}: no page errors`, errors.filter((e) => !/ERR_|Failed to load/.test(e)).length === 0, errors.join(" | ").slice(0, 200));
    await ctx.close();
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
await b.close();
if (!MEASURE) { console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0); }
