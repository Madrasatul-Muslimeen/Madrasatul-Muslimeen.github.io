// PCF MSA J198 stage 1d -- Story, Reflect, Derive, Ruling, Share, Live, Numbers and Scholar tools on the ONE Approach Card (demo docs/demos/approach-card-demo.html).
// The fixture's Approach "memorise" answers as the family each block asks for. Run from the repository root with serve.js on :8080. --part=N/M.
//   --mutate=notopic   the chosen topic is dropped from the note title  -> "the choice becomes the note's title" fails
//   --mutate=nostudy   Study Next is not mounted                        -> "Study Next is on the card" fails
//   --mutate=notranslate  the note title keeps the English words after a switch -> "the choice becomes the note's title" fails
//   --mutate=nocount   the word count is not drawn                      -> "the word count" fails
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const SHOT = process.env.SHOT_DIR || "";
const TOOLS = "app/js/approach-tools.js", CARD = "app/js/approach-card.js", PG = "app/quranrevival.html";
const MUT = {
  notopic: [PG, "title: value ? `${info.label}: ${value}` : `${info.label}:`, approachId,", "title: `${info.label}:`, approachId,"],
  nostudy: [PG, "if (approachStudyNext.box) slot.appendChild", "if (false) slot.appendChild"],
  notranslate: [CARD, 'return s.topic ? t(set[1][Number(s.topic)]) : "";', 'return s.topic ? set[1][Number(s.topic)] : "";'],
  nocount: [CARD, "`<p data-ac-count>", "`<p hidden>"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const SEED = `
DATA.records.push({ _id: TENANT_ID + "__p1__surah_1", tenantId: TENANT_ID, personId: "p1", chunkKey: "surah_1", entries: {} });`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function open(fam, lang, width, pc) {
  const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width, height: width < 600 ? 844 : 900 }, extraSeedJs: SEED, pcBlocks: pc });
  const mutated = MUTATE ? MUT[MUTATE] : null;
  const serve = (path, type) => ctx.route(`**/${path}*`, async (r) => {
    let src = fs.readFileSync(path, "utf8");
    if (path === TOOLS) src = src.replace('approach_01: "recite",', `memorise: "${fam}", approach_01: "recite",`);
    if (mutated && mutated[0] === path) { const n = src.split(mutated[1]).length - 1; if (n !== 1) throw new Error(`mutation anchor found ${n} times: ${MUTATE}`); src = src.replace(mutated[1], mutated[2]); }
    await r.fulfill({ status: 200, contentType: type, body: src });
  });
  await serve(TOOLS, "application/javascript");
  if (mutated && mutated[0] !== TOOLS) await serve(mutated[0], mutated[0].endsWith(".html") ? "text/html" : "application/javascript");
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay, .mm-splash-overlay').forEach((e) => e.remove()));
  await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'), null, { timeout: 20000 });
  await page.waitForTimeout(500);
  await page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  await page.waitForTimeout(700); // the Owner, 1 Jan 2027: the tools are under Action
  await page.evaluate(() => document.querySelector('[data-approach-card] [data-ac-panel="action"][aria-expanded="false"]')?.click());
  await page.waitForTimeout(800);
  return { ctx, page, errors };
}
const measure = (page, card) => page.evaluate((card) => {
  const h = document.querySelector(card), c = h.querySelector(".ac"), rect = c.getBoundingClientRect();
  const tp = h.querySelector("[data-ac-toolpanel]");
  const vis = (e) => e.getBoundingClientRect().width > 0;
  return {
    sw: document.documentElement.scrollWidth, iw: innerWidth,
    over: [...tp.querySelectorAll("button, select, input, .ac-ar, .read-next")].filter((e) => vis(e) && e.getBoundingClientRect().right > rect.right + 1).length,
    small: [...tp.querySelectorAll("button, select, input")].filter((e) => !e.closest("[data-ac-listen-slot]") && vis(e) && e.getBoundingClientRect().height < 39).map((e) => (e.textContent || e.type || "").trim().slice(0, 20)),
    text: tp.textContent, topic: !!tp.querySelector("[data-ac-topic]"), study: [...tp.querySelectorAll("[data-ac-studynext] [data-read-next-tab]")].filter(vis).length,
    count: tp.querySelector("[data-ac-count]")?.textContent ?? "", words: tp.querySelectorAll(".ac-words button").length,
    noterow: tp.querySelectorAll("[data-ac-noterow] button").length, play: !!tp.querySelector('[data-ac-act="play"]'),
  };
}, card);
const press = async (page, card, sel) => { await page.evaluate((s) => document.querySelector(s)?.click(), `${card} ${sel}`); await page.waitForTimeout(350); };

const RUNS = [];
for (const lang of ["en", "bn"]) for (const width of [360, 390, 768, 1100, 1366, 1920]) RUNS.push([lang, width, false]);
for (const width of [1100, 1366, 1920]) RUNS.push([width === 1920 ? "bn" : "en", width, true]);
const [PART, PARTS] = ((process.argv.find((x) => x.startsWith("--part=")) || "--part=1/1").slice(7)).split("/").map(Number);
if (!(PART >= 1 && PART <= PARTS)) throw new Error("--part=N/M needs 1 <= N <= M");
const NEEDS = { topic: ["reflect", "derive", "share", "live"], study: ["ruling", "scholar"] };
for (const [lang, width, pc] of RUNS.filter((_, n) => n % PARTS === PART - 1)) {
  const card = pc ? '[data-pcb="wheel"] [data-approach-card]' : '[data-approach-card="over"]';
  for (const fam of ["story", "reflect", "derive", "ruling", "share", "live", "numbers", "scholar"]) {
    const tag = `[${pc ? "block 3 " : ""}${fam} ${lang} ${width}]`;
    const deep = lang === "en" && width === 390 && !pc;
    try {
      const { ctx, page, errors } = await open(fam, lang, width, pc);
      const m = await measure(page, card);
      check(`${tag} nothing past the card, no sideways scroll`, m.sw <= m.iw && m.over === 0, `${m.sw}>${m.iw} ${m.over}`);
      check(`${tag} every control is a finger tall`, m.small.length === 0, m.small.join("|"));
      check(`${tag} note tools`, m.noterow === 3, String(m.noterow));
      if (NEEDS.topic.includes(fam)) check(`${tag} a choice to note`, m.topic);
      if (NEEDS.study.includes(fam)) check(`${tag} Study Next is on the card`, m.study >= 2, String(m.study));
      if (fam === "story") check(`${tag} listen to the passage`, m.play);
      if (fam === "numbers") check(`${tag} the word count, with every word`, /\d|[০-৯]/.test(m.count) && m.words > 1, `${m.count} ${m.words}`);
      if (lang === "bn") check(`${tag} the new tools are in Bangla`, !/(My one action|Choose…|What does|My family|I am looking for|Tap a word|words in this|A ruling is taken)/.test(m.text), m.text.slice(0, 250));
      if (SHOT && (width === 390 || width === 1366)) await page.screenshot({ path: `${SHOT}/${pc ? "block3-" : ""}${fam}-${lang}-${width}.png` });
      if (deep && (fam === "reflect" || fam === "live")) {
        let want = fam === "live" ? "Give water" : "What should I change?";
        if (fam === "live") await page.fill(`${card} input[data-ac-topic]`, want);
        else {
          await page.selectOption(`${card} select[data-ac-topic]`, { label: want });
          // The language switches with the card open: the same choice stays selected, and the note title carries it in that language.
          await page.evaluate(() => { const x = document.getElementById("navAppLangSelect"); x.value = "bn"; x.dispatchEvent(new Event("change", { bubbles: true })); });
          await page.waitForTimeout(1500);
          want = "আমার কী বদলানো উচিত?";
          const sel = await page.evaluate((c) => { const e = document.querySelector(`${c} select[data-ac-topic]`); return e?.options[e.selectedIndex]?.textContent ?? ""; }, card);
          check(`${tag} the same choice stays selected after a language switch`, sel === want, sel);
        }
        await press(page, card, '[data-ac-act="notenew"]');
        await page.waitForTimeout(1500);
        const src = await page.evaluate(() => [...document.querySelectorAll("iframe")].map((f) => f.getAttribute("src") || "").find((x) => /new=1/.test(x)) ?? "");
        check(`${tag} the choice becomes the note's title`, decodeURIComponent(src.replace(/\+/g, " ")).includes(want), decodeURIComponent(src).slice(0, 250));
      }
      check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|archive\.org|createNotePlacement.*Note and Folder must exist/.test(e)).length === 0, errors.join(" | ").slice(0, 300));
      await ctx.close();
    } catch (e) { check(`${tag} ran`, false, String(e).slice(0, 300)); }
  }
}
await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
