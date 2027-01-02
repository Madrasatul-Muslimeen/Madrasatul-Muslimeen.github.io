// PCF MSA J198 stage 1a -- the ONE Approach Card (app/js/approach-card.js), demo docs/demos/approach-card-demo.html.
// It replaces the Approach Walk sheet and the "Track this unit" card, so this suite takes over the checks of the retired
// approach-walk(-choice)-browser, approach-wbw-page, walk-go-buttons and walk-unit-pickers suites (the screens they stepped
// through no longer exist; every ability they checked is checked here on the one card).
// It also takes over track-tab-top's one live check (the pane's intro sentence gives way to the card) and walk-unit-pickers' late-Juz-list and focus checks.
// Widths 360, 390, 768, 1100, 1366, 1920; English and Bangla; the fixture's Approach "memorise" answers as the Hifz family.
// Run from the repository root with serve.js on :8080.
//   --mutate=noslice    a wheel slice opens nothing                      -> "a slice opens the card" fails
//   --mutate=nogo       no Ayah Card / Read / Mushaf buttons             -> the go checks fail
//   --mutate=noback     no "Back to the Approach Card" pill              -> the way-back checks fail
//   --mutate=norecord   the stage buttons write nothing                  -> "Learning is saved" fails
//   --mutate=nodiff     the difficulty buttons write nothing             -> "difficulty is saved" fails
//   --mutate=norevise   the "Revise again" pull-down writes nothing        -> the revise checks fail
//   --mutate=nonum      the picker numbers stay in English digits in Bangla -> "the picker numbers are in Bangla digits" fails
//   --mutate=recopen    "Record Your Progress" starts open               -> "record and difficulty are closed" fails
//   --mutate=nolabel    no "Choose a Unit"                               -> the unit row check fails
//   --mutate=nomount    the pane's Track tab draws no card               -> the pane checks fail
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const SHOT = process.env.SHOT_DIR || "";
const PG = "app/quranrevival.html", TOOLS = "app/js/approach-tools.js", CARD = "app/js/approach-card.js";
const MUT = {
  noslice: [PG, '        openApproachCard(key, t("Back to the Approach wheel"), openApproachWheel);\n', "\n"],
  nogo: [PG, 'const ay = ayahOf(info);\n          if (ay) tools.push(', 'const ay = ayahOf(info);\n          if (false) tools.push('],
  noback: [PG, '      setAppReturn(t("Back to the Approach Card"), "", backToCard);\n', "\n"],
  norecord: [CARD, "const ok = await host.claim(info(), s.id, d.acStage).catch(() => false);", "const ok = true;"],
  nodiff: [CARD, "const ok = await host.setDifficulty(i, s.id, now === d.acDiff ? null : d.acDiff).catch(() => false);", "const ok = true;"],
  norevise: [CARD, "const ok = await host.setRevise(i, s.id, v ? dayAfter(new Date(), REVISE_STEPS[v]) : null).catch(() => false);", "const ok = true;"],
  nonum: [CARD, "escapeHtml(`${num(x.no)}. ${x.name}`)", "escapeHtml(`${x.no}. ${x.name}`)"],
  recopen: [CARD, 'fold("record", s.rec || !!s.saved,', 'fold("record", true,'],
  nolabel: [CARD, '`<span>${escapeHtml(t("Choose a Unit"))}</span><button', "`<button"],
  nomount: [PG, "      approachCardPane.open(id, { mount: el, flow: true, unit: paneApproachInfo(u) });\n", "\n"],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const SEED = `
DATA.records.push(
  { _id: TENANT_ID + "__p1__surah_1", tenantId: TENANT_ID, personId: "p1", chunkKey: "surah_1", entries: {} },
  { _id: TENANT_ID + "__p2__surah_1", tenantId: TENANT_ID, personId: "p2", chunkKey: "surah_1", entries: {} }
);`;
const AR_BN = /[A-Za-z]{3,}/;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function open(lang, width) {
  const ctx = await newContext(browser, { pcBlocks: false, /* a wide touch screen: the right-hand column; the card in block 3 is in pc-blocks-browser.mjs */ banner: false, appLang: lang, viewport: { width, height: width < 600 ? 844 : 900 }, extraSeedJs: SEED });
  await ctx.route("**/archive.org/**", (r) => r.abort());
  const mutated = MUTATE ? MUT[MUTATE] : null;
  const serve = (path, type) => ctx.route(`**/${path}*`, async (r) => {
    let src = fs.readFileSync(path, "utf8");
    if (path === TOOLS) src = src.replace('approach_01: "recite",', 'memorise: "hifz", approach_01: "recite",');
    if (mutated && mutated[0] === path) { const n = src.split(mutated[1]).length - 1; if (n !== 1) throw new Error(`mutation anchor found ${n} times: ${MUTATE}`); src = src.replace(mutated[1], mutated[2]); }
    await r.fulfill({ status: 200, contentType: type, body: src });
  });
  await serve(TOOLS, "application/javascript");
  if (mutated && mutated[0] !== TOOLS) await serve(mutated[0], mutated[0].endsWith(".html") ? "text/html; charset=utf-8" : "application/javascript");
  const { page, errors } = await openPage(ctx, "/app/quranrevival.html");
  await page.evaluate(() => document.querySelectorAll('[id*="splash"], .app-splash-overlay, .mm-splash-overlay').forEach((e) => e.remove()));
  await page.waitForFunction(() => document.querySelector('#wheelContainer .wheel-seg[data-key="memorise"]'), null, { timeout: 20000 });
  await page.waitForTimeout(500);
  return { ctx, page, errors };
}
const slice = (page) => page.$eval('#wheelContainer .wheel-seg[data-key="memorise"]', (e) => e.dispatchEvent(new MouseEvent("click", { bubbles: true })));
const card = '[data-approach-card="over"]';
// The Owner's order (1 Jan 2027): Status, Attempts and Action open below their buttons; record and difficulty are closed sections.
const openPanel = async (page, k) => { if (!(await page.evaluate((k) => document.querySelector(`[data-approach-card="over"] [data-ac-panel="${k}"]`)?.getAttribute("aria-expanded") === "true", k))) await press(page, `[data-ac-panel="${k}"]`); };
const openFold = async (page, k) => { await page.evaluate((k) => { const d = document.querySelector(`[data-approach-card="over"] [data-ac-fold="${k}"]`); if (d && !d.open) d.querySelector("summary").click(); }, k); await page.waitForTimeout(350); };
const press = async (page, sel) => { await page.evaluate((s) => document.querySelector(s)?.click(), `${card} ${sel}`); await page.waitForTimeout(350); };
const state = (page) => page.evaluate((card) => {
  const h = document.querySelector(card), c = h?.querySelector(".ac");
  const rect = c?.getBoundingClientRect();
  const q = (s) => h?.querySelector(s);
  const all = [...(c?.querySelectorAll("button, select, .ac-q, .ac-panel, .ac-steps label") ?? [])];
  return {
    open: !!c && h.style.display !== "none" && rect.height > 0,
    w: rect ? Math.round(rect.width) : 0, h: rect ? Math.round(rect.height) : 0, x: rect ? Math.round(rect.left) : 0, iw: innerWidth, ih: innerHeight,
    sw: document.documentElement.scrollWidth,
    over: all.filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > rect.right + 1).map((e) => e.textContent.trim().slice(0, 30)),
    small: [...(c?.querySelectorAll("button, select") ?? [])].filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height < 39).map((e) => e.textContent.trim().slice(0, 20)),
    text: c?.textContent ?? "", chosen: q("[data-ac-select]")?.value, question: q(".ac-q")?.textContent ?? "", steps: h?.querySelectorAll("[data-ac-tick]").length ?? 0,
    glance: [...(h?.querySelectorAll(".ac-glance button") ?? [])].map((b) => b.textContent.replace(/\s+/g, " ").trim()),
    stages: [...(h?.querySelectorAll("[data-ac-stage]") ?? [])].map((b) => b.dataset.acStage), squares: h?.querySelectorAll(".ac-sq button").length ?? 0,
    saved: q("[data-ac-saved]")?.textContent ?? "", go: [...(h?.querySelectorAll('[data-ac-act^="go:"]') ?? [])].map((b) => b.dataset.acAct).join(","),
    choose: !!q("[data-ac-choose]"), units: !!q("[data-ac-units]"), unitText: q(".ac-sec [data-ac-unit]")?.textContent ?? "",
    ar: q(".ac-ar")?.textContent ?? "", covered: !!q(".ac-ar.ac-covered"),
  };
}, card);
const writes = (page) => page.evaluate(() => (window.__stubWriteData || []).filter((w) => w.col === "records"));
const back = async (page) => { await page.evaluate(() => document.querySelector("#ayahCardBackPill [data-ayah-card-back]")?.click()); await page.waitForTimeout(900); };

// --part=2/4 runs every 4th block from the 2nd, so copies run side by side finish in about a minute. Without it, everything runs.
const [PART, PARTS] = ((process.argv.find((x) => x.startsWith("--part=")) || "--part=1/1").slice(7)).split("/").map(Number);
if (!(PART >= 1 && PART <= PARTS)) throw new Error("--part=N/M needs 1 <= N <= M");
let blockNo = 0;
const mine = () => blockNo++ % PARTS === PART - 1;
for (const lang of ["en", "bn"]) {
  for (const width of [360, 390, 768, 1100, 1366, 1920]) {
    if (!mine()) continue;
    const tag = `[${lang} ${width}]`;
    try {
      const { ctx, page, errors } = await open(lang, width);
      await slice(page); await page.waitForTimeout(700);
      let s = await state(page);
      await openPanel(page, "status"); s = await state(page);
      check(`${tag} a slice opens the card on that Approach`, s.open && s.chosen === "memorise", JSON.stringify({ open: s.open, chosen: s.chosen }));
      if (!s.open) { await ctx.close(); continue; }
      check(`${tag} full screen on a phone and tablet; a right-hand column on a computer`, width < 1100 ? s.w === Math.min(width, 780) && s.h === s.ih : s.w === 500 && s.x + s.w === s.iw && s.h === s.ih, JSON.stringify({ w: s.w, h: s.h, x: s.x }));
      check(`${tag} nothing runs off the card, and no sideways scroll`, s.over.length === 0 && s.sw <= s.iw + 1, JSON.stringify(s.over));
      check(`${tag} every button and pull-down is finger-sized`, s.small.length === 0, JSON.stringify(s.small));
      check(`${tag} question, three steps, three at-a-glance tiles, record stages, every Approach as a square`, s.question.length > 10 && s.steps === 3 && s.glance.length === 3 && s.stages.includes("learning") && s.stages.includes("not_applicable") && s.stages.includes("not_started") && s.squares === 10, JSON.stringify({ q: s.question, steps: s.steps, glance: s.glance, stages: s.stages, squares: s.squares }));
      const paint = (sel) => page.evaluate((q) => { const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).map((x) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        return [...document.querySelectorAll(q)].map((e) => { const s = getComputedStyle(e), a = lum(s.color), b = lum(s.backgroundColor); return { id: e.dataset.acStage ?? e.dataset.acDiff, bg: s.backgroundColor, img: s.backgroundImage, contrast: Math.round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) * 10) / 10 }; }); }, `${card} ${sel}`);
      const st = await paint("[data-ac-stage]"), main = st.filter((x) => ["learning", "practising", "achieved", "mastered"].includes(x.id));
      check(`${tag} every stage once, each in its own colour as in the demo, and readable`, new Set(st.map((x) => x.id)).size === st.length && new Set(main.map((x) => x.bg)).size === main.length && main.length >= 3 && main.every((x) => x.img === "none" && x.contrast >= 4.5), JSON.stringify(st));
      const picks = await page.$$eval(`${card} [data-ac-select] option`, (o) => o.map((x) => x.textContent.replace("🔒", "").split(".")[0].trim()));
      check(`${tag} the picker numbers are in ${lang === "bn" ? "Bangla" : "English"} digits`, picks.length === 10 && picks.every((n) => (lang === "bn" ? /^[০-৯]+$/ : /^[0-9]+$/).test(n)), JSON.stringify(picks));
      const L = await page.evaluate((card) => {
        const h = document.querySelector(card), q = (x) => h.querySelector(x), r = (x) => q(x).getBoundingClientRect();
        const body = q(".ac-body"), sec = q(".ac-sec"), label = sec.querySelector(":scope > h3"), kids = [...body.children];
        const at = (sel) => kids.findIndex((k) => k.matches(sel) || k.querySelector(sel));
        return { section: q(".ac-secname")?.textContent.trim() ?? "", above: r(".ac-secname").bottom <= r("[data-ac-select]").top + 1,
          label: label?.textContent ?? "", left: label ? Math.round(label.getBoundingClientRect().left - sec.getBoundingClientRect().left) : -1,
          sameRow: !!label && Math.abs((label.getBoundingClientRect().top + label.getBoundingClientRect().height / 2) - (r(".ac-sec [data-ac-unit]").top + r(".ac-sec [data-ac-unit]").height / 2)) < 4,
          order: [at('[data-ac-fold="about"]'), at(".ac-unitrow"), at(".ac-glance"), at('[data-ac-fold="record"]'), at('[data-ac-fold="difficulty"]')],
          open: [q('[data-ac-fold="about"]').open, q('[data-ac-fold="record"]').open, q('[data-ac-fold="difficulty"]').open],
          who: !!q("[data-ac-who] [data-claim-for]"), foot: [...h.querySelectorAll(".ac-foot button")].map((b) => b.dataset.acAct).join(","), bars: h.querySelectorAll("[data-ac-bar]").length };
      }, card);
      check(`${tag} the section line is above the Approach picker`, L.section.length > 1 && L.above, JSON.stringify(L));
      check(`${tag} "Choose a Unit" is on the left of the unit's own row`, L.label === (lang === "bn" ? "একটি একক বাছুন" : "Choose a Unit") && L.left === 0 && L.sameRow, JSON.stringify(L));
      check(`${tag} the order: About, unit (with the person), Status/Attempts/Action, record, difficulty`, L.order.every((v, k) => v >= 0 && (!k || v > L.order[k - 1])) && L.who, JSON.stringify(L));
      // The Owner, 3 Jan 2027: the person stands in the "Choose a Unit" bar, at its right end.
      const P = await page.evaluate((c) => { const row = document.querySelector(`${c} .ac-unitrow`), w = row?.querySelector("[data-ac-who]"), r = row?.getBoundingClientRect(), b = w?.getBoundingClientRect(); return { inside: !!w, fromRight: b && r ? Math.round(r.right - b.right) : -1, title: row?.querySelector("h3")?.textContent ?? "" }; }, card);
      check(`${tag} the person stands at the right end of the "Choose a Unit" bar`, P.inside && P.fromRight >= 0 && P.fromRight <= 16 && P.title.length > 0, JSON.stringify(P));
      check(`${tag} About, record and difficulty are closed (the Owner, 2 Jan 2027), and only Next is at the foot`, !L.open[0] && !L.open[1] && !L.open[2] && L.foot === "nx", JSON.stringify(L));
      check(`${tag} Status draws a bar for each of the 114 Surahs`, L.bars === 114, String(L.bars));
      await openFold(page, "about");
      await page.locator(`${card} [data-ac-tick="0"]`).click();
      await openFold(page, "difficulty");
      check(`${tag} a section stays open, and a tick stays, when the card redraws`, await page.locator(`${card} [data-ac-tick="0"]`).isChecked() && await page.evaluate((c) => document.querySelector(`${c} [data-ac-fold="difficulty"]`).open, card));
      await openFold(page, "record");
      const df = await paint("[data-ac-diff]");
      check(`${tag} each difficulty in its own colour, and readable`, df.length === 8 && new Set(df.map((x) => x.bg)).size === 8 && df.every((x) => x.img === "none" && x.contrast >= 4.5), JSON.stringify(df));
      if (lang === "bn") check(`${tag} the card's own words are Bangla`, !AR_BN.test(s.question + s.glance.join(" ")), s.question + s.glance.join(" "));
      if (SHOT) await page.screenshot({ path: `${SHOT}/ac-${lang}-${width}.png` });
      await ctx.close();
      check(`${tag} no page errors`, errors.length === 0, errors.slice(0, 3).join(" | "));
    } catch (err) { check(`${tag} the run went to the end`, false, String(err.message).split("\n")[0]); }
  }
}

// ---- what it does ----
for (const [lang, width] of [["en", 390], ["bn", 390], ["en", 1366]]) {
  if (!mine()) continue;
  const tag = `[${lang} ${width} use]`;
  try {
    const { ctx, page, errors } = await open(lang, width);
    await slice(page); await page.waitForTimeout(700);
    let s;
    await openPanel(page, "action"); s = await state(page);
    check(`${tag} Action shows the Hifz tools`, s.ar.length > 0, "");
    await press(page, '[data-ac-act="uncover"]'); s = await state(page);
    check(`${tag} "Cover the text" covers it`, s.covered);
    await press(page, '[data-ac-act="uncover"]');

    // status / attempts / difficulty
    await press(page, '[data-ac-panel="status"]');
    await press(page, '[data-ac-sub="guide"]'); s = await state(page);
    check(`${tag} Status opens the Approach's guide, breakdown and coverage`, (await page.evaluate(() => !!document.querySelector('[data-ac-open="status"] .way-guide'))) , "");
    await press(page, '[data-ac-sub="coverage"]');
    check(`${tag} coverage draws a chip per āyah`, (await page.evaluate(() => document.querySelectorAll('[data-ac-open="status"] .coverage-chip').length)) >= 7);
    await press(page, '[data-ac-sub="breakdown"]');
    check(`${tag} breakdown is drawn`, (await page.evaluate(() => !!document.querySelector('[data-ac-open="status"] .way-breakdown'))));

    // record a stage
    await openFold(page, "record");
    const n0 = (await writes(page)).length;
    await press(page, '[data-ac-stage="learning"]'); await page.waitForTimeout(700); s = await state(page);
    const w1 = await writes(page);
    check(`${tag} Learning is saved to records for this āyah and Approach`, w1.length > n0 && JSON.stringify(w1).includes("memorise"), `${n0} -> ${w1.length}`);
    check(`${tag} the card says it saved, and offers what next`, s.saved.length > 3, s.saved);
    check(`${tag} the glance shows Learning and 1 attempt`, /1|১/.test(s.glance[1] ?? "") && s.glance[0].length > 3, JSON.stringify(s.glance));

    // difficulty
    await openFold(page, "difficulty");
    const d0 = (await writes(page)).length;
    await press(page, '[data-ac-diff="hard"]'); await page.waitForTimeout(700); s = await state(page);
    const d1 = await writes(page);
    check(`${tag} difficulty is saved per Approach, as the level's permanent id`, d1.length > d0 && /difficulty\.[^"]*::memorise/.test(JSON.stringify(d1.slice(d0))) && /"level":"hard"/.test(JSON.stringify(d1.slice(d0))), JSON.stringify(d1.slice(d0)).slice(0, 300));
    // The stub keeps no write, so what is shown pressed is proved by the card's own in-memory patch.
    check(`${tag} the chosen difficulty is shown pressed`, await page.evaluate((c) => document.querySelector(`${c} [data-ac-diff="hard"]`)?.getAttribute("aria-pressed") === "true", card));

    await openPanel(page, "action");
    // Revise again (the Hifz card's date; kept with the claim, never a reminder)
    const pick = async (v) => { await page.selectOption(`${card} [data-ac-revise]`, v); await page.waitForTimeout(700); };
    const revise = () => page.evaluate((card) => ({ line: document.querySelector(`${card} [data-ac-revise] option[value="keep"]:checked`)?.textContent ?? "", sel: document.querySelector(`${card} [data-ac-revise]`)?.value ?? "none", text: document.querySelector(`${card} [data-ac-reviserow]`)?.textContent ?? "" }), card);
    check(`${tag} the Hifz tool offers "Revise again", with no date yet`, (await revise()).sel === "" && !(await revise()).line, JSON.stringify(await revise()));
    const want = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 7); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
    const r0 = (await writes(page)).length;
    await pick("w1");
    const rw = JSON.stringify((await writes(page)).slice(r0));
    check(`${tag} "In a week" is saved per Approach as that day's date`, /revise\.[^"]*::memorise/.test(rw) && rw.includes(`"on":"${want}"`) && !/claimedStatus/.test(rw), rw.slice(0, 300));
    let rv = await revise();
    check(`${tag} the card shows the date it was set for`, rv.line.length > 6 && rv.sel === "keep", JSON.stringify(rv));
    check(`${tag} "Revise again" words are all translated`, lang !== "bn" || !AR_BN.test(rv.text), rv.text);
    await pick("");
    rv = await revise();
    check(`${tag} "No date" takes it off`, rv.sel === "" && !rv.line, JSON.stringify(rv));
    await pick("d1");
    await press(page, '[data-ac-act="change"]');
    const s0 = (await writes(page)).length;
    await press(page, '[data-ac-stage="mastered"]'); await page.waitForTimeout(700);
    // The stub never keeps a write, so "kept" is proved from the write itself: a new stage is a dot-path update that never names `revise`.
    const sw = JSON.stringify((await writes(page)).slice(s0));
    check(`${tag} a new stage leaves the date alone`, /entries\./.test(sw) && !sw.includes("revise"), sw.slice(0, 300));

    // +1
    await openPanel(page, "attempts");
    await press(page, '[data-ac-act="again"]'); await page.waitForTimeout(700); s = await state(page);
    check(`${tag} "+1 I did it again" counts a second attempt`, /2|২/.test(s.glance[1]), s.glance[1]);

    // next / previous / the list
    await press(page, '[data-ac-act="change"]');
    await press(page, '[data-ac-act="next"]'); const n1 = (await state(page)).chosen;
    await press(page, '[data-ac-act="prev"]'); const p1 = (await state(page)).chosen;
    check(`${tag} › and ‹ move to the next Approach and back`, n1 !== "memorise" && p1 === "memorise", `${n1} ${p1}`);
    await openPanel(page, "status");
    await press(page, '[data-ac-act="full"]');
    check(`${tag} "Show names and details" lists every Approach`, (await page.evaluate(() => document.querySelectorAll('[data-approach-card="over"] .ac-all button').length)) === 10);

    // the wheel
    await press(page, '.ac-top [data-ac-act="wheel"]');
    check(`${tag} Wheel opens a wheel of every Approach`, (await page.evaluate(() => document.querySelectorAll(".ac-wheel[open] path").length)) === 10);
    await page.evaluate(() => document.querySelector('.ac-wheel[open] path[data-ac-go="read_daily"], .ac-wheel[open] path:nth-of-type(5)')?.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await page.waitForTimeout(400); s = await state(page);
    check(`${tag} a slice of that wheel opens its Approach on the card`, s.chosen !== "memorise" && !(await page.evaluate(() => !!document.querySelector(".ac-wheel[open]"))), s.chosen);
    await press(page, '[data-ac-act="prev"]');
    await page.evaluate(() => { const sel = document.querySelector('[data-approach-card="over"] [data-ac-select]'); sel.value = "memorise"; sel.dispatchEvent(new Event("change", { bubbles: true })); });
    await page.waitForTimeout(300);

    // the unit pull-downs
    await press(page, '[data-ac-act="units"]'); s = await state(page);
    check(`${tag} the unit button opens the Unit pull-downs`, s.units);
    const to = await page.evaluate(() => { const sel = document.querySelector('[data-ac-src="ayahSelect"]'); return [...sel.options].at(-1)?.value; });
    await page.selectOption(`${card} [data-ac-src="ayahSelect"]`, to); await page.waitForTimeout(700); s = await state(page);
    check(`${tag} choosing an āyah there changes the unit on the card`, /7|৭/.test(s.unitText), s.unitText);
    await openPanel(page, "action");
    await page.selectOption(`${card} [data-ac-src="unitTypeSelect"]`, "surah"); await page.waitForTimeout(700); s = await state(page);
    check(`${tag} on a whole Surah the card shows no single āyah, and offers the Mushaf and Printed views only`, s.ar === "" && s.go === "go:mushaf,go:printed" && !s.choose, JSON.stringify({ ar: s.ar, go: s.go }));
    await page.selectOption(`${card} [data-ac-src="unitTypeSelect"]`, "ayah"); await page.waitForTimeout(700);
    // a Juz: its number pull-down fills once the boundary table arrives, and focus stays on the pull-down just changed
    await page.selectOption(`${card} [data-ac-src="unitTypeSelect"]`, "juz"); await page.waitForTimeout(1500);
    const juz = await page.evaluate((card) => ({ n: document.querySelector(`${card} [data-ac-src="unitNumSelect"]`)?.options.length ?? 0, focus: document.activeElement?.dataset.acSrc ?? "" }), card);
    check(`${tag} a Juz shows its number pull-down, filled, and focus stays on the changed pull-down`, juz.n > 20 && juz.focus === "unitTypeSelect", JSON.stringify(juz));
    await page.selectOption(`${card} [data-ac-src="unitTypeSelect"]`, "ayah"); await page.waitForTimeout(700);
    await press(page, '[data-ac-act="units"]');

    // the views, Explore, and the way back
    await openPanel(page, "action"); s = await state(page);
    check(`${tag} one āyah: Mushaf, Printed, Ayah View, Ayah Card`, s.go === "go:mushaf,go:printed,go:read,go:card", s.go);
    for (const go of ["card", "read", "mushaf", "printed"]) {
      const before = await page.evaluate(() => ({ m: document.getElementById("mushafToggle").checked }));
      await openPanel(page, "action");
      await press(page, `[data-ac-act="go:${go}"]`); await page.waitForTimeout(900);
      const away = await page.evaluate(() => ({ pill: document.querySelector("#ayahCardBackPill:not([hidden])")?.textContent.trim() ?? "", hidden: document.querySelector('[data-approach-card="over"]')?.style.display === "none", sheet: !!document.getElementById("ayahActionSheetOverlay")?.classList.contains("open"), mushaf: document.getElementById("mushafToggle").checked, read: document.getElementById("readView").getBoundingClientRect().height > 0 }));
      check(`${tag} ${go}: leaves the card for it, with a way back to the Approach Card`, away.hidden && away.pill.length > 3 && (go === "card" ? away.sheet : away.read) && (!["mushaf", "printed"].includes(go) || away.mushaf) && (go !== "printed" || await page.evaluate(() => !!document.querySelector(".mushaf-printed-page"))), JSON.stringify(away));
      await back(page); s = await state(page);
      const after = await page.evaluate(() => ({ m: document.getElementById("mushafToggle").checked, sheet: !!document.getElementById("ayahActionSheetOverlay")?.classList.contains("open") }));
      if (go === "printed") check(`${tag} the way back forgets the Printed view the card chose`, await page.evaluate(() => localStorage.getItem("qr.readPrinted") !== "1"));
      check(`${tag} ${go}: the way back reopens the card and puts the view back`, s.open && s.chosen === "memorise" && after.m === before.m && !after.sheet, JSON.stringify({ open: s.open, after }));
    }
    await openPanel(page, "status");
    await press(page, '[data-ac-act="explore"]'); await page.waitForTimeout(1500);
    check(`${tag} "Explore it in the wheel" opens Explore, with a way back`, await page.evaluate(() => !!document.querySelector("#ayahCardBackPill:not([hidden])") && document.querySelector('[data-approach-card="over"]').style.display === "none" && !!document.querySelector("#exploreWheelContainer svg")));
    await back(page); s = await state(page);
    check(`${tag} and the way back reopens the card`, s.open && s.chosen === "memorise");
    await press(page, '[data-ac-act="leave"]');
    check(`${tag} ← Back closes the card`, (await page.evaluate(() => !document.querySelector("[data-approach-card]"))));

    // Study options' Track button opens the same card
    await page.evaluate(() => document.getElementById("trackUnitBtn").click()); await page.waitForTimeout(500);
    check(`${tag} Study options ▸ Track opens the card`, (await state(page)).open);
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    check(`${tag} Escape closes it`, (await page.evaluate(() => !document.querySelector("[data-approach-card]"))));
    check(`${tag} no page errors`, errors.length === 0, errors.slice(0, 3).join(" | "));
    await ctx.close();
  } catch (err) { check(`${tag} the run went to the end`, false, String(err.message).split("\n")[0]); }
}

// ---- the Notes pane's Track tab carries the same card ----
for (const [lang, width] of [["bn", 390], ["en", 1280]]) {
  if (!mine()) continue;
  const tag = `[${lang} ${width} pane]`;
  try {
    const { ctx, page, errors } = await open(lang, width);
    await page.evaluate(() => document.getElementById("tabReadBtn").click()); await page.waitForTimeout(700);
    await page.evaluate(() => document.getElementById("readNotesBtn")?.click()); await page.waitForTimeout(900);
    await page.evaluate(() => document.querySelector('[data-rnp-tab="track"]')?.click()); await page.waitForTimeout(900);
    const m = await page.evaluate(() => ({ card: !!document.querySelector('.rnp-track [data-approach-card="mounted"] .ac-q'), buttons: document.querySelectorAll(".rnp-track [data-rnp-track]").length, over: (() => { const p = document.querySelector(".rnp-track"); return [...(p?.querySelectorAll("button, select") ?? [])].filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > p.getBoundingClientRect().right + 1).length; })() }));
    check(`${tag} the Track tab shows the Approach Card, keeping its three buttons`, m.card && m.buttons === 3, JSON.stringify(m));
    check(`${tag} nothing runs off the pane`, m.over === 0, String(m.over));
    check(`${tag} the card takes the place of the pane's intro sentence`, await page.evaluate(() => [...document.querySelectorAll(".rnp-track > p")].every((e) => getComputedStyle(e).display === "none")));
    const reach = await page.evaluate(() => { const p = document.querySelector(".rnp-track"); p.scrollTop = p.scrollHeight; const f = p.querySelector('.ac-foot'); const r = f?.getBoundingClientRect(), b = p.getBoundingClientRect(); return !!r && r.bottom <= b.bottom + 1 && r.height > 0; });
    check(`${tag} the card's foot can be reached by scrolling the pane`, reach);
    const n0 = (await writes(page)).length;
    await page.evaluate(() => document.querySelector('.rnp-track [data-ac-stage="learning"]')?.click()); await page.waitForTimeout(900);
    check(`${tag} recording in the pane writes to records`, (await writes(page)).length > n0);
    check(`${tag} no page errors`, errors.length === 0, errors.slice(0, 3).join(" | "));
    if (SHOT) await page.screenshot({ path: `${SHOT}/pane-${lang}-${width}.png` });
    await ctx.close();
  } catch (err) { check(`${tag} the run went to the end`, false, String(err.message).split("\n")[0]); }
}

console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
