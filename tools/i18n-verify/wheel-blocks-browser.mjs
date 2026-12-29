// The Mastery Wheel's two marked blocks (the Owner, 29 Dec 2026): pure ranges, then the real wheel with the demo's 47
// Approaches in four styles. Run from the repository root with `node serve.js` on :8080.
import { chromium, newContext, openPage } from "./harness.mjs";
import { wheelBlockRanges } from "../../app/js/wheel-blocks.js";
let pass = 0, fail = 0;
function check(name, ok, detail = "") {
  if (ok && typeof ok.then === "function") throw new Error(`check "${name}" was handed a promise`);
  if (ok) { pass++; console.log(`  PASS  ${name}`); } else { fail++; console.log(`  FAIL  ${name}${detail ? `\n        ${detail}` : ""}`); }
}
const SHOT = process.env.SHOTS || "";
const NAMES = ["Reading Tajweed","Reading Meaning","Word by Word","Hifz","Grammar","Arabic Writing","Listen Arabic","Listening Meaning","Ruqyah","Dua Memorising","Stories","Calligraphy","Numbers in the Quran","Journaling / Noting","Observation","Common Sense","Deriving Dua","Names of Allah","Miracles","Knowing Prophets","Blending Quran n Hadith","Tafakkur","Tadabbur","Tafaqquh","Dhikr","Fiqh to Ruling","Judgment","Authority","Gen1-SAHABA","Gen2-Tabee'in","Gen3-Tabe'i Tabe'in","Maliqi Madhab","Hanbali Madhab","Hanafi Madhab","Shafe'i Madhab","Gen4","Gen5","Gen6","Gen7","Gen8","Gen9","Gen10","MISC. Groups","Discussion","Living by It","Da'wah","Teaching"];
const rows = NAMES.map((n) => ({ name: { en: n } }));
const r = wheelBlockRanges(rows);
const pos = (x) => `${x.from + 1}-${x.to + 1}`;
check("Critical Reasoning is Approaches 15-28", pos(r.reasoning) === "15-28", pos(r.reasoning));
check("its lighter part is 17-21", `${r.reasoning.light[0] + 1}-${r.reasoning.light[1] + 1}` === "17-21", String(r.reasoning.light));
check("the scholars are 29-43", pos(r.scholars) === "29-43", pos(r.scholars));
const inserted = [...rows.slice(0, 4), { name: { en: "Memory game" } }, ...rows.slice(4)];
const r2 = wheelBlockRanges(inserted);
check("an Approach added earlier moves the blocks with it", pos(r2.reasoning) === "16-29" && pos(r2.scholars) === "30-44", `${pos(r2.reasoning)} ${pos(r2.scholars)}`);
// The Owner's live catalogue: Sahaba is 31 and the scholars end at 46 (50 Ways).
const live = [...rows.slice(0, 28), { name: { en: "Extra A" } }, { name: { en: "Extra B" } }, ...rows.slice(28, 42), { name: { en: "Extra Gen" } }, ...rows.slice(42)];
const r3 = wheelBlockRanges(live);
check("the live shape: scholars 31-46, Critical Reasoning still 15-28", pos(r3.scholars) === "31-46" && pos(r3.reasoning) === "15-28", `${pos(r3.scholars)} ${pos(r3.reasoning)}`);
check("without a Discussion Approach the scholars are still sixteen", pos(wheelBlockRanges(live.filter((x) => x.name.en !== "Discussion")).scholars) === "31-46");
check("a catalogue with no Ṣaḥābah Approach has no blocks", wheelBlockRanges(rows.filter((x) => !/SAHABA/.test(x.name.en))) === null);

const SEED = `
DATA.trackables = DATA.trackables.filter((t) => t.subjectId !== "quran");
${JSON.stringify(NAMES)}.forEach((n, i) => DATA.trackables.push({ _id: TENANT_ID + "__a" + (i + 1), tenantId: TENANT_ID, moduleId: "quranrevival", subjectId: "quran", order: i + 1, status: "active",
  group: 1, groupName: { en: "One", bn: "এক" }, name: { en: n, bn: n }, shortName: { en: n, bn: n }, guide: { what: {}, how: {}, measure: {} }, panels: ["text"] }));
`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
for (const lang of ["en", "bn"]) for (const [width, height] of [[320, 700], [390, 844], [1280, 900]]) {
  const tag = `${lang}/${width}`;
  const only = (process.argv.find((a) => a.startsWith("--only=")) || "").slice(7);
  if (only && tag !== only) continue;
  const ctx = await newContext(browser, { appLang: lang, banner: false, viewport: { width, height }, extraSeedJs: SEED });
  await ctx.route("**/archive.org/**", (x) => x.abort());
  const { page: P, errors } = await openPage(ctx, "/app/quranrevival.html");
  await P.waitForFunction(() => document.querySelectorAll("#wheelContainer .wheel-seg").length >= 47, null, { timeout: 20000 });
  await P.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay').forEach((e) => e.remove()));
  await P.waitForTimeout(500);
  const read = () => P.evaluate(() => {
    const svg = document.querySelector("#wheelContainer svg");
    const names = [...svg.querySelectorAll(".wheel-block-name")];
    const vb = svg.getBoundingClientRect();
    // a block name's text must be inside the wheel's own drawing and not wider than its arc
    const fits = names.every((t) => { const p = svg.querySelector(t.querySelector("textPath").getAttribute("href")); return t.getComputedTextLength() <= p.getTotalLength(); });
    return { bands: svg.querySelectorAll(".wheel-block-band").length, brackets: svg.querySelectorAll(".wheel-block-bracket").length,
      names: names.map((t) => t.textContent), fits, segs: svg.querySelectorAll(".wheel-seg").length,
      tinted: [...svg.querySelectorAll(".wheel-seg")].filter((s) => ["#1f5557", "#33737a", "#5c4a22"].includes(s.getAttribute("fill"))).length,
      light: [...svg.querySelectorAll(".wheel-seg")].filter((s) => s.getAttribute("fill") === "#33737a").length,
      numColours: new Set([...svg.querySelectorAll(".wheel-seg-num")].map((t) => t.style.fill).filter(Boolean)).size, w: vb.width };
  });
  check(`${tag}: the switch is there with four styles (in the Know Your Status panel)`, await P.evaluate(() => { const s = document.getElementById("wheelBlocksSwitch"); return !s.hidden && s.querySelectorAll("button").length === 4 && !!s.closest("#wbPanelStatus"); }));
  if (SHOT) await P.evaluate(() => { document.querySelector('[data-wheel-look="colour"]')?.click(); });
  // The slice numbers hang past the wheel's own drawing: all of them must still be on the screen (390px, 47 Approaches).
  const nums = await P.evaluate(() => { const b = [...document.querySelectorAll("#wheelContainer .wheel-seg-num")].map((t) => t.getBoundingClientRect()).filter((r) => r.width > 0);
    return { n: b.length, off: b.filter((r) => r.left < 0 || r.right > document.documentElement.clientWidth).length }; });
  check(`${tag}: every slice number is on the screen`, nums.n >= 5 && nums.off === 0, JSON.stringify(nums));
  const pick = async (style) => { await P.evaluate((s) => document.querySelector(`[data-wheel-blocks="${s}"]`).click(), style); await P.waitForTimeout(500); };
  for (const style of ["tint", "band", "bracket", "ring"]) {
    await pick(style);
    const s = await read();
    check(`${tag} ${style}: both block names, each inside its arc`, s.names.length === 2 && s.fits, JSON.stringify([s.names, s.fits]));
    check(`${tag} ${style}: all 47 slices stay`, s.segs === 47, String(s.segs));
    if (style === "tint" || style === "band") check(`${tag} ${style}: unstarted block slices take the soft colour (29 of them, 5 lighter)`, s.tinted === 29 && s.light === 5, JSON.stringify([s.tinted, s.light]));
    else check(`${tag} ${style}: slices keep their own colour`, s.tinted === 0, String(s.tinted));
    check(`${tag} ${style}: the block numbers ${style === "ring" ? "stay white" : "take the block colours"}`, style === "ring" ? s.numColours === 0 : s.numColours === 2, String(s.numColours));
    if (style === "bracket") check(`${tag} bracket: two bracket lines`, s.brackets === 2, String(s.brackets));
    if (SHOT && lang === "en" && width !== 320) await (await P.$("#wheelStageWrap")).screenshot({ path: `${SHOT}/wheel-${width}-${style}.png` });
  }
  await pick("band");
  await P.reload(); await P.waitForFunction(() => document.querySelectorAll("#wheelContainer .wheel-seg").length >= 47, null, { timeout: 20000 });
  await P.waitForTimeout(500);
  check(`${tag}: the style is remembered`, await P.evaluate(() => document.querySelector('[data-wheel-blocks="band"]').getAttribute("aria-pressed") === "true" && document.querySelectorAll("#wheelContainer .wheel-block-band").length >= 2));
  check(`${tag}: no page errors`, errors.filter((e) => !/net::|archive\.org|ERR_CERT/i.test(e)).length === 0, errors.slice(0, 2).join(" | "));
  await ctx.close();
}
await browser.close();
console.log(`\n==== Mastery Wheel blocks: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
