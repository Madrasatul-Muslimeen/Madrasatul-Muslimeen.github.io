// PCF MSA J198 stage 1c -- Reading (Tajweed), Meaning, Writing, Grammar and Journaling tools on the ONE Approach Card (demo docs/demos/approach-card-demo.html).
// The fixture's Approach "memorise" answers as the family each block asks for. Run from the repository root with serve.js on :8080.
// Widths 360, 390, 768, 1100, 1366, 1920 (the single-window layout) and the PC's third block at 1100, 1366, 1920. English and Bangla.
//   --mutate=notajweed  the toggle changes nothing                 -> "Tajweed colours switch off" fails
//   --mutate=nopaint    the writing paper keeps no ink             -> "a stroke leaves ink" fails
//   --mutate=nogword    a word tap opens nothing                   -> "a tap on a word opens its Word card" fails
//   --mutate=nonote     Write a note opens nothing                 -> "Write a note opens the note window" fails
//   --mutate=notimer    the timer does not start                   -> "the timer counts down" fails
import { chromium, newContext, openPage } from "./harness.mjs";
import fs from "node:fs";

const MUTATE = (process.argv.find((a) => a.startsWith("--mutate=")) || "").slice(9);
const SHOT = process.env.SHOT_DIR || "";
const TOOLS = "app/js/approach-tools.js", CARD = "app/js/approach-card.js", PG = "app/quranrevival.html";
const MUT = {
  notajweed: [CARD, "const colour = s.tajweed && unitText.tajweedHtml;", "const colour = unitText.tajweedHtml;"],
  nopaint: [CARD, "      g.stroke();\n", ""],
  nogword: [CARD, 'if (s && gw && root.contains(gw))', "if (false)"],
  nonote: [PG, 'if (name === "notenew") {', 'if (name === "notenew-off") {'],
  nowriteover: [PG, 'if (name === "writing" && pcBlocks?.active()) { await openWritingSheetForCurrentUnit(); return; }', 'if (name === "writing" && pcBlocks?.active()) { card.close(); await openWritingSheetForCurrentUnit(); return; }'],
  nopaneover: [PG, "await openReadNotesPane(readNotesUnit(), {}, over ? () => {} : () => card.show());", "card.close(); await openReadNotesPane(readNotesUnit(), {}, () => {});"],
  notimer: [CARD, 'case "timer": toggleTimer(); return;', 'case "timer": return;'],
};
if (MUTATE && !MUT[MUTATE]) throw new Error(`unknown mutation ${MUTATE}`);

let pass = 0, fail = 0;
const check = (n, ok, d = "") => { if (ok && typeof ok.then === "function") throw new Error(`check "${n}" was handed a promise`); if (ok) { pass++; console.log(`  PASS  ${n}`); } else { fail++; console.log(`  FAIL  ${n} ${d}`); } };
const SEED = `
DATA.records.push({ _id: TENANT_ID + "__p1__surah_1", tenantId: TENANT_ID, personId: "p1", chunkKey: "surah_1", entries: {} });`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function open(fam, lang, width, pc, servePage = false) {
  const ctx = await newContext(browser, { banner: false, appLang: lang, viewport: { width, height: width < 600 ? 844 : 900 }, extraSeedJs: SEED, pcBlocks: pc });
  const mutated = MUTATE ? MUT[MUTATE] : null;
  const serve = (path, type) => ctx.route(`**/${path}*`, async (r) => {
    let src = fs.readFileSync(path, "utf8");
    if (path === TOOLS) src = src.replace('approach_01: "recite",', `memorise: "${fam}", approach_01: "recite",`);
    // The fixture has no Writing Approach: its Memorise card gets the button here. (Tapped in the wheel, the real one opens its sheet at once.)
    if (path === PG) { const c = "if (family.writing && isWritingApproach(id)) tools"; if (!src.includes(c)) throw new Error("writing-button anchor not found"); src = src.replace(c, "if (family.writing) tools"); }
    if (mutated && mutated[0] === path) { const n = src.split(mutated[1]).length - 1; if (n !== 1) throw new Error(`mutation anchor found ${n} times: ${MUTATE}`); src = src.replace(mutated[1], mutated[2]); }
    await r.fulfill({ status: 200, contentType: type, body: src });
  });
  await serve(TOOLS, "application/javascript");
  if (servePage) await serve(PG, "text/html");
  else if (mutated && mutated[0] !== TOOLS) await serve(mutated[0], mutated[0].endsWith(".html") ? "text/html" : "application/javascript");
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
  const q = (s) => h.querySelector(s);
  const vis = (e) => e.getBoundingClientRect().width > 0;
  const tp = q("[data-ac-toolpanel]");
  return {
    sw: document.documentElement.scrollWidth, iw: innerWidth,
    over: [...tp.querySelectorAll("button, canvas, select, .ac-ar")].filter((e) => vis(e) && e.getBoundingClientRect().right > rect.right + 1).length,
    small: [...tp.querySelectorAll("button")].filter((e) => vis(e) && e.getBoundingClientRect().height < 39).map((e) => e.textContent.trim().slice(0, 20)),
    heading: tp.querySelector("h3").textContent, text: tp.textContent, ar: q(".ac-ar")?.textContent ?? "",
    tajweed: q("[data-ac-tajweed]")?.querySelectorAll('span[class^="tajweed-"]').length ?? 0,
    tr: [...tp.querySelectorAll(".ac-tr")].map((e) => e.textContent), words: tp.querySelectorAll(".ac-words button").length,
    pad: !!q("[data-ac-pad]"), noterow: [...tp.querySelectorAll("[data-ac-noterow] button")].map((b) => b.textContent.trim()),
    listen: !!q("[data-ac-listen-slot] #drillReciterChecks input"), play: !!q('[data-ac-act="play"]'),
  };
}, card);
const press = async (page, card, sel) => { await page.evaluate((s) => document.querySelector(s)?.click(), `${card} ${sel}`); await page.waitForTimeout(350); };
const ink = (page, card) => page.evaluate((c) => { const p = document.querySelector(`${c} [data-ac-pad]`), d = p.getContext("2d").getImageData(0, 0, p.width, p.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 80) n++; return n; }, card);

const RUNS = [];
for (const lang of ["en", "bn"]) for (const width of [360, 390, 768, 1100, 1366, 1920]) RUNS.push([lang, width, false]);
for (const width of [1100, 1366, 1920]) RUNS.push([width === 1920 ? "bn" : "en", width, true]);
// --part=2/4 runs every 4th width block from the 2nd, so four copies side by side finish in under a minute.
const [PART, PARTS] = ((process.argv.find((x) => x.startsWith("--part=")) || "--part=1/1").slice(7)).split("/").map(Number);
const OVER = process.argv.includes("--over");
if (!(PART >= 1 && PART <= PARTS)) throw new Error("--part=N/M needs 1 <= N <= M");
for (const [lang, width, pc] of OVER ? [] : RUNS.filter((_, n) => n % PARTS === PART - 1)) {
  const card = pc ? '[data-pcb="wheel"] [data-approach-card]' : '[data-approach-card="over"]';
  for (const fam of ["recite", "meaning", "write", "grammar", "journal"]) {
    const tag = `[${pc ? "block 3 " : ""}${fam} ${lang} ${width}]`;
    const deep = lang === "en" && width === 390 && !pc;
    try {
      const { ctx, page, errors } = await open(fam, lang, width, pc);
      let m = await measure(page, card);
      check(`${tag} nothing past the card, no sideways scroll`, m.sw <= m.iw && m.over === 0, `${m.sw}>${m.iw} ${m.over}`);
      check(`${tag} every button is a finger tall`, m.small.length === 0, m.small.join("|"));
      if (fam === "recite") check(`${tag} the text, the tajweed switch and the player`, m.ar.length > 0 && m.play && m.listen, JSON.stringify([m.ar.length, m.play, m.listen]));
      if (fam === "meaning") check(`${tag} the meaning in the app's language, with note tools`, m.tr.length === 1 && m.noterow.length === 3, JSON.stringify([m.tr.length, m.noterow]));
      if (fam === "write") check(`${tag} a writing paper with Clear and Save picture`, m.pad && /Clear|মুছ/.test(m.text), String(m.pad));
      if (fam === "grammar") check(`${tag} every word, each opening its Word card`, m.words > 1, String(m.words));
      if (fam === "journal") check(`${tag} note tools: write, earlier notes, timer`, m.noterow.length === 3, JSON.stringify(m.noterow));
      if (lang === "bn") check(`${tag} the new tools are in Bangla`, !/(Tajweed colours|Write a note|Notes on this|minute timer|Save picture|Write here|Tap a word to open)/.test(m.text), m.text.slice(0, 200));
      if (SHOT && (width === 390 || width === 1366)) await page.screenshot({ path: `${SHOT}/${pc ? "block3-" : ""}${fam}-${lang}-${width}.png` });

      if (deep && fam === "recite") {
        check(`${tag} the āyah carries tajweed colours`, m.tajweed > 0, String(m.tajweed));
        await press(page, card, '[data-ac-act="tajweed"]');
        m = await measure(page, card);
        check(`${tag} Tajweed colours switch off`, m.tajweed === 0 && m.ar.length > 0, String(m.tajweed));
      }
      if (deep && fam === "meaning") {
        await press(page, card, '[data-ac-act="mbn"]');
        m = await measure(page, card);
        check(`${tag} Bangla adds a second meaning`, m.tr.length === 2, String(m.tr.length));
        await press(page, card, '[data-ac-act="mwbw"]');
        m = await measure(page, card);
        check(`${tag} Word by word shows the words`, m.words > 1, String(m.words));
      }
      if (deep && fam === "write") {
        const before = await ink(page, card);
        await page.locator(`${card} [data-ac-pad]`).scrollIntoViewIfNeeded();
        const box = await page.locator(`${card} [data-ac-pad]`).boundingBox();
        await page.mouse.move(box.x + 30, box.y + 30); await page.mouse.down(); await page.mouse.move(box.x + box.width - 30, box.y + box.height - 30, { steps: 8 }); await page.mouse.up();
        const drawn = await ink(page, card);
        check(`${tag} a stroke leaves ink`, before === 0 && drawn > 300, `${before} ${drawn}`);
        await press(page, card, '[data-ac-act="leave"]');
      }
      if (deep && fam === "grammar") {
        await press(page, card, '.ac-words button');
        await page.waitForTimeout(900);
        const opened = await page.evaluate((c) => ({ hidden: document.querySelector(c)?.style.display === "none", pill: document.querySelector("#ayahCardBackPill")?.textContent ?? "" }), card);
        check(`${tag} a tap on a word opens its Word card with a way back`, opened.hidden && /Approach Card/.test(opened.pill), JSON.stringify(opened));
      }
      if (deep && fam === "journal") {
        await press(page, card, '[data-ac-act="timer"]');
        await page.waitForTimeout(1600);
        const t1 = await page.textContent(`${card} [data-ac-timer]`);
        check(`${tag} the timer counts down`, /^4:5\d$/.test(t1.trim()), t1);
        await press(page, card, '[data-ac-act="timer"]');
        check(`${tag} and stops again`, /5 minute timer/.test(await page.textContent(`${card} [data-ac-timer]`)));
        await press(page, card, '[data-ac-act="notenew"]');
        await page.waitForTimeout(1500);
        const note = await page.evaluate((c) => ({ win: [...document.querySelectorAll("iframe")].some((f) => /journey-map\.html.*new=1/.test(f.getAttribute("src") || "")), hidden: document.querySelector(c)?.style.display === "none" }), card);
        check(`${tag} Write a note opens the note window`, note.win && note.hidden, JSON.stringify(note));
        await page.evaluate(async () => (await import("./js/note-opener.js")).closeNewNote?.({ quiet: false }));
        await page.waitForTimeout(1200);
        check(`${tag} closing the note brings the card back`, await page.evaluate((c) => document.querySelector(c)?.style.display !== "none", card));
        await press(page, card, '[data-ac-act="noteold"]');
        await page.waitForTimeout(1200);
        const pane = await page.evaluate(() => !!document.querySelector("#readNotePane:not([hidden])"));
        check(`${tag} Notes on this āyah opens the Notes pane`, pane, "");
        await page.evaluate(() => document.querySelector("#readNotePane [data-rnp-close], #readNotePane .rnp-close, #readNotePane button[aria-label='Close']")?.click());
        await page.waitForTimeout(900);
        check(`${tag} closing the pane brings the card back`, await page.evaluate((c) => document.querySelector(c)?.style.display !== "none", card));
      }
      // J199 2c: on the PC blocks a note window lies over the card in block 3, and the card is still there underneath.
      if (pc && lang === "en" && width === 1366 && fam === "journal") {
        await press(page, card, '[data-ac-act="notenew"]');
        await page.waitForTimeout(1500);
        const n = await page.evaluate((c) => ({ win: !!document.querySelector("#noteOpener:not([hidden])"), hidden: document.querySelector(c)?.style.display === "none" }), card);
        check(`${tag} Write a note opens over the card, which stays`, n.win && !n.hidden, JSON.stringify(n));
        await page.evaluate(async () => (await import("./js/note-opener.js")).closeNewNote({ quiet: false }));
        await page.waitForTimeout(900);
      }
      check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|archive\.org|createNotePlacement.*Note and Folder must exist/.test(e)) /* the stub never stores a new Note, so the note window cannot file it */.length === 0, errors.join(" | ").slice(0, 300));
      await ctx.close();
    } catch (e) { check(`${tag} ran`, false, String(e).slice(0, 300)); }
  }
}
// J198 (29 Dec 2026): on the PC blocks the card's own "Open the writing sheet" and "Notes on this āyah" open over the card in block 3;
// the card stays underneath, and ← in the block's title gives it back. --over runs this part alone.
if (OVER || PART === 1) await Promise.all([["en", 1366], ["bn", 1100]].flatMap((v) => [
  [...v, "write", "the writing sheet", "writing", "#writingSheet"], [...v, "journal", "Notes on this āyah", "noteold", "#readNotePane:not([hidden])"]]).map(async ([lang, width, fam, name, button, sel]) => {
  const tag = `[over ${lang} ${width}]`;
  try {
    const { ctx, page, errors } = await open(fam, lang, width, true, true);
    page.setDefaultTimeout(8000);
    const state = (sel) => page.evaluate((q) => {
      const body = document.querySelector('[data-pcb="wheel"] .pcb-body').getBoundingClientRect(), e = document.querySelector(q), k = e?.getBoundingClientRect();
      const hit = document.elementFromPoint(body.x + body.width / 2, body.y + body.height / 2), card = document.querySelector('[data-pcb="wheel"] .ac');
      return { front: !!e && e.contains(hit), inside: !!k && k.left >= body.left - 1 && k.right <= body.right + 1 && k.width > body.width - 24, card: !!card && !!card.getClientRects().length && getComputedStyle(card.parentElement).display !== "none", cardFront: !!card && card.contains(hit), back: document.querySelector('[data-pcb="wheel"] [data-pcb-do="back"]').title };
    }, sel);
    {
      const before = await state(sel);
      check(`${tag} the Approach Card is in front in block 3, and holds the button for ${name}`, before.cardFront && !before.front && await page.locator(`[data-pcb="wheel"] .ac [data-ac-act="${button}"]:visible`).count() === 1, JSON.stringify(before));
      await page.locator(`[data-pcb="wheel"] .ac [data-ac-act="${button}"]:visible`).click();
      await page.waitForSelector(sel); await page.waitForTimeout(900);
      const on = await state(sel);
      check(`${tag} ${name} opens over the card, filling block 3, and the card stays underneath`, on.front && on.inside && on.card && !on.cardFront, JSON.stringify(on));
      check(`${tag} ...its ← names the card`, on.back === { en: "Back to the Approach Card", bn: "পদ্ধতি কার্ডে ফিরুন" }[lang], on.back);
      if (SHOT) await page.screenshot({ path: `${SHOT}/over-${button}-${lang}-${width}.png` });
      await page.click('[data-pcb="wheel"] [data-pcb-do="back"]'); await page.waitForTimeout(600);
      const after = await state(sel);
      check(`${tag} ...and gives it back, in front`, after.cardFront && !after.front, JSON.stringify(after));
    }
    check(`${tag} no page errors`, errors.filter((e) => !/ERR_CERT|archive\.org/.test(e)).length === 0, errors.join(" | ").slice(0, 300));
    await ctx.close();
  } catch (e) { check(`${tag} ran`, false, String(e).slice(0, 300)); }
}));
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
